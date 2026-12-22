import { paginationOptsValidator } from "convex/server";
import { toBookingCard } from "../../../utils/helpers/bookingLists";
import { CLIENT_ACTION_STATUSES } from "../../../utils/constants/bookingBadges";
import type { Doc } from "../../../_generated/dataModel";
import { mutation, query, QueryCtx } from "../../../_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "../../../auth";
import { sendNotification } from "../../notifications";
import { BookingStatusUnion } from "../../../../convex/unions";
import {
    formatCents,
    formatDate,
    formatTime,
    hasClientPaid,
} from "@convex/utils/helpers/bookings";
import { internal } from "@convex/_generated/api";
import { checkAndFlagCancellations } from "@convex/utils/helpers/cancellations";
import { throwAppError } from "@convex/utils/helpers/error";
import { getTravelCost } from "../../../utils/helpers/travel";
import { getConfigNumber } from "../../../utils/helpers/config";
import {
    resolveBookingLocation,
    visibleLocation,
} from "../../../utils/helpers/bookingLocation";
import { BookingLocationModeUnion } from "../../../validators/unions/bookings";
import { PlaceValidator } from "../../../validators/place";
import { queueCancellationRefund } from "../../../utils/helpers/cancellationRefund";
import { getPaidTax } from "../../../utils/helpers/bookingMoney";
import { bookingPrice } from "../../../utils/bookingPrice";

// ==========================================
// HELPERS
// ==========================================

async function generateOrderNo(ctx: QueryCtx): Promise<string> {
    const bookings = await ctx.db.query("bookings").collect();
    const nextNum = bookings.length + 1001;
    return `WND-${nextNum}`;
}


// ==========================================
// CREATE BOOKING
// ==========================================

