import { formatCents } from "../utils/helpers/bookings";
import { taxMessageLine } from "../utils/helpers/taxText";
import { sendNotification } from "@convex/lib/notifications";
import { internalMutation } from "../_generated/server";
import { v } from "convex/values";
import { internal } from "@convex/_generated/api";
import { recordPlatformProfits, reversePlatformProfits } from "./ledger";
import { queueCancellationRefund } from "../utils/helpers/cancellationRefund";

// ==========================================
// ACCOUNT EVENTS
// ==========================================

/**
 * Handle account.updated event
 * Updates the creative's Stripe account status
 */
export const handleAccountUpdated = internalMutation({
    args: {
        stripeAccountId: v.string(),
        chargesEnabled: v.boolean(),
        payoutsEnabled: v.boolean(),
        detailsSubmitted: v.boolean(),
        requirements: v.object({
            currentlyDue: v.array(v.string()),
            eventuallyDue: v.array(v.string()),
            pastDue: v.array(v.string()),
            disabledReason: v.union(v.string(), v.null()),
        }),
    },
    handler: async (ctx, args) => {
        // Find the Stripe account in our DB
        const stripeAccount = await ctx.db
            .query("stripeAccounts")
            .withIndex("by_stripeAccountId", q =>
                q.eq("stripeAccountId", args.stripeAccountId),
            )
            .unique();

        if (!stripeAccount) {
            console.log(
                `[Webhook] Stripe account not found: ${args.stripeAccountId}`,
            );
            return;
        }

        // Determine status based on capabilities and requirements
        let status: "PENDING" | "ACTIVE" | "RESTRICTED" | "DISABLED" =
            "PENDING";

        if (args.requirements.disabledReason) {
            status = "DISABLED";
        } else if (args.chargesEnabled && args.payoutsEnabled) {
            status = "ACTIVE";
        } else if (args.detailsSubmitted) {
            status = "RESTRICTED";
        }

        // Update the account
        await ctx.db.patch(stripeAccount._id, {
            chargesEnabled: args.chargesEnabled,
            payoutsEnabled: args.payoutsEnabled,
            detailsSubmitted: args.detailsSubmitted,
            status,
            updatedAt: Date.now(),
            ...(status === "ACTIVE" && !stripeAccount.onboardingCompletedAt
                ? { onboardingCompletedAt: Date.now() }
                : {}),
        });

        console.log(
            `[Webhook] Updated Stripe account ${args.stripeAccountId}: status=${status}`,
        );
    },
});

/**
 * Handle account.application.deauthorized event
 * Creative disconnected their Stripe account
 */
export const handleAccountDeauthorized = internalMutation({
    args: {
        stripeAccountId: v.string(),
    },
    handler: async (ctx, args) => {
        const stripeAccount = await ctx.db
            .query("stripeAccounts")
            .withIndex("by_stripeAccountId", q =>
                q.eq("stripeAccountId", args.stripeAccountId),
            )
            .unique();

        if (!stripeAccount) {
            console.log(
                `[Webhook] Stripe account not found for deauth: ${args.stripeAccountId}`,
            );
            return;
        }

        await ctx.db.patch(stripeAccount._id, {
            status: "DISABLED",
            chargesEnabled: false,
            payoutsEnabled: false,
            updatedAt: Date.now(),
        });

        console.log(
            `[Webhook] Deauthorized Stripe account: ${args.stripeAccountId}`,
        );
    },
});

// ==========================================
// PAYMENT EVENTS
// ==========================================

/**
 * Handle payment_intent.succeeded event
 * Mark transaction as successful, update booking
 */
