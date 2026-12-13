import type { MutationCtx, QueryCtx } from "../../_generated/server";

/** A number from the admin settings, or the fallback when it isn't set. */
export async function getConfigNumber(
    ctx: QueryCtx | MutationCtx,
    key: string,
    fallback: number,
) {
    const row = await ctx.db
        .query("systemConfig")
        .withIndex("by_key", q => q.eq("key", key))
        .unique();

    const n = Number(row?.value);
    return Number.isFinite(n) ? n : fallback;
}
