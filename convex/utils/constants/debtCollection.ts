import { SECOND_MS } from "./time";
/**
 * Stripe makes a payment's transfer a moment after the payment succeeds. These
 * are the waits before looking again.
 */
export const TRANSFER_WAIT_DELAYS_MS = [
    15 * SECOND_MS,
    60 * SECOND_MS,
    600 * SECOND_MS,
];

/** Only one collection works on a debt at a time, for at most this long. */
export const DEBT_CLAIM_MS = 60 * SECOND_MS;

/** Failed tries kept on a debt for the history. */
export const DEBT_ATTEMPTS_KEPT = 20;
