import { v } from "convex/values";
import { internalMutation } from "../_generated/server";

/**
 * Repairs the refund totals that were counted twice (see scripts/refundAudit).
 * For each payment that has refund records, sets refundedAmount to what the
 * records add up to, and the status to match.
 *
 * It does NOT touch Wondar's profit rows. A partial refund wrongly marked as
 * fully refunded may have had its profit reversed; those payments are listed
 * under `checkProfit` with their rows so you can look at them yourself.
 *
 * Run the audit first, check the figures in Stripe, then:
 *
 *   npx convex run scripts/refundTotals:fix                    (dry run)
 *   npx convex run scripts/refundTotals:fix '{"dryRun": false}'
 */
export const fix = internalMutation({
    args: { dryRun: v.optional(v.boolean()) },
    handler: async (ctx, { dryRun = true }) => {
        const transactions = await ctx.db.query("transactions").collect();

        const changes = [];
        const checkProfit = [];

        for (const tx of transactions) {
            const rows = await ctx.db
                .query("refunds")
                .withIndex("by_transactionId", q =>
                    q.eq("transactionId", tx._id),
                )
                .collect();
            if (rows.length === 0) continue;

            const recordsTotal = rows
                .filter(r => r.status === "SUCCEEDED")
                .reduce((sum, r) => sum + r.amount, 0);
            const status =
                recordsTotal >= tx.totalCharged
                    ? "REFUNDED"
                    : "PARTIALLY_REFUNDED";

            const sameAmount = (tx.refundedAmount ?? 0) === recordsTotal;
            const sameStatus =
                tx.status === status ||
                // Leave statuses that aren't about refunds alone
                (tx.status !== "REFUNDED" &&
                    tx.status !== "PARTIALLY_REFUNDED");
            if (sameAmount && sameStatus) continue;

            const booking = await ctx.db.get(tx.bookingId);
            changes.push({
                orderNo: booking?.orderNo ?? "unknown",
                transactionId: tx._id,
                refundedAmount: `${tx.refundedAmount ?? 0} to ${recordsTotal}`,
                status: `${tx.status} to ${status}`,
            });

            // Was marked fully refunded but wasn't: its profit may have been
            // reversed in error
            if (tx.status === "REFUNDED" && status === "PARTIALLY_REFUNDED") {
                const profit = await ctx.db
                    .query("platformProfits")
                    .withIndex("by_transactionId", q =>
                        q.eq("transactionId", tx._id),
                    )
                    .collect();
                checkProfit.push({
                    orderNo: booking?.orderNo ?? "unknown",
                    totalCharged: tx.totalCharged,
                    refundedReally: recordsTotal,
                    profitRows: profit.map(p => ({
                        source: p.source,
                        amount: p.amount,
                        status: p.status,
                        note: p.note ?? null,
                    })),
                });
            }

            if (!dryRun) {
                await ctx.db.patch(tx._id, {
                    refundedAmount: recordsTotal,
                    ...(tx.status === "REFUNDED" ||
                    tx.status === "PARTIALLY_REFUNDED"
                        ? { status }
                        : {}),
                });
            }
        }

        return { dryRun, changed: changes.length, changes, checkProfit };
    },
});
