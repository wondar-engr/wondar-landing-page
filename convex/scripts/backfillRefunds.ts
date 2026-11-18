import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { reversePlatformProfits } from "../stripe/ledger";

/**
 * Refunds issued before the `refunds` table was being written have a
 * refunded transaction but no refund row, so they never showed up in the
 * payments stats or on the transaction. This writes the missing rows.
 *
 * Run from the Convex dashboard:
 *   scripts/backfillRefunds:run { "dryRun": true }   (default, read only)
 *   scripts/backfillRefunds:run { "dryRun": false }  (writes)
 *
 * The Stripe refund id is not known here, so rows get "backfill:<txId>".
 * A transaction that was marked fully refunded but only had part of it
 * refunded is corrected to PARTIALLY_REFUNDED.
 */
export const run = internalMutation({
    args: { dryRun: v.optional(v.boolean()) },
    handler: async (ctx, { dryRun = true }) => {
        const transactions = await ctx.db.query("transactions").collect();
        const report: {
            transactionId: string;
            orderNo: string | null;
            amount: number;
            status: string;
        }[] = [];

        for (const tx of transactions) {
            const refunded =
                tx.status === "REFUNDED" ||
                tx.status === "PARTIALLY_REFUNDED" ||
                (tx.refundedAmount ?? 0) > 0;
            if (!refunded) continue;

            const existing = await ctx.db
                .query("refunds")
                .withIndex("by_transactionId", q =>
                    q.eq("transactionId", tx._id),
                )
                .first();
            if (existing) continue;

            const amount = tx.refundedAmount ?? tx.totalCharged;
            const isFull = amount >= tx.totalCharged;
            const booking = await ctx.db.get(tx.bookingId);
            const status = isFull ? "REFUNDED" : "PARTIALLY_REFUNDED";

            report.push({
                transactionId: tx._id,
                orderNo: booking?.orderNo ?? null,
                amount,
                status,
            });
            if (dryRun) continue;

            const platformFeeRefunded = isFull ? tx.platformEarnings : 0;
            const refundId = await ctx.db.insert("refunds", {
                transactionId: tx._id,
                bookingId: tx.bookingId,
                stripeRefundId: `backfill:${tx._id}`,
                amount,
                currency: tx.currency,
                clientRefundAmount: amount,
                platformFeeRefunded,
                creativeDeduction: Math.max(
                    0,
                    Math.min(amount - platformFeeRefunded, tx.creativeEarnings),
                ),
                reason:
                    booking?.disputeReason === "CLIENT_NO_PAY"
                        ? "NO_SHOW"
                        : "OTHER",
                reasonDetails:
                    tx.refundReason ??
                    booking?.disputeResolution?.note ??
                    undefined,
                status: "SUCCEEDED",
                initiatedBy: "ADMIN",
                initiatedByUserId: booking?.disputeResolution?.resolvedBy ?? "",
                createdAt: tx.refundedAt ?? Date.now(),
                completedAt: tx.refundedAt ?? Date.now(),
            });

            await ctx.db.patch(tx._id, { status, refundedAmount: amount });
            if (isFull) {
                await reversePlatformProfits(
                    ctx,
                    tx._id,
                    "Backfilled refund",
                    refundId,
                );
            }
        }

        return { dryRun, count: report.length, refunds: report };
    },
});
