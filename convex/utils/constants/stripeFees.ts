import { MINUTE_MS } from "./time";
/** How long to wait before each further try at reading a card fee. */
export const STRIPE_FEE_RETRY_DELAYS_MS = [
    MINUTE_MS,
    10 * MINUTE_MS,
    60 * MINUTE_MS,
];

/**
 * Stripe's standard US card price. Used where a payment has no fee recorded:
 * some accounts are billed for fees separately, so the payment itself says 0.
 */
export const CARD_FEE_PERCENT = 2.9;
export const CARD_FEE_FIXED_CENTS = 30;
