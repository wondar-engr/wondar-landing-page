import { v } from "convex/values";
import { internalMutation } from "../_generated/server";

/**
 * Transactions that were refunded but then marked "Reversed" by the transfer
 * reversal webhook. Puts them back to Refunded or Partially refunded.
 * Run with dryRun true first to see the list.
 */
export const run = internalMutation({
    args: { dryRun: v.optional(v.boolean()) },
    handler: async (ctx, { dryRun = true }) => {
        const reversed = await ctx.db
            .query("transactions")
            .filter(q => q.eq(q.field("status"), "TRANSFER_REVERSED"))
            .collect();

        const fixes = reversed
            .filter(tx => (tx.refundedAmount ?? 0) > 0)
            .map(tx => ({
                id: tx._id,
                status:
                    (tx.refundedAmount ?? 0) >= tx.totalCharged
                        ? ("REFUNDED" as const)
                        : ("PARTIALLY_REFUNDED" as const),
            }));

        if (!dryRun) {
            for (const fix of fixes) {
                await ctx.db.patch(fix.id, { status: fix.status });
            }
        }
        return { dryRun, count: fixes.length, fixes };
    },
});
