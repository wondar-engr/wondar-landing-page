/**
 * The booking statuses that count towards the badge. The same lists put a
 * number on each of those tabs, so the badge always adds up.
 */
export const CREATIVE_ACTION_STATUSES = [
    "PENDING",
    "DISPUTE",
    "IN_PROGRESS",
] as const;

export const CLIENT_ACTION_STATUSES = ["PENDING", "CONFIRMED"] as const;
