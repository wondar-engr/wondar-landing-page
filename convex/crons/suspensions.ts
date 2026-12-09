import { internalMutation } from "../_generated/server";
import { liftSuspension } from "../utils/helpers/suspensions";

/** Ends suspensions whose time is up and brings the accounts back. */
export const endExpiredSuspensions = internalMutation({
    args: {},
    handler: async ctx => {
        const now = Date.now();

        const due = await ctx.db
            .query("userSuspensions")
            .withIndex("by_status_end", q =>
                q.eq("status", "ACTIVE").lte("end", now),
            )
            .collect();

        for (const suspension of due) {
            await liftSuspension(ctx, suspension, "EXPIRED");
        }
    },
});
