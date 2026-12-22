import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";

/**
 * Notes on the payment's tax record that a refund reduced the tax.
 *
 * Stripe reverses the tax by itself, in proportion to the refund. This only
 * writes it down on our side, so the record shows what was reversed and when.
 * Does nothing for payments without tax.
 */
export async function noteTaxAdjustment(
    ctx: MutationCtx,
    {
        transaction,
        refundedTotal,
        stripeRefundId,
    }: {
        transaction: Doc<"transactions">;
        /** Everything refunded on this payment so far, this refund included */
        refundedTotal: number;
        stripeRefundId: string;
    },
) {
    const tax = transaction.taxAmount ?? 0;
    if (tax <= 0 || transaction.totalCharged <= 0) return;

    const record = await ctx.db
        .query("taxCalculations")
        .withIndex("by_paymentIntent", q =>
            q.eq("stripePaymentIntentId", transaction.stripePaymentIntentId),
        )
        .first();
    if (!record) return;

    // Tax reversed so far, in proportion to the refunded share. Worked out
    // from the running total so rounding never adds up to more than the tax.
    const reversedTotal = Math.min(
        tax,
        Math.round((tax * refundedTotal) / transaction.totalCharged),
    );
    const alreadyNoted = record.adjustments.reduce(
        (sum, a) => sum + a.amount,
        0,
    );
    const amount = reversedTotal - alreadyNoted;
    if (amount <= 0) return;

    await ctx.db.patch(record._id, {
        adjustments: [
            ...record.adjustments,
            { amount, at: Date.now(), note: `Refund ${stripeRefundId}` },
        ],
    });
}
