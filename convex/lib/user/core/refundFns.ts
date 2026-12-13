import { STRIKE_LIMIT, SUSPENSION_DAYS } from "../../../utils/constants/strikes";
import { v } from "convex/values";
import { query } from "../../../_generated/server";
import { getAuthUserId } from "../../../auth";
import {
    clientRefundPercent,
    paidCharges,
} from "../../../utils/helpers/cancellationRefund";
import { balanceRefund, upfrontRefund } from "../../../utils/refundPolicy";
import { hoursUntilStart } from "../../../utils/time";
import {
    countStrikes,
    earnsStrike,
    getActiveStrikes,
} from "../../../utils/helpers/strikes";
import { strikesForCancellation } from "../../../utils/strikes";

/**
 * What cancelling right now would do, for the person asking. Uses the same
 * rules as the real refund.
 */
export const getCancellationQuote = query({
    args: { bookingId: v.id("bookings") },
    handler: async (ctx, { bookingId }) => {
        const userId = await getAuthUserId(ctx);
        if (!userId) return null;

        const booking = await ctx.db.get(bookingId);
        if (!booking) return null;
        const isCreative = booking.creativeId === userId;
        if (!isCreative && booking.clientId !== userId) return null;

        const cancelledBy = isCreative ? "CREATIVE" : "CLIENT";
        const tierPercent = isCreative
            ? 100
            : await clientRefundPercent(ctx, booking, Date.now());

        let paid = 0;
        let clientRefund = 0;
        let creativeReturn = 0;
        for (const charge of await paidCharges(ctx, bookingId)) {
            const amounts = {
                totalCharged: charge.totalCharged,
                creativeEarnings: charge.creativeEarnings,
                alreadyRefunded: charge.refundedAmount ?? 0,
                alreadyReturned: charge.creativeReturned ?? 0,
            };
            const share =
                charge.phase === "FINAL"
                    ? balanceRefund(amounts)
                    : upfrontRefund(
                          amounts,
                          booking.platformClientFeeAmount ?? 0,
                          cancelledBy,
                          tierPercent,
                      );
            paid += charge.totalCharged;
            clientRefund += share.clientRefund;
            creativeReturn += share.creativeReturn;
        }

        // What cancelling would cost the creative in strikes
        const strikes =
            isCreative && earnsStrike(booking)
                ? strikesForCancellation(hoursUntilStart(booking))
                : 0;
        const activeStrikes = isCreative
            ? countStrikes(await getActiveStrikes(ctx, userId))
            : 0;

        return {
            paid,
            tierPercent,
            clientRefund,
            // Only the creative needs to know what they'd give back
            creativeReturn: isCreative ? creativeReturn : null,
            strikes,
            activeStrikes,
            strikeLimit: STRIKE_LIMIT,
            suspensionDays: SUSPENSION_DAYS,
        };
    },
});
