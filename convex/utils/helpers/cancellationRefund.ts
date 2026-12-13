import { HOUR_MS } from "../constants/time";
import { internal } from "../../_generated/api";
import { Doc } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import {
    readRefundTiers,
    refundPercentFor,
    type CancelledBy,
} from "../refundPolicy";
import { bookingStartToUtcMs } from "../time";

/** Percent of the booking fee a client gets back if cancelled at `atMs`. */
export async function clientRefundPercent(
    ctx: QueryCtx | MutationCtx,
    booking: Doc<"bookings">,
    atMs: number,
) {
    const config = await ctx.db
        .query("systemConfig")
        .withIndex("by_key", q => q.eq("key", "cancellation_policy"))
        .first();
    const tiers = readRefundTiers(config?.value);
    const timezone = booking.clientTimezone ?? "UTC";
    const startMs = bookingStartToUtcMs(
        booking.dateBooked,
        booking.startTime,
        timezone,
    );
    const now = refundPercentFor((startMs - atMs) / HOUR_MS, tiers);

    // Moving the booking never earns a better tier. Each approved
    // reschedule keeps the tier the booking had when it was requested.
    const keptFromReschedules = (booking.rescheduleHistory ?? [])
        .filter(h => h.status === "APPROVED")
        .map(h => {
            const oldStartMs = bookingStartToUtcMs(
                h.oldDateBooked,
                h.oldStartTime,
                timezone,
            );
            return refundPercentFor(
                (oldStartMs - h.requestedAt) / HOUR_MS,
                tiers,
            );
        });

    return Math.min(now, ...keptFromReschedules);
}

/** Payments on a booking that actually took money through Stripe. */
export async function paidCharges(
    ctx: QueryCtx | MutationCtx,
    bookingId: Doc<"bookings">["_id"],
) {
    const transactions = await ctx.db
        .query("transactions")
        .withIndex("by_bookingId", q => q.eq("bookingId", bookingId))
        .collect();
    return transactions.filter(
        t =>
            t.source !== "OFFLINE" &&
            (t.status === "SUCCEEDED" || t.status === "PARTIALLY_REFUNDED"),
    );
}

/**
 * Call when a booking is cancelled. If money was taken, the refund runs right
 * after in an action. The tier is fixed here, at the moment of cancelling.
 */
export async function queueCancellationRefund(
    ctx: MutationCtx,
    booking: Doc<"bookings">,
    cancelledBy: CancelledBy,
    cancelledAt: number = Date.now(),
) {
    const charges = await paidCharges(ctx, booking._id);
    if (charges.length === 0) return false;

    const tierPercent =
        cancelledBy === "CREATIVE"
            ? 100
            : await clientRefundPercent(ctx, booking, cancelledAt);

    await ctx.db.patch(booking._id, {
        cancellationRefund: {
            status: "PENDING",
            cancelledBy,
            tierPercent,
            updatedAt: Date.now(),
        },
    });
    await ctx.scheduler.runAfter(
        0,
        internal.lib.stripe.refundActions.processCancellationRefund,
        { bookingId: booking._id },
    );
    return true;
}
