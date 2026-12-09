import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { sendNotification } from "../../lib/notifications";
import { SUSPENSION_DAYS } from "../strikes";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Sets the profile (and creative profile, so they drop out of search) to a status. */
async function setAccountStatus(
    ctx: MutationCtx,
    userId: string,
    status: "ACTIVE" | "SUSPENDED",
) {
    const profile = await ctx.db
        .query("profiles")
        .withIndex("by_userId", q => q.eq("userId", userId))
        .first();
    if (profile) {
        await ctx.db.patch(profile._id, {
            accountStatus: status,
            updatedAt: Date.now(),
        });
    }

    const creative = await ctx.db
        .query("creativeProfiles")
        .withIndex("by_userId", q => q.eq("userId", userId))
        .first();
    if (creative) {
        await ctx.db.patch(creative._id, { accountStatus: status });
    }
}

/** The suspension that is in force for a user right now, if any. */
export async function getActiveSuspension(ctx: MutationCtx, userId: string) {
    return await ctx.db
        .query("userSuspensions")
        .withIndex("by_userId", q => q.eq("userId", userId))
        .filter(q => q.eq(q.field("status"), "ACTIVE"))
        .first();
}

/** Suspends an account for reaching the strike limit. */
export async function suspendForStrikes(
    ctx: MutationCtx,
    userId: string,
    reason: string,
) {
    const now = Date.now();
    const end = now + SUSPENSION_DAYS * DAY_MS;

    await ctx.db.insert("userSuspensions", {
        userId,
        reason,
        lengthInDays: SUSPENSION_DAYS,
        start: now,
        end,
        status: "ACTIVE",
        source: "STRIKES",
    });
    await setAccountStatus(ctx, userId, "SUSPENDED");
    return end;
}

/**
 * Ends a suspension, either because its time is up (EXPIRED) or because
 * someone lifted it early (REVOKED). The account comes back unless another
 * suspension is still running. After a strike suspension runs its course the
 * strikes are cleared, so the creative starts fresh.
 */
export async function liftSuspension(
    ctx: MutationCtx,
    suspension: Doc<"userSuspensions">,
    status: "EXPIRED" | "REVOKED",
) {
    await ctx.db.patch(suspension._id, { status });

    const stillSuspended = await getActiveSuspension(ctx, suspension.userId);
    if (!stillSuspended) {
        await setAccountStatus(ctx, suspension.userId, "ACTIVE");
    }

    if (suspension.source === "STRIKES" && status === "EXPIRED") {
        const strikes = await ctx.db
            .query("creativeStrikes")
            .withIndex("by_creative", q =>
                q.eq("creativeId", suspension.userId),
            )
            .collect();
        for (const strike of strikes) {
            if (strike.removedAt) continue;
            await ctx.db.patch(strike._id, {
                removedAt: Date.now(),
                removedNote: "Cleared when the suspension ended",
            });
        }
    }

    if (!stillSuspended) {
        await sendNotification(ctx, {
            userId: suspension.userId,
            title: "Your account is active again",
            body:
                status === "EXPIRED"
                    ? "Your suspension has ended and your strikes were cleared. Please keep your bookings to avoid another one."
                    : "Your suspension was lifted. You can use Wondar again.",
            type: "GENERAL",
        });
    }
}
