import { v } from "convex/values";

export const QuoteStatusUnion = v.union(
    v.literal("DRAFT"),
    v.literal("PENDING"),
    v.literal("CREATIVE_COUNTERED"),
    v.literal("CLIENT_FINAL"),
    v.literal("ACCEPTED"),
    v.literal("DECLINED_BY_CREATIVE"),
    v.literal("DECLINED_BY_CLIENT"),
    v.literal("FINAL_DECLINED"),
    v.literal("EXPIRED"),
);

export const QuoteAwaitingRoleUnion = v.union(
    v.union(v.literal("CLIENT"), v.literal("CREATIVE")),
);
