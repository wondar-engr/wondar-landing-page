/** Admin setting: how many times a client can reschedule one booking. */
export const MAX_RESCHEDULES_KEY = "max_reschedules_per_booking";

/** Used until the setting exists in the database. */
export const DEFAULT_MAX_RESCHEDULES = 1;

/** A reschedule request lapses if the other person hasn't answered by then. */
export const RESCHEDULE_REQUEST_TTL_MS = 24 * 60 * 60 * 1000;

/** Rescheduling closes this many hours before the appointment. */
export const RESCHEDULE_CUTOFF_HOURS = 24;
