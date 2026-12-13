import { DAY_MS } from "./time";
/** Admin setting: how many times a client can reschedule one booking. */
export const MAX_RESCHEDULES_KEY = "max_reschedules_per_booking";

/** Used until the setting exists in the database. */
export const DEFAULT_MAX_RESCHEDULES = 1;

/** A reschedule request lapses if the other person hasn't answered by then. */
export const RESCHEDULE_REQUEST_TTL_MS = DAY_MS;

/** Rescheduling closes this many hours before the appointment. */
export const RESCHEDULE_CUTOFF_HOURS = 24;

export const RESCHEDULE_WINDOW_MS = 90 * DAY_MS; // 3 months

export const FREQUENT_RESCHEDULE_ALERT_AT = 5;
