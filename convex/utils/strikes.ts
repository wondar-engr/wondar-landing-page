// Strikes for creatives who cancel a booking they had accepted.
//
// - Cancelling within 48 hours of the appointment: 2 strikes.
// - Cancelling earlier: 1 strike.
// - Strikes count for 3 months. 3 strikes in that time puts the account up for
//   review and a suspension.

export const STRIKE_LIMIT = 3;
export const STRIKE_WINDOW_DAYS = 90;
export const STRIKE_WINDOW_MS = STRIKE_WINDOW_DAYS * 24 * 60 * 60 * 1000;
export const SUSPENSION_DAYS = 30;
export const APPEAL_DAYS = 14;
export const LATE_CANCEL_HOURS = 48;

export type StrikeReason =
    | "CANCELLED_WITHIN_48H"
    | "CANCELLED_BEFORE_48H"
    | "NO_SHOW";

/** A confirmed no-show counts like the worst cancellation. */
export const NO_SHOW_STRIKES = 2;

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
