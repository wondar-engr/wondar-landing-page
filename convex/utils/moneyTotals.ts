import type { TrailAmounts } from "./types/money";

/** Every payment on a booking added up. */
export function moneyTotals(payments: (TrailAmounts & { offline: boolean })[]) {
    const sum = (pick: (p: TrailAmounts) => number) =>
        payments.reduce((total, p) => total + pick(p), 0);

    return {
        paid: sum(p => p.clientPaid),
        creativeKeeps: sum(p => p.creativeKeeps),
        wondarNet: sum(p => p.wondarNet),
        stripeFee: sum(p => p.stripeFee),
        stripeFeeEstimated: payments.some(p => p.stripeFeeEstimated),
        refunded: sum(p => p.refunded),
        heldForDebt: sum(p => p.heldForDebt),
        taxCollected: sum(p => p.taxCollected),
        taxHeld: sum(p => p.taxHeld),
        stillOwed: sum(p => p.stillOwed),
    };
}
