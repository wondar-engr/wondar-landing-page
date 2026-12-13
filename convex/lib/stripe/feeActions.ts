import { v } from "convex/values";
import { internal } from "../../_generated/api";
import { internalAction } from "../../_generated/server";
import { STRIPE_FEE_RETRY_DELAYS_MS } from "../../utils/constants/stripeFees";
import { getChargeProcessingFee } from "./fees";

/**
 * Records what Stripe charged for a payment. Stripe often works the fee out a
 * little after the payment succeeds, so this tries again later when it has
 * nothing yet.
 */
export const recordChargeFee = internalAction({
    args: {
        transactionId: v.id("transactions"),
        stripeChargeId: v.string(),
        attempt: v.number(),
    },
    handler: async (ctx, args) => {
        try {
            const stripeFee = await getChargeProcessingFee(args.stripeChargeId);
            // 0 means Stripe has not reported a fee
            if (stripeFee) {
                await ctx.runMutation(internal.stripe.ledger.recordStripeFee, {
                    transactionId: args.transactionId,
                    stripeFee,
                });
                return;
            }
        } catch (error: unknown) {
            console.error(
                `[Stripe] Could not read fee for ${args.stripeChargeId}:`,
                error,
            );
        }

        const delay = STRIPE_FEE_RETRY_DELAYS_MS[args.attempt];
        if (delay === undefined) return;
        await ctx.scheduler.runAfter(
            delay,
            internal.lib.stripe.feeActions.recordChargeFee,
            { ...args, attempt: args.attempt + 1 },
        );
    },
});
