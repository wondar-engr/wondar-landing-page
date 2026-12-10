import { v } from "convex/values";

export const BookingStatusUnion = v.union(
    v.literal("PENDING"), // Client created, waiting for creative to accept/decline
    v.literal("CONFIRMED"), // Creative accepted, waiting for service date/time
    v.literal("PAID"), // Booking fee paid, balance may still be due
    v.literal("IN_PROGRESS"), // Service is happening (auto or manual)
    v.literal("COMPLETED"), // Service done (auto or manual)
    v.literal("CANCELLED"), // Cancelled by client, creative, or system
    v.literal("DISPUTE"), // Problem raised by either party
    v.literal("REFUNDED"), // Payment refunded
);

export const BookingCompletionDocUnion = v.union(
    v.literal("PHOTO"),
    v.literal("VIDEO"),
    v.literal("DOCUMENT"),
);

/** Where a booking happens: at the creative's place, or the creative goes to the client. */
export const BookingLocationModeUnion = v.union(
    v.literal("AT_CREATIVE"),
    v.literal("AT_CLIENT"),
);

export const BookingPaymentPhaseUnion = v.union(
    v.literal("NONE"),
    v.literal("UPFRONT_PENDING"),
    v.literal("UPFRONT_PAID"),
    v.literal("FINAL_PENDING"),
    v.literal("FINAL_PAID"),
    v.literal("FULLY_SETTLED"),
);

export const RescheduleStatusUnion = v.union(
    v.literal("NONE"),
    v.literal("REQUESTED"),
    v.literal("APPROVED"),
    v.literal("REJECTED"),
    v.literal("EXPIRED"),
    v.literal("CANCELLED"),
);

export const BookingCompletedByUnion = v.union(
    v.literal("CREATIVE"),
    v.literal("SYSTEM"),
);