export const createBooking = mutation({
    args: {
        creativeId: v.string(),
        serviceId: v.id("services"),
        dateBooked: v.number(),
        startTime: v.number(),
        note: v.optional(v.string()),
        clientTimezone: v.string(), // IANA timezone from device
        // Where it happens. Only needed when the creative can travel.
        locationMode: v.optional(BookingLocationModeUnion),
        clientLocation: v.optional(PlaceValidator),
    },
    handler: async (ctx, args) => {
        const clientId = await getAuthUserId(ctx);
        if (!clientId) throwAppError("Not authenticated");

        const service = await ctx.db.get(args.serviceId);
        if (!service) throwAppError("Service not found");

        const creative = await ctx.db
            .query("creativeProfiles")
            .withIndex("by_userId", q => q.eq("userId", args.creativeId))
            .first();
        if (!creative) throwAppError("Creative not found");

        // Where it happens, checked against what the service offers
        const location = resolveBookingLocation({
            service,
            creative,
            mode: args.locationMode,
            clientPlace: args.clientLocation,
        });

        if (service.userId !== args.creativeId) {
            throwAppError("Service does not belong to this creative");
        }

        // Calculate fees
        const serviceFee = service.serviceFee;
        const bookingFee = service.bookingFee;
        const endTime = args.startTime + service.duration;

        if (!Number.isInteger(serviceFee) || serviceFee <= 0) {
            throwAppError("Invalid service fee");
        }
        if (!Number.isInteger(bookingFee) || bookingFee < 0) {
            throwAppError("Invalid booking fee");
        }

        // Pull live config, then snapshot into booking
        const clientFeePercent = await getConfigNumber(
            ctx,
            "platform_fee_percent_client",
            5,
        );
        const creativeFeePercent = await getConfigNumber(
            ctx,
            "platform_fee_percent_creative",
            15,
        );
        const minBookingPercent = await getConfigNumber(
            ctx,
            "booking_fee_percent_min",
            20,
        );
        const maxBookingPercent = await getConfigNumber(
            ctx,
            "booking_fee_percent_max",
            50,
        );
        const currencyCfg = await ctx.db
            .query("systemConfig")
            .withIndex("by_key", q => q.eq("key", "default_currency"))
            .unique();

        const currency = String(currencyCfg?.value ?? "usd").toLowerCase();

        // Validate booking fee against configured band
        const minBookingFee = Math.ceil((serviceFee * minBookingPercent) / 100);
        const maxBookingFee = Math.floor(
            (serviceFee * maxBookingPercent) / 100,
        );

        if (bookingFee < minBookingFee || bookingFee > maxBookingFee) {
            throwAppError(
                `Booking fee must be between ${minBookingPercent}% and ${maxBookingPercent}% of service fee.`,
            );
        }
        // Only when the creative drives to the client
        const travel =
            location?.mode === "AT_CLIENT"
                ? await getTravelCost(ctx, creative.workAddress, location)
                : null;
        const travelFee = travel?.travelFee ?? 0;

        const platformClientFeeAmount =
            Math.round((serviceFee * clientFeePercent) / 100) +
            (travel?.cardFee ?? 0);
        const platformCreativeFeeAmount = Math.round(
            (serviceFee * creativeFeePercent) / 100,
        );

        // What is paid after acceptance, and what is paid before the service
        const price = bookingPrice({
            serviceFee,
            bookingFee,
            platformFee: platformClientFeeAmount,
            travelFee,
        });
        const upfrontChargeAmount = price.dueNowBeforeTax;
        const remainingDueAmount = price.dueLaterBeforeTax;

        const orderNo = await generateOrderNo(ctx);

        const bookingId = await ctx.db.insert("bookings", {
            orderNo,
            clientId,
            creativeId: args.creativeId,
            serviceId: args.serviceId,
            dateBooked: args.dateBooked,
            startTime: args.startTime,
            endTime,
            status: "PENDING",
            clientTimezone: args.clientTimezone, // snapshot at time of booking

            // Snapshot pricing
            currency,
            serviceFee,
            bookingFee,
            tax: 0,
            proposedTotal: serviceFee, // total service value, not “pay now”

            platformClientFeePercent: clientFeePercent,
            platformCreativeFeePercent: creativeFeePercent,
            platformClientFeeAmount,
            platformCreativeFeeAmount,

            upfrontChargeAmount,
            remainingDueAmount,
            paymentPhase: "NONE",
            travelFee: travel?.travelFee,
            travelMiles: travel?.miles,

            note: args.note,
            location,
            jobCompletionDocs: [],
            updatedAt: Date.now(),

            // Rescheduling details
            rescheduleStatus: "NONE",
            rescheduleCount: 0,
            rescheduleHistory: [],
        });

        // ── Fetch names for notifications ─────────────────────────
        const [clientProfile, creativeProfile] = await Promise.all([
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", clientId))
                .first(),
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", args.creativeId))
                .first(),
        ]);

        const clientName = clientProfile
            ? `${clientProfile.firstName || ""} ${clientProfile.lastName || ""}`.trim()
            : "A client";

        const creativeName = creativeProfile
            ? `${creativeProfile.firstName ?? ""} ${creativeProfile.lastName ?? ""}`.trim()
            : `Creative (${args.creativeId.slice(-6)})`;

        const serviceDate = formatDate(args.dateBooked);
        const timeWindow = `${formatTime(args.startTime)} → ${formatTime(endTime)}`;

        // Notify creative
        await sendNotification(ctx, {
            userId: args.creativeId,
            title: "New Booking Request! 📅",
            body: `${clientName} wants to book ${service.name}.`,
            type: "BOOKING",
            meta: { screen: "booking_detail", id: bookingId },
            metaUser: clientId,
        });

        // ── Telegram → BOOKINGS ───────────────────────────────────
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `📅 NEW BOOKING REQUEST`,
                    ``,
                    `📋 Order No:   ${orderNo}`,
                    `🆔 Booking ID: ${bookingId}`,
                    `🎨 Creative:   ${creativeName}`,
                    `👤 Client:     ${clientName}`,
                    `🛠 Service:    ${service.name}`,
                    `📅 Date:       ${serviceDate}`,
                    `🕐 Time:       ${timeWindow} (${args.clientTimezone ?? "UTC"})`,
                    ``,
                    `💰 Pricing Breakdown`,
                    `   Service Fee:     ${formatCents(serviceFee)}`,
                    `   Booking Fee:     ${formatCents(bookingFee)}`,
                    travel
                        ? `   Travel Fee:      ${formatCents(travelFee)} (${travel.miles} miles each way)`
                        : null,
                    `   Platform Fee:    ${formatCents(platformClientFeeAmount)} (client ${clientFeePercent}%${travel ? " + card processing on travel" : ""})`,
                    `   Due Now:         ${formatCents(upfrontChargeAmount)}`,
                    `   Due Before Service:       ${formatCents(remainingDueAmount)}`,
                    ``,
                    args.note ? `📝 Note: ${args.note}` : null,
                    `ℹ️ Awaiting creative acceptance.`,
                ]
                    .filter(Boolean)
                    .join("\n"),
                category: "BOOKINGS",
            },
        );

        return {
            bookingId,
            orderNo,
            currency,
            serviceFee,
            bookingFee,
            platformClientFeeAmount,
            dueNow: upfrontChargeAmount,
            dueBeforeService: remainingDueAmount,
            dueAfterCompletion: remainingDueAmount,
        };
    },
});

