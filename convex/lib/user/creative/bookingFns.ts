import { HOUR_MS } from "../../../utils/constants/time";
import { paginationOptsValidator } from "convex/server";
import { toBookingCard } from "../../../utils/helpers/bookingLists";
import { CREATIVE_ACTION_STATUSES } from "../../../utils/constants/bookingBadges";
import type { Doc } from "../../../_generated/dataModel";
import { mutation, query } from "../../../_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "../../../auth";
import { sendNotification } from "../../../lib/notifications";
import { BookingStatusUnion } from "../../../unions";
import { internal } from "@convex/_generated/api";
import {
    formatCents,
    formatDate,
    formatTime,
    hasClientPaid,
} from "@convex/utils/helpers/bookings";
import { bookingEndToUtcMs, bookingStartToUtcMs } from "@convex/utils/time";
import { requireAuthUserId } from "@convex/utils/helpers/auth";
import { throwAppError } from "@convex/utils/helpers/error";
import { queueCancellationRefund } from "../../../utils/helpers/cancellationRefund";
import { visibleLocation } from "../../../utils/helpers/bookingLocation";
import { recordCancellationStrike } from "../../../utils/helpers/strikes";

// ==========================================
// GET CREATIVE BOOKINGS
// ==========================================

export const getCreativeBookings = query({
    args: {
        status: v.optional(BookingStatusUnion),
        limit: v.optional(v.number()),
    },
    handler: async (ctx, { status, limit = 20 }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) return [];

        let bookings = await ctx.db
            .query("bookings")
            .withIndex("by_creative", q => q.eq("creativeId", creativeId))
            .order("desc")
            .take(limit * 2);

        if (status) {
            bookings = bookings.filter(b => b.status === status);
        }

        const enriched = await Promise.all(
            bookings.slice(0, limit).map(async booking => {
                const service = await ctx.db.get(booking.serviceId);
                const clientProfile = await ctx.db
                    .query("profiles")
                    .withIndex("by_userId", q =>
                        q.eq("userId", booking.clientId),
                    )
                    .first();

                return {
                    ...booking,
                    service: service
                        ? { name: service.name, banners: service.banners }
                        : null,
                    client: clientProfile
                        ? {
                              firstName: clientProfile.firstName,
                              lastName: clientProfile.lastName,
                              avatar: clientProfile.avatar,
                          }
                        : null,
                };
            }),
        );

        return enriched;
    },
});

// ==========================================
// GET BOOKING BY ID (Creative View)
// ==========================================

export const getBookingById = query({
    args: {
        bookingId: v.id("bookings"),
    },
    handler: async (ctx, { bookingId }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) return null;

        const booking = await ctx.db.get(bookingId);
        if (!booking || booking.creativeId !== creativeId) return null;

        const service = await ctx.db.get(booking.serviceId);

        const clientProfile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", q => q.eq("userId", booking.clientId))
            .first();

        return {
            ...booking,
            // The client's exact address is only shown once this is accepted
            location: visibleLocation(booking),
            service: service
                ? {
                      name: service.name,
                      duration: service.duration,
                      banners: service.banners,
                  }
                : null,
            client: clientProfile
                ? {
                      firstName: clientProfile.firstName,
                      lastName: clientProfile.lastName,
                      avatar: clientProfile.avatar,
                      phoneNumber: clientProfile.phoneNumber,
                  }
                : null,
        };
    },
});

// ==========================================
// ACCEPT BOOKING (PENDING → CONFIRMED)
// ==========================================

