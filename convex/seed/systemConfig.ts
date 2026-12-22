import { Doc } from "../../convex/_generated/dataModel";
import { internalMutation } from "../_generated/server";

// Default system configuration values
const DEFAULT_CONFIG: Array<{
    key: string;
    value: unknown;
    description: string;
    category: Doc<"systemConfig">["category"];
    isEditable: boolean;
}> = [
    // ==========================================
    // PAYMENT FEES
    // ==========================================
    {
        key: "platform_fee_percent_total",
        value: 20,
        description: "Total platform fee percentage on service fee",
        category: "FEES" as const,
        isEditable: true,
    },
    {
        key: "platform_fee_percent_client",
        value: 5,
        description: "Platform fee percentage paid by client on service fee",
        category: "FEES" as const,
        isEditable: true,
    },
    {
        key: "platform_fee_percent_creative",
        value: 15,
        description: "Platform fee percentage paid by creative on service fee",
        category: "FEES" as const,
        isEditable: true,
    },
    {
        key: "booking_fee_percent_min",
        value: 20,
        description: "Minimum booking fee percent of service fee",
        category: "BOOKINGS" as const,
        isEditable: true,
    },
    {
        key: "booking_fee_percent_max",
        value: 50,
        description: "Maximum booking fee percent of service fee",
        category: "BOOKINGS" as const,
        isEditable: true,
    },
    {
        key: "min_service_fee",
        value: 500, // $5.00 in cents
        description: "Minimum service fee allowed (in cents)",
        category: "FEES" as const,
        isEditable: true,
    },
    {
        key: "max_service_fee",
        value: 1000000, // $10,000 in cents
        description: "Maximum service fee allowed (in cents)",
        category: "FEES" as const,
        isEditable: true,
    },

    // ==========================================
    // PAYOUT SETTINGS
    // ==========================================
    {
        key: "default_payout_schedule",
        value: {
            interval: "weekly",
            weeklyAnchor: "friday",
        },
        description: "Default payout schedule for new creative accounts",
        category: "PAYMENTS" as const,
        isEditable: true,
    },
    {
        key: "min_payout_amount",
        value: 100, // $1.00 in cents
        description: "Minimum amount required for manual payout (in cents)",
        category: "PAYMENTS" as const,
        isEditable: true,
    },
    {
        key: "payout_delay_days",
        value: 7,
        description: "Days to hold funds before payout eligibility",
        category: "PAYMENTS" as const,
        isEditable: true,
    },

    // ==========================================
    // BOOKING SETTINGS
    // ==========================================
    {
        key: "booking_fee_refundable",
        value: false,
        description: "Whether booking fee is refundable on cancellation",
        category: "BOOKINGS" as const,
        isEditable: true,
    },
    {
        key: "travel_wear_cents_per_mile",
        value: 25,
        description:
            "Wear and tear added to the travel fee for every mile driven, in cents",
        category: "BOOKINGS" as const,
        isEditable: true,
    },
    {
        key: "travel_miles_per_gallon",
        value: 25,
        description:
            "Miles a car is assumed to drive on one gallon, used for travel fees",
        category: "BOOKINGS" as const,
        isEditable: true,
    },
    {
        key: "gas_price_default_cents",
        value: 350,
        description:
            "Gas price in cents per gallon used for travel fees when the EIA price isn't available (for example, addresses outside the US)",
        category: "BOOKINGS" as const,
        isEditable: true,
    },
    // ==========================================
    // SALES TAX
    // ==========================================
    {
        key: "tax_collection_enabled",
        value: false,
        description:
            "Add sales tax to payments. Stripe only charges tax in states registered in the Stripe dashboard, so leave this off until a registration is added",
        category: "PAYMENTS" as const,
        isEditable: true,
    },
    {
        key: "tax_platform_fee_taxable",
        value: true,
        description:
            "Whether the platform fee the client pays is taxed (confirm with the tax specialist)",
        category: "PAYMENTS" as const,
        isEditable: true,
    },
    {
        key: "tax_travel_fee_taxable",
        value: true,
        description:
            "Whether the travel fee is taxed (confirm with the tax specialist)",
        category: "PAYMENTS" as const,
        isEditable: true,
    },
    {
        key: "tax_code_default",
        value: "txcd_20030000",
        description:
            "Stripe tax code for services whose category group has no tax code of its own",
        category: "PAYMENTS" as const,
        isEditable: true,
    },
    {
        key: "max_reschedules_per_booking",
        value: 1,
        description:
            "How many times one booking can be rescheduled (0 turns rescheduling off)",
        category: "BOOKINGS" as const,
        isEditable: true,
    },
    {
        key: "cancellation_policy",
        value: {
            tiers: [
                {
                    hoursBeforeAppointment: 48,
                    refundPercent: 100,
                    label: "Full refund",
                },
                {
                    hoursBeforeAppointment: 12,
                    refundPercent: 50,
                    label: "Half refund",
                },
                {
                    hoursBeforeAppointment: 0,
                    refundPercent: 0,
                    label: "No refund",
                },
            ],
        },
        description:
            "Tiered cancellation policy based on hours before appointment",
        category: "BOOKINGS" as const,
        isEditable: true,
    },

    // ==========================================
    // CURRENCY SETTINGS
    // ==========================================
    {
        key: "default_currency",
        value: "usd",
        description: "Default platform currency",
        category: "PAYMENTS" as const,
        isEditable: false, // Don't change after launch
    },
    {
        key: "supported_currencies",
        value: ["usd"], // Can expand later: ["usd", "gbp", "eur", "cad"]
        description: "List of supported currencies",
        category: "PAYMENTS" as const,
        isEditable: true,
    },

    // ==========================================
    // STRIPE SETTINGS
    // ==========================================
    {
        key: "stripe_connect_account_type",
        value: "express",
        description:
            "Type of Stripe Connect account for creatives (express/standard)",
        category: "PAYMENTS" as const,
        isEditable: false,
    },
    {
        key: "stripe_webhook_tolerance_seconds",
        value: 300,
        description: "Webhook signature tolerance in seconds",
        category: "PAYMENTS" as const,
        isEditable: false,
    },

    // ==========================================
    // GENERAL SETTINGS
    // ==========================================
    {
        key: "maintenance_mode",
        value: false,
        description: "Enable maintenance mode (disable bookings/payments)",
        category: "GENERAL" as const,
        isEditable: true,
    },
    {
        key: "maintenance_full",
        value: false,
        description:
            "Enable full app lockout — shows maintenance screen to all users",
        category: "GENERAL" as const,
        isEditable: true,
    },
    {
        key: "new_user_promo_enabled",
        value: false,
        description: "Enable promotional discount for new users",
        category: "GENERAL" as const,
        isEditable: true,
    },
    {
        key: "new_user_promo_percent",
        value: 10,
        description: "Discount percentage for new user promo",
        category: "GENERAL" as const,
        isEditable: true,
    },

    // ==========================================
    // WORKING HOURS
    // ==========================================
    {
        key: "working_hours",
        value: {
            start: 0, // midnight — 0 minutes from midnight
            end: 1440, // midnight next day — full 24 hours
        },
        description:
            "Platform-wide working hours for service availability. start and end are minutes from midnight.",
        category: "GENERAL" as const,
        isEditable: true,
    },
    {
        key: "working_hours_enforcement",
        value: false, // false = 24hr mode, true = enforce working_hours window
        description:
            "Whether to enforce working_hours window on time slot generation. Set to false during testing for 24hr availability.",
        category: "GENERAL" as const,
        isEditable: true,
    },
];

