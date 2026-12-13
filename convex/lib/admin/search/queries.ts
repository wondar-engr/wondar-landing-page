import type { SearchResult } from "../../../utils/types/search";
import { SEARCH_RESULTS_PER_KIND } from "../../../utils/constants/search";
import { v } from "convex/values";
import { query } from "../../../_generated/server";
import { hasAccess, isAdminRole } from "../../../utils/access";
import { profileName } from "../../../utils/helpers/adminAlerts";
import { getAuthUserProfile } from "../../../utils/helpers/auth";

/** Bookings, people and services matching a term, for the top search bar. */
export const searchAll = query({
    args: { term: v.string() },
    handler: async (ctx, { term }): Promise<SearchResult[]> => {
        const me = await getAuthUserProfile(ctx);
        if (!me || !isAdminRole(me.role)) return [];

        const needle = term.trim().toLowerCase().replace(/^#/, "");
        if (needle.length < 2) return [];
        const has = (...values: (string | undefined)[]) =>
            values.some(value => value?.toLowerCase().includes(needle));

        const results: SearchResult[] = [];

        if (hasAccess(me.role, "bookings")) {
            const bookings = await ctx.db.query("bookings").order("desc").collect();
            for (const b of bookings
                .filter(b => has(b.orderNo))
                .slice(0, SEARCH_RESULTS_PER_KIND)) {
                const service = await ctx.db.get(b.serviceId);
                results.push({
                    kind: "BOOKING",
                    id: b._id,
                    title: `#${b.orderNo}`,
                    detail: `${service?.name ?? "Deleted service"} · ${b.status.replace("_", " ").toLowerCase()}`,
                    path: `/dashboard/bookings/${b._id}`,
                });
            }
        }

        if (hasAccess(me.role, "users")) {
            const profiles = await ctx.db.query("profiles").collect();
            for (const p of profiles
                .filter(p =>
                    has(
                        `${p.firstName ?? ""} ${p.lastName ?? ""}`,
                        p.email,
                        p.phoneNumber,
                        p.tag,
                    ),
                )
                .slice(0, SEARCH_RESULTS_PER_KIND)) {
                results.push({
                    kind: "USER",
                    id: p._id,
                    title: profileName(p),
                    detail: p.email,
                    path: `/dashboard/users/${p._id}`,
                });
            }
        }

        if (hasAccess(me.role, "services")) {
            const services = await ctx.db.query("services").collect();
            for (const s of services
                .filter(s => !s.deleteStatus && has(s.name))
                .slice(0, SEARCH_RESULTS_PER_KIND)) {
                results.push({
                    kind: "SERVICE",
                    id: s._id,
                    title: s.name,
                    detail: s.status.toLowerCase(),
                    path: `/dashboard/services/${s._id}`,
                });
            }
        }

        return results;
    },
});
