import { SUSPENSION_DAYS } from "../constants/strikes";
import { DAY_MS } from "../constants/time";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internal } from "../../_generated/api";
import { sendNotification } from "../../lib/notifications";
import { DEBT_LIMIT_DAYS } from "../constants/debts";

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
    liftedBy?: string,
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

    // Tell the team every time one ends, with why
    await ctx.scheduler.runAfter(
        0,
        internal.lib.appActions.notifications.sendTelegramNotification,
        {
            text: [
                `🔓 SUSPENSION ENDED`,
                ``,
                `User ID: ${suspension.userId}`,
                `📌 Type: ${suspension.source ?? "ADMIN"}`,
                `📝 Was suspended for: ${suspension.reason}`,
                status === "EXPIRED"
                    ? `⏰ Ended because the time was up`
                    : `👤 Lifted early by ${liftedBy ?? "an admin"}`,
                stillSuspended
                    ? `⚠️ Still suspended: another suspension is active`
                    : `✅ Account is active again`,
            ].join("\n"),
            category: "ACCOUNTS",
        },
    );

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

/** Disables an account until the creative's unpaid refund debt is settled. */
export async function suspendForDebt(
    ctx: MutationCtx,
    userId: string,
    owedCents: number,
) {
    const now = Date.now();
    await ctx.db.insert("userSuspensions", {
        userId,
        reason: `A refund debt of $${(owedCents / 100).toFixed(2)} has been unpaid for ${DEBT_LIMIT_DAYS} days`,
        // No fixed end: it lasts until the debt is settled. The far date is only
        // so the expiry job never picks it up.
        lengthInDays: 3650,
        start: now,
        end: now + 3650 * DAY_MS,
        status: "ACTIVE",
        source: "DEBT",
    });
    await setAccountStatus(ctx, userId, "SUSPENDED");
}

/** Brings an account back once its last open debt is settled or written off. */
export async function liftDebtSuspensionIfClear(
    ctx: MutationCtx,
    userId: string,
) {
    const stillOwes = await ctx.db
        .query("creativeDebts")
        .withIndex("by_creative_status", q =>
            q.eq("creativeId", userId).eq("status", "OPEN"),
        )
        .first();
    if (stillOwes) return;

    const suspension = await ctx.db
        .query("userSuspensions")
        .withIndex("by_userId", q => q.eq("userId", userId))
        .filter(q =>
            q.and(
                q.eq(q.field("status"), "ACTIVE"),
                q.eq(q.field("source"), "DEBT"),
            ),
        )
        .first();
    if (suspension) await liftSuspension(ctx, suspension, "REVOKED");
}
