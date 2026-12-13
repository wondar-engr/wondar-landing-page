import { DAY_MS } from "./time";

export const STRIKE_LIMIT = 3;

export const STRIKE_WINDOW_DAYS = 90;

export const STRIKE_WINDOW_MS = STRIKE_WINDOW_DAYS * DAY_MS;

export const SUSPENSION_DAYS = 30;

export const APPEAL_DAYS = 14;

export const LATE_CANCEL_HOURS = 48;

/** A confirmed no-show counts like the worst cancellation. */
export const NO_SHOW_STRIKES = 2;
