import { DAY_MS, HOUR_MS, MINUTE_MS } from "./time";

export const CREATIVE_NO_SHOW_GRACE_MS = 30 * MINUTE_MS; 

export const UNPAID_BALANCE_GRACE_MS = 20 * MINUTE_MS; 

export const PAYMENT_FAST_WINDOW_MS = 2 * HOUR_MS;

export const PAYMENT_FAST_EVERY_MS = 30 * MINUTE_MS;

export const PAYMENT_SLOW_EVERY_MS = 3 * HOUR_MS;

export const PAYMENT_FLAG_AFTER_MS = DAY_MS;

// Client ladder, measured against the booked start time (offset = now - start):
// 1 = 3 days before (only while money is due)   2 = 24h before
// 3 = 1h before   4 = 15 min before
export const CLIENT_STAGES = [
    { stage: 1, at: -72 * 60 * MINUTE_MS },
    { stage: 2, at: -24 * 60 * MINUTE_MS },
    { stage: 3, at: -60 * MINUTE_MS },
    { stage: 4, at: -15 * MINUTE_MS },
    { stage: 5, at: 0 }, // start time: only sent while the balance is unpaid
];

export const CLIENT_SEND_WINDOW_MS = 10 * MINUTE_MS; // stages crossed longer ago than this are skipped silently

export const AUTO_COMPLETE_GRACE_MS = HOUR_MS;

export const DISPUTE_OVERDUE_MS = 48 * HOUR_MS;

export const DISPUTE_WINDOW_MS = 48 * HOUR_MS;
