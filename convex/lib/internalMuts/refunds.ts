import { v } from "convex/values";
import { internalMutation } from "../../_generated/server";
import { RefundInitiatedByUnion, RefundReasonUnion } from "../../unions";
import { noteTaxAdjustment } from "../../utils/helpers/taxAdjustments";
import {
    reduceCreativeFeeProfit,
    reversePlatformProfits,
} from "../../stripe/ledger";

/**
 * The one place a refund is written down. Creates the `refunds` row, updates
 * the transaction, adjusts Wondar's profit rows and, when the creative's
 * balance couldn't cover their share, records what they owe.
 *
 * Safe to call twice for the same Stripe refund.
 */
export const recordRefund = internalMutation({
    args: {
        stripePaymentIntentId: v.string(),
        stripeRefundId: v.string(),
        amount: v.number(), // cents refunded to the client
        creativeReturn: v.number(), // cents the creative must give back
        reversed: v.number(), // cents of that actually taken from Stripe
        reason: RefundReasonUnion,
        reasonDetails: v.optional(v.string()),
        initiatedBy: RefundInitiatedByUnion,
        initiatedByUserId: v.string(),
    },
    handler: async (ctx, args) => {
        const already = await ctx.db
            .query("refunds")
            .withIndex("by_stripeRefundId", q =>
                q.eq("stripeRefundId", args.stripeRefundId),
            )
            .first();
        if (already) return already._id;

        const tx = await ctx.db
            .query("transactions")
            .withIndex("by_stripePaymentIntentId", q =>
                q.eq("stripePaymentIntentId", args.stripePaymentIntentId),
            )
            .first();
        if (!tx) throw new Error("Transaction not found for this refund");

        // Stripe's charge.refunded webhook also writes refundedAmount, as the
        // charge's running total, and it can land before this runs. So the
        // total is never "what is stored + this refund": that counts the
        // refund twice when the webhook came first.
        const earlier = await ctx.db
            .query("refunds")
            .withIndex("by_transactionId", q => q.eq("transactionId", tx._id))
            .collect();
        const earlierTotal = earlier.reduce((sum, r) => sum + r.amount, 0);
        const refundedTotal = Math.min(
            tx.totalCharged,
            Math.max(tx.refundedAmount ?? 0, earlierTotal + args.amount),
        );
        const isFull = refundedTotal >= tx.totalCharged;
        // What Wondar pays out of its own fee: the part of the refund the
        // creative isn't returning
        const platformFeeRefunded = Math.max(
            0,
            args.amount - args.creativeReturn,
        );

        const now = Date.now();
        const refundId = await ctx.db.insert("refunds", {
            transactionId: tx._id,
            bookingId: tx.bookingId,
            stripeRefundId: args.stripeRefundId,
            amount: args.amount,
            currency: tx.currency,
            clientRefundAmount: args.amount,
            platformFeeRefunded,
            creativeDeduction: args.creativeReturn,
            reason: args.reason,
            reasonDetails: args.reasonDetails,
            status: "SUCCEEDED",
            initiatedBy: args.initiatedBy,
            initiatedByUserId: args.initiatedByUserId,
            createdAt: now,
            completedAt: now,
        });

        await ctx.db.patch(tx._id, {
            status: isFull ? "REFUNDED" : "PARTIALLY_REFUNDED",
            refundedAmount: refundedTotal,
            creativeReturned:
                (tx.creativeReturned ?? 0) + args.creativeReturn,
            refundReason: args.reasonDetails ?? args.reason,
            refundedAt: now,
        });

        await noteTaxAdjustment(ctx, {
            transaction: tx,
            refundedTotal,
            stripeRefundId: args.stripeRefundId,
        });

        if (isFull) {
            await reversePlatformProfits(
                ctx,
                tx._id,
                `Refund ${args.stripeRefundId}`,
                refundId,
            );
        } else if (platformFeeRefunded > 0) {
            await reduceCreativeFeeProfit(
                ctx,
                tx._id,
                platformFeeRefunded,
                `Refund ${args.stripeRefundId}`,
                refundId,
            );
        }

        const owed = args.creativeReturn - args.reversed;
        if (owed > 0) {
            await ctx.db.insert("creativeDebts", {
                creativeId: tx.creativeId,
                bookingId: tx.bookingId,
                transactionId: tx._id,
                currency: tx.currency,
                amount: owed,
                remaining: owed,
                status: "OPEN",
                collections: [],
                updatedAt: now,
            });
        }

        return refundId;
    },
});
