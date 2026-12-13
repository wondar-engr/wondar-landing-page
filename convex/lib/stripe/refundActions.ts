"use node";

import Stripe from "stripe";
import { v } from "convex/values";
import { internal } from "../../_generated/api";
import { internalAction } from "../../_generated/server";
import { getStripe } from "./index";
import { balanceRefund, upfrontRefund } from "../../utils/refundPolicy";
import { takeBackFromCreative } from "../../utils/helpers/stripeReversal";
import { TRANSFER_WAIT_DELAYS_MS } from "../../utils/constants/debtCollection";
import { DebtCollectionSourceUnion } from "../../validators/unions/payments";

const errorText = (error: unknown) =>
    error instanceof Error ? error.message : String(error);

/**
 * Refunds a cancelled booking and takes the creative's share back. Every
 * Stripe call has an idempotency key and every write is repeat-safe, so it
 * can be run again after a failure.
 */
export const processCancellationRefund = internalAction({
    args: { bookingId: v.id("bookings") },
    handler: async (ctx, { bookingId }) => {
        const data = await ctx.runQuery(
            internal.lib.internalMuts.cancellationRefunds
                .getCancellationRefundData,
            { bookingId },
        );
        const state = data?.booking.cancellationRefund;
        if (!data || !state) return;

        const { booking, charges, creativeStripeAccountId } = data;
        const stripe = getStripe();
        const byCreative = state.cancelledBy === "CREATIVE";

        let clientTotal = 0;
        let returnTotal = 0;
        let owedTotal = 0;
        let error: string | undefined;

        for (const charge of charges) {
            if (charge.cancellationRefundedAt) continue;

            const paid = {
                totalCharged: charge.totalCharged,
                creativeEarnings: charge.creativeEarnings,
                alreadyRefunded: charge.refundedAmount ?? 0,
                alreadyReturned: charge.creativeReturned ?? 0,
            };
            const share =
                charge.phase === "FINAL"
                    ? balanceRefund(paid)
                    : upfrontRefund(
                          paid,
                          booking.platformClientFeeAmount ?? 0,
                          state.cancelledBy,
                          state.tierPercent,
                      );
            if (share.clientRefund <= 0) continue;

            try {
                const made = await stripe.refunds.list({
                    payment_intent: charge.stripePaymentIntentId,
                    limit: 20,
                });
                const refund =
                    made.data.find(
                        r =>
                            r.metadata?.type === "CANCELLATION" &&
                            r.status !== "failed" &&
                            r.status !== "canceled",
                    ) ??
                    (await stripe.refunds.create(
                        {
                            payment_intent: charge.stripePaymentIntentId,
                            amount: share.clientRefund,
                            reason: "requested_by_customer",
                            metadata: { bookingId, type: "CANCELLATION" },
                        },
                        { idempotencyKey: `cancel-refund-${charge._id}` },
                    ));

                const reversed = await takeBackFromCreative(stripe, {
                    paymentIntentId: charge.stripePaymentIntentId,
                    // Only what was transferred can be reversed from it
                    amount: Math.min(
                        share.creativeReturn,
                        charge.creativeEarnings,
                    ),
                    stripeAccountId: creativeStripeAccountId,
                    idempotencyKey: `cancel-reversal-${charge._id}`,
                });

                await ctx.runMutation(
                    internal.lib.internalMuts.refunds.recordRefund,
                    {
                        stripePaymentIntentId: charge.stripePaymentIntentId,
                        stripeRefundId: refund.id,
                        amount: share.clientRefund,
                        creativeReturn: share.creativeReturn,
                        reversed,
                        reason: byCreative
                            ? "CREATIVE_CANCELED"
                            : "CLIENT_REQUESTED",
                        reasonDetails: booking.cancel?.reason,
                        initiatedBy: state.cancelledBy,
                        initiatedByUserId: byCreative
                            ? booking.creativeId
                            : booking.clientId,
                    },
                );
                await ctx.runMutation(
                    internal.lib.internalMuts.cancellationRefunds
                        .markChargeCancellationRefunded,
                    { transactionId: charge._id },
                );

                clientTotal += share.clientRefund;
                returnTotal += share.creativeReturn;
                owedTotal += share.creativeReturn - reversed;
            } catch (e: unknown) {
                console.error("[Refund] Cancellation refund failed:", e);
                error = errorText(e);
            }
        }

        await ctx.runMutation(
            internal.lib.internalMuts.cancellationRefunds
                .finishCancellationRefund,
            {
                bookingId,
                clientRefund: clientTotal,
                creativeReturn: returnTotal,
                owed: owedTotal,
                error,
            },
        );
    },
});

