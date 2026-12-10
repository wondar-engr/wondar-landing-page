import { v } from "convex/values";
import {
    internalAction,
    internalMutation,
    internalQuery,
} from "../../_generated/server";
import { internal } from "../../_generated/api";
import {
    DEFAULT_GAS_PRICE_CENTS,
    DEFAULT_GAS_PRICE_KEY,
    EIA_AREAS,
    EIA_PRODUCT,
    EIA_URL,
    FUEL_PRICES_KEY,
} from "../../utils/constants/fuel";
import { gasPriceFor, parseEiaPrices, type FuelPrices } from "../../utils/fuel";

/**
 * Fetches the latest weekly gas prices from the EIA and stores them. Runs from
 * a weekly cron. Needs the EIA_API_KEY environment variable (free from
 * eia.gov/opendata). If the key is missing or the EIA is down, the old prices
 * stay and the fallback price is used where there are none.
 */
export const refreshFuelPrices = internalAction({
    args: {},
    handler: async ctx => {
        const key = process.env.EIA_API_KEY;
        if (!key) {
            console.warn("[FUEL] EIA_API_KEY is not set, prices not refreshed");
            return { ok: false, reason: "NO_KEY" as const };
        }

        const params = new URLSearchParams({
            api_key: key,
            frequency: "weekly",
            "data[0]": "value",
            "facets[product][]": EIA_PRODUCT,
            "sort[0][column]": "period",
            "sort[0][direction]": "desc",
            offset: "0",
            // A few weeks for every area, so each one has its newest week
            length: String(EIA_AREAS.length * 4),
        });
        for (const area of EIA_AREAS) {
            params.append("facets[duoarea][]", area);
        }

        try {
            const res = await fetch(`${EIA_URL}?${params.toString()}`);
            if (!res.ok) {
                console.error("[FUEL] EIA answered", res.status);
                return { ok: false, reason: "HTTP_ERROR" as const };
            }

            const prices = parseEiaPrices(await res.json());
            if (!prices) {
                console.error("[FUEL] EIA answer had no usable prices");
                return { ok: false, reason: "NO_DATA" as const };
            }

            await ctx.runMutation(
                internal.lib.system.fuelPrices.saveFuelPrices,
                {
                    prices,
                },
            );
            return { ok: true, period: prices.period };
        } catch (err) {
            console.error("[FUEL] Couldn't reach the EIA:", err);
            return { ok: false, reason: "NETWORK" as const };
        }
    },
});

export const saveFuelPrices = internalMutation({
    args: {
        prices: v.object({
            source: v.literal("EIA"),
            period: v.string(),
            updatedAt: v.number(),
            areas: v.record(v.string(), v.number()),
        }),
    },
    handler: async (ctx, { prices }) => {
        const existing = await ctx.db
            .query("systemConfig")
            .withIndex("by_key", q => q.eq("key", FUEL_PRICES_KEY))
            .first();

        if (existing) {
            await ctx.db.patch(existing._id, {
                value: prices,
                updatedAt: Date.now(),
            });
            return;
        }
        await ctx.db.insert("systemConfig", {
            key: FUEL_PRICES_KEY,
            value: prices,
            description:
                "Latest weekly gas prices in cents per gallon, refreshed from the EIA",
            category: "BOOKINGS",
            // Written by the system. Change the fallback price instead.
            isEditable: false,
            updatedAt: Date.now(),
        });
    },
});

/** Cents per gallon to use for a US state (the travel fee calculation reads this). */
export const getGasPrice = internalQuery({
    args: { state: v.optional(v.string()) },
    handler: async (ctx, { state }) => {
        const [prices, fallback] = await Promise.all([
            ctx.db
                .query("systemConfig")
                .withIndex("by_key", q => q.eq("key", FUEL_PRICES_KEY))
                .first(),
            ctx.db
                .query("systemConfig")
                .withIndex("by_key", q => q.eq("key", DEFAULT_GAS_PRICE_KEY))
                .first(),
        ]);

        const fallbackCents =
            typeof fallback?.value === "number" && fallback.value > 0
                ? fallback.value
                : DEFAULT_GAS_PRICE_CENTS;

        return gasPriceFor(
            (prices?.value as FuelPrices | undefined) ?? null,
            state,
            fallbackCents,
        );
    },
});