// ==========================================
// TRAVEL FEE, BEFORE BOOKING
// ==========================================

/** What the creative's drive to this address would cost. Null when unknown. */
export const getTravelQuote = query({
    args: {
        creativeId: v.string(),
        clientLocation: PlaceValidator,
    },
    handler: async (ctx, { creativeId, clientLocation }) => {
        const creative = await ctx.db
            .query("creativeProfiles")
            .withIndex("by_userId", q => q.eq("userId", creativeId))
            .first();
        if (!creative) return null;

        return getTravelCost(ctx, creative.workAddress, clientLocation);
    },
});

// ==========================================
// GET BOOKING BY ID
// ==========================================

export const getBookingById = query({
    args: {
        bookingId: v.id("bookings"),
    },
    handler: async (ctx, { bookingId }) => {
        const booking = await ctx.db.get(bookingId);
        if (!booking) return null;

        const service = await ctx.db.get(booking.serviceId);

        const creativeProfile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", q => q.eq("userId", booking.creativeId))
            .first();

        const creative = await ctx.db
            .query("creativeProfiles")
            .withIndex("by_userId", q => q.eq("userId", booking.creativeId))
            .first();

        const clientProfile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", q => q.eq("userId", booking.clientId))
            .first();

        return {
            ...booking,
            paidTax: await getPaidTax(ctx, bookingId),
            // The exact address is only shown once the booking is accepted
            location: visibleLocation(booking),
            service: service
                ? {
                      name: service.name,
                      duration: service.duration,
                      banners: service.banners,
                  }
                : null,
            creative: creativeProfile
                ? {
                      firstName: creativeProfile.firstName,
                      lastName: creativeProfile.lastName,
                      avatar: creativeProfile.avatar,
                      businessName: creative?.businessName,
                  }
                : null,
            client: clientProfile
                ? {
                      firstName: clientProfile.firstName,
                      lastName: clientProfile.lastName,
                      avatar: clientProfile.avatar,
                  }
                : null,
        };
    },
});

// ==========================================
// GET CLIENT BOOKINGS
// ==========================================

export const getClientBookings = query({
    args: {
        status: v.optional(BookingStatusUnion),
        limit: v.optional(v.number()),
    },
    handler: async (ctx, { status, limit = 20 }) => {
        const clientId = await getAuthUserId(ctx);
        if (!clientId) return [];

        let bookings = await ctx.db
            .query("bookings")
            .withIndex("by_client", q => q.eq("clientId", clientId))
            .order("desc")
            .take(limit * 2);

        if (status) {
            bookings = bookings.filter(b => b.status === status);
        }

        const enriched = await Promise.all(
            bookings.slice(0, limit).map(async booking => {
                const service = await ctx.db.get(booking.serviceId);
                const creativeProfile = await ctx.db
                    .query("profiles")
                    .withIndex("by_userId", q =>
                        q.eq("userId", booking.creativeId),
                    )
                    .first();

                return {
                    ...booking,
                    service: service
                        ? { name: service.name, banners: service.banners }
                        : null,
                    creative: creativeProfile
                        ? {
                              firstName: creativeProfile.firstName,
                              lastName: creativeProfile.lastName,
                              avatar: creativeProfile.avatar,
                          }
                        : null,
                };
            }),
        );

        return enriched;
    },
});

