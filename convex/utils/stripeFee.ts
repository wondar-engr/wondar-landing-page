import {
    CARD_FEE_FIXED_CENTS,
    CARD_FEE_PERCENT,
} from "./constants/stripeFees";

/** What Stripe's standard price comes to on a charge, in cents. */
export function estimateCardFee(amountCents: number) {
    if (amountCents <= 0) return 0;
    return (
        Math.round((amountCents * CARD_FEE_PERCENT) / 100) +
        CARD_FEE_FIXED_CENTS
    );
}
