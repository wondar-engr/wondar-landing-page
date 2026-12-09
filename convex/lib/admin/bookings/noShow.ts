import { v } from "convex/values";
import { mutation } from "../../../_generated/server";
import { requireAccessProfile } from "../../../utils/helpers/auth";
import { throwAppError } from "../../../utils/helpers/error";
import { queueCancellationRefund } from "../../../utils/helpers/cancellationRefund";
import { recordNoShowStrike } from "../../../utils/helpers/strikes";
import { sendNotification } from "../../notifications";

/**
 * An admin confirms the creative did not show up. The booking is cancelled,
 * the client is refunded in full (platform fee included), the creative's share
 * is taken back (any shortfall becomes a debt) and the creative gets strikes.
 */
export const confirmCreativeNoShow = mutation({
  args: { bookingId: v.id("bookings"), note: v.string() },
  handler: async (ctx, { bookingId, note }) => {
    const admin = await requireAccessProfile(ctx, "payments");

    const booking = await ctx.db.get(bookingId);
    if (!booking) throwAppError("Booking not found");
    if (
      booking.status !== "DISPUTE" ||
      booking.disputeReason !== "CREATIVE_NO_SHOW"
    ) {
      throwAppError("This booking isn't waiting on a creative no-show.");
    }

    const now = Date.now();
    await ctx.db.patch(bookingId, {
      status: "CANCELLED",
      cancelledAt: now,
      cancelReason: "CREATIVE_NO_SHOW",
      cancel: {
        by: booking.creativeId,
        reason: "Creative did not show up",
        date: now,
      },
      disputeResolution: {
        resolvedBy: admin.email,
        resolvedAt: now,
        outcome: "CLIENT_FAVORED",
        note,
      },
      updatedAt: now,
    });

    // Full refund to the client, creative's share back, shortfall as a debt
    await queueCancellationRefund(ctx, booking, "CREATIVE");
    await recordNoShowStrike(ctx, booking);

    await sendNotification(ctx, {
      userId: booking.clientId,
      title: "Your refund is on its way",
      body: "We're sorry the creative didn't show up. You're getting everything you paid back.",
      type: "BOOKING",
      meta: { screen: "booking_detail", id: bookingId },
    });

    return { ok: true };
  },
});
