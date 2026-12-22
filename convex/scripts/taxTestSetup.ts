import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";

const TEST_SERVICE_NAME = "Tax test shoot";
const SERVICE_FEE = 10000; // $100.00
const BOOKING_FEE = 3000; // 30%, inside the allowed band

/** A public address in Atlanta, Georgia, used only for testing. */
const ATLANTA = {
    address: "55 Trinity Ave SW, Atlanta, GA 30303",
    city: "Atlanta",
    state: "GA",
    zipCode: "30303",
    lat: 33.749,
    lng: -84.388,
};

const OPEN_DAYS = [0, 1, 2, 3, 4, 5, 6].map(day => ({
    day,
    start: 9 * 60,
    end: 17 * 60,
    selected: true,
}));

/**
 * DEV ONLY. Gets one existing creative ready for a tax test:
 *  1. moves their work address to Atlanta, Georgia,
 *  2. gives a category a taxed tax code (Stripe taxes photo downloads in Georgia),
 *  3. adds an active $100 "Tax test shoot" service in that category.
 *
 * Then any dev client books that service in the app. The service happens at
 * the creative's place, so tax is worked out on the Atlanta address.
 *
 * The creative must already have a Stripe test account that can take payments.
 * The result shows their old address so you can put it back.
 *
 *   { "creativeEmail": "name@example.com" }                    (dry run)
 *   { "creativeEmail": "name@example.com", "dryRun": false }
 */
export const run = internalMutation({
    args: {
        creativeEmail: v.string(),
        categoryName: v.optional(v.string()),
        taxCode: v.optional(v.string()),
        dryRun: v.optional(v.boolean()),
    },
    handler: async (
        ctx,
        { creativeEmail, categoryName = "Photography", taxCode, dryRun = true },
    ) => {
        const email = creativeEmail.trim().toLowerCase();
        const profile: Doc<"profiles"> | null = await ctx.db
            .query("profiles")
            .withIndex("by_email", q => q.eq("email", email))
            .first();
        if (!profile) return { error: `No account with the email ${email}` };

        const creative = await ctx.db
            .query("creativeProfiles")
            .withIndex("by_userId", q => q.eq("userId", profile.userId))
            .first();
        if (!creative) return { error: "This account has no creative profile" };

        const stripeAccount = await ctx.db
            .query("stripeAccounts")
            .withIndex("by_userId", q => q.eq("userId", profile.userId))
            .first();

        const categories = await ctx.db.query("serviceCategories").collect();
        const category = categories.find(
            c => c.name.trim().toLowerCase() === categoryName.trim().toLowerCase(),
        );
        if (!category) {
            return {
                error: `No category named ${categoryName}`,
                categories: categories.map(c => c.name),
            };
        }

        const code = taxCode ?? "txcd_10501000"; // downloaded photographs
        const existing = await ctx.db
            .query("services")
            .withIndex("by_userId", q => q.eq("userId", profile.userId))
            .collect();
        const service = existing.find(
            s => s.name === TEST_SERVICE_NAME && !s.deleteStatus,
        );

        if (!dryRun) {
            await ctx.db.patch(creative._id, { workAddress: ATLANTA });
            await ctx.db.patch(category._id, {
                taxCode: code,
                taxDelivery: "DIGITAL",
                taxNeedsReview: true,
            });
            if (service) {
                await ctx.db.patch(service._id, {
                    categoryId: category._id,
                    status: "ACTIVE",
                });
            } else {
                await ctx.db.insert("services", {
                    userId: profile.userId,
                    name: TEST_SERVICE_NAME,
                    description:
                        "Test service for checking sales tax in development.",
                    categoryId: category._id,
                    paymentSystem: "FLAT",
                    serviceFee: SERVICE_FEE,
                    bookingFee: BOOKING_FEE,
                    banners: [],
                    tags: [],
                    availability: OPEN_DAYS,
                    duration: 60,
                    bufferTime: 0,
                    status: "ACTIVE",
                    deleteStatus: false,
                    travelOption: "NO_TRAVEL",
                    stats: {
                        timesOrdered: 0,
                        timesCompleted: 0,
                        timesCancelled: 0,
                        timesRescheduled: 0,
                    },
                });
            }
        }

        return {
            dryRun,
            creative: `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim(),
            // Warn here: the payment fails without this
            stripeAccountReady: Boolean(
                stripeAccount?.stripeAccountId && stripeAccount.chargesEnabled,
            ),
            previousWorkAddress: creative.workAddress,
            category: category.name,
            taxCode: code,
            serviceAlreadyExists: Boolean(service),
        };
    },
});
