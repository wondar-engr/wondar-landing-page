import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

/** A booking with what a list card shows about the other person. */
export async function toBookingCard(
    ctx: QueryCtx,
    booking: Doc<"bookings">,
    otherUserId: string,
) {
    const [service, profile] = await Promise.all([
        ctx.db.get(booking.serviceId),
        ctx.db
            .query("profiles")
            .withIndex("by_userId", q => q.eq("userId", otherUserId))
            .first(),
    ]);

    return {
        booking,
        service: service
            ? { name: service.name, banners: service.banners }
            : null,
        person: profile
            ? {
                  firstName: profile.firstName,
                  lastName: profile.lastName,
                  avatar: profile.avatar,
              }
            : null,
    };
}
