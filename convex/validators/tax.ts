import { v } from "convex/values";

export const TaxLineKindUnion = v.union(
    v.literal("SERVICE"),
    v.literal("TRAVEL"),
    v.literal("PLATFORM_FEE"),
);

export const TaxDeliveryUnion = v.union(
    v.literal("SERVICE"),
    v.literal("DIGITAL"),
    v.literal("PHYSICAL"),
);

export const TaxLineValidator = v.object({
    kind: TaxLineKindUnion,
    amount: v.number(),
    taxCode: v.string(),
});

export const TaxBreakdownValidator = v.object({
    state: v.optional(v.string()),
    taxType: v.optional(v.string()),
    percentage: v.string(),
    taxableAmount: v.number(),
    amount: v.number(),
    reason: v.string(),
});

export const TaxAdjustmentValidator = v.object({
    amount: v.number(),
    at: v.number(),
    note: v.string(),
});
