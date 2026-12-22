import { v } from "convex/values";
import { internalMutation } from "../../_generated/server";
import {
    TaxBreakdownValidator,
    TaxLineValidator,
} from "../../validators/tax";
import { TransactionPhaseUnion } from "../../validators/unions/payments";

/** Keeps what Stripe Tax answered for a payment, once the payment exists. */
export const recordTaxCalculation = internalMutation({
    args: {
        bookingId: v.id("bookings"),
        stripePaymentIntentId: v.string(),
        stripeCalculationId: v.string(),
        phase: TransactionPhaseUnion,
        currency: v.string(),
        state: v.string(),
        city: v.string(),
        postalCode: v.string(),
        categoryGroup: v.optional(v.string()),
        taxAmount: v.number(),
        taxableAmount: v.number(),
        amountTotal: v.number(),
        lines: v.array(TaxLineValidator),
        breakdown: v.array(TaxBreakdownValidator),
        calculatedAt: v.number(),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("taxCalculations")
            .withIndex("by_paymentIntent", q =>
                q.eq("stripePaymentIntentId", args.stripePaymentIntentId),
            )
            .first();
        if (existing) return existing._id;

        const transaction = await ctx.db
            .query("transactions")
            .withIndex("by_stripePaymentIntentId", q =>
                q.eq("stripePaymentIntentId", args.stripePaymentIntentId),
            )
            .first();

        return await ctx.db.insert("taxCalculations", {
            ...args,
            transactionId: transaction?._id,
            adjustments: [],
        });
    },
});
