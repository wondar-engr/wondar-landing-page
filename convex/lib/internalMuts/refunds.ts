import { v } from "convex/values";
import { internalMutation } from "../../_generated/server";
import { RefundInitiatedByUnion, RefundReasonUnion } from "../../unions";
import { reversePlatformProfits } from "../../stripe/ledger";

/**
 * The one place a refund is written down. Creates the `refunds` row, brings
 * the transaction's status and refunded total up to date, and, for a full
 * refund, reverses Wondar's profit rows so they point at the refund.
 *
 * Safe to call twice for the same Stripe refund.
 */
export const recordRefund = internalMutation({
    args: {
        stripePaymentIntentId: v.string(),
        stripeRefundId: v.string(),
        amount: v.number(), // cents refunded to the client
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

        // Everything refunded on this payment so far, this refund included
        const earlier = await ctx.db
            .query("refunds")
            .withIndex("by_transactionId", q => q.eq("transactionId", tx._id))
            .collect();
        const refundedTotal =
            earlier
                .filter(r => r.status === "SUCCEEDED")
                .reduce((sum, r) => sum + r.amount, 0) + args.amount;
        const isFull = refundedTotal >= tx.totalCharged;

        // A full refund returns Wondar's fee too. A partial one leaves it
        // recognised until the refund policy says how the fee is split.
        const platformFeeRefunded = isFull ? tx.platformEarnings : 0;
        const creativeDeduction = Math.max(
            0,
            Math.min(args.amount - platformFeeRefunded, tx.creativeEarnings),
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
            creativeDeduction,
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
            refundReason: args.reasonDetails ?? args.reason,
            refundedAt: now,
        });

        if (isFull) {
            await reversePlatformProfits(
                ctx,
                tx._id,
                `Refund ${args.stripeRefundId}`,
                refundId,
            );
        }

        return refundId;
    },
});
