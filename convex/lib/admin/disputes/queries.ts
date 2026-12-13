import { v } from "convex/values";
import type { Doc } from "../../../_generated/dataModel";
import { query, type QueryCtx } from "../../../_generated/server";
import { requireAccessProfile } from "../../../utils/helpers/auth";
import { profileName } from "../../../utils/helpers/adminAlerts";
import { paidCharges } from "../../../utils/helpers/cancellationRefund";

async function nameOf(ctx: QueryCtx, userId: string) {
    const profile = await ctx.db
        .query("profiles")
        .withIndex("by_userId", q => q.eq("userId", userId))
        .first();
    return profile ? profileName(profile) : "Unknown";
}

async function disputeRow(ctx: QueryCtx, booking: Doc<"bookings">) {
    const [client, creative, service, charges] = await Promise.all([
        nameOf(ctx, booking.clientId),
        nameOf(ctx, booking.creativeId),
        ctx.db.get(booking.serviceId),
        paidCharges(ctx, booking._id),
    ]);

    return {
        bookingId: booking._id,
        orderNo: booking.orderNo,
        service: service?.name ?? "Deleted service",
        client,
        creative,
        reason: booking.disputeReason ?? "OTHER",
        openedBy: booking.disputeOpenedBy,
        openedAt: booking.disputeOpenedAt ?? booking.updatedAt,
        // Still held from the client, after anything already refunded
        paid: charges.reduce(
            (sum, t) => sum + t.totalCharged - (t.refundedAmount ?? 0),
            0,
        ),
        resolution: booking.disputeResolution,
    };
}

export const listDisputes = query({
    args: { view: v.union(v.literal("OPEN"), v.literal("RESOLVED")) },
    handler: async (ctx, { view }) => {
        await requireAccessProfile(ctx, "bookings");

        const bookings =
            view === "OPEN"
                ? await ctx.db
                      .query("bookings")
                      .withIndex("by_status", q => q.eq("status", "DISPUTE"))
                      .collect()
                : await ctx.db
                      .query("bookings")
                      .filter(q =>
                          q.neq(q.field("disputeResolution"), undefined),
                      )
                      .collect();

        const rows = await Promise.all(bookings.map(b => disputeRow(ctx, b)));

        // Waiting longest first; resolved ones newest first
        return rows.sort((a, b) =>
            view === "OPEN"
                ? a.openedAt - b.openedAt
                : (b.resolution?.resolvedAt ?? 0) -
                  (a.resolution?.resolvedAt ?? 0),
        );
    },
});

export const openCount = query({
    args: {},
    handler: async ctx => {
        await requireAccessProfile(ctx, "bookings");

        const open = await ctx.db
            .query("bookings")
            .withIndex("by_status", q => q.eq("status", "DISPUTE"))
            .collect();
        return open.length;
    },
});
