import type { MutationCtx, QueryCtx } from "../../_generated/server";
import {
    DEFAULT_GAS_PRICE_CENTS,
    DEFAULT_GAS_PRICE_KEY,
    FUEL_PRICES_KEY,
} from "../constants/fuel";
import {
    DEFAULT_TRAVEL_MPG,
    DEFAULT_TRAVEL_WEAR_CENTS,
    TRAVEL_MPG_KEY,
    TRAVEL_WEAR_KEY,
} from "../constants/travel";
import { gasPriceFor, type FuelPrices } from "../fuel";
import { calculateDistance } from "../helpers";
import { travelCardFeeCents, travelFeeCents } from "../travelFee";

type Ctx = QueryCtx | MutationCtx;
type Point = { lat: number; lng: number };

async function configValue(ctx: Ctx, key: string) {
    const row = await ctx.db
        .query("systemConfig")
        .withIndex("by_key", q => q.eq("key", key))
        .first();
    return row?.value as unknown;
}

async function positiveNumber(ctx: Ctx, key: string, fallback: number) {
    const value = await configValue(ctx, key);
    return typeof value === "number" && value > 0 ? value : fallback;
}

/** Cents per gallon to use for a US state. */
export async function gasPriceForState(ctx: Ctx, state: string | undefined) {
    const [prices, fallback] = await Promise.all([
        configValue(ctx, FUEL_PRICES_KEY),
        positiveNumber(ctx, DEFAULT_GAS_PRICE_KEY, DEFAULT_GAS_PRICE_CENTS),
    ]);
    return gasPriceFor(
        (prices as FuelPrices | undefined) ?? null,
        state,
        fallback,
    );
}

/**
 * The travel charge for a creative driving from their work address to the
 * client. Distance is in a straight line. Gas is priced where the creative is.
 */
export async function getTravelCost(
    ctx: Ctx,
    from: Point & { state?: string },
    to: Point,
) {
    const [gas, milesPerGallon, wearCentsPerMile] = await Promise.all([
        gasPriceForState(ctx, from.state),
        positiveNumber(ctx, TRAVEL_MPG_KEY, DEFAULT_TRAVEL_MPG),
        positiveNumber(ctx, TRAVEL_WEAR_KEY, DEFAULT_TRAVEL_WEAR_CENTS),
    ]);
    const miles = calculateDistance(from.lat, from.lng, to.lat, to.lng);
    const travelFee = travelFeeCents({
        oneWayMiles: miles,
        gasCentsPerGallon: gas.cents,
        milesPerGallon,
        wearCentsPerMile,
    });

    return {
        miles: Math.round(miles * 10) / 10,
        travelFee,
        cardFee: travelCardFeeCents(travelFee),
    };
}
