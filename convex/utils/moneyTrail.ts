import type { TrailAmounts, TrailPayment } from "./types/money";
import { estimateCardFee } from "./stripeFee";

/**
 * Where every cent of a booking payment went. For a card payment:
 *
 *   client paid = refunded to client + Stripe's fee
 *               + what the creative keeps + Wondar's share
 */

export function paymentTrail(
    payment: TrailPayment,
    {
        clientFee,
        travelFee,
        stillOwed,
        heldForDebt,
    }: {
        /** The client's platform fee carried by this payment */
        clientFee: number;
        travelFee: number;
        /** Of the amount taken back, what has not actually been received */
        stillOwed: number;
        heldForDebt: number;
    },
): TrailAmounts {
    // Paid straight to the creative: none of it passes through Wondar
    if (payment.offline) {
        return {
            clientPaid: payment.totalCharged,
            clientFee: 0,
            creativeFee: 0,
            travelFee: 0,
            sentToCreative: payment.totalCharged,
            heldForDebt: 0,
            takenBack: 0,
            stillOwed: 0,
            refunded: 0,
            stripeFee: 0,
            stripeFeeEstimated: false,
            creativeKeeps: payment.totalCharged,
            taxCollected: 0,
            taxHeld: 0,
            wondarNet: 0,
        };
    }

    const refunded = payment.refundedAmount ?? 0;
    const takenBack = Math.max(
        0,
        (payment.creativeReturned ?? 0) - stillOwed,
    );
    const fee = Math.min(clientFee, payment.platformEarnings);
    const stripeFeeEstimated = !payment.stripeFee;
    const stripeFee = payment.stripeFee || estimateCardFee(payment.totalCharged);
    // Stripe takes back tax in proportion to what is refunded, so what is
    // left to pay the state shrinks the same way
    const taxHeld =
        payment.taxAmount && payment.totalCharged > 0
            ? Math.round(
                  (payment.taxAmount *
                      Math.max(0, payment.totalCharged - refunded)) /
                      payment.totalCharged,
              )
            : 0;

    return {
        clientPaid: payment.totalCharged,
        clientFee: fee,
        creativeFee: payment.platformEarnings - fee,
        travelFee,
        sentToCreative: payment.creativeEarnings,
        heldForDebt,
        takenBack,
        stillOwed,
        refunded,
        stripeFee,
        stripeFeeEstimated,
        creativeKeeps: payment.creativeEarnings - takenBack - heldForDebt,
        taxCollected: payment.taxAmount ?? 0,
        taxHeld,
        wondarNet:
            payment.totalCharged -
            refunded -
            stripeFee -
            payment.creativeEarnings +
            takenBack -
            taxHeld,
    };
}
