import { v } from "convex/values";

export const SystemConfigCategoryUnion = v.union(
    v.literal("PAYMENTS"),
    v.literal("FEES"),
    v.literal("BOOKINGS"),
    v.literal("NOTIFICATIONS"),
    v.literal("GENERAL"),
    v.literal("SYSTEM"),
);

export const WaitlistStatusUnion = v.union(
    v.literal("PENDING"),
    v.literal("INVITED"),
    v.literal("JOINED"),
    v.literal("UNSUBSCRIBED"),
);

export const WaitlistInterestUnion = v.union(
    v.literal("CLIENT"),
    v.literal("CREATIVE"),
    v.literal("BOTH"),
);
