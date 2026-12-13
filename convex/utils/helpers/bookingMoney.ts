import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { paymentTrail } from "../moneyTrail";

/** Payments on a booking that took money, each with where it went. */
export async function getBookingMoney(
    ctx: QueryCtx,
    booking: Doc<"bookings">,
) {
    const [transactions, debts] = await Promise.all([
        ctx.db
            .query("transactions")
            .withIndex("by_bookingId", q => q.eq("bookingId", booking._id))
            .collect(),
        // All of the creative's debts: one from another booking may have
        // been repaid out of a payment on this one
        ctx.db
            .query("creativeDebts")
            .withIndex("by_creative_status", q =>
                q.eq("creativeId", booking.creativeId),
            )
            .collect(),
    ]);

    return transactions
        .filter(t => t.status !== "PENDING" && t.status !== "FAILED")
        .sort((a, b) => a.sequence - b.sequence)
        .map(t => {
            const upfront = t.phase === "UPFRONT";
            const stillOwed = debts
                .filter(d => d.transactionId === t._id)
                .reduce((sum, d) => sum + d.remaining, 0);
            const heldForDebt = debts
                .flatMap(d => d.collections)
                .filter(
                    c => c.fromPaymentIntentId === t.stripePaymentIntentId,
                )
                .reduce((sum, c) => sum + c.amount, 0);

            return {
                _id: t._id,
                phase: t.phase,
                offline: t.source === "OFFLINE",
                paidAt: t.completedAt ?? t._creationTime,
                stripePaymentIntentId: t.stripePaymentIntentId,
                ...paymentTrail(
                    { ...t, offline: t.source === "OFFLINE" },
                    {
                        clientFee: upfront
                            ? booking.platformClientFeeAmount
                            : 0,
                        travelFee: upfront ? (booking.travelFee ?? 0) : 0,
                        stillOwed,
                        heldForDebt,
                    },
                ),
            };
        });
}
