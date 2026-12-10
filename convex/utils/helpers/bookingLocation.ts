import type { Doc } from "../../_generated/dataModel";
import { MAX_TRAVEL_MILES } from "../constants/travel";
import { calculateDistance } from "../helpers";
import { throwAppError } from "./error";

type LocationMode = "AT_CREATIVE" | "AT_CLIENT";

/** A place on the map, as the address search returns it. */
export interface Place {
    address: string;
    city: string;
    state: string;
    zipCode: string;
    lat: number;
    lng: number;
    label?: string;
}

/**
 * Works out where a booking takes place, and checks it makes sense for the
 * service. Throws a message the client can read when it doesn't.
 *
 * - Client comes to the creative: the place is the creative's work address.
 * - Creative travels to the client: the client must give an address, it must
 *   be inside the creative's travel area, and within MAX_TRAVEL_MILES.
 * - Both: the client chooses, and the rule for that choice applies.
 */
export function resolveBookingLocation({
    service,
    creative,
    mode: requestedMode,
    clientPlace,
}: {
    service: Pick<Doc<"services">, "travelOption">;
    creative: Pick<
        Doc<"creativeProfiles">,
        "workAddress" | "travelRadius" | "businessName"
    >;
    mode?: LocationMode;
    clientPlace?: Place;
}): Doc<"bookings">["location"] {
    const travel = service.travelOption ?? "NO_TRAVEL";

    // Older app versions send no choice: take the only sensible one
    const mode: LocationMode =
        requestedMode ??
        (travel === "CREATIVE_TRAVELS" ? "AT_CLIENT" : "AT_CREATIVE");

    if (travel === "NO_TRAVEL" && mode === "AT_CLIENT") {
        throwAppError(
            "This creative doesn't travel. The service happens at their place.",
        );
    }
    if (travel === "CREATIVE_TRAVELS" && mode === "AT_CREATIVE") {
        throwAppError(
            "This creative comes to you. Please add where the service should take place.",
        );
    }

    if (mode === "AT_CREATIVE") {
        const w = creative.workAddress;
        if (!w.city?.trim() || (w.lat === 0 && w.lng === 0)) {
            throwAppError(
                "This creative hasn't set where they work yet. Please try again later.",
            );
        }
        return { mode, ...w, label: creative.businessName };
    }

    // A search result can be a street or just an area, so either is enough
    if (
        !clientPlace ||
        (!clientPlace.address.trim() && !clientPlace.city.trim())
    ) {
        throwAppError("Please add where the service should take place.");
    }
    if (
        !Number.isFinite(clientPlace.lat) ||
        !Number.isFinite(clientPlace.lng) ||
        (clientPlace.lat === 0 && clientPlace.lng === 0)
    ) {
        throwAppError(
            "We couldn't find that address on the map. Please choose it from the suggestions.",
        );
    }

    const miles = calculateDistance(
        creative.workAddress.lat,
        creative.workAddress.lng,
        clientPlace.lat,
        clientPlace.lng,
    );
    const reach = Math.min(
        MAX_TRAVEL_MILES,
        creative.travelRadius ?? MAX_TRAVEL_MILES,
    );
    if (miles > reach) {
        throwAppError(
            `That's about ${Math.round(miles)} miles away. This creative travels up to ${reach} miles.`,
        );
    }

    return { mode, ...clientPlace };
}

/**
 * What a person may see of a booking's place. The exact address is only shared
 * once the creative has accepted the booking; before that, just the area.
 */
export function visibleLocation(
    booking: Pick<Doc<"bookings">, "status" | "location">,
) {
    const loc = booking.location;
    if (!loc) return null;

    if (booking.status !== "PENDING") return { ...loc, addressHidden: false };

    // About a mile and a half of blur on the map
    const blur = (n: number) => Math.round(n * 50) / 50;
    return {
        mode: loc.mode,
        address: "",
        zipCode: "",
        city: loc.city,
        state: loc.state,
        lat: blur(loc.lat),
        lng: blur(loc.lng),
        label: loc.label,
        addressHidden: true,
    };
}
