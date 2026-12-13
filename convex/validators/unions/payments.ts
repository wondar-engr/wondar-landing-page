import { v } from "convex/values";

export const PaymentStatusUnion = v.union(
    v.literal("PENDING"),
    v.literal("SUCCESS"),
    v.literal("FAILED"),
    v.literal("REFUNDED"),
);

export const StripeAccountStatusUnion = v.union(
    v.literal("PENDING"),
    v.literal("ACTIVE"),
    v.literal("RESTRICTED"),
    v.literal("DISABLED"),
);

export const StripeAccountTypeUnion = v.union(
    v.literal("STANDARD"),
    v.literal("EXPRESS"),
    v.literal("CUSTOM"),
);

export const StripePaymentScheduleIntervalUnion = v.union(
    v.literal("DAILY"),
    v.literal("WEEKLY"),
    v.literal("MONTHLY"),
    v.literal("MANUAL"),
);

export const TransactionStatusUnion = v.union(
    v.literal("PENDING"), // Payment intent created
    v.literal("PROCESSING"), // Payment in progress
    v.literal("SUCCEEDED"), // Payment completed
    v.literal("FAILED"), // Payment failed
    v.literal("REFUNDED"), // Fully refunded
    v.literal("PARTIALLY_REFUNDED"), // Partially refunded
    v.literal("TRANSFER_REVERSED"),
);

export const PayoutStatusUnion = v.union(
    v.literal("PENDING"), // Payout scheduled but not yet initiated
    v.literal("IN_TRANSIT"), // Payout sent to bank, in transit
    v.literal("PAID"), // Payout completed and funds received
    v.literal("FAILED"), // Payout failed to process
    v.literal("CANCELED"), // Payout canceled before processing
);

export const PayoutTypeUnion = v.union(
    v.literal("AUTOMATIC"), // Scheduled payout based on schedule
    v.literal("MANUAL"), // Requested by creative
);

export const RefundReasonUnion = v.union(
    v.literal("CLIENT_REQUESTED"), // Client requested refund
    v.literal("CREATIVE_CANCELED"), // Creative canceled the booking
    v.literal("NO_SHOW"), // No show by client or creative
    v.literal("SERVICE_ISSUE"), // Issue with the service provided
    v.literal("DUPLICATE"), // Duplicate transaction or booking
    v.literal("FRAUDULENT"), // Fraudulent activity detected
    v.literal("OTHER"), // Other reasons
);

export const RefundStatusUnion = v.union(
    v.literal("PENDING"), // Refund requested but not yet processed
    v.literal("SUCCEEDED"), // Refund completed successfully
    v.literal("FAILED"), // Refund failed to process
    v.literal("CANCELED"), // Refund canceled before processing
);

export const RefundInitiatedByUnion = v.union(
    v.literal("CLIENT"), // Refund initiated by client
    v.literal("CREATIVE"), // Refund initiated by creative
    v.literal("ADMIN"), // Refund initiated by admin/support
    v.literal("SYSTEM"), // Refund initiated automatically by system (e.g. no-show)
);

export const TransactionPhaseUnion = v.union(
    v.literal("UPFRONT"),
    v.literal("FINAL"),
);

export const ProfitSourceUnion = v.union(
    v.literal("CLIENT_FEE"), // 5%
    v.literal("CREATIVE_FEE"), // 15%
);

export const ProfitStatusUnion = v.union(
    v.literal("PENDING"),
    v.literal("RECOGNIZED"),
    v.literal("REVERSED"),
);

export const PayoutMethodUnion = v.union(
    v.literal("INSTANT"),
    v.literal("MANUAL"),
);

/** What started a try at collecting a creative's debt. */
export const DebtCollectionSourceUnion = v.union(
    v.literal("NEW_PAYMENT"),
    v.literal("BALANCE_AVAILABLE"),
    v.literal("ADMIN"),
);
