import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
    DEFAULT_SERVICE_TAX_CODE,
    DEFAULT_TAX_CODE_KEY,
    TAX_ENABLED_KEY,
    TAX_PLATFORM_FEE_KEY,
    TAX_TRAVEL_FEE_KEY,
} from "../constants/tax";

/** The tax settings and the tax code for one service's category. */
export async function readTaxSettings(
    ctx: QueryCtx,
    serviceId: Id<"services">,
) {
    const setting = async (key: string) =>
        (
            await ctx.db
                .query("systemConfig")
                .withIndex("by_key", q => q.eq("key", key))
                .unique()
        )?.value;

    const [enabled, platformFeeTaxable, travelFeeTaxable, defaultCode] =
        await Promise.all([
            setting(TAX_ENABLED_KEY),
            setting(TAX_PLATFORM_FEE_KEY),
            setting(TAX_TRAVEL_FEE_KEY),
            setting(DEFAULT_TAX_CODE_KEY),
        ]);

    const service = await ctx.db.get(serviceId);
    const category = service ? await ctx.db.get(service.categoryId) : null;

    // The group is the broad kind of creative: Photography, Videography...
    const groups = category?.groupIds
        ? (
              await Promise.all(category.groupIds.map(id => ctx.db.get(id)))
          ).filter(group => group !== null)
        : [];
    const group = groups.find(g => g.taxCode) ?? groups[0];

    const fallbackCode =
        typeof defaultCode === "string" && defaultCode.trim()
            ? defaultCode.trim()
            : DEFAULT_SERVICE_TAX_CODE;

    return {
        enabled: enabled === true,
        // Taxed unless an admin switched it off
        platformFeeTaxable: platformFeeTaxable !== false,
        travelFeeTaxable: travelFeeTaxable !== false,
        // The category's own code first, then its group's, then the default
        serviceTaxCode:
            category?.taxCode?.trim() ||
            group?.taxCode?.trim() ||
            fallbackCode,
        categoryGroup: group?.name,
    };
}