// ==========================================
// GET AVAILABLE TIME SLOTS
// ==========================================

export const getAvailableTimeSlots = query({
    args: {
        creativeId: v.string(),
        serviceId: v.id("services"),
        dateBooked: v.number(),
        dayOfWeek: v.number(), // 0-6, sent from frontend
        // When rescheduling: the booking being moved, so it doesn't block its own slot
        excludeBookingId: v.optional(v.id("bookings")),
    },
    handler: async (
        ctx,
        { creativeId, serviceId, dateBooked, dayOfWeek, excludeBookingId },
    ) => {
        const service = await ctx.db.get(serviceId);
        if (!service) return [];

        // Use the dayOfWeek sent from frontend (already in client's timezone)
        // A service made from an accepted quote only stores the one quoted
        // day and time. For rescheduling, offer a normal daytime window on
        // any day; the creative still approves the new time.
        const dayAvailability =
            service.isAutoGenerated && !service.availabilityEditedAt
            ? { day: dayOfWeek, start: 8 * 60, end: 20 * 60, selected: true }
            : service.availability?.find(
                  a => a.day === dayOfWeek && a.selected,
              );

        if (!dayAvailability) return [];

        // Get existing bookings for this day
        const existingBookings = (
            await ctx.db
                .query("bookings")
                .withIndex("by_creative", q => q.eq("creativeId", creativeId))
                .filter(q =>
                    q.and(
                        q.eq(q.field("dateBooked"), dateBooked),
                        q.neq(q.field("status"), "CANCELLED"),
                    ),
                )
                .collect()
        ).filter(b => b._id !== excludeBookingId);

        const duration = service.duration;
        const buffer = service.bufferTime || 0;
        const slotInterval = duration + buffer;

        const slots: { start: number; end: number; booked: boolean }[] = [];

        let currentTime = dayAvailability.start;
        while (currentTime + duration <= dayAvailability.end) {
            const slotStart = currentTime;
            const slotEnd = currentTime + duration;

            // Only check if booked - let frontend handle "past time" logic
            const isBooked = existingBookings.some(
                booking =>
                    slotStart < booking.endTime && slotEnd > booking.startTime,
            );

            slots.push({
                start: slotStart,
                end: slotEnd,
                booked: isBooked,
            });

            currentTime += slotInterval;
        }

        return slots;
    },
});

// ==========================================
// CANCEL BOOKING
// ==========================================