export const handlePaymentSucceeded = internalMutation({
    args: {
        stripePaymentIntentId: v.string(),
        stripeChargeId: v.optional(v.string()), // Added to fix Gap 1
        amount: v.number(),
        currency: v.string(),
        metadata: v.any(),
    },
    handler: async (ctx, args) => {
        // Find the transaction
        const transaction = await ctx.db
            .query("transactions")
            .withIndex("by_stripePaymentIntentId", q =>
                q.eq("stripePaymentIntentId", args.stripePaymentIntentId),
            )
            .unique();

        if (!transaction) {
            console.log(
                `[Webhook] Transaction not found for PI: ${args.stripePaymentIntentId}`,
            );
            return {
                ok: false,
            };
        }

        if (transaction.status === "SUCCEEDED") {
            return {
                ok: true,
                alreadyProcessed: true,
                transactionId: transaction._id,
            };
        } // idempotent

        // Update transaction status
        await ctx.db.patch(transaction._id, {
            status: "SUCCEEDED",
            completedAt: Date.now(),
            stripeChargeId: args.stripeChargeId,
            // stripeTransferId patched later by transfer.created
        });

        // Update booking status
        const booking = await ctx.db.get(transaction.bookingId);
        if (!booking) {
            console.log(
                `[Webhook] Booking not found for transaction: ${transaction._id}`,
            );
            return { ok: false };
        }

        // Wondar's fee stays in the platform balance, so record it here
        await recordPlatformProfits(ctx, transaction, booking);

        if (booking.status === "CANCELLED") {
            // Paid just as the booking was cancelled: give it back
            await queueCancellationRefund(
                ctx,
                booking,
                booking.cancel?.by === booking.creativeId
                    ? "CREATIVE"
                    : "CLIENT",
                booking.cancel?.date,
            );
        } else {
            // Take anything the creative owes out of this payment
            await ctx.scheduler.runAfter(
                0,
                internal.lib.stripe.refundActions.collectDebtsFromPayment,
                {
                    creativeId: booking.creativeId,
                    stripePaymentIntentId: args.stripePaymentIntentId,
                },
            );
        }

        const taxLine = await taxMessageLine(ctx, transaction);

        if (transaction.phase === "UPFRONT") {
            await ctx.db.patch(booking._id, {
                paymentPhase: "UPFRONT_PAID",
                status:
                    booking.status === "CONFIRMED" ? "PAID" : booking.status,
                updatedAt: Date.now(),
            });

            await sendNotification(ctx, {
                userId: booking.clientId,
                title: "Booking Fee Received",
                body: `Your slot is locked in. Please pay the remaining ${formatCents(booking.remainingDueAmount)} before your appointment so the creative can start.`,
                type: "BOOKING",
                meta: {
                    screen: "booking_detail",
                    id: booking._id,
                    action: "PAY_FINAL",
                },
            });

            await sendNotification(ctx, {
                userId: booking.creativeId,
                title: "Booking Fee Received",
                body: "The client paid the booking fee. You can start once they've paid the remaining balance.",
                type: "BOOKING",
                meta: { screen: "booking_detail", id: booking._id },
            });

            await ctx.scheduler.runAfter(
                0,
                internal.lib.appActions.notifications.sendTelegramNotification,
                {
                    text: `✅ Upfront payment received\nBooking: ${booking._id}\nAmount: $${args.amount / 100}${taxLine}`,
                    category: "PAYMENTS",
                },
            );
        } else if (transaction.phase === "FINAL") {
            await ctx.db.patch(booking._id, {
                paymentPhase: "FULLY_SETTLED",
                updatedAt: Date.now(),
            });

            await sendNotification(ctx, {
                userId: booking.clientId,
                title: "Fully Paid ✅",
                body: "Your final payment was received. You're all set for your appointment.",
                type: "BOOKING",
                meta: { screen: "booking_detail", id: booking._id },
            });

            await sendNotification(ctx, {
                userId: booking.creativeId,
                title: "Client Paid in Full ✅",
                body: "The client has paid in full. You can start the service at the scheduled time.",
                type: "BOOKING",
                meta: { screen: "booking_detail", id: booking._id },
            });

            await ctx.scheduler.runAfter(
                0,
                internal.lib.appActions.notifications.sendTelegramNotification,
                {
                    text: `✅ Final payment received\nBooking: ${booking._id}\nAmount: $${args.amount / 100}${taxLine}`,
                    category: "PAYMENTS",
                },
            );
        }

        return { ok: true, transactionId: transaction._id };
    },
});

