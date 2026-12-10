"use node";

import { v } from "convex/values";
import { action, internalAction } from "../../../_generated/server";
import { internal } from "../../../_generated/api";
import { getStripe } from "../../stripe/index";
import { DisputeOutcomeUnion } from "@convex/unions";
import { proportionalReturn } from "../../../utils/refundPolicy";
import { takeBackFromCreative } from "../../../utils/helpers/stripeReversal";

export const issueStripeRefund = internalAction({
  args: {
    bookingId: v.id("bookings"),
    amount: v.number(),
    outcome: DisputeOutcomeUnion,
    resolutionNote: v.string(),
    resolvedBy: v.string(),
    splitPercent: v.optional(v.number()),
  },
  // Return types are written out because issueRefundAction below calls this
  // through `internal` in the same file; inferred, TypeScript loops on itself
  handler: async (
    ctx,
    args,
  ): Promise<{ success: boolean; refundId: string | null }> => {
    const stripe = getStripe();

    // Get booking
    const booking = await ctx.runQuery(
      internal.lib.internalQueries.bookings.getBookingById,
      { bookingId: args.bookingId },
    );
    if (!booking) throw new Error("Booking not found");

    // Find payment intent from transactions
    const upfrontTx = await ctx.runQuery(
      internal.lib.internalQueries.transactions.getUpfrontTransaction,
      { bookingId: args.bookingId },
    );

    let refundId: string | null = null;

    if (args.outcome === "CLIENT_FAVORED" || args.outcome === "SPLIT") {
      // Only a refund needs a payment to refund
      if (!upfrontTx?.stripePaymentIntentId) {
        throw new Error(
          "No upfront payment found for this booking. Cannot issue refund.",
        );
      }

      const refund = await stripe.refunds.create({
        payment_intent: upfrontTx.stripePaymentIntentId,
        amount: args.amount,
        reason: "requested_by_customer",
      });
      refundId = refund.id;

      // The creative gives back the same proportion of their share
      const creativeReturn = Math.max(
        0,
        Math.min(
          proportionalReturn(
            args.amount,
            upfrontTx,
            booking.platformClientFeeAmount ?? 0,
          ),
          upfrontTx.creativeEarnings - (upfrontTx.creativeReturned ?? 0),
        ),
      );
      const stripeAccount = await ctx.runQuery(
        internal.lib.internalQueries.stripe.getStripeAccount,
        { userId: booking.creativeId },
      );
      const reversed = await takeBackFromCreative(stripe, {
        paymentIntentId: upfrontTx.stripePaymentIntentId,
        amount: creativeReturn,
        stripeAccountId: stripeAccount?.stripeAccountId ?? null,
        idempotencyKey: `admin-reversal-${refund.id}`,
      });

      // Write the refund down: refunds row, transaction status and total
      await ctx.runMutation(internal.lib.internalMuts.refunds.recordRefund, {
        stripePaymentIntentId: upfrontTx.stripePaymentIntentId,
        stripeRefundId: refund.id,
        amount: args.amount,
        creativeReturn,
        reversed,
        reason:
          booking.disputeReason === "CLIENT_NO_PAY" ? "NO_SHOW" : "SERVICE_ISSUE",
        reasonDetails: args.resolutionNote,
        initiatedBy: "ADMIN",
        initiatedByUserId: args.resolvedBy,
      });
    }
    // Write resolution
    await ctx.runMutation(
      internal.lib.admin.bookings.mutations.resolveDispute,
      {
        bookingId: args.bookingId,
        outcome: args.outcome,
        resolutionNote: args.resolutionNote,
        resolvedBy: args.resolvedBy,
        refundAmount: args.amount,
        splitPercent: args.splitPercent,
      },
    );

    // Telegram
    const outcomeLabels: Record<string, string> = {
      CLIENT_FAVORED: "💸 Full/Partial Refund to Client",
      SPLIT: "✂️ Split Refund",
      RELEASE_CREATIVE: "✅ Funds Released to Creative",
      NO_ACTION: "🔒 No Action Taken",
    };

    await ctx.scheduler.runAfter(
      0,
      internal.lib.appActions.notifications.sendTelegramNotification,
      {
        text: [
          `⚖️ DISPUTE RESOLVED`,
          ``,
          `📋 Order:      ${booking.orderNo}`,
          `🎯 Outcome:    ${outcomeLabels[args.outcome]}`,
          args.outcome === "CLIENT_FAVORED" || args.outcome === "SPLIT"
            ? `💰 Amount:     $${(args.amount / 100).toFixed(2)}`
            : null,
          `👤 Resolved by: ${args.resolvedBy}`,
          `📝 Note:       ${args.resolutionNote}`,
          refundId ? `🔑 Refund ID:  ${refundId}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
        category: "DISPUTES",
      },
    );

    return { success: true, refundId };
  },
});

export const issueRefundAction = action({
  args: {
    bookingId: v.id("bookings"),
    amount: v.number(),
    outcome: DisputeOutcomeUnion,
    resolutionNote: v.string(),
    resolvedBy: v.string(),
    splitPercent: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<boolean> => {
    // Admin check
    const profile = await ctx.runQuery(
      internal.lib.internalQueries.auth.getAdminProfile,
    );
    if (!profile) throw new Error("Unauthorized");

    await ctx.runAction(
      internal.lib.admin.stripe.actions.issueStripeRefund,
      args,
    );

    return true;
  },
});
