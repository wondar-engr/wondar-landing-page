import { DAY_MS } from "../../../utils/constants/time";
import { v } from "convex/values";
import { internal } from "../../../_generated/api";
import { mutation, query, type QueryCtx } from "../../../_generated/server";
import { requireAccessProfile } from "../../../utils/helpers/auth";
import { profileName } from "../../../utils/helpers/adminAlerts";
import { DEBT_LIMIT_DAYS } from "../../../utils/constants/debts";

async function personOf(ctx: QueryCtx, userId: string) {
    const profile = await ctx.db
        .query("profiles")
        .withIndex("by_userId", q => q.eq("userId", userId))
        .first();
    return {
        name: profile ? profileName(profile) : "Unknown",
        profileId: profile?._id,
    };
}

async function orderOfPayment(ctx: QueryCtx, paymentIntentId?: string) {
    if (!paymentIntentId) return undefined;
    const transaction = await ctx.db
        .query("transactions")
        .withIndex("by_stripePaymentIntentId", q =>
            q.eq("stripePaymentIntentId", paymentIntentId),
        )
        .first();
    if (!transaction) return undefined;
    return (await ctx.db.get(transaction.bookingId))?.orderNo;
}

export const listDebts = query({
    args: {},
    handler: async ctx => {
        await requireAccessProfile(ctx, "payments");

        const debts = await ctx.db.query("creativeDebts").collect();
        const rows = await Promise.all(
            debts.map(async d => {
                const [creative, booking] = await Promise.all([
                    personOf(ctx, d.creativeId),
                    ctx.db.get(d.bookingId),
                ]);

                // Everything that happened to it, oldest first
                const collected = await Promise.all(
                    d.collections.map(async c => ({
                        kind: "COLLECTED" as const,
                        at: c.at,
                        amount: c.amount,
                        source: c.source,
                        by: c.by,
                        orderNo: await orderOfPayment(
                            ctx,
                            c.fromPaymentIntentId,
                        ),
                        reference: c.stripeReversalId,
                    })),
                );
                const failed = (d.failedAttempts ?? []).map(a => ({
                    kind: "FAILED" as const,
                    ...a,
                }));
                const history = [
                    {
                        kind: "OPENED" as const,
                        at: d._creationTime,
                        amount: d.amount,
                    },
                    ...collected,
                    ...failed,
                    ...(d.status === "WRITTEN_OFF"
                        ? [
                              {
                                  kind: "WRITTEN_OFF" as const,
                                  at: d.updatedAt,
                                  note: d.writeOffNote,
                              },
                          ]
                        : []),
                ].sort((a, b) => a.at - b.at);

                return {
                    history,
                    debtId: d._id,
                    creative: creative.name,
                    profileId: creative.profileId,
                    bookingId: d.bookingId,
                    orderNo: booking?.orderNo,
                    amount: d.amount,
                    remaining: d.remaining,
                    status: d.status,
                    daysLeft:
                        DEBT_LIMIT_DAYS -
                        Math.floor((Date.now() - d._creationTime) / DAY_MS),
                    lastAttemptAt: d.lastAttemptAt,
                    lastAttemptError: d.lastAttemptError,
                };
            }),
        );

        // Open ones first, the closest to its deadline at the top
        return rows.sort((a, b) =>
            a.status === "OPEN" && b.status === "OPEN"
                ? a.daysLeft - b.daysLeft
                : Number(b.status === "OPEN") - Number(a.status === "OPEN"),
        );
    },
});

export const listRefunds = query({
    args: {},
    handler: async ctx => {
        await requireAccessProfile(ctx, "payments");

        const [bookings, refunds] = await Promise.all([
            ctx.db
                .query("bookings")
                .filter(q => q.neq(q.field("cancellationRefund"), undefined))
                .collect(),
            ctx.db.query("refunds").order("desc").take(100),
        ]);

        const waiting = await Promise.all(
            bookings
                .filter(b => b.cancellationRefund?.status !== "DONE")
                .map(async b => ({
                    bookingId: b._id,
                    orderNo: b.orderNo,
                    client: (await personOf(ctx, b.clientId)).name,
                    status: b.cancellationRefund!.status,
                    error: b.cancellationRefund!.error,
                    updatedAt: b.cancellationRefund!.updatedAt,
                })),
        );

        const completed = await Promise.all(
            refunds.map(async r => {
                const booking = await ctx.db.get(r.bookingId);
                return {
                    refundId: r._id,
                    bookingId: r.bookingId,
                    orderNo: booking?.orderNo,
                    client: booking
                        ? (await personOf(ctx, booking.clientId)).name
                        : "Unknown",
                    amount: r.amount,
                    fromCreative: r.creativeDeduction,
                    reason: r.reason,
                    createdAt: r.createdAt,
                };
            }),
        );

        // Failed first: those are the ones that need someone
        waiting.sort(
            (a, b) =>
                Number(b.status === "FAILED") - Number(a.status === "FAILED") ||
                b.updatedAt - a.updatedAt,
        );

        return { waiting, completed };
    },
});

export const collectNow = mutation({
    args: { debtId: v.id("creativeDebts") },
    handler: async (ctx, { debtId }) => {
        const admin = await requireAccessProfile(ctx, "payments");
        const debt = await ctx.db.get(debtId);
        if (!debt || debt.status !== "OPEN") return;

        await ctx.scheduler.runAfter(
            0,
            internal.lib.stripe.refundActions.collectDebtNow,
            { creativeId: debt.creativeId, source: "ADMIN", by: admin.email },
        );
    },
});

export const retryRefund = mutation({
    args: { bookingId: v.id("bookings") },
    handler: async (ctx, { bookingId }) => {
        await requireAccessProfile(ctx, "payments");
        await ctx.runMutation(
            internal.lib.internalMuts.cancellationRefunds
                .requeueCancellationRefund,
            { bookingId },
        );
    },
});