export const acceptBooking = mutation({
    args: {
        bookingId: v.id("bookings"),
    },
    handler: async (ctx, { bookingId }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) throwAppError("Not authenticated");

        const booking = await ctx.db.get(bookingId);
        if (!booking) throwAppError("Booking not found");
        if (booking.creativeId !== creativeId) throwAppError("Not authorized");
        if (booking.status !== "PENDING")
            throwAppError("Booking is not pending");

        await ctx.db.patch(bookingId, {
            status: "CONFIRMED",
            updatedAt: Date.now(),
            paymentPhase: "UPFRONT_PENDING",
        });

        // update service stats
        const service = await ctx.db.get(booking.serviceId);
        if (service) {
            await ctx.db.patch(service._id, {
                stats: {
                    ...service.stats,
                    timesOrdered: (service.stats?.timesOrdered || 0) + 1,
                },
            });
        }

        // ── Fetch context ─────────────────────────────────────────
        const [creativeProfile, clientProfile] = await Promise.all([
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", creativeId))
                .first(),
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", booking.clientId))
                .first(),
        ]);

        const creativeName = creativeProfile
            ? `${creativeProfile.firstName ?? ""} ${creativeProfile.lastName ?? ""}`.trim()
            : `Creative (${creativeId.slice(-6)})`;

        const clientName = clientProfile
            ? `${clientProfile.firstName ?? ""} ${clientProfile.lastName ?? ""}`.trim()
            : `Client (${booking.clientId.slice(-6)})`;

        const serviceName = service?.name ?? "Unknown Service";

        const serviceDate = formatDate(booking.dateBooked);
        const timeWindow = `${formatTime(booking.startTime)} → ${formatTime(booking.endTime)}`;
        const upfrontFormatted = formatCents(booking.upfrontChargeAmount);

        await sendNotification(ctx, {
            userId: booking.clientId,
            title: "Booking Accepted ✅",
            body: `${creativeName} accepted your booking. Please pay ${booking.upfrontChargeAmount ? `$${(booking.upfrontChargeAmount / 100).toFixed(2)}` : "the upfront amount"} to secure your slot. The balance of ${formatCents(booking.remainingDueAmount)} is due before the service starts.`,
            type: "BOOKING",
            meta: {
                screen: "booking_detail",
                id: bookingId,
                action: "PAY_UPFRONT",
                amount: (booking.upfrontChargeAmount / 100).toString(),
                currency: booking.currency,
            },
            metaUser: creativeId,
        });

        // ── Telegram → BOOKINGS ───────────────────────────────────
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `✅ BOOKING ACCEPTED`,
                    ``,
                    `📋 Order No:   ${booking.orderNo}`,
                    `🆔 Booking ID: ${bookingId}`,
                    `🎨 Creative:   ${creativeName}`,
                    `👤 Client:     ${clientName}`,
                    `🛠 Service:    ${serviceName}`,
                    `📅 Date:       ${serviceDate}`,
                    `🕐 Time:       ${timeWindow} (${booking.clientTimezone ?? "UTC"})`,
                    ``,
                    `💰 Payment Due`,
                    `   Upfront:    ${upfrontFormatted}`,
                    `   Due before service:  ${formatCents(booking.remainingDueAmount)}`,
                    ``,
                    `ℹ️ Awaiting client upfront payment to confirm slot.`,
                ].join("\n"),
                category: "BOOKINGS",
            },
        );

        return {
            success: true,
            status: "CONFIRMED",
            paymentPhase: "UPFRONT_PENDING",
            dueNow: booking.upfrontChargeAmount,
            dueBeforeService: booking.remainingDueAmount,
            dueAfterCompletion: booking.remainingDueAmount,
        };
    },
});

// ==========================================
// DECLINE BOOKING (PENDING → CANCELLED)
// ==========================================

