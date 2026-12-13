import { APPEAL_DAYS, STRIKE_LIMIT, STRIKE_WINDOW_DAYS, STRIKE_WINDOW_MS, SUSPENSION_DAYS } from "../../../utils/constants/strikes";
import { query } from "../../../_generated/server";
import { getAuthUserId } from "../../../auth";
import { countStrikes, getActiveStrikes } from "../../../utils/helpers/strikes";
import { standingFor } from "../../../utils/strikes";

/** The signed-in creative's disciplinary standing and the strikes behind it. */
export const getMyStanding = query({
    args: {},
    handler: async ctx => {
        const userId = await getAuthUserId(ctx);
        if (!userId) return null;

        const active = await getActiveStrikes(ctx, userId);
        const activeStrikes = countStrikes(active);

        const strikes = await Promise.all(
            active
                .sort((a, b) => b._creationTime - a._creationTime)
                .map(async strike => {
                    const booking = await ctx.db.get(strike.bookingId);
                    const service = booking
                        ? await ctx.db.get(booking.serviceId)
                        : null;
                    return {
                        _id: strike._id,
                        count: strike.count,
                        reason: strike.reason,
                        hoursBeforeStart: strike.hoursBeforeStart,
                        givenAt: strike._creationTime,
                        expiresAt: strike._creationTime + STRIKE_WINDOW_MS,
                        bookingId: strike.bookingId,
                        orderNo: booking?.orderNo,
                        serviceName: service?.name,
                    };
                }),
        );

        return {
            // Never shown above the limit, even if the last cancellation went over it
            activeStrikes: Math.min(activeStrikes, STRIKE_LIMIT),
            limit: STRIKE_LIMIT,
            windowDays: STRIKE_WINDOW_DAYS,
            suspensionDays: SUSPENSION_DAYS,
            appealDays: APPEAL_DAYS,
            standing: standingFor(activeStrikes),
            strikes,
        };
    },
});
