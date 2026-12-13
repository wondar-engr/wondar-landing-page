import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { resolveBookingLocation } from "./bookingLocation";
import { throwAppError } from "./error";
import { getTravelCost } from "./travel";

type Ctx = QueryCtx | MutationCtx;

async function creativeProfileOf(ctx: Ctx, creativeId: string) {
    return ctx.db
        .query("creativeProfiles")
        .withIndex("by_userId", q => q.eq("userId", creativeId))
        .first();
}

/** Whether a creative goes to clients at all: by their profile or a service. */
export async function creativeTravels(ctx: Ctx, creativeId: string) {
    const profile = await creativeProfileOf(ctx, creativeId);
    if (profile?.willingToTravel) return true;

    const services = await ctx.db
        .query("services")
        .filter(q => q.eq(q.field("userId"), creativeId))
        .collect();
    return services.some(
        s =>
            !s.deleteStatus &&
            (s.travelOption === "CREATIVE_TRAVELS" || s.travelOption === "BOTH"),
    );
}

/**
 * Checks where a quote would happen and prices the drive. Throws a message the
 * client can read when the address can't be served.
 */
export async function priceQuoteTravel(ctx: Ctx, quote: Doc<"quotes">) {
    const none = {
        travelFee: undefined,
        travelCardFee: undefined,
        travelMiles: undefined,
    };
    if (!quote.locationMode) return none;

    const creative = await creativeProfileOf(ctx, quote.creativeId);
    if (!creative) throwAppError("Creative not found");

    const atClient = quote.locationMode === "AT_CLIENT";
    if (atClient && !(await creativeTravels(ctx, quote.creativeId))) {
        throwAppError(
            "This creative doesn't travel. The service happens at their place.",
        );
    }

    const location = resolveBookingLocation({
        service: { travelOption: atClient ? "CREATIVE_TRAVELS" : "NO_TRAVEL" },
        creative,
        mode: quote.locationMode,
        clientPlace: quote.clientLocation,
    });
    if (!atClient || !location) return none;

    const cost = await getTravelCost(ctx, creative.workAddress, location);
    return {
        travelFee: cost.travelFee,
        travelCardFee: cost.cardFee,
        travelMiles: cost.miles,
    };
}

/** The place for the booking made from an accepted quote. */
export function quoteBookingLocation(
    quote: Doc<"quotes">,
    creative: Doc<"creativeProfiles"> | null,
): Doc<"bookings">["location"] {
    if (quote.locationMode === "AT_CLIENT" && quote.clientLocation) {
        return { mode: quote.locationMode, ...quote.clientLocation };
    }
    if (quote.locationMode === "AT_CREATIVE" && creative) {
        return {
            mode: quote.locationMode,
            ...creative.workAddress,
            label: creative.businessName,
        };
    }
    return undefined;
}

/** A creative sees only the client's area until the quote is accepted. */
export function quoteForCreative<T extends Doc<"quotes">>(quote: T): T {
    const place = quote.clientLocation;
    if (!place || quote.status === "ACCEPTED") return quote;

    const blur = (n: number) => Math.round(n * 50) / 50;
    return {
        ...quote,
        clientLocation: {
            address: "",
            zipCode: "",
            city: place.city,
            state: place.state,
            lat: blur(place.lat),
            lng: blur(place.lng),
        },
    };
}
