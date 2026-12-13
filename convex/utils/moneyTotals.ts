import type { TrailAmounts } from "./moneyTrail";

/** Every payment on a booking added up. */
export function moneyTotals(payments: (TrailAmounts & { offline: boolean })[]) {
    const sum = (pick: (p: TrailAmounts) => number) =>
        payments.reduce((total, p) => total + pick(p), 0);

    return {
        paid: sum(p => p.clientPaid),
        creativeKeeps: sum(p => p.creativeKeeps),
        wondarNet: sum(p => p.wondarNet),
        stripeFee: sum(p => p.stripeFee ?? 0),
        /** Some card payment has no fee from Stripe yet */
        stripeFeeMissing: payments.some(p => p.stripeFee === null),
        refunded: sum(p => p.refunded),
        heldForDebt: sum(p => p.heldForDebt),
        stillOwed: sum(p => p.stillOwed),
    };
}
