import { internal } from "../../_generated/api";
import { v } from "convex/values";
import { internalMutation, internalQuery } from "../../_generated/server";
import { paidCharges } from "../../utils/helpers/cancellationRefund";
import { alertAdmins } from "../../utils/helpers/adminAlerts";
import { liftDebtSuspensionIfClear } from "../../utils/helpers/suspensions";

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
    },
    handler: async (
        ctx,
        { debtId, amount, stripeReversalId, fromPaymentIntentId },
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
            collections: [
                ...debt.collections,
                {
                    amount,
                    at: Date.now(),
                    stripeReversalId,
                    fromPaymentIntentId,
                },
            ],
            updatedAt: Date.now(),
        });
        if (remaining === 0) {
            await liftDebtSuspensionIfClear(ctx, debt.creativeId);
        }
    },
});

export const recordDebtAttempt = internalMutation({
    args: { debtId: v.id("creativeDebts"), error: v.string() },
    handler: async (ctx, { debtId, error }) => {
        const debt = await ctx.db.get(debtId);
        if (!debt) return;
        await ctx.db.patch(debtId, {
            lastAttemptAt: Date.now(),
            lastAttemptError: error,
        });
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