export const declineBooking = mutation({
    args: {
        bookingId: v.id("bookings"),
        reason: v.string(),
    },
    handler: async (ctx, { bookingId, reason }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) throw new Error("Not authenticated");

        const booking = await ctx.db.get(bookingId);
        if (!booking) throw new Error("Booking not found");
        if (booking.creativeId !== creativeId)
            throw new Error("Not authorized");
        if (booking.status !== "PENDING")
            throw new Error("Booking is not pending");

        await ctx.db.patch(bookingId, {
            status: "CANCELLED",
            cancel: { by: creativeId, reason, date: Date.now() },
            updatedAt: Date.now(),
            paymentPhase: "NONE",
        });

        const service = await ctx.db.get(booking.serviceId);
        if (service) {
            await ctx.db.patch(service._id, {
                stats: {
                    ...service.stats,
                    timesCancelled: (service.stats?.timesCancelled || 0) + 1,
                },
            });
        }

        // ── Fetch context ─────────────────────────────────────────
        const [creativeProfile, clientProfile] = await Promise.all([
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", creativeId))
                .first(),
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", booking.clientId))
                .first(),
        ]);

        const creativeName = creativeProfile
            ? `${creativeProfile.firstName ?? ""} ${creativeProfile.lastName ?? ""}`.trim()
            : `Creative (${creativeId.slice(-6)})`;

        const clientName = clientProfile
            ? `${clientProfile.firstName ?? ""} ${clientProfile.lastName ?? ""}`.trim()
            : `Client (${booking.clientId.slice(-6)})`;

        const serviceName = service?.name ?? "Unknown Service";
        const serviceDate = formatDate(booking.dateBooked);
        const timeWindow = `${formatTime(booking.startTime)} → ${formatTime(booking.endTime)}`;

        await sendNotification(ctx, {
            userId: booking.clientId,
            title: "Booking Declined",
            body: `Your booking request was declined. Reason: ${reason}`,
            type: "BOOKING",
            meta: {
                screen: "booking_detail",
                id: bookingId,
                action: "DECLINED",
            },
            metaUser: creativeId,
        });

        // ── Telegram → BOOKINGS ───────────────────────────────────
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `❌ BOOKING DECLINED — By Creative`,
                    ``,
                    `📋 Order No:   ${booking.orderNo}`,
                    `🆔 Booking ID: ${bookingId}`,
                    `🎨 Creative:   ${creativeName}`,
                    `👤 Client:     ${clientName}`,
                    `🛠 Service:    ${serviceName}`,
                    `📅 Date:       ${serviceDate}`,
                    `🕐 Time:       ${timeWindow} (${booking.clientTimezone ?? "UTC"})`,
                    ``,
                    `📝 Reason: ${reason}`,
                    `ℹ️ No payment was taken.`,
                ].join("\n"),
                category: "BOOKINGS",
            },
        );

        return { success: true, status: "CANCELLED", reason };
    },
});

// ==========================================
// START SERVICE (CONFIRMED → IN_PROGRESS)
// ==========================================

export const startService = mutation({
    args: {
        bookingId: v.id("bookings"),
    },
    handler: async (ctx, { bookingId }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) throw new Error("Not authenticated");

        const booking = await ctx.db.get(bookingId);
        if (!booking) throwAppError("Booking not found");
        if (booking.creativeId !== creativeId) throwAppError("Not authorized");

        if (booking.status !== "PAID")
            throwAppError("Cannot start this booking");

        if (booking.paymentPhase !== "FULLY_SETTLED") {
            throwAppError(
                "The client must complete both payments before the service can start",
            );
        }

        // Time window check — creative can only start within the booking window
        const now = Date.now();
        const clientTimezone = booking.clientTimezone ?? "UTC";
        const bookingStartMs = bookingStartToUtcMs(
            booking.dateBooked,
            booking.startTime,
            clientTimezone,
        );
        const bookingEndMs = bookingEndToUtcMs(
            booking.dateBooked,
            booking.endTime,
            clientTimezone,
        );
        const oneHourBefore = bookingStartMs - HOUR_MS;

        if (now < oneHourBefore) {
            throwAppError(
                "You can only start the service within 1 hour of the scheduled time",
            );
        }
        if (now > bookingEndMs) {
            throwAppError("The booking window has already passed");
        }

        await ctx.db.patch(bookingId, {
            status: "IN_PROGRESS",
            updatedAt: Date.now(),
        });

        // ── Fetch context ─────────────────────────────────────────
        const [creativeProfile, clientProfile, service] = await Promise.all([
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", creativeId))
                .first(),
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", booking.clientId))
                .first(),
            ctx.db.get(booking.serviceId),
        ]);

        const creativeName = creativeProfile
            ? `${creativeProfile.firstName ?? ""} ${creativeProfile.lastName ?? ""}`.trim()
            : `Creative (${creativeId.slice(-6)})`;

        const clientName = clientProfile
            ? `${clientProfile.firstName ?? ""} ${clientProfile.lastName ?? ""}`.trim()
            : `Client (${booking.clientId.slice(-6)})`;

        const serviceName = service?.name ?? "Unknown Service";
        const serviceDate = formatDate(booking.dateBooked);
        const timeWindow = `${formatTime(booking.startTime)} → ${formatTime(booking.endTime)}`;

        await sendNotification(ctx, {
            userId: booking.clientId,
            title: "Service Started 🎬",
            body: "Your service has begun!",
            type: "BOOKING",
            meta: { screen: "booking_detail", id: bookingId },
            metaUser: creativeId,
        });

        // ── Telegram → BOOKINGS ───────────────────────────────────
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `🎬 SERVICE STARTED`,
                    ``,
                    `📋 Order No:   ${booking.orderNo}`,
                    `🆔 Booking ID: ${bookingId}`,
                    `🎨 Creative:   ${creativeName}`,
                    `👤 Client:     ${clientName}`,
                    `🛠 Service:    ${serviceName}`,
                    `📅 Date:       ${serviceDate}`,
                    `🕐 Time:       ${timeWindow} (${booking.clientTimezone ?? "UTC"})`,
                    ``,
                    `⏱ Started at: ${new Date(now).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`,
                    `💰 Fully paid ✅`,
                ].join("\n"),
                category: "BOOKINGS",
            },
        );

        return { success: true };
    },
});

