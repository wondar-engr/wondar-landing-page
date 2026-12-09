import { v } from "convex/values";
import { internalQuery, QueryCtx } from "../../_generated/server";
import { profileName } from "../../utils/helpers/adminAlerts";

/**
 * Looks up readable names for the ids that Telegram messages mention, so the
 * team sees "WND-1011 · Haircut · creative Jane Doe" instead of a long id.
 */

async function nameOf(ctx: QueryCtx, userId: string): Promise<string> {
    const profile = await ctx.db
        .query("profiles")
        .withIndex("by_userId", q => q.eq("userId", userId))
        .first();
    return profile ? profileName(profile) : "unknown user";
}

export interface BookingNames {
    orderNo: string;
    service: string;
    creative: string;
    client: string;
}

export interface QuoteNames {
    title: string;
    creative: string;
    client: string;
}

export interface MentionedNames {
    bookings: Record<string, BookingNames>;
    quotes: Record<string, QuoteNames>;
    users: Record<string, string>;
}

export const describeIds = internalQuery({
    args: {
        bookingIds: v.array(v.string()),
        quoteIds: v.array(v.string()),
        userIds: v.array(v.string()),
    },
    handler: async (ctx, args): Promise<MentionedNames> => {
        const found: MentionedNames = { bookings: {}, quotes: {}, users: {} };

        for (const raw of args.bookingIds) {
            const id = ctx.db.normalizeId("bookings", raw);
            const booking = id ? await ctx.db.get(id) : null;
            if (!booking) continue;
            const service = await ctx.db.get(booking.serviceId);
            found.bookings[raw] = {
                orderNo: booking.orderNo,
                service: service?.name ?? "Unknown service",
                creative: await nameOf(ctx, booking.creativeId),
                client: await nameOf(ctx, booking.clientId),
            };
        }

        for (const raw of args.quoteIds) {
            const id = ctx.db.normalizeId("quotes", raw);
            const quote = id ? await ctx.db.get(id) : null;
            if (!quote) continue;
            found.quotes[raw] = {
                title: quote.title,
                creative: await nameOf(ctx, quote.creativeId),
                client: await nameOf(ctx, quote.clientId),
            };
        }

        for (const raw of args.userIds) {
            found.users[raw] = await nameOf(ctx, raw);
        }

        return found;
    },
});