/**
 * Handle payment_intent.payment_failed event
 */
export const handlePaymentFailed = internalMutation({
    args: {
        stripePaymentIntentId: v.string(),
        errorMessage: v.string(),
    },
    handler: async (ctx, args) => {
        const transaction = await ctx.db
            .query("transactions")
            .withIndex("by_stripePaymentIntentId", q =>
                q.eq("stripePaymentIntentId", args.stripePaymentIntentId),
            )
            .unique();

        if (!transaction) {
            console.log(
                `[Webhook] Transaction not found for failed PI: ${args.stripePaymentIntentId}`,
            );
            return {
                ok: false,
            };
        }

        if (transaction.status === "FAILED") {
            return { ok: true, alreadyProcessed: true };
        }

        await ctx.db.patch(transaction._id, {
            status: "FAILED",
        });

        const booking = await ctx.db.get(transaction.bookingId);
        if (!booking) return { ok: false };

        // ✅ Fix Gap 5: notify client + keep booking phase so they can retry
        await sendNotification(ctx, {
            userId: booking.clientId,
            title: "Payment Failed",
            body: `Your payment could not be processed. Please try again.`,
            type: "BOOKING",
            meta: {
                screen: "booking_detail",
                id: booking._id,
                action:
                    transaction.phase === "UPFRONT"
                        ? "PAY_UPFRONT"
                        : "PAY_FINAL",
            },
        });

        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: `❌ Payment failed\nBooking: ${booking._id}\nReason: ${args.errorMessage}`,
                category: "PAYMENTS",
            },
        );

        return { ok: true };
    },
});

// ==========================================
// REFUND EVENTS
// ==========================================

/**
 * Handle charge.refunded event
 */
export const handleChargeRefunded = internalMutation({
    args: {
        stripeChargeId: v.string(),
        amountRefunded: v.number(),
        paymentIntentId: v.union(v.string(), v.null()),
    },
    handler: async (ctx, args) => {
        const paymentIntentId = args.paymentIntentId;
        if (!paymentIntentId) {
            console.log(
                `[Webhook] No payment intent for refunded charge: ${args.stripeChargeId}`,
            );
            return { ok: false };
        }

        const transaction = await ctx.db
            .query("transactions")
            .withIndex("by_stripePaymentIntentId", q =>
                q.eq("stripePaymentIntentId", paymentIntentId),
            )
            .unique();

        if (!transaction) {
            console.log(
                `[Webhook] Transaction not found for refund: ${paymentIntentId}`,
            );
            return { ok: false };
        }

        // Determine if fully or partially refunded
        const isFullRefund = args.amountRefunded >= transaction.totalCharged;

        await ctx.db.patch(transaction._id, {
            status: isFullRefund ? "REFUNDED" : "PARTIALLY_REFUNDED",
            refundedAmount: args.amountRefunded,
            refundedAt: Date.now(),
        });

        // A full refund returns Wondar's fee too. Partial refunds are left
        // as recognised until the refund policy says how the fee is split.
        if (isFullRefund) {
            await reversePlatformProfits(
                ctx,
                transaction._id,
                `Charge ${args.stripeChargeId} fully refunded`,
            );
        }

        // Update booking status
        const booking = await ctx.db.get(transaction.bookingId);
        if (booking && isFullRefund) {
            await ctx.db.patch(booking._id, {
                status: "REFUNDED",
                updatedAt: Date.now(),
            });

            await sendNotification(ctx, {
                userId: booking.clientId,
                title: "Refund Processed",
                body: `Your refund of ${(args.amountRefunded / 100).toFixed(2)} has been processed.`,
                type: "BOOKING",
                meta: { screen: "booking_detail", id: booking._id },
            });

            await ctx.scheduler.runAfter(
                0,
                internal.lib.appActions.notifications.sendTelegramNotification,
                {
                    text: `💸 Refund processed\nBooking: ${booking._id}\nAmount: $${args.amountRefunded / 100}`,
                    category: "PAYMENTS",
                },
            );
        }

        // Update payment record
        const payment = await ctx.db
            .query("payments")
            .withIndex("by_booking", q =>
                q.eq("bookingId", transaction.bookingId),
            )
            .unique();

        if (payment) {
            await ctx.db.patch(payment._id, {
                status: "REFUNDED",
            });
        }

        console.log(
            `[Webhook] Charge refunded: ${args.stripeChargeId} - $${args.amountRefunded / 100}`,
        );

        return { ok: true };
    },
});

