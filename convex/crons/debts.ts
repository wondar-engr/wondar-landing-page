import { DAY_MS } from "../utils/constants/time";
import { internalMutation } from "../_generated/server";
import { sendNotification } from "../lib/notifications";
import { internal } from "../_generated/api";
import { DEBT_LIMIT_DAYS, DEBT_WARNING_DAYS } from "../utils/constants/debts";
import { suspendForDebt } from "../utils/helpers/suspensions";

/**
 * Refund debts that stay unpaid: the creative is warned at 75 days and their
 * account is disabled at 90 until the debt is settled.
 */
export const enforceOldDebts = internalMutation({
    args: {},
    handler: async ctx => {
        const now = Date.now();
        const open = await ctx.db
            .query("creativeDebts")
            .filter(q => q.eq(q.field("status"), "OPEN"))
            .collect();

        // One account can have several debts: the oldest decides
        const oldestByCreative = new Map<string, (typeof open)[number]>();
        for (const debt of open) {
            const current = oldestByCreative.get(debt.creativeId);
            if (!current || debt._creationTime < current._creationTime) {
                oldestByCreative.set(debt.creativeId, debt);
            }
        }

        for (const [creativeId, oldest] of oldestByCreative) {
            const ageDays = (now - oldest._creationTime) / DAY_MS;
            const owed = open
                .filter(d => d.creativeId === creativeId)
                .reduce((sum, d) => sum + d.remaining, 0);

            if (ageDays >= DEBT_LIMIT_DAYS) {
                const already = await ctx.db
                    .query("userSuspensions")
                    .withIndex("by_userId", q => q.eq("userId", creativeId))
                    .filter(q =>
                        q.and(
                            q.eq(q.field("status"), "ACTIVE"),
                            q.eq(q.field("source"), "DEBT"),
                        ),
                    )
                    .first();
                if (already) continue;

                await suspendForDebt(ctx, creativeId, owed);
                await sendNotification(ctx, {
                    userId: creativeId,
                    title: "Your account is disabled",
                    body: `You owe $${(owed / 100).toFixed(2)} from refunded bookings, unpaid for ${DEBT_LIMIT_DAYS} days. Contact support to settle it and get your account back.`,
                    type: "GENERAL",
                });
                await ctx.scheduler.runAfter(
                    0,
                    internal.lib.appActions.notifications
                        .sendTelegramNotification,
                    {
                        text: [
                            `🔒 CREATIVE ACCOUNT DISABLED: UNPAID DEBT`,
                            ``,
                            `Creative: ${creativeId}`,
                            `💰 Owed: $${(owed / 100).toFixed(2)}`,
                            `⏳ Unpaid for ${DEBT_LIMIT_DAYS}+ days`,
                            ``,
                            `Once it is settled, write the debt off in the admin (Payments tab) to bring the account back.`,
                        ].join("\n"),
                        category: "ACCOUNTS",
                    },
                );
            } else if (ageDays >= DEBT_WARNING_DAYS && !oldest.warnedAt) {
                await ctx.db.patch(oldest._id, { warnedAt: now });
                await sendNotification(ctx, {
                    userId: creativeId,
                    title: "You have an unpaid balance",
                    body: `You owe $${(owed / 100).toFixed(2)} from refunded bookings. It is taken from your next booking payment. If it is still unpaid in ${DEBT_LIMIT_DAYS - DEBT_WARNING_DAYS} days, your account will be disabled.`,
                    type: "GENERAL",
                });
            }
        }
    },
});