export const cancelBooking = mutation({
    args: {
        bookingId: v.id("bookings"),
        reason: v.string(),
    },
    handler: async (ctx, { bookingId, reason }) => {
        const clientId = await getAuthUserId(ctx);
        if (!clientId) throwAppError("Not authenticated");

        const booking = await ctx.db.get(bookingId);
        if (!booking) throwAppError("Booking not found");

        if (booking.clientId !== clientId) throwAppError("Not authorized");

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
            cancel: { by: clientId, reason, date: Date.now() },
            updatedAt: Date.now(),
        });

        // Refund the client and take the creative's share back
        const refunding = await queueCancellationRefund(ctx, booking, "CLIENT");

        await checkAndFlagCancellations(
            ctx,
            clientId,
            "CLIENT",
            booking.orderNo,
        );

        // ── Fetch context ─────────────────────────────────────────
        const [clientProfile, creativeProfile, service] = await Promise.all([
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", clientId))
                .first(),
            ctx.db
                .query("profiles")
                .withIndex("by_userId", q => q.eq("userId", booking.creativeId))
                .first(),
            ctx.db.get(booking.serviceId),
        ]);

        const clientName = clientProfile
            ? `${clientProfile.firstName ?? ""} ${clientProfile.lastName ?? ""}`.trim()
            : `Client (${clientId.slice(-6)})`;

        const creativeName = creativeProfile
            ? `${creativeProfile.firstName ?? ""} ${creativeProfile.lastName ?? ""}`.trim()
            : `Creative (${booking.creativeId.slice(-6)})`;

        const serviceName = service?.name ?? "Unknown Service";
        const serviceDate = formatDate(booking.dateBooked);
        const timeWindow = `${formatTime(booking.startTime)} → ${formatTime(booking.endTime)}`;

        if (service) {
            await ctx.db.patch(booking.serviceId, {
                stats: {
                    ...service.stats,
                    timesCancelled: (service.stats?.timesCancelled || 0) + 1,
                },
            });
        }

        // ── Notify creative — more context ───────────────────────────────
        await sendNotification(ctx, {
            userId: booking.creativeId,
            title: "Booking Cancelled",
            body: `${clientName} cancelled their booking for ${serviceName} on ${serviceDate}.`,
            type: "BOOKING",
            meta: { screen: "booking_detail", id: bookingId },
            metaUser: clientId,
        });

        // ── Notify client — confirmation ──────────────────────────────────
        await sendNotification(ctx, {
            userId: clientId,
            title: "Booking Cancelled",
            body: `Your booking for ${serviceName} on ${serviceDate} has been cancelled. Order #${booking.orderNo}.`,
            type: "BOOKING",
            meta: { screen: "booking_detail", id: bookingId },
            metaUser: clientId,
        });

        // ── Telegram → BOOKINGS ───────────────────────────────────
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `❌ BOOKING CANCELLED — By Client`,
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
                    ``,
                    `💰 Payment Phase: ${booking.paymentPhase}`,
                    refunding
                        ? `↩️ Refund is being processed automatically.`
                        : hasClientPaid(booking.paymentPhase)
                          ? `⚠️ Marked paid (${booking.paymentPhase}) with no Stripe payment. Review.`
                          : `ℹ️ No payment was taken.`,
                ]
                    .filter(Boolean)
                    .join("\n"),
                category: "BOOKINGS",
            },
        );

        return { success: true };
    },
});

// ==========================================
// BOOKINGS LIST, A PAGE AT A TIME
// ==========================================

export const getClientBookingsPaginated = query({
    args: {
        paginationOpts: paginationOptsValidator,
        status: v.optional(BookingStatusUnion),
    },
    handler: async (ctx, { paginationOpts, status }) => {
        const clientId = await getAuthUserId(ctx);
        if (!clientId) return { page: [], isDone: true, continueCursor: "" };

        const bookings = ctx.db.query("bookings");
        const result = await (
            status
                ? bookings.withIndex("by_client_status", q =>
                      q.eq("clientId", clientId).eq("status", status),
                  )
                : bookings.withIndex("by_client", q =>
                      q.eq("clientId", clientId),
                  )
        )
            .order("desc")
            .paginate(paginationOpts);

        const page = await Promise.all(
            result.page.map(async b => {
                const { booking, service, person } = await toBookingCard(
                    ctx,
                    b,
                    b.creativeId,
                );
                return { ...booking, service, creative: person };
            }),
        );
        return { ...result, page };
    },
});

/** How many bookings are waiting in each tab the badge counts. */
export const getClientBookingCounts = query({
    args: {},
    handler: async ctx => {
        const clientId = await getAuthUserId(ctx);
        const counts: Partial<Record<Doc<"bookings">["status"], number>> = {};
        if (!clientId) return counts;

        for (const status of CLIENT_ACTION_STATUSES) {
            const rows = await ctx.db
                .query("bookings")
                .withIndex("by_client_status", q =>
                    q.eq("clientId", clientId).eq("status", status),
                )
                .collect();
            counts[status] = rows.length;
        }
        return counts;
    },
});