// When the money actually reached the bank: Stripe's arrival date, or now if
// that date is somehow in the future
function paidAtFromArrival(arrivalDate: number): number {
    return Math.min(arrivalDate * 1000, Date.now());
}

// ==========================================
// PAYOUT EVENTS
// ==========================================

/**
 * Handle payout.paid event
 */
export const handlePayoutPaid = internalMutation({
    args: {
        stripePayoutId: v.string(),
        amount: v.number(),
        arrivalDate: v.number(),
    },
    handler: async (ctx, args) => {
        const payout = await ctx.db
            .query("payouts")
            .withIndex("by_stripePayoutId", q =>
                q.eq("stripePayoutId", args.stripePayoutId),
            )
            .unique();

        if (!payout) {
            // This might be a payout we didn't create (automatic Stripe payout)
            // We could create a record here if needed
            console.log(
                `[Webhook] Payout not found (may be automatic): ${args.stripePayoutId}`,
            );
            return;
        }

        await ctx.db.patch(payout._id, {
            status: "PAID",
            paidAt: paidAtFromArrival(args.arrivalDate),
            updatedAt: Date.now(),
        });

        console.log(
            `[Webhook] Payout paid: ${args.stripePayoutId} - $${args.amount / 100}`,
        );
    },
});

/**
 * Handle payout.failed event
 */
export const handlePayoutFailed = internalMutation({
    args: {
        stripePayoutId: v.string(),
        failureCode: v.union(v.string(), v.null()),
        failureMessage: v.union(v.string(), v.null()),
    },
    handler: async (ctx, args) => {
        const payout = await ctx.db
            .query("payouts")
            .withIndex("by_stripePayoutId", q =>
                q.eq("stripePayoutId", args.stripePayoutId),
            )
            .unique();

        if (!payout) {
            console.log(
                `[Webhook] Payout not found for failure: ${args.stripePayoutId}`,
            );
            return;
        }

        await ctx.db.patch(payout._id, {
            status: "FAILED",
            failureCode: args.failureCode ?? undefined,
            failureMessage: args.failureMessage ?? undefined,
            updatedAt: Date.now(),
        });

        // ← Notify creative their payout failed
        await sendNotification(ctx, {
            userId: payout.creativeId,
            title: "Payout Failed ⚠️",
            body:
                args.failureMessage ??
                "Your payout could not be processed. Please check your bank details.",
            type: "PAYMENT",
            meta: { screen: "earnings_payouts" },
        });

        // ← Telegram too — payout failures need admin visibility
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `⚠️ PAYOUT FAILED`,
                    `Payout ID: ${args.stripePayoutId}`,
                    `Creative: ${payout.creativeId}`,
                    `Amount:   $${(payout.amount / 100).toFixed(2)}`,
                    `Code:     ${args.failureCode ?? "unknown"}`,
                    `Reason:   ${args.failureMessage ?? "unknown"}`,
                ].join("\n"),
                category: "PAYMENTS",
            },
        );

        console.log(
            `[Webhook] Payout failed: ${args.stripePayoutId} - ${args.failureCode}`,
        );
    },
});

/**
 * Handle payout.canceled event
 * The funds return to the creative's Stripe balance, so the payout is closed
 * out rather than left PENDING or IN_TRANSIT.
 */
