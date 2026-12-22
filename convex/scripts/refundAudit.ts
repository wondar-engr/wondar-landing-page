import { internalQuery } from "../_generated/server";

/**
 * READ ONLY. Lists payments whose recorded refund total looks wrong, so you
 * can fix them by hand. It changes nothing.
 *
 *   npx convex run scripts/refundAudit:run
 *
 * Problems it reports:
 *  - TOTAL_MORE_THAN_PAID: refundedAmount is more than the client paid
 *    (a refund counted twice)
 *  - DIFFERS_FROM_RECORDS: refundedAmount isn't the sum of the refund records
 *  - STATUS_MISMATCH: status says fully refunded but the amounts don't, or
 *    the other way round
 *
 * Payments refunded before refund records existed have a refundedAmount and
 * no records. They are counted in `olderWithoutRecords`, not as problems.
 */
export const run = internalQuery({
    args: {},
    handler: async ctx => {
        const transactions = await ctx.db.query("transactions").collect();

        const problems = [];
        let olderWithoutRecords = 0;
        let checked = 0;

        for (const tx of transactions) {
            const refunded = tx.refundedAmount ?? 0;
            const touched =
                refunded > 0 ||
                tx.status === "REFUNDED" ||
                tx.status === "PARTIALLY_REFUNDED";
            if (!touched) continue;
            checked++;

            const rows = await ctx.db
                .query("refunds")
                .withIndex("by_transactionId", q =>
                    q.eq("transactionId", tx._id),
                )
                .collect();
            const recordsTotal = rows
                .filter(r => r.status === "SUCCEEDED")
                .reduce((sum, r) => sum + r.amount, 0);

            const issues: string[] = [];
            if (refunded > tx.totalCharged) issues.push("TOTAL_MORE_THAN_PAID");
            if (rows.length === 0) {
                if (refunded > 0) olderWithoutRecords++;
            } else if (refunded !== recordsTotal) {
                issues.push("DIFFERS_FROM_RECORDS");
            }
            const fullyRefunded = refunded >= tx.totalCharged;
            if (
                (tx.status === "REFUNDED" && !fullyRefunded) ||
                (tx.status === "PARTIALLY_REFUNDED" && fullyRefunded)
            ) {
                issues.push("STATUS_MISMATCH");
            }
            if (issues.length === 0) continue;

            const booking = await ctx.db.get(tx.bookingId);
            problems.push({
                orderNo: booking?.orderNo ?? "unknown",
                transactionId: tx._id,
                phase: tx.phase,
                status: tx.status,
                issues,
                totalCharged: tx.totalCharged,
                refundedAmount: refunded,
                // What the refund records add up to. Check it in Stripe
                // before changing anything.
                refundRecordsTotal: rows.length > 0 ? recordsTotal : null,
            });
        }

        return {
            checked,
            olderWithoutRecords,
            problemCount: problems.length,
            problems,
        };
    },
});
