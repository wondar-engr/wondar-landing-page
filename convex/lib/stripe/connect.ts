"use node";

import { ConvexError, v } from "convex/values";
import { action } from "../../_generated/server";
import { internal } from "../../_generated/api";
import { getStripe } from "./index";
import { StripeError } from "../../utils/helpers/types";
import { getAuthUserId } from "@convex/auth";
import { extractBalance } from "@convex/utils/helpers/stripe";
import { instantPayoutFee } from "@convex/utils/payoutFee";

const REFRESH_URL = `${process.env.APP_URL}/stripe/connect/refresh`;
const SUCCESS_URL = `${process.env.APP_URL}/stripe/connect/success`;

// ==========================================
// CREATE CONNECT ACCOUNT
// ==========================================

export const createConnectAccount = action({
    args: {
        userId: v.string(),
        email: v.string(),
        country: v.optional(v.string()),
        businessType: v.optional(
            v.union(v.literal("individual"), v.literal("company")),
        ),
    },
    handler: async (
        ctx,
        args,
    ): Promise<{ accountId: string; onboardingUrl: string }> => {
        const stripe = getStripe();

        // Check if user already has an account in our database
        const existingAccount = await ctx.runQuery(
            internal.lib.stripe.connectQueries.getStripeAccountByUserId,
            { userId: args.userId },
        );

        if (existingAccount?.stripeAccountId) {
            console.log(
                `[Connect] Found existing account: ${existingAccount.stripeAccountId}`,
            );

            // Verify the account still exists in Stripe
            try {
                // Account exists - generate new onboarding link
                const accountLink = await stripe.accountLinks.create({
                    account: existingAccount.stripeAccountId,
                    refresh_url: REFRESH_URL,
                    return_url: SUCCESS_URL,
                    type: "account_onboarding",
                });

                return {
                    accountId: existingAccount.stripeAccountId,
                    onboardingUrl: accountLink.url,
                };
            } catch (e) {
                const err = e as StripeError;
                // Account was deleted in Stripe, remove from our database
                if (
                    err &&
                    (err.code === "account_invalid" || err.statusCode === 404)
                ) {
                    console.log(
                        `[Connect] Account deleted in Stripe, removing from DB`,
                    );
                    await ctx.runMutation(
                        internal.lib.stripe.connectMutations
                            .deleteStripeAccount,
                        { id: existingAccount._id },
                    );
                } else {
                    throw err;
                }
            }
        }

        // Create new Express account
        console.log(`[Connect] Creating new account for user: ${args.userId}`);

        const account = await stripe.accounts.create({
            type: "express",
            country: args.country || "US",
            email: args.email,
            business_type: args.businessType || "individual",
            capabilities: {
                card_payments: { requested: true },
                transfers: { requested: true },
            },
            metadata: {
                wondarUserId: args.userId,
            },
            settings: {
                payouts: {
                    schedule: {
                        interval: "manual",
                    },
                },
            },
        });

        // Create onboarding link
        const accountLink = await stripe.accountLinks.create({
            account: account.id,
            refresh_url: REFRESH_URL,
            return_url: SUCCESS_URL,
            type: "account_onboarding",
        });

        // Save to database
        await ctx.runMutation(
            internal.lib.stripe.connectMutations.saveStripeAccount,
            {
                userId: args.userId,
                stripeAccountId: account.id,
                accountType: "express",
                country: args.country || "US",
                defaultCurrency: "usd",
            },
        );

        return {
            accountId: account.id,
            onboardingUrl: accountLink.url,
        };
    },
});

// ==========================================
// CREATE ONBOARDING LINK (for existing accounts)
// ==========================================

export const createOnboardingLink = action({
    args: {
        userId: v.string(),
    },
    handler: async (ctx, args): Promise<{ url: string } | null> => {
        const stripe = getStripe();

        const account = await ctx.runQuery(
            internal.lib.stripe.connectQueries.getStripeAccountByUserId,
            { userId: args.userId },
        );

        if (!account?.stripeAccountId) {
            return null;
        }

        const accountLink = await stripe.accountLinks.create({
            account: account.stripeAccountId,
            refresh_url: REFRESH_URL,
            return_url: SUCCESS_URL,
            type: "account_onboarding",
        });

        return { url: accountLink.url };
    },
});

// ==========================================
// CREATE DASHBOARD LINK (for managing account)
// ==========================================