/** Collects what a creative owes out of a booking payment that just landed. */
export const collectDebtsFromPayment = internalAction({
    args: {
        creativeId: v.string(),
        stripePaymentIntentId: v.string(),
        attempt: v.optional(v.number()),
    },
    handler: async (ctx, { creativeId, stripePaymentIntentId, attempt = 0 }) => {
        const debts = await ctx.runQuery(
            internal.lib.internalMuts.cancellationRefunds.getOpenDebts,
            { creativeId },
        );
        if (debts.length === 0) return;

        const stripe = getStripe();
        const intent = await stripe.paymentIntents.retrieve(
            stripePaymentIntentId,
            { expand: ["latest_charge.transfer"] },
        );
        const charge = intent.latest_charge as Stripe.Charge | null;
        const transfer = charge?.transfer as Stripe.Transfer | null;

        // Stripe may not have made the transfer yet: look again shortly
        if (!transfer) {
            const delay = TRANSFER_WAIT_DELAYS_MS[attempt];
            if (delay !== undefined) {
                await ctx.scheduler.runAfter(
                    delay,
                    internal.lib.stripe.refundActions.collectDebtsFromPayment,
                    {
                        creativeId,
                        stripePaymentIntentId,
                        attempt: attempt + 1,
                    },
                );
                return;
            }
            for (const debt of debts) {
                await ctx.runMutation(
                    internal.lib.internalMuts.cancellationRefunds
                        .recordDebtAttempt,
                    {
                        debtId: debt._id,
                        source: "NEW_PAYMENT",
                        error: "Stripe never made a transfer for the payment.",
                    },
                );
            }
            return;
        }

        let available = transfer.amount - transfer.amount_reversed;

        for (const debt of debts) {
            if (available <= 0) break;
            const remaining = await ctx.runMutation(
                internal.lib.internalMuts.cancellationRefunds.claimDebt,
                { debtId: debt._id },
            );
            if (remaining === null) continue;

            const amount = Math.min(remaining, available);
            try {
                const reversal = await stripe.transfers.createReversal(
                    transfer.id,
                    { amount, metadata: { debtId: debt._id } },
                    {
                        idempotencyKey: `debt-${debt._id}-${stripePaymentIntentId}`,
                    },
                );
                await ctx.runMutation(
                    internal.lib.internalMuts.cancellationRefunds
                        .applyDebtCollection,
                    {
                        debtId: debt._id,
                        amount,
                        stripeReversalId: reversal.id,
                        fromPaymentIntentId: stripePaymentIntentId,
                        source: "NEW_PAYMENT",
                    },
                );
                available -= amount;
            } catch (e: unknown) {
                console.error("[Refund] Could not collect debt:", e);
                await ctx.runMutation(
                    internal.lib.internalMuts.cancellationRefunds
                        .recordDebtAttempt,
                    {
                        debtId: debt._id,
                        source: "NEW_PAYMENT",
                        error: errorText(e),
                    },
                );
            }
        }
    },
});

/**
 * Takes what a creative owes out of their recent payments, without waiting for
 * a new one: when their balance becomes available, or when an admin asks.
 */
export const collectDebtNow = internalAction({
    args: {
        creativeId: v.string(),
        source: DebtCollectionSourceUnion,
        by: v.optional(v.string()),
    },
    handler: async (ctx, { creativeId, source, by }) => {
        const [debts, transactions] = await Promise.all([
            ctx.runQuery(
                internal.lib.internalMuts.cancellationRefunds.getOpenDebts,
                { creativeId },
            ),
            ctx.runQuery(
                internal.lib.internalMuts.cancellationRefunds
                    .getRecentTransfers,
                { creativeId },
            ),
        ]);
        const stripe = getStripe();
        // One press per minute counts, however often it is clicked
        const minute = Math.floor(Date.now() / 60_000);

        for (const debt of debts) {
            const owed = await ctx.runMutation(
                internal.lib.internalMuts.cancellationRefunds.claimDebt,
                { debtId: debt._id },
            );
            if (owed === null) continue;

            let remaining = owed;
            let problem =
                "No recent payment has money left that can be taken back.";

            for (const t of transactions) {
                if (remaining <= 0) break;
                // The debt's own payment has already been reversed all it can
                if (t._id === debt.transactionId) continue;

                try {
                    const intent = await stripe.paymentIntents.retrieve(
                        t.stripePaymentIntentId,
                        { expand: ["latest_charge.transfer"] },
                    );
                    const charge = intent.latest_charge as Stripe.Charge | null;
                    const transfer = charge?.transfer as Stripe.Transfer | null;
                    if (!transfer) continue;

                    const amount = Math.min(
                        remaining,
                        transfer.amount - transfer.amount_reversed,
                    );
                    if (amount <= 0) continue;

                    const reversal = await stripe.transfers.createReversal(
                        transfer.id,
                        { amount, metadata: { debtId: debt._id } },
                        {
                            idempotencyKey: `debt-${debt._id}-${t._id}-${remaining}-${minute}`,
                        },
                    );
                    await ctx.runMutation(
                        internal.lib.internalMuts.cancellationRefunds
                            .applyDebtCollection,
                        {
                            debtId: debt._id,
                            amount,
                            stripeReversalId: reversal.id,
                            fromPaymentIntentId: t.stripePaymentIntentId,
                            source,
                            by,
                        },
                    );
                    remaining -= amount;
                } catch (e: unknown) {
                    console.error("[Refund] Could not collect debt:", e);
                    problem = errorText(e);
                    break;
                }
            }

            if (remaining > 0) {
                await ctx.runMutation(
                    internal.lib.internalMuts.cancellationRefunds
                        .recordDebtAttempt,
                    { debtId: debt._id, source, by, error: problem },
                );
            }
        }
    },
});
