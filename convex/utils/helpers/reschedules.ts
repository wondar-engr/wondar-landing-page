import { internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { hoursUntilStart } from "../time";
import {
    DEFAULT_MAX_RESCHEDULES,
    MAX_RESCHEDULES_KEY,
    RESCHEDULE_CUTOFF_HOURS,
} from "../constants/reschedule";

const WINDOW_MS = 90 * 24 * 60 * 60 * 1000; // 3 months
const ALERT_AT = 5;

/**
 * Counts how often a client has asked to reschedule in the last 3 months and
 * tells the admin team when it gets high. Call after a request is made.
 */
export async function checkFrequentRescheduling(
    ctx: MutationCtx,
    clientId: string,
    bookingId: string,
) {
    const since = Date.now() - WINDOW_MS;
    const bookings = await ctx.db
        .query("bookings")
        .withIndex("by_client", q => q.eq("clientId", clientId))
        .collect();

    const count = bookings
        .flatMap(b => b.rescheduleHistory ?? [])
        .filter(
            h => h.requestedBy === clientId && h.requestedAt >= since,
        ).length;

    // The request being made right now is not in the history yet
    const total = count + 1;
    if (total < ALERT_AT) return total;

    await ctx.scheduler.runAfter(
        0,
        internal.lib.appActions.notifications.sendTelegramNotification,
        {
            text: [
                `🔁 FREQUENT RESCHEDULING`,
                ``,
                `Client: ${clientId}`,
                `📋 Booking: ${bookingId}`,
                `🔢 Reschedule requests (3 months): ${total}`,
                ``,
                `Check whether they are using it to dodge the cancellation tiers.`,
            ].join("\n"),
            category: "BOOKINGS",
        },
    );
    return total;
}

/** How many times one booking can be rescheduled, from the admin settings. */
export async function getMaxReschedules(ctx: QueryCtx | MutationCtx) {
    const config = await ctx.db
        .query("systemConfig")
        .withIndex("by_key", q => q.eq("key", MAX_RESCHEDULES_KEY))
        .first();
    const value = config?.value;
    return typeof value === "number" && value >= 0
        ? Math.floor(value)
        : DEFAULT_MAX_RESCHEDULES;
}

/** Why this booking can't be rescheduled right now, or null when it can. */
export async function rescheduleBlockReason(
    ctx: QueryCtx,
    booking: Doc<"bookings">,
): Promise<string | null> {
    if (
        [
            "IN_PROGRESS",
            "COMPLETED",
            "CANCELLED",
            "REFUNDED",
            "DISPUTE",
        ].includes(booking.status)
    ) {
        return "This booking can't be rescheduled any more.";
    }

    if (hoursUntilStart(booking) < RESCHEDULE_CUTOFF_HOURS) {
        return "Rescheduling closes 24 hours before the appointment.";
    }

    const max = await getMaxReschedules(ctx);
    const used = booking.rescheduleCount ?? 0;
    if (used >= max) {
        return max === 0
            ? "Rescheduling is turned off right now."
            : `This booking has already been rescheduled the most times allowed (${max}).`;
    }

    if (booking.rescheduleStatus === "REQUESTED") {
        return "A reschedule request is already waiting for a reply.";
    }

    return null;
}
