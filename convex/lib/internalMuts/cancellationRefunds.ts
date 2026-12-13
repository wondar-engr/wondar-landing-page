import { internal } from "../../_generated/api";
import { v } from "convex/values";
import { internalMutation, internalQuery } from "../../_generated/server";
import { paidCharges } from "../../utils/helpers/cancellationRefund";
import { alertAdmins } from "../../utils/helpers/adminAlerts";
import { liftDebtSuspensionIfClear } from "../../utils/helpers/suspensions";
import { formatCents } from "../../utils/helpers/bookings";
import { sendNotification } from "../notifications";
import { DebtCollectionSourceUnion } from "../../validators/unions/payments";
import {
    DEBT_ATTEMPTS_KEPT,
    DEBT_CLAIM_MS,
} from "../../utils/constants/debtCollection";

export const getCancellationRefundData = internalQuery({
    args: { bookingId: v.id("bookings") },
    handler: async (ctx, { bookingId }) => {
        const booking = await ctx.db.get(bookingId);
        if (!booking) return null;

        const stripeAccount = await ctx.db
            .query("stripeAccounts")
            .withIndex("by_userId", q => q.eq("userId", booking.creativeId))
            .first();

        return {
            booking,
            charges: await paidCharges(ctx, bookingId),
            creativeStripeAccountId: stripeAccount?.stripeAccountId ?? null,
        };
    },
});

export const markChargeCancellationRefunded = internalMutation({
    args: { transactionId: v.id("transactions") },
    handler: async (ctx, { transactionId }) => {
        await ctx.db.patch(transactionId, {
            cancellationRefundedAt: Date.now(),
        });
    },
});

export const finishCancellationRefund = internalMutation({
    args: {
        bookingId: v.id("bookings"),
        clientRefund: v.number(),
        creativeReturn: v.number(),
        owed: v.number(),
        error: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const booking = await ctx.db.get(args.bookingId);
        if (!booking?.cancellationRefund) return;

        await ctx.db.patch(args.bookingId, {
            cancellationRefund: {
                ...booking.cancellationRefund,
                status: args.error ? "FAILED" : "DONE",
                // A retry only reports what it did itself
                clientRefund:
                    (booking.cancellationRefund.clientRefund ?? 0) +
                    args.clientRefund,
                creativeReturn:
                    (booking.cancellationRefund.creativeReturn ?? 0) +
                    args.creativeReturn,
                error: args.error,
                updatedAt: Date.now(),
            },
        });

        const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
        await alertAdmins(
            ctx,
            args.error
                ? [
                      `⚠️ CANCELLATION REFUND FAILED`,
                      `📋 Booking: ${booking._id}`,
                      `❗ ${args.error}`,
                      `Run scripts/cancelledRefunds to retry, or refund in Stripe.`,
                  ]
                : [
                      `💸 CANCELLATION REFUND`,
                      `📋 Booking: ${booking._id}`,
                      `👤 Cancelled by: ${booking.cancellationRefund.cancelledBy}`,
                      `↩️ Client refunded: ${money(args.clientRefund)}`,
                      `🎨 Creative returns: ${money(args.creativeReturn)}`,
                      ...(args.owed > 0
                          ? [`🔴 Still owed by creative: ${money(args.owed)}`]
                          : []),
                  ],
        );
    },
});

export const getOpenDebts = internalQuery({
    args: { creativeId: v.string() },
    handler: async (ctx, { creativeId }) => {
        return await ctx.db
            .query("creativeDebts")
            .withIndex("by_creative_status", q =>
                q.eq("creativeId", creativeId).eq("status", "OPEN"),
            )
            .collect();
    },
});

