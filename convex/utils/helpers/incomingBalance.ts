import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { netEarnings, tookMoney } from "../netEarnings";

/**
 * Which of a creative's payments are still on their way into their balance.
 *
 * Stripe reports one "pending" figure, not one per payment. Money becomes
 * available oldest first, so the newest payments are the ones still pending:
 * walk back from the newest until their earnings add up to the pending amount.
 */
export async function getIncomingTransactionIds(
    ctx: QueryCtx,
    creativeId: string,
): Promise<Set<Id<"transactions">>> {
    const account = await ctx.db
        .query("stripeAccounts")
        .withIndex("by_userId", q => q.eq("userId", creativeId))
        .first();
    let left = account?.pendingBalance ?? 0;
    const incoming = new Set<Id<"transactions">>();
    if (left <= 0) return incoming;

    const newest = await ctx.db
        .query("transactions")
        .withIndex("by_creativeId", q => q.eq("creativeId", creativeId))
        .order("desc")
        .take(50);

    for (const tx of newest) {
        if (left <= 0) break;
        if (!tookMoney(tx) || tx.source === "OFFLINE") continue;
        const earned = netEarnings(tx);
        if (earned <= 0) continue;
        incoming.add(tx._id);
        left -= earned;
    }
    return incoming;
}