export const handlePayoutCanceled = internalMutation({
    args: { stripePayoutId: v.string() },
    handler: async (ctx, { stripePayoutId }) => {
        const payout = await ctx.db
            .query("payouts")
            .withIndex("by_stripePayoutId", q =>
                q.eq("stripePayoutId", stripePayoutId),
            )
            .unique();

        if (!payout) {
            console.log(
                `[Webhook] Payout not found for cancel: ${stripePayoutId}`,
            );
            return;
        }

        if (payout.status === "CANCELED") return; // idempotent

        await ctx.db.patch(payout._id, {
            status: "CANCELED",
            updatedAt: Date.now(),
        });

        await sendNotification(ctx, {
            userId: payout.creativeId,
            title: "Payout Canceled",
            body: "Your payout was canceled and the funds are back in your available balance.",
            type: "PAYMENT",
            meta: { screen: "earnings_payouts" },
        });

        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `🚫 PAYOUT CANCELED`,
                    `Payout ID: ${stripePayoutId}`,
                    `Creative: ${payout.creativeId}`,
                    `Amount:   $${(payout.amount / 100).toFixed(2)}`,
                ].join("\n"),
                category: "PAYMENTS",
            },
        );
    },
});

/**
 * Handle payout.created event (for automatic payouts)
 * Creates a record for payouts initiated by Stripe automatically
 */
export const handlePayoutCreated = internalMutation({
    args: {
        stripePayoutId: v.string(),
        stripeAccountId: v.string(),
        amount: v.number(),
        currency: v.string(),
        arrivalDate: v.number(),
        status: v.string(),
        method: v.optional(v.string()), // Stripe: "standard" | "instant"
        automatic: v.optional(v.boolean()), // true when Stripe's schedule made it
    },
    handler: async (ctx, args) => {
        // Check if we already have this payout
        const existingPayout = await ctx.db
            .query("payouts")
            .withIndex("by_stripePayoutId", q =>
                q.eq("stripePayoutId", args.stripePayoutId),
            )
            .unique();

        if (existingPayout) {
            console.log(
                `[Webhook] Payout already exists: ${args.stripePayoutId}`,
            );
            return;
        }

        // Find the creative by their Stripe account ID
        const stripeAccount = await ctx.db
            .query("stripeAccounts")
            .withIndex("by_stripeAccountId", q =>
                q.eq("stripeAccountId", args.stripeAccountId),
            )
            .unique();

        if (!stripeAccount) {
            console.log(
                `[Webhook] Stripe account not found for payout: ${args.stripeAccountId}`,
            );
            return;
        }

        // Map Stripe status to our status
        const statusMap: Record<
            string,
            "PENDING" | "IN_TRANSIT" | "PAID" | "FAILED" | "CANCELED"
        > = {
            pending: "PENDING",
            in_transit: "IN_TRANSIT",
            paid: "PAID",
            failed: "FAILED",
            canceled: "CANCELED",
        };

        const status = statusMap[args.status] || "PENDING";

        // Create the payout record
        await ctx.db.insert("payouts", {
            creativeId: stripeAccount.userId,
            stripeAccountId: args.stripeAccountId,
            stripePayoutId: args.stripePayoutId,
            amount: args.amount,
            currency: args.currency.toUpperCase(),
            status,
            arrivalDate: args.arrivalDate,
            // The app can win the race against this webhook, so read the real
            // method instead of assuming MANUAL
            type: args.method === "instant" ? "INSTANT" : "MANUAL",
            updatedAt: Date.now(),
        });

        // All withdrawals are meant to be started from the app, so a payout
        // made by Stripe's own schedule needs a human to look at it
        if (args.automatic) {
            await ctx.scheduler.runAfter(
                0,
                internal.lib.appActions.notifications.sendTelegramNotification,
                {
                    text: `⚠️ UNEXPECTED AUTOMATIC PAYOUT\nCreative: ${stripeAccount.userId}\nPayout ID: ${args.stripePayoutId}\nAmount: $${args.amount / 100}\nAutomatic payouts should be off for creatives.`,
                    category: "PAYMENTS",
                },
            );
        }

        console.log(
            `[Webhook] Created payout record: ${args.stripePayoutId} - $${args.amount / 100}`,
        );
    },
});

