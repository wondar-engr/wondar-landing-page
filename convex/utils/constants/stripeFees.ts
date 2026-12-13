const MINUTE_MS = 60 * 1000;

/** How long to wait before each further try at reading a card fee. */
export const STRIPE_FEE_RETRY_DELAYS_MS = [
    MINUTE_MS,
    10 * MINUTE_MS,
    60 * MINUTE_MS,
];
