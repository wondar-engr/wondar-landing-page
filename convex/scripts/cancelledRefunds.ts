import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import {
    paidCharges,
    queueCancellationRefund,
} from "../utils/helpers/cancellationRefund";

/**
 * Lists cancelled bookings that still hold the client's money, and (with
 * dryRun false) refunds them under the current rules, timed from when each was
 * cancelled. Also retries failed refunds.
 *
 * Check the list first: skip any booking already refunded by hand in Stripe
 * by passing its order number in `skip`.
 */
export const run = internalMutation({
    args: {
        dryRun: v.optional(v.boolean()),
        skip: v.optional(v.array(v.string())),
    },
    handler: async (ctx, { dryRun = true, skip = [] }) => {
        const cancelled = await ctx.db
            .query("bookings")
            .withIndex("by_status", q => q.eq("status", "CANCELLED"))
            .collect();

        const found = [];
        for (const booking of cancelled) {
            if (skip.includes(booking.orderNo)) continue;
            if (booking.cancellationRefund?.status === "DONE") continue;
            // "system" cancellations are unpaid expiries; leave them
            const by = booking.cancel?.by;
            if (by !== booking.clientId && by !== booking.creativeId) continue;

            const charges = (await paidCharges(ctx, booking._id)).filter(
                c => !c.cancellationRefundedAt && !c.refundedAmount,
            );
            if (charges.length === 0) continue;

            const cancelledBy =
                by === booking.creativeId ? "CREATIVE" : "CLIENT";
            found.push({
                orderNo: booking.orderNo,
                cancelledBy,
                cancelledAt: new Date(booking.cancel!.date).toISOString(),
                paidCents: charges.reduce((s, c) => s + c.totalCharged, 0),
            });

            if (!dryRun) {
                await queueCancellationRefund(
                    ctx,
                    booking,
                    cancelledBy,
                    booking.cancel!.date,
                );
            }
        }

        return { dryRun, count: found.length, bookings: found };
    },
});
