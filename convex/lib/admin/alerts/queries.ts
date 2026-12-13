import { query, type QueryCtx } from "../../../_generated/server";
import { hasAccess, isAdminRole } from "../../../utils/access";
import { DEBT_LIMIT_DAYS } from "../../../utils/constants/debts";
import { profileName } from "../../../utils/helpers/adminAlerts";
import { getAuthUserProfile } from "../../../utils/helpers/auth";
import { formatCents } from "../../../utils/helpers/bookings";

const DAY_MS = 24 * 60 * 60 * 1000;
/** A debt is raised this many days before the account is disabled. */
const DEBT_NOTICE_DAYS = 15;
const FLAG_WINDOW_MS = 90 * DAY_MS;

export interface AdminAlert {
    id: string;
    title: string;
    detail: string;
    path: string;
    at: number;
}

async function profileOf(ctx: QueryCtx, userId: string) {
    return ctx.db
        .query("profiles")
        .withIndex("by_userId", q => q.eq("userId", userId))
        .first();
}

/**
 * What needs someone, newest first. Worked out from the records each time, so
 * an item goes as soon as it is dealt with.
 */
export const listAlerts = query({
    args: {},
    handler: async (ctx): Promise<AdminAlert[]> => {
        const me = await getAuthUserProfile(ctx);
        if (!me || !isAdminRole(me.role)) return [];
        const alerts: AdminAlert[] = [];

        if (hasAccess(me.role, "bookings")) {
            const disputes = await ctx.db
                .query("bookings")
                .withIndex("by_status", q => q.eq("status", "DISPUTE"))
                .collect();
            for (const b of disputes) {
                alerts.push({
                    id: `dispute-${b._id}`,
                    title: `Dispute on #${b.orderNo}`,
                    detail:
                        b.disputeReason === "CREATIVE_NO_SHOW"
                            ? "Creative no-show, waiting to be confirmed"
                            : "Waiting for a decision",
                    path: `/dashboard/bookings/${b._id}#dispute`,
                    at: b.disputeOpenedAt ?? b.updatedAt,
                });
            }
        }

        if (hasAccess(me.role, "payments")) {
            const failed = await ctx.db
                .query("bookings")
                .filter(q =>
                    q.eq(q.field("cancellationRefund.status"), "FAILED"),
                )
                .collect();
            for (const b of failed) {
                alerts.push({
                    id: `refund-${b._id}`,
                    title: `Refund failed on #${b.orderNo}`,
                    detail: "The client has not had their money back",
                    path: "/dashboard/debts",
                    at: b.cancellationRefund!.updatedAt,
                });
            }

            const debts = await ctx.db.query("creativeDebts").collect();
            for (const d of debts) {
                const raisedAt =
                    d._creationTime +
                    (DEBT_LIMIT_DAYS - DEBT_NOTICE_DAYS) * DAY_MS;
                if (d.status !== "OPEN" || Date.now() < raisedAt) continue;
                const creative = await profileOf(ctx, d.creativeId);
                alerts.push({
                    id: `debt-${d._id}`,
                    title: `Debt close to its deadline: ${formatCents(d.remaining)}`,
                    detail: creative ? profileName(creative) : "Unknown",
                    path: "/dashboard/debts",
                    at: raisedAt,
                });
            }
        }

        if (hasAccess(me.role, "users")) {
            const suspensions = await ctx.db
                .query("userSuspensions")
                .filter(q => q.eq(q.field("status"), "ACTIVE"))
                .collect();
            for (const s of suspensions) {
                const profile = await profileOf(ctx, s.userId);
                if (!profile) continue;
                alerts.push({
                    id: `suspension-${s._id}`,
                    title: `${profileName(profile)} is suspended`,
                    detail: s.reason,
                    path: `/dashboard/users/${profile._id}`,
                    at: s.start,
                });
            }

            const flagged = await ctx.db
                .query("profiles")
                .filter(q => q.neq(q.field("cancellationFlag"), undefined))
                .collect();
            for (const p of flagged) {
                const flag = p.cancellationFlag!;
                if (Date.now() - flag.lastCancelledAt > FLAG_WINDOW_MS) continue;
                alerts.push({
                    id: `flag-${p._id}`,
                    title: `${profileName(p)} was flagged`,
                    detail: `${flag.count} cancellations in 3 months`,
                    path: `/dashboard/users/${p._id}`,
                    at: flag.lastCancelledAt,
                });
            }
        }

        if (hasAccess(me.role, "feedback")) {
            const reports = await ctx.db
                .query("feedbackReports")
                .withIndex("by_status", q => q.eq("status", "open"))
                .collect();
            for (const r of reports) {
                alerts.push({
                    id: `report-${r._id}`,
                    title: r.type === "BUG" ? "Bug report" : "Feature request",
                    detail: r.title,
                    path: `/dashboard/feedback/${r._id}`,
                    at: r._creationTime,
                });
            }
        }

        if (hasAccess(me.role, "messages")) {
            const messages = await ctx.db
                .query("contactMessages")
                .withIndex("by_status", q => q.eq("status", "NEW"))
                .collect();
            for (const m of messages) {
                alerts.push({
                    id: `message-${m._id}`,
                    title: `Website message from ${m.name}`,
                    detail: m.topic,
                    path: "/dashboard/messages",
                    at: m._creationTime,
                });
            }
        }

        return alerts.sort((a, b) => b.at - a.at).slice(0, 50);
    },
});