export const createDashboardLink = action({
    args: {
        userId: v.optional(v.string()),
    },
    handler: async (ctx): Promise<{ url: string } | null> => {
        // Always the signed-in user's own account. The `userId` arg is kept
        // so existing callers don't break, but it is ignored.
        const userId = await getAuthUserId(ctx);
        if (!userId) return null;

        const stripe = getStripe();

        const account = await ctx.runQuery(
            internal.lib.stripe.connectQueries.getStripeAccountByUserId,
            { userId },
        );

        if (!account?.stripeAccountId) {
            return null;
        }

        const loginLink = await stripe.accounts.createLoginLink(
            account.stripeAccountId,
        );

        return { url: loginLink.url };
    },
});

// ==========================================
// GET ACCOUNT STATUS
// ==========================================

// Define the shape of your return data
interface AccountStatusResponse {
    hasAccount: boolean;
    status: string | null;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    detailsSubmitted: boolean;
    requirements: {
        currentlyDue: string[];
        eventuallyDue: string[];
        pastDue: string[];
        disabledReason: string | null;
    } | null;
}

export const getAccountStatus = action({
    args: {
        userId: v.string(),
    },
    handler: async (ctx, args): Promise<AccountStatusResponse> => {
        const stripe = getStripe();

        const account = await ctx.runQuery(
            internal.lib.stripe.connectQueries.getStripeAccountByUserId,
            { userId: args.userId },
        );

        if (!account?.stripeAccountId) {
            return {
                hasAccount: false,
                status: null,
                chargesEnabled: false,
                payoutsEnabled: false,
                detailsSubmitted: false,
                requirements: null,
            };
        }

        // Fetch latest from Stripe
        const stripeAccount = await stripe.accounts.retrieve(
            account.stripeAccountId,
        );

        // Update our database with latest info
        await ctx.runMutation(
            internal.lib.stripe.connectMutations.updateStripeAccountStatus,
            {
                stripeAccountId: account.stripeAccountId,
                chargesEnabled: stripeAccount.charges_enabled,
                payoutsEnabled: stripeAccount.payouts_enabled,
                detailsSubmitted: stripeAccount.details_submitted ?? false,
                requirements: {
                    currentlyDue:
                        stripeAccount.requirements?.currently_due ?? [],
                    eventuallyDue:
                        stripeAccount.requirements?.eventually_due ?? [],
                    pastDue: stripeAccount.requirements?.past_due ?? [],
                    disabledReason:
                        stripeAccount.requirements?.disabled_reason ?? null,
                },
            },
        );

        return {
            hasAccount: true,
            status: account.status,
            chargesEnabled: stripeAccount.charges_enabled,
            payoutsEnabled: stripeAccount.payouts_enabled,
            detailsSubmitted: stripeAccount.details_submitted ?? false,
            requirements: {
                currentlyDue: stripeAccount.requirements?.currently_due ?? [],
                eventuallyDue: stripeAccount.requirements?.eventually_due ?? [],
                pastDue: stripeAccount.requirements?.past_due ?? [],
                disabledReason:
                    stripeAccount.requirements?.disabled_reason ?? null,
            },
        };
    },
});

// Bulk delete for testing
export const deleteAllRestrictedAccounts = action({
    args: {},
    handler: async (ctx): Promise<{ deleted: number }> => {
        const stripe = getStripe();

        // Get all restricted accounts from our database
        const accounts = await ctx.runQuery(
            internal.lib.stripe.connectQueries.getAllRestrictedAccounts,
            {},
        );

        let deleted = 0;

        for (const account of accounts) {
            try {
                // Delete from Stripe
                await stripe.accounts.del(account.stripeAccountId);
                console.log(`[Connect] Deleted: ${account.stripeAccountId}`);
            } catch (err) {
                console.log(
                    `[Connect] Could not delete ${account.stripeAccountId}: ${err instanceof Error ? err.message : String(err)}`,
                );
            }

            // Delete from database
            await ctx.runMutation(
                internal.lib.stripe.connectMutations.deleteStripeAccount,
                {
                    id: account._id,
                },
            );

            deleted++;
        }

        return { deleted };
    },
});

// ==========================================
// DELETE ACCOUNT (for testing/cleanup)
// ==========================================