// ==========================================
// COMPLETE SERVICE (IN_PROGRESS → COMPLETED)
// ==========================================

export const completeService = mutation({
    args: {
        bookingId: v.id("bookings"),
        jobCompletionDocs: v.optional(
            v.array(
                v.object({
                    url: v.string(),
                    type: v.union(
                        v.literal("PHOTO"),
                        v.literal("VIDEO"),
                        v.literal("DOCUMENT"),
                    ),
                }),
            ),
        ),
    },
    handler: async (ctx, { bookingId, jobCompletionDocs }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) throwAppError("Not authenticated");

        const booking = await ctx.db.get(bookingId);
        if (!booking) throwAppError("Booking not found");
        if (booking.creativeId !== creativeId) throwAppError("Not authorized");
        if (booking.status !== "IN_PROGRESS")
            throwAppError("Cannot complete this booking");

        // Photos already attached on the booking count too
        const docs = jobCompletionDocs ?? booking.jobCompletionDocs ?? [];
        if (docs.length === 0) {
            throwAppError(
                "Add at least one completion photo before finishing the service.",
            );
        }

        const now = Date.now();

        const settled = booking.paymentPhase === "FULLY_SETTLED";
        await ctx.db.patch(bookingId, {
            status: "COMPLETED",
            // legacy bookings only; new flow is already settled
            ...(!settled && { paymentPhase: "FINAL_PENDING" as const }),
            completedAt: now,
            completedBy: "CREATIVE",
            jobCompletionDocs: docs,
            updatedAt: now,
        });

        // ── Fetch context ─────────────────────────────────────────
        const [creativeProfile, clientProfile, service] = await Promise.all([
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", creativeId))
                .first(),
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", booking.clientId))
                .first(),
            ctx.db.get(booking.serviceId),
        ]);

        const creativeName = creativeProfile
            ? `${creativeProfile.firstName ?? ""} ${creativeProfile.lastName ?? ""}`.trim()
            : `Creative (${creativeId.slice(-6)})`;

        const clientName = clientProfile
            ? `${clientProfile.firstName ?? ""} ${clientProfile.lastName ?? ""}`.trim()
            : `Client (${booking.clientId.slice(-6)})`;

        const serviceName = service?.name ?? "Unknown Service";
        const serviceDate = formatDate(booking.dateBooked);
        const timeWindow = `${formatTime(booking.startTime)} → ${formatTime(booking.endTime)}`;
        const docsCount = jobCompletionDocs?.length ?? 0;

        if (service) {
            await ctx.db.patch(service._id, {
                stats: {
                    ...service.stats,
                    timesCompleted: (service.stats?.timesCompleted || 0) + 1,
                },
            });
        }

        try {
            await sendNotification(ctx, {
                userId: booking.clientId,
                title: "Service Completed! ⭐",
                body: settled
                    ? `${creativeName} has marked your service as complete. How was your experience? Leave a review!`
                    : `${creativeName} has marked your service as complete. Please make your final payment to complete the booking. How was your experience? Leave a review!`,
                type: "BOOKING",
                meta: { screen: "booking_review", id: bookingId },
                metaUser: creativeId,
            });
        } catch (e) {
            console.error("[completeService] notification failed", e);
        }

        // ── Telegram → BOOKINGS ───────────────────────────────────
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `✅ SERVICE COMPLETED — By Creative`,
                    ``,
                    `📋 Order No:   ${booking.orderNo}`,
                    `🆔 Booking ID: ${bookingId}`,
                    `🎨 Creative:   ${creativeName}`,
                    `👤 Client:     ${clientName}`,
                    `🛠 Service:    ${serviceName}`,
                    `📅 Date:       ${serviceDate}`,
                    `🕐 Time:       ${timeWindow} (${booking.clientTimezone ?? "UTC"})`,
                    ``,
                    `📎 Completion Docs: ${docsCount} file${docsCount !== 1 ? "s" : ""} uploaded`,
                    settled
                        ? `💰 Payment: fully settled before service`
                        : `💰 Final Payment Due: ${formatCents(booking.remainingDueAmount)}`,
                    ``,
                    `ℹ️ Awaiting client review.`,
                ].join("\n"),
                category: "BOOKINGS",
            },
        );

        return { success: true };
    },
});

