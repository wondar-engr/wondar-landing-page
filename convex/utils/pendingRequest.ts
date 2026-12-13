import { HOUR_MS } from "./constants/time";
// How long a creative has to answer a booking request, and when they are
// reminded. The request expires after 48 hours, or when the appointment
// starts if that comes first.

export const PENDING_EXPIRY_HOURS = 48;

/** Hours after the request arrived. The arrival notice itself is sent when the request is made. */
export const PENDING_REMINDER_HOURS = [6, 12, 24, 36] as const;

export function pendingDeadlineMs(requestedAtMs: number, startMs: number) {
    return Math.min(requestedAtMs + PENDING_EXPIRY_HOURS * HOUR_MS, startMs);
}

/**
 * The reminder to send now, as its hour mark, or null. Only the latest due
 * one is sent, so a gap in the cron never causes a burst of messages.
 */
export function dueReminderHour(elapsedMs: number, lastSentHour = 0) {
    const due = PENDING_REMINDER_HOURS.filter(h => elapsedMs >= h * HOUR_MS);
    const latest = due[due.length - 1];
    return latest !== undefined && latest > lastSentHour ? latest : null;
}

/** "about 12 hours", "about 1 hour" or "less than an hour". */
export function describeTimeLeft(msLeft: number) {
    const hours = Math.round(msLeft / HOUR_MS);
    if (msLeft < HOUR_MS / 2) return "less than an hour";
    return `about ${hours} ${hours === 1 ? "hour" : "hours"}`;
}
