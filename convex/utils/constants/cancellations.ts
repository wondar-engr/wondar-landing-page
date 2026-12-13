import { DAY_MS } from "./time";

// Creatives get strikes instead (see strikes.ts). Clients are flagged for
// the admin to review.
export const CREATIVE_CANCEL_LIMIT = 3;

export const CLIENT_CANCEL_LIMIT = 3;

export const CANCELLATION_WINDOW_MS = 90 * DAY_MS; // 3 months
