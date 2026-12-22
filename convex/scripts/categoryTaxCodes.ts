import { internalMutation } from "../_generated/server";
import { v } from "convex/values";
import { CATEGORY_TAX_CODES } from "../data/categoryTaxCodes";

const key = (name: string) => name.trim().toLowerCase();

/**
 * Puts the Stripe tax code from data/categoryTaxCodes.ts on each service
 * category, matched by name. Safe to run again: it only changes what differs.
 *
 * Run with dryRun first. It lists the categories in the file that this
 * deployment doesn't have, and the categories here that have no code.
 */
export const run = internalMutation({
    args: { dryRun: v.optional(v.boolean()) },
    handler: async (ctx, { dryRun = true }) => {
        const categories = await ctx.db.query("serviceCategories").collect();
        const byName = new Map<string, typeof categories>();
        for (const category of categories) {
            const list = byName.get(key(category.name)) ?? [];
            list.push(category);
            byName.set(key(category.name), list);
        }

        let changed = 0;
        let unchanged = 0;
        const notFound: string[] = [];
        const coded = new Set<string>();

        for (const entry of CATEGORY_TAX_CODES) {
            const matches = byName.get(key(entry.name));
            if (!matches) {
                notFound.push(entry.name);
                continue;
            }
            for (const category of matches) {
                coded.add(category._id);
                const same =
                    category.taxCode === entry.taxCode &&
                    category.taxDelivery === entry.delivery &&
                    category.taxNeedsReview === entry.needsReview;
                if (same) {
                    unchanged++;
                    continue;
                }
                changed++;
                if (!dryRun) {
                    await ctx.db.patch(category._id, {
                        taxCode: entry.taxCode,
                        taxDelivery: entry.delivery,
                        taxNeedsReview: entry.needsReview,
                    });
                }
            }
        }

        return {
            dryRun,
            changed,
            unchanged,
            // In the file but not in this deployment
            notFound,
            // Here but not in the file: these use the group code or default
            withoutCode: categories
                .filter(c => !coded.has(c._id) && !c.taxCode)
                .map(c => c.name),
        };
    },
});
