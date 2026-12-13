import { RESCHEDULE_WINDOW_MS } from "../../../utils/constants/reschedule";
import { v } from "convex/values";
import { query } from "../../../_generated/server";
import { requireAccessProfile } from "../../../utils/helpers/auth";

/** A client's reschedule requests and cancellations over the last 3 months. */
export const getUserReschedules = query({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    await requireAccessProfile(ctx, "users");

    const since = Date.now() - RESCHEDULE_WINDOW_MS;
    const bookings = await ctx.db
      .query("bookings")
      .withIndex("by_client", (q) => q.eq("clientId", userId))
      .collect();

    const requests = await Promise.all(
      bookings.flatMap((booking) => {
        // The open request is kept apart from the history until it is answered
        const entries = [
          ...(booking.rescheduleHistory ?? []),
          ...(booking.rescheduleRequest &&
          booking.rescheduleRequest.status === "REQUESTED"
            ? [booking.rescheduleRequest]
            : []),
        ].filter((h) => h.requestedBy === userId);

        return entries.map(async (h) => {
          const service = await ctx.db.get(booking.serviceId);
          return {
            bookingId: booking._id,
            orderNo: booking.orderNo,
            serviceName: service?.name ?? "Service",
            requestedAt: h.requestedAt,
            status: h.status,
            reason: h.reason,
            oldDateBooked: h.oldDateBooked,
            oldStartTime: h.oldStartTime,
            newDateBooked: h.newDateBooked,
            newStartTime: h.newStartTime,
          };
        });
      }),
    );

    const recent = requests
      .filter((r) => r.requestedAt >= since)
      .sort((a, b) => b.requestedAt - a.requestedAt);

    const cancellations = bookings.filter(
      (b) => b.cancel?.by === userId && b.cancel.date >= since,
    ).length;

    return {
      rescheduleCount: recent.length,
      cancellationCount: cancellations,
      requests: recent.slice(0, 30),
    };
  },
});

/** Clients who asked to reschedule many times in the last 3 months, most first. */
export const getFrequentReschedulers = query({
  args: { minCount: v.optional(v.number()) },
  handler: async (ctx, { minCount = 3 }) => {
    await requireAccessProfile(ctx, "users");

    const since = Date.now() - RESCHEDULE_WINDOW_MS;
    // Only bookings touched in the window can hold a recent request
    const bookings = await ctx.db.query("bookings").collect();

    const byClient = new Map<string, { count: number; lastAt: number }>();
    for (const booking of bookings) {
      if (booking.updatedAt < since) continue;
      for (const h of booking.rescheduleHistory ?? []) {
        if (h.requestedBy !== booking.clientId || h.requestedAt < since) {
          continue;
        }
        const row = byClient.get(booking.clientId) ?? { count: 0, lastAt: 0 };
        row.count += 1;
        row.lastAt = Math.max(row.lastAt, h.requestedAt);
        byClient.set(booking.clientId, row);
      }
    }

    const flagged = [...byClient.entries()]
      .filter(([, row]) => row.count >= minCount)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 20);

    return await Promise.all(
      flagged.map(async ([clientId, row]) => {
        const profile = await ctx.db
          .query("profiles")
          .withIndex("by_userId", (q) => q.eq("userId", clientId))
          .first();
        return {
          userId: clientId,
          profileId: profile?._id,
          name:
            `${profile?.firstName ?? ""} ${profile?.lastName ?? ""}`.trim() ||
            profile?.email ||
            "Unknown",
          count: row.count,
          lastAt: row.lastAt,
        };
      }),
    );
  },
});