export const applyDebtCollection = internalMutation({
    args: {
        debtId: v.id("creativeDebts"),
        amount: v.number(),
        stripeReversalId: v.string(),
        fromPaymentIntentId: v.optional(v.string()),
        source: v.optional(DebtCollectionSourceUnion),
        by: v.optional(v.string()),
    },
    handler: async (
        ctx,
        {
            debtId,
            amount,
            stripeReversalId,
            fromPaymentIntentId,
            source,
            by,
        },
    ) => {
        const debt = await ctx.db.get(debtId);
        if (!debt) return;
        // The same reversal reported twice counts once
        if (
            debt.collections.some(c => c.stripeReversalId === stripeReversalId)
        ) {
            return;
        }
        const remaining = Math.max(0, debt.remaining - amount);
        await ctx.db.patch(debtId, {
            remaining,
            status: remaining === 0 ? "SETTLED" : debt.status,
            lastAttemptAt: Date.now(),
            lastAttemptError: undefined,
            collectingUntil: undefined,
            collections: [
                ...debt.collections,
                {
                    amount,
                    at: Date.now(),
                    stripeReversalId,
                    fromPaymentIntentId,
                    source,
                    by,
                },
            ],
            updatedAt: Date.now(),
        });
        const booking = await ctx.db.get(debt.bookingId);
        await sendNotification(ctx, {
            userId: debt.creativeId,
            title: "Amount you owed collected",
            body: `${formatCents(amount)} was taken from your earnings for booking #${booking?.orderNo ?? ""}. ${remaining > 0 ? `${formatCents(remaining)} is still owed.` : "You owe nothing on it now."}`,
            type: "GENERAL",
        });
        if (remaining === 0) {
            await liftDebtSuspensionIfClear(ctx, debt.creativeId);
        }
    },
});

/**
 * Takes a debt for one collection to work on. Returns what is still owed, or
 * null when it is closed or another collection has it.
 */
export const claimDebt = internalMutation({
    args: { debtId: v.id("creativeDebts") },
    handler: async (ctx, { debtId }) => {
        const debt = await ctx.db.get(debtId);
        if (!debt || debt.status !== "OPEN" || debt.remaining <= 0) return null;
        if ((debt.collectingUntil ?? 0) > Date.now()) return null;

        await ctx.db.patch(debtId, {
            collectingUntil: Date.now() + DEBT_CLAIM_MS,
        });
        return debt.remaining;
    },
});

export const recordDebtAttempt = internalMutation({
    args: {
        debtId: v.id("creativeDebts"),
        error: v.string(),
        source: DebtCollectionSourceUnion,
        by: v.optional(v.string()),
    },
    handler: async (ctx, { debtId, error, source, by }) => {
        const debt = await ctx.db.get(debtId);
        if (!debt) return;

        const attempt = { at: Date.now(), source, by, error };
        await ctx.db.patch(debtId, {
            lastAttemptAt: attempt.at,
            lastAttemptError: error,
            failedAttempts: [...(debt.failedAttempts ?? []), attempt].slice(
                -DEBT_ATTEMPTS_KEPT,
            ),
            collectingUntil: undefined,
        });
    },
});

/** Runs a collection when a creative with a debt has new money to take. */
export const collectForAccount = internalMutation({
    args: { stripeAccountId: v.string() },
    handler: async (ctx, { stripeAccountId }) => {
        const account = await ctx.db
            .query("stripeAccounts")
            .withIndex("by_stripeAccountId", q =>
                q.eq("stripeAccountId", stripeAccountId),
            )
            .first();
        if (!account) return;

        const debt = await ctx.db
            .query("creativeDebts")
            .withIndex("by_creative_status", q =>
                q.eq("creativeId", account.userId).eq("status", "OPEN"),
            )
            .first();
        if (!debt) return;

        await ctx.scheduler.runAfter(
            0,
            internal.lib.stripe.refundActions.collectDebtNow,
            { creativeId: account.userId, source: "BALANCE_AVAILABLE" },
        );
    },
});

/** A creative's latest card payments, to take a debt back from. */
export const getRecentTransfers = internalQuery({
    args: { creativeId: v.string() },
    handler: async (ctx, { creativeId }) => {
        const transactions = await ctx.db
            .query("transactions")
            .withIndex("by_creativeId", q => q.eq("creativeId", creativeId))
            .order("desc")
            .collect();
        return transactions
            .filter(
                t =>
                    t.source !== "OFFLINE" &&
                    (t.status === "SUCCEEDED" ||
                        t.status === "PARTIALLY_REFUNDED"),
            )
            .slice(0, 10);
    },
});

/** A refund that has already returned money keeps those totals on a retry. */
export const requeueCancellationRefund = internalMutation({
    args: { bookingId: v.id("bookings") },
    handler: async (ctx, { bookingId }) => {
        const booking = await ctx.db.get(bookingId);
        const state = booking?.cancellationRefund;
        if (!state || state.status === "DONE") return;

        await ctx.db.patch(bookingId, {
            cancellationRefund: {
                ...state,
                status: "PENDING",
                error: undefined,
                updatedAt: Date.now(),
            },
        });
        await ctx.scheduler.runAfter(
            0,
            internal.lib.stripe.refundActions.processCancellationRefund,
            { bookingId },
        );
    },
});