type PayoutStatus = "PENDING" | "IN_TRANSIT" | "PAID" | "FAILED" | "CANCELED";

const PAYOUT_STATUS_MAP: Record<string, PayoutStatus> = {
    pending: "PENDING",
    in_transit: "IN_TRANSIT",
    paid: "PAID",
    failed: "FAILED",
    canceled: "CANCELED",
};

const PAYOUT_STATUS_RANK: Record<PayoutStatus, number> = {
    PENDING: 0,
    IN_TRANSIT: 1,
    PAID: 2,
    FAILED: 2,
    CANCELED: 2,
};

/**
 * Bring our payout record in line with what Stripe says. Used by
 * payout.updated, as a fallback when a payout event arrives for a record we
 * never saved, and by the scheduled reconcile.
 *
 * Events can arrive out of order, so a status only moves forward. A payout
 * that was marked paid can still fail later (the bank returns it), so FAILED
 * is always allowed.
 */
export const syncPayout = internalMutation({
    args: {
        stripePayoutId: v.string(),
        stripeAccountId: v.string(),
        amount: v.number(),
        currency: v.string(),
        arrivalDate: v.number(),
        status: v.string(),
        method: v.optional(v.string()),
        failureCode: v.optional(v.union(v.string(), v.null())),
        failureMessage: v.optional(v.union(v.string(), v.null())),
    },
    handler: async (ctx, args) => {
        const status = PAYOUT_STATUS_MAP[args.status];
        if (!status) {
            console.log(
                `[Webhook] Unknown payout status "${args.status}" for ${args.stripePayoutId}`,
            );
            return { changed: false };
        }

        const now = Date.now();
        const existing = await ctx.db
            .query("payouts")
            .withIndex("by_stripePayoutId", q =>
                q.eq("stripePayoutId", args.stripePayoutId),
            )
            .unique();

        if (!existing) {
            const stripeAccount = await ctx.db
                .query("stripeAccounts")
                .withIndex("by_stripeAccountId", q =>
                    q.eq("stripeAccountId", args.stripeAccountId),
                )
                .unique();

            if (!stripeAccount) {
                console.log(
                    `[Webhook] Stripe account not found for payout: ${args.stripeAccountId}`,
                );
                return { changed: false };
            }

            await ctx.db.insert("payouts", {
                creativeId: stripeAccount.userId,
                stripeAccountId: args.stripeAccountId,
                stripePayoutId: args.stripePayoutId,
                amount: args.amount,
                currency: args.currency.toUpperCase(),
                status,
                arrivalDate: args.arrivalDate,
                type: args.method === "instant" ? "INSTANT" : "MANUAL",
                ...(status === "PAID"
                    ? { paidAt: paidAtFromArrival(args.arrivalDate) }
                    : {}),
                failureCode: args.failureCode ?? undefined,
                failureMessage: args.failureMessage ?? undefined,
                updatedAt: now,
            });
            return { changed: true };
        }

        const moves =
            status === "FAILED"
                ? existing.status !== "FAILED"
                : PAYOUT_STATUS_RANK[status] >
                  PAYOUT_STATUS_RANK[existing.status];

        if (!moves) {
            // Same or older status: only keep the arrival date current
            if (existing.arrivalDate !== args.arrivalDate) {
                await ctx.db.patch(existing._id, {
                    arrivalDate: args.arrivalDate,
                    updatedAt: now,
                });
            }
            return { changed: false };
        }

        await ctx.db.patch(existing._id, {
            status,
            arrivalDate: args.arrivalDate,
            ...(status === "PAID" && !existing.paidAt
                ? { paidAt: paidAtFromArrival(args.arrivalDate) }
                : {}),
            ...(status === "FAILED"
                ? {
                      failureCode: args.failureCode ?? undefined,
                      failureMessage: args.failureMessage ?? undefined,
                  }
                : {}),
            updatedAt: now,
        });
        return { changed: true };
    },
});