export const deleteConnectAccount = action({
    args: {
        userId: v.string(),
        deleteFromStripe: v.optional(v.boolean()),
    },
    handler: async (
        ctx,
        args,
    ): Promise<{ success: boolean; message: string }> => {
        const stripe = getStripe();

        const account = await ctx.runQuery(
            internal.lib.stripe.connectQueries.getStripeAccountByUserId,
            { userId: args.userId },
        );

        if (!account) {
            return { success: false, message: "No account found" };
        }

        // Delete from Stripe if requested
        if (args.deleteFromStripe) {
            try {
                await stripe.accounts.del(account.stripeAccountId);
                console.log(
                    `[Connect] Deleted Stripe account: ${account.stripeAccountId}`,
                );
            } catch (err) {
                console.log(
                    `[Connect] Failed to delete from Stripe: ${err instanceof Error ? err.message : String(err)}`,
                );
                // Continue to delete from our database anyway
            }
        }

        // Delete from our database
        await ctx.runMutation(
            internal.lib.stripe.connectMutations.deleteStripeAccount,
            {
                id: account._id,
            },
        );

        return { success: true, message: "Account deleted" };
    },
});

type PayoutCard = {
    id: string;
    brand: string;
    last4: string;
    funding: string;
    expMonth: number;
    expYear: number;
    instantEligible: boolean;
    isDefault: boolean;
};

// Cards on the creative's connected account, with whether Stripe can send an
// instant payout to each one (debit cards from supported banks only).
async function loadPayoutCards(stripeAccountId: string): Promise<PayoutCard[]> {
    const stripe = getStripe();
    const list = await stripe.accounts.listExternalAccounts(stripeAccountId, {
        object: "card",
        limit: 20,
    });

    return list.data.flatMap(item => {
        // The list can mix cards and bank accounts; only cards qualify
        if (item.object !== "card") return [];
        return [
            {
                id: item.id,
                brand: item.brand,
                last4: item.last4,
                funding: item.funding,
                expMonth: item.exp_month,
                expYear: item.exp_year,
                instantEligible:
                    item.available_payout_methods?.includes("instant") ??
                    false,
                isDefault: !!item.default_for_currency,
            },
        ];
    });
}

export const listPayoutCards = action({
    args: {},
    handler: async (
        ctx,
    ): Promise<{ cards: PayoutCard[]; hasEligibleCard: boolean }> => {
        const userId = await getAuthUserId(ctx);
        if (!userId) throw new Error("Unauthenticated");

        const stripeAccount = await ctx.runQuery(
            internal.lib.stripe.connectQueries.getStripeAccountByUserId,
            { userId },
        );
        if (!stripeAccount?.stripeAccountId) {
            return { cards: [], hasEligibleCard: false };
        }

        const cards = await loadPayoutCards(stripeAccount.stripeAccountId);
        return { cards, hasEligibleCard: cards.some(c => c.instantEligible) };
    },
});

