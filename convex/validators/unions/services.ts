import { v } from "convex/values";

export const ServicePaymentSystemUnion = v.union(
    v.literal("HOURLY"),
    v.literal("FLAT"),
);

export const ServiceDurationUnitUnion = v.union(
    v.literal("MINUTES"),
    v.literal("HOURS"),
    v.literal("DAYS"),
);

export const ServiceStatusUnion = v.union(
    v.literal("ACTIVE"), // Active
    v.literal("INACTIVE"), // Inactive
    v.literal("DRAFT"), // Draft (not published)
    v.literal("SUSPENDED"), // Suspended (violated terms)
);

export const ServiceTravelOptionUnion = v.union(
    v.literal("NO_TRAVEL"), // Client must come to creative
    v.literal("CREATIVE_TRAVELS"), // Creative goes to client
    v.literal("BOTH"), // Either works
);
