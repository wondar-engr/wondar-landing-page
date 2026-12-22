import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { formatCents } from "./bookings";

/**
 * The sales tax line for a message about a payment ("Sales tax: $3.12 (GA
 * 8.9%)"), with a leading line break. Empty when tax wasn't worked out for the
 * payment. A payment taxed at zero says so, which shows tax was switched on.
 */
export async function taxMessageLine(
    ctx: QueryCtx,
    transaction: Pick<Doc<"transactions">, "stripePaymentIntentId">,
): Promise<string> {
    const record = await ctx.db
        .query("taxCalculations")
        .withIndex("by_paymentIntent", q =>
            q.eq("stripePaymentIntentId", transaction.stripePaymentIntentId),
        )
        .first();
    if (!record) return "";

    const rates = record.breakdown
        .map(b => `${b.state ?? record.state} ${b.percentage}%`)
        .join(" + ");
    return `\nSales tax: ${formatCents(record.taxAmount)} (${rates || record.state})`;
}
