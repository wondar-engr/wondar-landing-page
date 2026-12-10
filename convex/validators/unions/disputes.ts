import { v } from "convex/values";

export const BookingDisputeReasonUnion = v.union(
    v.literal("CREATIVE_NO_SHOW"), // Issue with the service provided
    v.literal("CLIENT_NO_PAY"), // Problem with the payment
    v.literal("SERVICE_QUALITY"), // Issue with the service quality
    v.literal("OTHER"), // Other reasons
);

export const BookingDisputeStatusUnion = v.union(
    v.literal("OPEN"), // Dispute created, awaiting response
    v.literal("IN_REVIEW"), // Being reviewed by support team
    v.literal("RESOLVED"), // Resolved in favor of either party
    v.literal("REJECTED"), // Rejected due to insufficient evidence
);

export const BookingDisputeResolutionUnion = v.union(
    v.literal("REFUND_CLIENT"), // Dispute resolved in favor of client
    v.literal("RELEASE_CREATIVE"), // Dispute resolved in favor of creative
    v.literal("SPLIT"), // Dispute resolved with split refund/payment
    v.literal("NO_ACTION"), // Dispute resolved with no action (e.g. insufficient evidence)
);

export const DisputeOpenedByUnion = v.union(
    v.literal("CLIENT"), // Dispute opened by client
    v.literal("CREATIVE"), // Dispute opened by creative
    v.literal("SYSTEM"), // Dispute opened automatically by system (e.g. no-show)
);

export const DisputeOutcomeUnion = v.union(
    v.literal("CLIENT_FAVORED"), // Dispute outcome in favor of client
    v.literal("CREATIVE_FAVORED"), // Dispute outcome in favor of creative
    v.literal("SPLIT"), // Dispute outcome with split refund/payment
    v.literal("DISMISSED"), // No decision made (e.g. insufficient evidence)
);
