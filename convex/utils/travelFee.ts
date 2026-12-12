import { TRAVEL_CARD_FEE_PERCENT } from "./constants/travel";

/**
 * What the drive costs: there and back, fuel plus wear. Amounts in cents.
 * The creative gets all of it.
 */
export function travelFeeCents({
    oneWayMiles,
    gasCentsPerGallon,
    milesPerGallon,
    wearCentsPerMile,
}: {
    oneWayMiles: number;
    gasCentsPerGallon: number;
    milesPerGallon: number;
    wearCentsPerMile: number;
}) {
    const perMile = gasCentsPerGallon / milesPerGallon + wearCentsPerMile;
    return Math.round(oneWayMiles * 2 * perMile);
}

/** Card processing on the travel fee, paid by the client. */
export function travelCardFeeCents(travelFee: number) {
    return Math.round((travelFee * TRAVEL_CARD_FEE_PERCENT) / 100);
}
