import { STRIKE_LIMIT, LATE_CANCEL_HOURS } from "./constants/strikes";
// Strikes for creatives who cancel a booking they had accepted.
//
// - Cancelling within 48 hours of the appointment: 2 strikes.
// - Cancelling earlier: 1 strike.
// - Strikes count for 3 months. 3 strikes in that time puts the account up for
//   review and a suspension.

export type StrikeReason =
    | "CANCELLED_WITHIN_48H"
    | "CANCELLED_BEFORE_48H"
    | "NO_SHOW";

export type Standing = "GOOD" | "WARNING" | "LIMIT_REACHED";

export function strikesForCancellation(hoursBeforeStart: number) {
    return hoursBeforeStart < LATE_CANCEL_HOURS ? 2 : 1;
}

export function reasonForCancellation(hoursBeforeStart: number): StrikeReason {
    return hoursBeforeStart < LATE_CANCEL_HOURS
        ? "CANCELLED_WITHIN_48H"
        : "CANCELLED_BEFORE_48H";
}

export function standingFor(activeStrikes: number): Standing {
    if (activeStrikes >= STRIKE_LIMIT) return "LIMIT_REACHED";
    return activeStrikes > 0 ? "WARNING" : "GOOD";
}
