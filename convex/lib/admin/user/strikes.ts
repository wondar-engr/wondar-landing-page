import { v } from "convex/values";
import { mutation, query } from "../../../_generated/server";
import { requireAccessProfile } from "../../../utils/helpers/auth";
import { countStrikes, getActiveStrikes } from "../../../utils/helpers/strikes";
import {
  getActiveSuspension,
  liftSuspension,
} from "../../../utils/helpers/suspensions";
import { STRIKE_LIMIT, STRIKE_WINDOW_MS } from "../../../utils/strikes";

/** A creative's strikes, newest first, with whether each still counts. */
export const getUserStrikes = query({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    await requireAccessProfile(ctx, "users");

    const all = await ctx.db
      .query("creativeStrikes")
      .withIndex("by_creative", (q) => q.eq("creativeId", userId))
      .collect();
    const now = Date.now();

    const strikes = await Promise.all(
      all
        .sort((a, b) => b._creationTime - a._creationTime)
        .map(async (strike) => {
          const booking = await ctx.db.get(strike.bookingId);
          return {
            ...strike,
            orderNo: booking?.orderNo,
            counts:
              !strike.removedAt &&
              strike._creationTime >= now - STRIKE_WINDOW_MS,
            expiresAt: strike._creationTime + STRIKE_WINDOW_MS,
          };
        }),
    );

    const active = await getActiveStrikes(ctx, userId);
    return {
      strikes,
      activeStrikes: countStrikes(active),
      limit: STRIKE_LIMIT,
    };
  },
});

/** After strikes are removed, lifts a strike suspension that no longer applies. */
async function liftIfBelowLimit(
  ctx: Parameters<typeof getActiveSuspension>[0],
  userId: string,
) {
  const remaining = countStrikes(await getActiveStrikes(ctx, userId));
  if (remaining >= STRIKE_LIMIT) return false;

  const suspension = await getActiveSuspension(ctx, userId);
  if (suspension?.source !== "STRIKES") return false;

  await liftSuspension(ctx, suspension, "REVOKED");
  return true;
}

/** Removes one strike, for example after an appeal. */
export const removeStrike = mutation({
  args: { strikeId: v.id("creativeStrikes"), note: v.string() },
  handler: async (ctx, { strikeId, note }) => {
    const admin = await requireAccessProfile(ctx, "users");
    const strike = await ctx.db.get(strikeId);
    if (!strike || strike.removedAt) return { liftedSuspension: false };

    await ctx.db.patch(strikeId, {
      removedAt: Date.now(),
      removedNote: `${note} (by ${admin.email})`,
    });

    return { liftedSuspension: await liftIfBelowLimit(ctx, strike.creativeId) };
  },
});

/** Removes all of a creative's current strikes. */
export const clearStrikes = mutation({
  args: { userId: v.string(), note: v.string() },
  handler: async (ctx, { userId, note }) => {
    const admin = await requireAccessProfile(ctx, "users");

    for (const strike of await getActiveStrikes(ctx, userId)) {
      await ctx.db.patch(strike._id, {
        removedAt: Date.now(),
        removedNote: `${note} (by ${admin.email})`,
      });
    }

    return { liftedSuspension: await liftIfBelowLimit(ctx, userId) };
  },
});