// ==========================================
// CANCEL BOOKING (Creative side)
// ==========================================

export const cancelBooking = mutation({
    args: {
        bookingId: v.id("bookings"),
        reason: v.string(),
    },
    handler: async (ctx, { bookingId, reason }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) throwAppError("Not authenticated");

        const booking = await ctx.db.get(bookingId);
        if (!booking) throwAppError("Booking not found");
        if (booking.creativeId !== creativeId) throwAppError("Not authorized");

        // Can only cancel if not completed or already cancelled
        if (booking.status === "COMPLETED" || booking.status === "CANCELLED") {
            throwAppError("Cannot cancel this booking");
        }
        // Cancelling refunds money, so not once the work has started or while
        // a dispute is being reviewed
        if (booking.status === "IN_PROGRESS" || booking.status === "DISPUTE") {
            throwAppError(
                "This booking can't be cancelled now. Please open a dispute or contact support.",
            );
        }

        await ctx.db.patch(bookingId, {
            status: "CANCELLED",
            cancel: { by: creativeId, reason, date: Date.now() },
            updatedAt: Date.now(),
        });

        // Refund the client and take the creative's share back
        await queueCancellationRefund(ctx, booking, "CREATIVE");

        // Cancelling a booking they accepted costs the creative a strike
        await recordCancellationStrike(ctx, booking);

        // ── Fetch context ─────────────────────────────────────────
        const [creativeProfile, clientProfile, service] = await Promise.all([
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", creativeId))
                .first(),
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", booking.clientId))
                .first(),
            ctx.db.get(booking.serviceId),
        ]);

        const creativeName = creativeProfile
            ? `${creativeProfile.firstName ?? ""} ${creativeProfile.lastName ?? ""}`.trim()
            : `Creative (${creativeId.slice(-6)})`;

        const clientName = clientProfile
            ? `${clientProfile.firstName ?? ""} ${clientProfile.lastName ?? ""}`.trim()
            : `Client (${booking.clientId.slice(-6)})`;

        const serviceName = service?.name ?? "Unknown Service";
        const serviceDate = formatDate(booking.dateBooked);
        const timeWindow = `${formatTime(booking.startTime)} → ${formatTime(booking.endTime)}`;

        if (service) {
            await ctx.db.patch(service._id, {
                stats: {
                    ...service.stats,
                    timesCancelled: (service.stats?.timesCancelled || 0) + 1,
                },
            });
        }

        await sendNotification(ctx, {
            userId: booking.clientId,
            title: "Booking Cancelled",
            body: `Your booking was cancelled by the creative. Reason: ${reason}`,
            type: "BOOKING",
            meta: {
                screen: "booking_detail",
                id: bookingId,
                action: "CANCELLED",
            },
            metaUser: creativeId,
        });

        // ── Telegram → BOOKINGS ───────────────────────────────────
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `❌ BOOKING CANCELLED — By Creative`,
                    ``,
                    `📋 Order No:   ${booking.orderNo}`,
                    `🆔 Booking ID: ${bookingId}`,
                    `🎨 Creative:   ${creativeName}`,
                    `👤 Client:     ${clientName}`,
                    `🛠 Service:    ${serviceName}`,
                    `📅 Date:       ${serviceDate}`,
                    `🕐 Time:       ${timeWindow} (${booking.clientTimezone ?? "UTC"})`,
                    ``,
                    `📝 Reason: ${reason}`,
                    `💰 Payment Phase: ${booking.paymentPhase}`,
                    hasClientPaid(booking.paymentPhase)
                        ? `⚠️ Client has already paid (${booking.paymentPhase}). Review refund.`
                        : `ℹ️ No payment was taken.`,
                ]
                    .filter(Boolean)
                    .join("\n"),
                category: "BOOKINGS",
            },
        );

        return { success: true, status: "CANCELLED", reason };
    },
});

