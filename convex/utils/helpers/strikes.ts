import { APPEAL_DAYS, STRIKE_LIMIT, STRIKE_WINDOW_DAYS, STRIKE_WINDOW_MS, NO_SHOW_STRIKES, SUSPENSION_DAYS } from "../constants/strikes";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { internal } from "../../_generated/api";
import { sendNotification } from "../../lib/notifications";
import {
    getActiveSuspension,
    liftSuspension,
    suspendForStrikes,
} from "./suspensions";
import { hoursUntilStart } from "../time";
import { reasonForCancellation, strikesForCancellation, type StrikeReason } from "../strikes";

/** A creative's strikes that still count: inside the 3 month window and not removed on appeal. */
export async function getActiveStrikes(
    ctx: QueryCtx,
    creativeId: string,
    now = Date.now(),
): Promise<Doc<"creativeStrikes">[]> {
    const all = await ctx.db
        .query("creativeStrikes")
        .withIndex("by_creative", q => q.eq("creativeId", creativeId))
        .collect();
    return all.filter(
        s => !s.removedAt && s._creationTime >= now - STRIKE_WINDOW_MS,
    );
}

export const countStrikes = (
    strikes: Pick<Doc<"creativeStrikes">, "count">[],
) => strikes.reduce((sum, s) => sum + s.count, 0);

/** Only a booking the creative had accepted earns a strike when they cancel it. */
export const earnsStrike = (booking: Pick<Doc<"bookings">, "status">) =>
    booking.status === "CONFIRMED" || booking.status === "PAID";

/** Gives the strike(s), tells the creative, suspends at the limit and alerts the team. */
async function giveStrike(
    ctx: MutationCtx,
    booking: Doc<"bookings">,
    strike: {
        count: number;
        reason: StrikeReason;
        hoursBeforeStart: number;
        because: string;
    },
) {
    await ctx.db.insert("creativeStrikes", {
        creativeId: booking.creativeId,
        bookingId: booking._id,
        count: strike.count,
        reason: strike.reason,
        hoursBeforeStart: strike.hoursBeforeStart,
    });

    const total = countStrikes(await getActiveStrikes(ctx, booking.creativeId));
    const reachedLimit = total >= STRIKE_LIMIT;

    // Reaching the limit suspends the account
    let suspendedUntil: number | null = null;
    if (reachedLimit && !(await getActiveSuspension(ctx, booking.creativeId))) {
        suspendedUntil = await suspendForStrikes(
            ctx,
            booking.creativeId,
            `${STRIKE_LIMIT} strikes within ${STRIKE_WINDOW_DAYS} days`,
        );
    }

    await sendNotification(ctx, {
        userId: booking.creativeId,
        title: reachedLimit
            ? "Strike limit reached"
            : `You received ${strike.count} strike${strike.count === 1 ? "" : "s"}`,
        body: reachedLimit
            ? `You reached ${STRIKE_LIMIT} strikes, so your account is suspended for ${SUSPENSION_DAYS} days. You can appeal within ${APPEAL_DAYS} days by contacting support.`
            : `${strike.because} You have ${total} of ${STRIKE_LIMIT} strikes. Strikes expire after ${STRIKE_WINDOW_DAYS} days.`,
        type: "BOOKING",
        meta: { screen: "booking_detail", id: booking._id },
    });

    if (reachedLimit) {
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `🚨 CREATIVE SUSPENDED: STRIKE LIMIT REACHED`,
                    ``,
                    `Creative: ${booking.creativeId}`,
                    `📋 Booking: ${booking._id}`,
                    `🔢 Active strikes: ${total} of ${STRIKE_LIMIT}`,
                    suspendedUntil
                        ? `⏳ Suspended until ${new Date(suspendedUntil).toUTCString()}`
                        : `⏳ Already suspended`,
                    ``,
                    `Appeals within ${APPEAL_DAYS} days. A strike can be removed in the admin (user page).`,
                ].join("\n"),
                category: "ACCOUNTS",
            },
        );
    }

    return { count: strike.count, total, reachedLimit };
}

/**
 * Gives the creative the strike(s) for cancelling this booking. Only a
 * booking they had accepted counts.
 */
export async function recordCancellationStrike(
    ctx: MutationCtx,
    booking: Doc<"bookings">,
) {
    if (!earnsStrike(booking)) return null;

    const hours = hoursUntilStart(booking);
    return await giveStrike(ctx, booking, {
        count: strikesForCancellation(hours),
        reason: reasonForCancellation(hours),
        hoursBeforeStart: Math.max(0, Math.round(hours)),
        because: "Cancelling a confirmed booking gives a strike.",
    });
}

/** The strikes for a confirmed no-show. */
export async function recordNoShowStrike(
    ctx: MutationCtx,
    booking: Doc<"bookings">,
) {
    return await giveStrike(ctx, booking, {
        count: NO_SHOW_STRIKES,
        reason: "NO_SHOW",
        hoursBeforeStart: 0,
        because: "Missing a confirmed booking gives strikes.",
    });
}

/**
 * After strikes are removed: lifts a strike suspension the creative no longer
 * deserves. Returns whether one was lifted.
 */
export async function liftStrikeSuspensionIfBelowLimit(
    ctx: MutationCtx,
    creativeId: string,
    liftedBy?: string,
) {
    const remaining = countStrikes(await getActiveStrikes(ctx, creativeId));
    if (remaining >= STRIKE_LIMIT) return false;

    const suspension = await getActiveSuspension(ctx, creativeId);
    if (suspension?.source !== "STRIKES") return false;

    await liftSuspension(ctx, suspension, "REVOKED", liftedBy);
    return true;
}
