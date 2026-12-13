export interface TrailPayment {
    totalCharged: number;
    creativeEarnings: number;
    platformEarnings: number;
    stripeFee?: number;
    refundedAmount?: number;
    creativeReturned?: number;
    offline: boolean;
}

export interface TrailAmounts {
    clientPaid: number;
    clientFee: number;
    creativeFee: number;
    travelFee: number;
    sentToCreative: number;
    /** Kept out of this payment to cover an earlier shortfall */
    heldForDebt: number;
    takenBack: number;
    stillOwed: number;
    refunded: number;
    stripeFee: number;
    /** Stripe hasn't reported the fee, so this is its standard price */
    stripeFeeEstimated: boolean;
    creativeKeeps: number;
    wondarNet: number;
}