export const requestPayout = action({
    args: {
        amount: v.number(),
        currency: v.string(),
        method: v.union(v.literal("standard"), v.literal("instant")),
    },
    handler: async (
        ctx,
        { amount, currency, method },
    ): Promise<{ success: boolean; payoutId: string }> => {
        const userId = await getAuthUserId(ctx);
        if (!userId) throw new Error("Unauthenticated");

        const stripeAccount = await ctx.runQuery(
            internal.lib.stripe.connectQueries.getStripeAccountByUserId,
            { userId },
        );

        if (!stripeAccount?.stripeAccountId) {
            throw new Error("No Stripe account connected");
        }
        if (!stripeAccount.payoutsEnabled) {
            throw new Error("Payouts are not enabled on your account yet");
        }
        if (amount <= 0) {
            throw new Error("Invalid payout amount");
        }

        const feeCharged = method === "instant" ? instantPayoutFee(amount) : 0;
        const payoutAmount =
            method === "instant" ? amount - feeCharged : amount;

        if (payoutAmount <= 0) {
            throw new Error(
                "Your balance is too low for an instant payout. Use a standard payout instead.",
            );
        }

        const stripe = getStripe();

        // Money owed from refunds can't be withdrawn
        const debts = await ctx.runQuery(
            internal.lib.internalMuts.cancellationRefunds.getOpenDebts,
            { creativeId: userId },
        );
        const owed = debts.reduce((total, d) => total + d.remaining, 0);
        if (owed > 0) {
            const balance = await stripe.balance.retrieve(
                {},
                { stripeAccount: stripeAccount.stripeAccountId },
            );
            const withdrawable = Math.max(
                0,
                extractBalance(balance).availableBalance - owed,
            );
            if (amount > withdrawable) {
                throw new ConvexError(
                    `You owe $${(owed / 100).toFixed(2)} from a refunded booking. You can withdraw up to $${(withdrawable / 100).toFixed(2)}.`,
                );
            }
        }

        // Instant payouts go to a debit card that Stripe says supports them.
        // Send to that card explicitly, so a bank account that happens to be
        // the default payout method can't make it fail.
        let destination: string | undefined;
        if (method === "instant") {
            const cards = await loadPayoutCards(stripeAccount.stripeAccountId);
            if (cards.length === 0) {
                throw new Error(
                    "Instant payout requires a debit card. Add one first.",
                );
            }
            const eligible =
                cards.find(c => c.instantEligible && c.isDefault) ??
                cards.find(c => c.instantEligible);
            if (!eligible) {
                throw new Error(
                    "None of your cards can receive instant payouts. Add a debit card from a supported bank, or use a standard payout.",
                );
            }
            destination = eligible.id;
        }

        const payout = await stripe.payouts.create(
            {
                amount: payoutAmount,
                currency,
                method,
                ...(destination && { destination }),
                metadata: {
                    userId,
                    platform: "wondar",
                    feeCharged: String(feeCharged),
                },
            },
            { stripeAccount: stripeAccount.stripeAccountId },
        );

        const wondarMarkup =
            feeCharged - Math.max(Math.round(amount * 0.015), 50);
        // 2% fee minus Stripe's 1.5% = Wondar's 0.5%

        if (wondarMarkup > 0) {
            await stripe.transfers.create(
                {
                    amount: wondarMarkup,
                    currency,
                    destination: process.env.WONDAR_PLATFORM_STRIPE_ACCOUNT_ID!,
                    description: `Instant payout fee markup – ${payout.id}`,
                },
                { stripeAccount: stripeAccount.stripeAccountId },
            );
        }

        // Save payout record to DB
        await ctx.runMutation(
            internal.lib.stripe.connectMutations.createPayoutRecord,
            {
                creativeId: userId,
                stripeAccountId: stripeAccount.stripeAccountId,
                stripePayoutId: payout.id,
                amount: payout.amount,
                currency: payout.currency.toUpperCase(),
                arrivalDate: payout.arrival_date,
                status: "PENDING",
                type: method === "instant" ? "INSTANT" : "MANUAL",
            },
        );

        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `💸 PAYOUT REQUESTED`,
                    ``,
                    `👤 Creative ID: ${userId}`,
                    `💰 Amount:      ${(payoutAmount / 100).toFixed(2)} ${currency.toUpperCase()}`,
                    `⚡ Method:      ${method === "instant" ? "Instant (30 min)" : "Standard (2 days)"}`,
                    ...(method === "instant"
                        ? [
                              `💵 Fee charged: ${(feeCharged / 100).toFixed(2)} ${currency.toUpperCase()}`,
                          ]
                        : []),
                    `🏦 Stripe Acct: ${stripeAccount.stripeAccountId}`,
                    `🆔 Payout ID:   ${payout.id}`,
                    `📅 Arrival:     ${new Date(payout.arrival_date * 1000).toDateString()}`,
                ].join("\n"),
                category: "PAYMENTS",
            },
        );

        return { success: true, payoutId: payout.id };
    },
});

export const syncMyBalance = action({
    args: {},
    handler: async (ctx): Promise<{ available: number; pending: number }> => {
        const userId = await getAuthUserId(ctx);
        if (!userId) throw new Error("Unauthenticated");

        const stripeAccount = await ctx.runQuery(
            internal.lib.stripe.connectQueries.getStripeAccountByUserId,
            { userId },
        );

        if (!stripeAccount?.stripeAccountId) {
            throw new Error("No Stripe account connected");
        }

        const stripe = getStripe();

        const balance = await stripe.balance.retrieve(
            {},
            {
                stripeAccount: stripeAccount.stripeAccountId,
            },
        );

        const { availableBalance, pendingBalance } = extractBalance(balance);

        await ctx.runMutation(
            internal.lib.stripe.connectMutations.updateAccountBalance,
            {
                stripeAccountId: stripeAccount.stripeAccountId,
                balance: availableBalance,
                pendingBalance: pendingBalance,
            },
        );

        return { available: availableBalance, pending: pendingBalance };
    },
});