/**
 * Seed system configuration
 * Run this once during initial setup
 */

const TEST_CONFIG = {
    key: "app_status",
    value: {
        maintenance: false,
        message:
            "We're currently performing scheduled maintenance. We'll be back shortly!",
        expectedBackAt: null, // timestamp or null
        allowedUserIds: [], // bypass list for admins to still get in
    },
    description: "Controls app-wide maintenance mode",
    category: "SYSTEM" as const,
    isEditable: true,
    updatedAt: Date.now(),
};

export const seedSystemConfig = internalMutation({
    args: {},
    handler: async ctx => {
        const now = Date.now();

        for (const config of DEFAULT_CONFIG) {
            // Check if config already exists
            const existing = await ctx.db
                .query("systemConfig")
                .withIndex("by_key", q => q.eq("key", config.key))
                .unique();

            if (!existing) {
                await ctx.db.insert("systemConfig", {
                    ...config,
                    updatedAt: now,
                });
                console.log(`[SEED] Created config: ${config.key}`);
            } else {
                console.log(`[SEED] Config exists: ${config.key}`);
            }
        }

        return { success: true, count: DEFAULT_CONFIG.length };
    },
});

export const seedAppStatusSystemConfig = internalMutation({
    args: {},
    handler: async ctx => {
        const now = Date.now();

        for (const config of [TEST_CONFIG]) {
            // Check if config already exists
            const existing = await ctx.db
                .query("systemConfig")
                .withIndex("by_key", q => q.eq("key", config.key))
                .unique();

            if (!existing) {
                await ctx.db.insert("systemConfig", {
                    ...config,
                    updatedAt: now,
                });
                console.log(`[SEED] Created config: ${config.key}`);
            } else {
                console.log(`[SEED] Config exists: ${config.key}`);
            }
        }

        return { success: true, count: [TEST_CONFIG].length };
    },
});