// ==========================================
// TRANSFER EVENTS
// ==========================================

/**
 * Handle transfer.created event
 * When funds are transferred to a connected account
 */
export const handleTransferCreated = internalMutation({
    args: {
        stripeTransferId: v.string(),
        sourceChargeId: v.union(v.string(), v.null()),
        destinationAccountId: v.string(),
        amount: v.number(),
        currency: v.string(),
    },
    handler: async (ctx, args) => {
        const sourceChargeId = args.sourceChargeId;

        if (!sourceChargeId) {
            console.log(
                `[Webhook] Transfer ${args.stripeTransferId} has no source charge — skipping transaction link`,
            );
            return;
        }
        const transaction = await ctx.db
            .query("transactions")
            .withIndex("by_stripeChargeId", q =>
                q.eq("stripeChargeId", sourceChargeId),
            )
            .unique();

        if (!transaction) {
            console.log(
                `[Webhook] No transaction found for charge: ${args.sourceChargeId}`,
            );
            return;
        }
        await ctx.db.patch(transaction._id, {
            stripeTransferId: args.stripeTransferId,
        });

        console.log(
            `[Webhook] Linked transfer ${args.stripeTransferId} → transaction ${transaction._id}`,
        );
    },
});

export const handleTransferReversed = internalMutation({
    args: {
        stripeTransferId: v.string(),
        amountReversed: v.number(),
        // Money taken back to cover an earlier debt
        forDebt: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const transaction = await ctx.db
            .query("transactions")
            .filter(q =>
                q.eq(q.field("stripeTransferId"), args.stripeTransferId),
            )
            .first();

        if (!transaction) {
            console.log(
                `[Webhook] No transaction found for reversed transfer: ${args.stripeTransferId}`,
            );
            return { ok: false };
        }

        // A refund already accounts for a reversal, and collecting a debt or
        // taking back part of a transfer leaves the payment itself standing.
        const keepStatus =
            transaction.status === "REFUNDED" ||
            transaction.status === "PARTIALLY_REFUNDED" ||
            args.forDebt ||
            args.amountReversed < transaction.creativeEarnings;
        if (!keepStatus) {
            await ctx.db.patch(transaction._id, {
                status: "TRANSFER_REVERSED",
            });
        }

        const booking = await ctx.db.get(transaction.bookingId);
        if (booking) {
            await ctx.scheduler.runAfter(
                0,
                internal.lib.appActions.notifications.sendTelegramNotification,
                {
                    text: `${args.forDebt ? "💳 Debt collected" : "⚠️ Transfer reversed"}\nBooking: ${booking._id}\nAmount reversed: $${args.amountReversed / 100}`,
                    category: "PAYMENTS",
                },
            );
        }

        console.log(
            `[Webhook] Transfer reversed: ${args.stripeTransferId} - $${args.amountReversed / 100}`,
        );
        return { ok: true };
    },
});

export const updateAccountBalance = internalMutation({
    args: {
        stripeAccountId: v.string(),
        balance: v.number(),
        pendingBalance: v.optional(v.number()),
    },
    handler: async (ctx, args) => {
        const account = await ctx.db
            .query("stripeAccounts")
            .withIndex("by_stripeAccountId", q =>
                q.eq("stripeAccountId", args.stripeAccountId),
            )
            .unique();

        if (!account) {
            console.log(
                `[Webhook] Account not found for balance update: ${args.stripeAccountId}`,
            );
            return;
        }

        await ctx.db.patch(account._id, {
            balance: args.balance,
            pendingBalance: args.pendingBalance,
            updatedAt: Date.now(),
        });

        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: `💰 Account balance updated\nCreative: ${account.userId}\nBalance: $${args.balance / 100}\nPending: $${(args.pendingBalance ?? 0) / 100}`,
                category: "PAYMENTS",
            },
        );

        console.log(
            `[Webhook] Updated account balance for ${args.stripeAccountId}: $${args.balance / 100}`,
        );
    },
});