// ==========================================
// UPDATE JOB COMPLETION DOCS (Creative side)
// ==========================================

export const updateJobCompletionDocs = mutation({
    args: {
        bookingId: v.id("bookings"),
        docs: v.array(
            v.object({
                url: v.string(),
                type: v.union(
                    v.literal("PHOTO"),
                    v.literal("VIDEO"),
                    v.literal("DOCUMENT"),
                ),
            }),
        ),
    },
    handler: async (ctx, args) => {
        const userId = await requireAuthUserId(ctx);
        const booking = await ctx.db.get(args.bookingId);
        if (!booking) throwAppError("Booking not found");
        if (booking.creativeId !== userId) throwAppError("Unauthorized");

        if (booking.status !== "IN_PROGRESS") {
            throwAppError(
                "Completion photos can only be changed while the service is in progress.",
            );
        }

        await ctx.db.patch(args.bookingId, {
            jobCompletionDocs: args.docs,
            updatedAt: Date.now(),
        });

        return { success: true };
    },
});

// ==========================================
// BOOKINGS LIST, A PAGE AT A TIME
// ==========================================

export const getCreativeBookingsPaginated = query({
    args: {
        paginationOpts: paginationOptsValidator,
        status: v.optional(BookingStatusUnion),
    },
    handler: async (ctx, { paginationOpts, status }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) return { page: [], isDone: true, continueCursor: "" };

        const bookings = ctx.db.query("bookings");
        const result = await (
            status
                ? bookings.withIndex("by_creative_status", q =>
                      q.eq("creativeId", creativeId).eq("status", status),
                  )
                : bookings.withIndex("by_creative", q =>
                      q.eq("creativeId", creativeId),
                  )
        )
            .order("desc")
            .paginate(paginationOpts);

        const page = await Promise.all(
            result.page.map(async b => {
                const { booking, service, person } = await toBookingCard(
                    ctx,
                    b,
                    b.clientId,
                );
                return { ...booking, service, client: person };
            }),
        );
        return { ...result, page };
    },
});

/** How many bookings are waiting in each tab the badge counts. */
export const getCreativeBookingCounts = query({
    args: {},
    handler: async ctx => {
        const creativeId = await getAuthUserId(ctx);
        const counts: Partial<Record<Doc<"bookings">["status"], number>> = {};
        if (!creativeId) return counts;

        for (const status of CREATIVE_ACTION_STATUSES) {
            const rows = await ctx.db
                .query("bookings")
                .withIndex("by_creative_status", q =>
                    q.eq("creativeId", creativeId).eq("status", status),
                )
                .collect();
            counts[status] = rows.length;
        }
        return counts;
    },
});

/** A creative's bookings between two days, for the calendar. */
export const getCreativeCalendar = query({
    args: { from: v.number(), to: v.number() },
    handler: async (ctx, { from, to }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) return [];

        const bookings = await ctx.db
            .query("bookings")
            .withIndex("by_creative_date", q =>
                q
                    .eq("creativeId", creativeId)
                    .gte("dateBooked", from)
                    .lt("dateBooked", to),
            )
            .collect();

        return Promise.all(
            bookings
                // Only what is still on
                .filter(
                    b => b.status !== "CANCELLED" && b.status !== "REFUNDED",
                )
                .sort(
                    (a, b) =>
                        a.dateBooked - b.dateBooked ||
                        a.startTime - b.startTime,
                )
                .map(async b => {
                    const { booking, service, person } = await toBookingCard(
                        ctx,
                        b,
                        b.clientId,
                    );
                    return { ...booking, service, client: person };
                }),
        );
    },
});
