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
                clientRefund: args.clientRefund,
                creativeReturn: args.creativeReturn,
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
