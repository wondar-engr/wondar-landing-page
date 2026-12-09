import Stripe from "stripe";

/**
 * Reverses (part of) the transfer a charge made to the creative, and returns
 * how many cents actually came back. If their balance is too low, takes what
 * is there; the caller records the rest as owed.
 */
export async function takeBackFromCreative(
    stripe: Stripe,
    {
        paymentIntentId,
        amount,
        stripeAccountId,
        idempotencyKey,
    }: {
        paymentIntentId: string;
        amount: number;
        stripeAccountId: string | null;
        idempotencyKey: string;
    },
): Promise<number> {
    if (amount <= 0) return 0;

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId, {
        expand: ["latest_charge"],
    });
    const charge = intent.latest_charge as Stripe.Charge | null;
    const transfer = charge?.transfer;
    const transferId = typeof transfer === "string" ? transfer : transfer?.id;
    if (!transferId) return 0;

    const reverse = async (value: number, key: string) => {
        await stripe.transfers.createReversal(
            transferId,
            { amount: value },
            { idempotencyKey: key },
        );
        return value;
    };

    try {
        return await reverse(amount, idempotencyKey);
    } catch (error: unknown) {
        console.warn("[Refund] Full reversal failed:", error);
        if (!stripeAccountId) return 0;
        try {
            const balance = await stripe.balance.retrieve(
                {},
                { stripeAccount: stripeAccountId },
            );
            const available = balance.available.reduce(
                (total, b) => total + b.amount,
                0,
            );
            const partial = Math.min(amount, available);
            return partial > 0
                ? await reverse(partial, `${idempotencyKey}-partial`)
                : 0;
        } catch (partialError: unknown) {
            console.warn("[Refund] Partial reversal failed:", partialError);
            return 0;
        }
    }
}
