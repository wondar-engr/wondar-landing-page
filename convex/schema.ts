import { DebtCollectionSourceUnion } from "./validators/unions/payments";
import { PlaceValidator } from "./validators/place";
import {
    TaxAdjustmentValidator,
    TaxBreakdownValidator,
    TaxDeliveryUnion,
    TaxLineValidator,
} from "./validators/tax";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
    AccountStatusUnion,
    BookingCompletionDocUnion,
    BookingStatusUnion,
    MediaTypeUnion,
    NotificationTypeUnion,
    PaymentStatusUnion,
    PayoutStatusUnion,
    PermissionStatusUnion,
    PlatformDeviceUnion,
    RefundInitiatedByUnion,
    RefundReasonUnion,
    RefundStatusUnion,
    ReviewRoleUnion,
    ServicePaymentSystemUnion,
    ServiceStatusUnion,
    ServiceTravelOptionUnion,
    BookingLocationModeUnion,
    StripeAccountStatusUnion,
    StripePaymentScheduleIntervalUnion,
    SuspensionStatusUnion,
    SystemConfigCategoryUnion,
    TransactionStatusUnion,
    UserTypeUnion,
    UserRoleUnion,
    WaitlistStatusUnion,
    WaitlistInterestUnion,
    BookingPaymentPhaseUnion,
    TransactionPhaseUnion,
    ProfitSourceUnion,
    ProfitStatusUnion,
    RescheduleStatusUnion,
    BookingCompletedByUnion,
    BookingDisputeStatusUnion,
    BookingDisputeResolutionUnion,
    DisputeOpenedByUnion,
    DisputeOutcomeUnion,
    PayoutMethodUnion,
    QuoteStatusUnion,
    QuoteAwaitingRoleUnion,
} from "./unions";

const BigTenResultUnion = v.union(
    v.literal("PENDING"),
    v.literal("PASS"),
    v.literal("FAIL"),
);

const schema = defineSchema({
    profiles: defineTable({
        userId: v.string(), // BetterAuth ID (Primary Key)
        firstName: v.optional(v.string()),
        lastName: v.optional(v.string()),
        email: v.string(),
        phoneNumber: v.optional(v.string()),
        phoneVerified: v.optional(v.boolean()),
        role: UserRoleUnion,
        avatar: v.optional(v.string()),
        currentType: UserTypeUnion, // "client", "creative",
        totalRating: v.optional(v.number()), // Cumulative rating for sorting (e.g., "Top Rated")
        // PUBLIC SEARCH DATA:
        // This is what the map uses. Update this frequently via the mobile app.
        lastKnownLocation: v.optional(
            v.object({
                lat: v.number(),
                lng: v.number(),
                timestamp: v.number(), // Helpful for "Last seen 5 mins ago"
            }),
        ),

        // ONBOARDING STATE
        onboarding: v.object({
            profileComplete: v.boolean(),
            clientComplete: v.boolean(),
            creativeComplete: v.boolean(),
        }),

        permissions: v.optional(
            v.object({
                onboardingComplete: v.boolean(),
                location: PermissionStatusUnion,
                notifications: PermissionStatusUnion,
                gallery: PermissionStatusUnion,
            }),
        ),
        // ACCOUNT HEALTH
        accountStatus: AccountStatusUnion,
        updatedAt: v.optional(v.number()),
        // LAST KNOWN (For "Active Now" indicators, not necessarily map pins)
        lastSeen: v.optional(v.number()), // Timestamp
        // The build they last opened, reported by the app
        appVersion: v.optional(v.string()),
        appBuild: v.optional(v.string()),
        appPlatform: v.optional(
            v.union(v.literal("ios"), v.literal("android")),
        ),
        appVersionSeenAt: v.optional(v.number()),
        tag: v.optional(v.string()), // @handle eg. "lexdgr8est" (no @ stored)
        cancellationFlag: v.optional(
            v.object({
                flaggedAt: v.number(),
                count: v.number(),
                lastCancelledAt: v.number(),
                role: v.union(v.literal("CLIENT"), v.literal("CREATIVE")),
            }),
        ),
    })
        .index("by_userId", ["userId"])
        .index("by_email", ["email"])
        .index("by_phoneNumber", ["phoneNumber"])
        .index("by_role", ["role"])
        .index("by_tag", ["tag"]),
    // Phone verification codes table
    phoneVerificationCodes: defineTable({
        userId: v.string(), // BetterAuth ID (if we want to link it to a user)
        phoneNumber: v.string(),
        expiresAt: v.number(),
        attempts: v.number(),
        verified: v.boolean(),
    })
        .index("by_phoneNumber", ["phoneNumber"])
        .index("by_expiry", ["expiresAt"]),
    creativeProfiles: defineTable({
        userId: v.string(),
        aboutMe: v.string(),
        businessName: v.string(),
        skills: v.optional(v.array(v.id("serviceCategories"))), // Array of category IDs for better querying
        accountStatus: AccountStatusUnion,

        coverImage: v.string(),
        workAddress: v.object({
            address: v.string(),
            city: v.string(),
            state: v.string(),
            zipCode: v.string(),
            lat: v.number(),
            lng: v.number(),
        }),

        // NEW: Travel preferences
        willingToTravel: v.optional(v.boolean()),
        travelRadius: v.optional(v.number()), // in miles, null = work address only

        // NEW: For "Available Now" feature
        instantBooking: v.optional(v.boolean()),

        // NEW: Aggregated stats for sorting
        stats: v.optional(
            v.object({
                totalBookings: v.number(),
                completedBookings: v.number(),
                averageRating: v.number(),
                totalReviews: v.number(),
                lowestPrice: v.optional(v.number()),
            }),
        ),
        onboardingComplete: v.boolean(),

        noShowCount: v.optional(v.number()),

        acceptsQuotes: v.optional(v.boolean()),
        showExactAddress: v.optional(v.boolean()),
    })
        .index("by_userId", ["userId"])
        .index("by_location", ["workAddress.lat", "workAddress.lng"])
        .index("by_rating", ["stats.averageRating"]) // For "Top Rated" sorting
        .index("by_bookings", ["stats.completedBookings"]), // For "Popular" sorting, // Crucial for map radius searches,
    clientProfiles: defineTable({
        userId: v.string(),
        companyName: v.optional(v.string()),
        aboutCompany: v.optional(v.string()),
        personalAddress: v.optional(
            v.object({
                address: v.string(),
                city: v.string(),
                state: v.string(),
                zipCode: v.string(),
                lat: v.optional(v.number()), // Home coordinates for routing
                lng: v.optional(v.number()),
            }),
        ),
        accountStatus: AccountStatusUnion,
        favoriteCategories: v.array(v.id("serviceCategories")), // Array of category IDs
        onboardingComplete: v.optional(v.boolean()),
    }).index("by_userId", ["userId"]),
    categoryGroups: defineTable({
        name: v.string(),
        slug: v.string(),
        sortOrder: v.number(),
        // Stripe tax code for services in this group, like "txcd_20030000".
        // Missing means the default tax code setting is used.
        taxCode: v.optional(v.string()),
    }).index("by_slug", ["slug"]),
    serviceCategories: defineTable({
        name: v.string(),
        image: v.optional(v.string()),
        status: v.optional(v.boolean()), // For soft-deletion and future "featured" flags
        rank: v.number(), // Lower number = higher priority (1 is top)
        groupIds: v.optional(v.array(v.id("categoryGroups"))),
        // Stripe tax code for services in this category, like "txcd_20040001".
        // Missing means the group's code, then the default tax code setting.
        taxCode: v.optional(v.string()),
        taxDelivery: v.optional(TaxDeliveryUnion),
        // Waiting for the tax specialist to confirm the code
        taxNeedsReview: v.optional(v.boolean()),
    })
        .index("byName", ["name"])
        .index("byRank", ["rank"])
        .index("byStatus", ["status"]),
    userSettings: defineTable({
        userId: v.string(),
        notifications: v.object({
            channels: v.object({ phone: v.boolean(), email: v.boolean() }),
            triggers: v.object({
                booking: v.boolean(),
                messaging: v.boolean(),
                payment: v.boolean(),
                general: v.boolean(),
            }),
        }),
        devices: v.array(
            v.object({
                deviceId: v.string(),
                deviceName: v.string(),
                deviceManufacturer: v.string(),
                osVersion: v.string(),
                platform: PlatformDeviceUnion,
                pushToken: v.optional(v.string()),
                // The app build last opened on this device
                appVersion: v.optional(v.string()),
                appBuild: v.optional(v.string()),
                isActive: v.boolean(),
                lastUsed: v.number(),
                createdAt: v.number(),
            }),
        ),
        updatedAt: v.optional(v.number()),
    }).index("by_userId", ["userId"]),
    userSuspensions: defineTable({
        userId: v.string(), // BetterAuth ID
        adminId: v.optional(v.id("profiles")), // The admin who issued it. Empty when the system did
        reason: v.string(),
        lengthInDays: v.number(),
        start: v.number(), // Unix timestamp (Date.now())
        end: v.number(), // Unix timestamp
        status: SuspensionStatusUnion,
        // STRIKES when the creative reached the strike limit
        source: v.optional(
            v.union(
                v.literal("ADMIN"),
                v.literal("STRIKES"),
                v.literal("DEBT"),
            ),
        ),
    })
        .index("by_userId", ["userId"])
        .index("by_status_end", ["status", "end"]),
    media: defineTable({
        userId: v.string(), // BetterAuth ID (Foreign Key)
        type: MediaTypeUnion, // e.g., "image", "video", "audio", "document"
        url: v.string(), // Storage URL
        caption: v.optional(v.string()),

        // We remove the 'likes' array from here to prevent
        // large document issues and improve reactivity.
    }).index("by_userId", ["userId"]),
    mediaLikes: defineTable({
        mediaId: v.id("media"), // Reference to the specific media
        userId: v.string(), // The BetterAuth ID of the person who liked it
    })
        .index("by_mediaId", ["mediaId"])
        .index("by_userId_and_mediaId", ["userId", "mediaId"]), // For "Has user liked this?" checks
    notifications: defineTable({
        userId: v.string(), // The recipient (BetterAuth ID)
        title: v.string(),
        content: v.string(),
        read: v.boolean(),

        // Legend: message, booking, general, admin, review, payment
        type: NotificationTypeUnion,

        // Meta remains an object for flexible deep-linking (e.g., bookingId, chatId)
        meta: v.optional(v.any()),

        // The user who triggered the notification (e.g., the person who sent the message)
        metaUser: v.optional(v.string()),
    })
        .index("by_userId", ["userId"])
        .index("by_read_status", ["userId", "read"]), // Critical for "Unread Count" badges
    services: defineTable({
        userId: v.string(), // BetterAuth ID of the Creative
        name: v.string(),
        description: v.string(),
        categoryId: v.id("serviceCategories"), // Linking to our dynamic categories table

        // Pricing & Payment
        paymentSystem: ServicePaymentSystemUnion,
        serviceFee: v.number(),
        bookingFee: v.number(),

        // Media & Metadata
        banners: v.array(v.string()), // Array of storage URLs
        tags: v.array(v.string()),

        // Availability Structure
        availability: v.array(
            v.object({
                day: v.number(), // 0 (Sun) to 6 (Sat)
                start: v.number(), // Minutes from midnight (e.g., 540 for 9:00 AM)
                end: v.number(), // Minutes from midnight (e.g., 1020 for 5:00 PM)
                selected: v.boolean(), // Is the creative actually working this day?
            }),
        ),

        // Duration (Replacing Mixed with a structured object)
        duration: v.number(), // Always in minutes for easy math (e.g. 60)
        bufferTime: v.number(), // Travel/Prep time in minutes (e.g. 30)

        // Status flags
        status: ServiceStatusUnion, // active/inactive
        deleteStatus: v.boolean(),
        adminSuspension: v.optional(
            v.object({
                suspendedBy: v.string(), // admin userId
                suspendedAt: v.number(), // timestamp
                reason: v.string(),
            }),
        ),

        // Analytics (Kept here for easy sorting, e.g., "Most Ordered")
        stats: v.object({
            timesOrdered: v.number(),
            timesCompleted: v.number(),
            timesCancelled: v.number(),
            timesRescheduled: v.number(),
        }),

        // NEW: Service-level travel preference (overrides profile default)
        travelOption: v.optional(ServiceTravelOptionUnion),
        travelFee: v.optional(v.number()), // Additional fee if traveling

        isAutoGenerated: v.optional(v.boolean()),
        // Set when the creative changes the days of a quote service
        availabilityEditedAt: v.optional(v.number()),
        sourceQuoteId: v.optional(v.id("quotes")),
        dismissedAt: v.optional(v.number()),
    })
        .index("by_userId", ["userId"])
        .index("by_user_status", ["userId", "status"])
        .index("by_category", ["categoryId"])
        .index("by_status", ["status", "deleteStatus"]),
    bookings: defineTable({
        orderNo: v.string(), // e.g., "WND-1002"
        clientId: v.string(), // BetterAuth ID
        creativeId: v.string(), // BetterAuth ID
        serviceId: v.id("services"),

        // Timing (Using our Minutes-from-Midnight + Unix Timestamps)
        dateBooked: v.number(), // Unix timestamp for the day
        startTime: v.number(), // Minutes from midnight
        endTime: v.number(), // startTime + duration
        clientTimezone: v.string(), // IANA timezone e.g. "America/Chicago", "Africa/Lagos"

        status: BookingStatusUnion,

        currency: v.string(), // "usd"

        // Financial Summary
        proposedTotal: v.number(),
        bookingFee: v.number(),
        serviceFee: v.number(),
        tax: v.number(),

        platformClientFeePercent: v.number(), // 5
        platformCreativeFeePercent: v.number(), // 15
        platformClientFeeAmount: v.number(), // 5% of full service fee
        platformCreativeFeeAmount: v.number(), // 15% of full service fee

        upfrontChargeAmount: v.number(), // bookingFee + platformClientFeeAmount + travelFee
        // Set when the creative travels. All of it goes to the creative; the
        // card processing on it is part of platformClientFeeAmount.
        travelFee: v.optional(v.number()),
        travelMiles: v.optional(v.number()), // one way
        remainingDueAmount: v.number(), // serviceFee - bookingFee

        paymentPhase: BookingPaymentPhaseUnion, // NONE -> ... -> FULLY_SETTLED

        // Where the service takes place. Copied onto the booking when it is made.
        // Missing on bookings made before this existed and on quote bookings.
        location: v.optional(
            v.object({
                mode: BookingLocationModeUnion,
                address: v.string(),
                city: v.string(),
                state: v.string(),
                zipCode: v.string(),
                lat: v.number(),
                lng: v.number(),
                label: v.optional(v.string()),
            }),
        ),
        note: v.optional(v.string()),

        // Cancellation details (Flat, not a separate table)
        cancel: v.optional(
            v.object({
                by: v.string(),
                reason: v.string(),
                date: v.number(),
            }),
        ),

        // Job Completion (Media storage IDs)
        jobCompletionDocs: v.array(
            v.object({
                url: v.string(),
                type: BookingCompletionDocUnion,
            }),
        ),

        // Rescheduling details
        // Money side of a cancellation, for bookings that had been paid
        cancellationRefund: v.optional(
            v.object({
                status: v.union(
                    v.literal("PENDING"),
                    v.literal("DONE"),
                    v.literal("FAILED"),
                ),
                cancelledBy: v.union(
                    v.literal("CLIENT"),
                    v.literal("CREATIVE"),
                ),
                tierPercent: v.number(),
                clientRefund: v.optional(v.number()),
                creativeReturn: v.optional(v.number()),
                error: v.optional(v.string()),
                updatedAt: v.number(),
            }),
        ),
        rescheduleStatus: v.optional(RescheduleStatusUnion),
        rescheduleCount: v.optional(v.number()),
        rescheduleRequest: v.optional(
            v.object({
                requestedBy: v.string(), // userId
                requestedAt: v.number(),
                reason: v.optional(v.string()),

                oldDateBooked: v.number(),
                oldStartTime: v.number(),
                oldEndTime: v.number(),

                newDateBooked: v.number(),
                newStartTime: v.number(),
                newEndTime: v.number(),

                status: RescheduleStatusUnion, // REQUESTED/APPROVED/REJECTED/EXPIRED
                respondedBy: v.optional(v.string()),
                respondedAt: v.optional(v.number()),
                responseReason: v.optional(v.string()),
                expiresAt: v.number(), // e.g. request + 24h
                newClientTimezone: v.optional(v.string()), // timezone at time of reschedule request
            }),
        ),
        rescheduleHistory: v.optional(
            v.array(
                v.object({
                    requestedBy: v.string(),
                    requestedAt: v.number(),
                    reason: v.optional(v.string()),
                    oldDateBooked: v.number(),
                    oldStartTime: v.number(),
                    oldEndTime: v.number(),
                    newDateBooked: v.number(),
                    newStartTime: v.number(),
                    newEndTime: v.number(),
                    status: RescheduleStatusUnion,
                    respondedBy: v.optional(v.string()),
                    respondedAt: v.optional(v.number()),
                    responseReason: v.optional(v.string()),
                    expiresAt: v.number(),
                    newClientTimezone: v.optional(v.string()),
                }),
            ),
        ),
        updatedAt: v.number(),

        // Dispute details (Flat, not a separate table, for quick access and sorting)
        disputeOpenedBy: v.optional(DisputeOpenedByUnion),
        disputeSubmissions: v.optional(
            v.object({
                client: v.optional(
                    v.object({
                        text: v.string(),
                        evidence: v.array(v.string()), // storage URLs max 2
                        submittedAt: v.number(),
                    }),
                ),
                creative: v.optional(
                    v.object({
                        text: v.string(),
                        evidence: v.array(v.string()),
                        submittedAt: v.number(),
                    }),
                ),
            }),
        ),
        disputeResolution: v.optional(
            v.object({
                resolvedBy: v.string(),
                resolvedAt: v.number(),
                outcome: DisputeOutcomeUnion,
                note: v.string(),
            }),
        ),

        cancelReason: v.optional(v.string()),
        cancelledAt: v.optional(v.number()),
        disputeReason: v.optional(v.string()),
        disputeOpenedAt: v.optional(v.number()),
        disputeOverdueNotified: v.optional(v.boolean()),
        completedAt: v.optional(v.number()),
        completedBy: v.optional(BookingCompletedByUnion), // "CREATIVE" | "SYSTEM"

        startReminderStage: v.optional(v.number()), // 0, 1 (+5 min sent), 2 (+15 min sent)
        pendingReminderHour: v.optional(v.number()), // last 'please respond' reminder sent to the creative, in hours after the request
        lastPaymentReminderAt: v.optional(v.number()),
        paymentFlaggedAt: v.optional(v.number()),
        clientReminderStage: v.optional(v.number()),
    })
        .index("by_orderNo", ["orderNo"])
        .index("by_client", ["clientId"])
        .index("by_creative", ["creativeId"])
        .index("by_client_status", ["clientId", "status"])
        .index("by_creative_status", ["creativeId", "status"])
        .index("by_creative_date", ["creativeId", "dateBooked"])
        .index("by_status", ["status"])
        .index("by_serviceId", ["serviceId"])
        .index("by_paymentPhase", ["paymentPhase"]),
    payments: defineTable({
        bookingId: v.id("bookings"),
        userId: v.string(), // Payer
        stripePaymentIntentId: v.string(),
        amount: v.number(),
        wondarFee: v.number(),
        tax: v.number(),
        status: PaymentStatusUnion,
    }).index("by_booking", ["bookingId"]),
    reviews: defineTable({
        bookingId: v.id("bookings"),
        authorId: v.string(), // Reviewer
        targetId: v.string(), // Person being reviewed
        rating: v.number(), // 1-5
        content: v.string(),
        role: ReviewRoleUnion,
    })
        .index("by_target", ["targetId"])
        .index("by_author", ["authorId"]),

    // ==========================================
    // SYSTEM CONFIGURATION
    // ==========================================

    systemConfig: defineTable({
        key: v.string(),
        value: v.any(),
        description: v.string(),
        category: SystemConfigCategoryUnion,
        isEditable: v.boolean(), // Can be changed from admin
        updatedAt: v.number(),
        updatedBy: v.optional(v.string()),
    })
        .index("by_key", ["key"])
        .index("by_category", ["category"]),

    // Creative's Stripe Connect info (extend creativeProfiles or separate)
    stripeAccounts: defineTable({
        userId: v.string(),
        stripeAccountId: v.string(),
        accountType: v.union(v.literal("express"), v.literal("standard")),

        // Status
        status: StripeAccountStatusUnion,

        balance: v.optional(v.number()), // In cents, for quick access without Stripe API call
        pendingBalance: v.optional(v.number()), // In cents, for quick access without Stripe API call

        // Capabilities
        chargesEnabled: v.boolean(),
        payoutsEnabled: v.boolean(),
        detailsSubmitted: v.boolean(),

        // Payout schedule
        payoutSchedule: v.object({
            interval: StripePaymentScheduleIntervalUnion,
            weeklyAnchor: v.optional(v.string()), // "monday", "friday", etc.
            monthlyAnchor: v.optional(v.number()), // 1-31
        }),

        // Business info (from Stripe)
        businessName: v.optional(v.string()),
        country: v.string(),
        defaultCurrency: v.string(),

        // Timestamps
        updatedAt: v.number(),
        onboardingCompletedAt: v.optional(v.number()),
    })
        .index("by_userId", ["userId"])
        .index("by_stripeAccountId", ["stripeAccountId"]),

    // For CLIENTS (Stripe Customer - paying money)
    stripeCustomers: defineTable({
        userId: v.string(),
        stripeCustomerId: v.string(),
        email: v.optional(v.string()),
        defaultPaymentMethodId: v.optional(v.string()),
        createdAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_stripeCustomerId", ["stripeCustomerId"]),

    // ==========================================
    // TRANSACTIONS
    // ==========================================

    transactions: defineTable({
        // References
        bookingId: v.id("bookings"),
        clientId: v.string(),
        creativeId: v.string(),
        serviceId: v.id("services"),

        // NEW: multi-charge lifecycle
        phase: TransactionPhaseUnion, // UPFRONT | FINAL
        sequence: v.number(), // 1 or 2 (optional but useful)

        // Stripe IDs
        stripePaymentIntentId: v.string(),
        stripeChargeId: v.optional(v.string()),
        stripeTransferId: v.optional(v.string()),

        // Amounts (all in cents, in transaction currency)
        currency: v.string(), // "usd", "gbp", etc.

        // Breakdown
        travelFee: v.optional(v.number()), // If applicable
        subtotal: v.optional(v.number()), // serviceFee + travelFee

        // Final amounts
        totalCharged: v.number(), // What client paid (subtotal + clientStripeFeeShare + tax)
        // Sales tax inside totalCharged, in cents. Wondar holds it to pay the
        // state: it is not part of creativeEarnings or platformEarnings.
        taxAmount: v.optional(v.number()),
        creativeEarnings: v.number(), // What creative receives
        platformEarnings: v.number(), // What Wondar keeps (before Stripe fees)

        // What Stripe charged Wondar to process this payment (cents).
        // Read from the charge's balance transaction, so it is the real number.
        stripeFee: v.optional(v.number()),
        stripeFeeRecordedAt: v.optional(v.number()),

        // Status
        status: TransactionStatusUnion,
        // Refund info
        refundedAmount: v.optional(v.number()),
        // Taken back from (or owed by) the creative on this charge
        creativeReturned: v.optional(v.number()),
        cancellationRefundedAt: v.optional(v.number()),
        refundReason: v.optional(v.string()),
        refundedAt: v.optional(v.number()),

        // Timestamps
        completedAt: v.optional(v.number()),

        source: v.optional(v.union(v.literal("STRIPE"), v.literal("OFFLINE"))),
        offlineNote: v.optional(v.string()),

        // Metadata
        metadata: v.optional(
            v.object({
                clientEmail: v.optional(v.string()),
                clientName: v.optional(v.string()),
                serviceName: v.optional(v.string()),
                bookingDate: v.optional(v.string()),
            }),
        ),
    })
        .index("by_bookingId", ["bookingId"])
        .index("by_clientId", ["clientId"])
        .index("by_creativeId", ["creativeId"])
        .index("by_stripePaymentIntentId", ["stripePaymentIntentId"])
        .index("by_stripeChargeId", ["stripeChargeId"])
        .index("by_status", ["status"])
        .index("by_booking_phase", ["bookingId", "phase"]),

    // What Stripe Tax answered for each payment: kept as the record of why the
    // client was charged that tax. Refunds are reversed by Stripe itself and
    // noted in `adjustments`.
    taxCalculations: defineTable({
        bookingId: v.id("bookings"),
        transactionId: v.optional(v.id("transactions")),
        stripePaymentIntentId: v.string(),
        stripeCalculationId: v.string(),
        phase: v.union(v.literal("UPFRONT"), v.literal("FINAL")),
        currency: v.string(),

        // Where the tax was worked out, and who it is broken down by
        state: v.string(),
        city: v.string(),
        postalCode: v.string(),
        categoryGroup: v.optional(v.string()),

        // Amounts in cents
        taxAmount: v.number(),
        taxableAmount: v.number(),
        amountTotal: v.number(),

        lines: v.array(TaxLineValidator),
        breakdown: v.array(TaxBreakdownValidator),

        calculatedAt: v.number(),
        // Refunds and credits that reduced the tax
        adjustments: v.array(TaxAdjustmentValidator),
    })
        .index("by_booking", ["bookingId"])
        .index("by_paymentIntent", ["stripePaymentIntentId"])
        .index("by_state", ["state", "calculatedAt"]),

    // What a creative still owes after a refund their balance couldn't cover.
    // Collected from their next booking payment.
    creativeDebts: defineTable({
        creativeId: v.string(),
        bookingId: v.id("bookings"),
        transactionId: v.id("transactions"),
        currency: v.string(),
        amount: v.number(), // cents originally owed
        remaining: v.number(),
        status: v.union(
            v.literal("OPEN"),
            v.literal("SETTLED"),
            v.literal("WRITTEN_OFF"),
        ),
        collections: v.array(
            v.object({
                amount: v.number(),
                at: v.number(),
                stripeReversalId: v.string(),
                // The payment the money was held back from
                fromPaymentIntentId: v.optional(v.string()),
                source: v.optional(DebtCollectionSourceUnion),
                by: v.optional(v.string()), // the admin, when one started it
            }),
        ),
        writeOffNote: v.optional(v.string()),
        // The last try at taking it, and why it failed
        lastAttemptAt: v.optional(v.number()),
        lastAttemptError: v.optional(v.string()),
        // Tries that took nothing, newest last
        failedAttempts: v.optional(
            v.array(
                v.object({
                    at: v.number(),
                    source: DebtCollectionSourceUnion,
                    by: v.optional(v.string()),
                    error: v.string(),
                }),
            ),
        ),
        // Set while a collection is working on it, so two can't both take
        collectingUntil: v.optional(v.number()),
        // When the creative was warned that unpaid debt disables the account
        warnedAt: v.optional(v.number()),
        updatedAt: v.number(),
    })
        .index("by_creative_status", ["creativeId", "status"])
        .index("by_booking", ["bookingId"]),

    // Strikes for a creative who cancels a booking they had accepted.
    // They count for 3 months. Support can remove one after an appeal.
    creativeStrikes: defineTable({
        creativeId: v.string(),
        bookingId: v.id("bookings"),
        count: v.number(), // 2 for cancelling within 48 hours, otherwise 1
        reason: v.union(
            v.literal("CANCELLED_WITHIN_48H"),
            v.literal("CANCELLED_BEFORE_48H"),
            v.literal("NO_SHOW"),
        ),
        hoursBeforeStart: v.number(),
        removedAt: v.optional(v.number()),
        removedNote: v.optional(v.string()),
    })
        .index("by_creative", ["creativeId"])
        .index("by_booking", ["bookingId"]),

    // NEW: platform profit ledger
    platformProfits: defineTable({
        bookingId: v.id("bookings"),
        transactionId: v.id("transactions"),

        source: ProfitSourceUnion, // CLIENT_FEE | CREATIVE_FEE
        amount: v.number(), // cents
        currency: v.string(),

        status: ProfitStatusUnion, // PENDING | RECOGNIZED | REVERSED
        recognizedAt: v.optional(v.number()),
        reversedAt: v.optional(v.number()),

        refundId: v.optional(v.id("refunds")),
        note: v.optional(v.string()),
    })
        .index("by_bookingId", ["bookingId"])
        .index("by_transactionId", ["transactionId"])
        .index("by_status", ["status"])
        .index("by_source", ["source"]),

    // ==========================================
    // PAYOUTS
    // ==========================================

    payouts: defineTable({
        creativeId: v.string(),
        stripeAccountId: v.string(),
        stripePayoutId: v.string(),

        // Amount
        amount: v.number(), // In cents
        currency: v.string(),

        // Status
        status: PayoutStatusUnion,
        // Dates
        arrivalDate: v.number(), // Expected arrival
        paidAt: v.optional(v.number()),

        // Failure info
        failureCode: v.optional(v.string()),
        failureMessage: v.optional(v.string()),

        // Type
        type: PayoutMethodUnion,
        // Timestamps
        updatedAt: v.number(),
    })
        .index("by_creativeId", ["creativeId"])
        .index("by_stripePayoutId", ["stripePayoutId"])
        .index("by_status", ["status"]),

    // Every Stripe webhook event we have received, so retries and duplicate
    // deliveries are processed once and failures stay visible
    stripeWebhookEvents: defineTable({
        eventId: v.string(), // evt_...
        type: v.string(),
        status: v.union(
            v.literal("processing"),
            v.literal("processed"),
            v.literal("failed"),
        ),
        attempts: v.number(),
        receivedAt: v.number(),
        startedAt: v.number(),
        processedAt: v.optional(v.number()),
        lastError: v.optional(v.string()),
    })
        .index("by_eventId", ["eventId"])
        .index("by_status", ["status"]),

    // ==========================================
    // REFUNDS
    // ==========================================

    refunds: defineTable({
        transactionId: v.id("transactions"),
        bookingId: v.id("bookings"),
        stripeRefundId: v.string(),

        // Amounts
        amount: v.number(),
        currency: v.string(),

        // Who gets what back
        clientRefundAmount: v.number(),
        platformFeeRefunded: v.number(),
        creativeDeduction: v.number(),

        // Reason
        reason: RefundReasonUnion,
        reasonDetails: v.optional(v.string()),

        // Status
        status: RefundStatusUnion,

        // Who initiated
        initiatedBy: RefundInitiatedByUnion,
        initiatedByUserId: v.string(),

        // Timestamps
        createdAt: v.number(),
        completedAt: v.optional(v.number()),
    })
        .index("by_transactionId", ["transactionId"])
        .index("by_bookingId", ["bookingId"])
        .index("by_stripeRefundId", ["stripeRefundId"]),
    // ==========================================
    // SUPPORT/FOLLOW SYSTEM
    // ==========================================

    supports: defineTable({
        supporterId: v.string(), // User who is supporting (usually client)
        supportedId: v.string(), // User being supported (usually creative)
        supporterType: UserTypeUnion,
        supportedType: UserTypeUnion,
        createdAt: v.number(),
    })
        .index("by_supporter", ["supporterId"])
        .index("by_supported", ["supportedId"])
        .index("by_both", ["supporterId", "supportedId"]), // For checking if relationship exists
    waitlist: defineTable({
        email: v.string(),
        firstName: v.optional(v.string()),
        lastName: v.optional(v.string()),

        // Position tracking
        position: v.number(), // Queue position (1, 2, 3...)

        // Referral system
        referralCode: v.string(), // Unique code for this person to share
        referredBy: v.optional(v.string()), // Referral code of who referred them
        referralCount: v.number(), // How many people they've referred

        // Status tracking
        status: WaitlistStatusUnion, // pending, invited, joined, unsubscribed

        // User type interest
        interestedAs: v.optional(WaitlistInterestUnion), // Whether they're interested as a client, creative, or both

        // Location (optional, for launch targeting)
        city: v.optional(v.string()),
        state: v.optional(v.string()),

        // Timestamps
        createdAt: v.number(),
        invitedAt: v.optional(v.number()),
        joinedAt: v.optional(v.number()),
    })
        .index("by_email", ["email"])
        .index("by_position", ["position"])
        .index("by_referralCode", ["referralCode"])
        .index("by_status", ["status"])
        .index("by_referredBy", ["referredBy"]),
    favorites: defineTable({
        userId: v.string(), // User who favorited
        serviceId: v.id("services"), // Service being favorited
        createdAt: v.number(),
    })
        .index("by_userId", ["userId"])
        .index("by_service", ["serviceId"])
        .index("by_both", ["userId", "serviceId"]),
    bookingDisputes: defineTable({
        bookingId: v.id("bookings"),
        clientId: v.string(),
        creativeId: v.string(),
        reason: v.string(), // CREATIVE_NO_SHOW | CLIENT_NO_PAY | SERVICE_QUALITY | OTHER

        // Client submission
        clientStatement: v.optional(v.string()),
        clientEvidence: v.optional(v.array(v.string())), // storage URLs, max 2
        clientSubmittedAt: v.optional(v.number()),

        // Creative submission
        creativeStatement: v.optional(v.string()),
        creativeEvidence: v.optional(v.array(v.string())), // storage URLs, max 2
        creativeSubmittedAt: v.optional(v.number()),

        // Resolution
        status: BookingDisputeStatusUnion,
        resolution: v.optional(BookingDisputeResolutionUnion), // REFUND_CLIENT | RELEASE_CREATIVE | SPLIT | NO_ACTION
        resolvedBy: v.optional(v.string()),
        resolvedAt: v.optional(v.number()),
        resolutionNote: v.optional(v.string()),
    })
        .index("by_bookingId", ["bookingId"])
        .index("by_clientId", ["clientId"])
        .index("by_creativeId", ["creativeId"])
        .index("by_status", ["status"]),
    conversations: defineTable({
        participantIds: v.array(v.string()), // [clientId, creativeId]
        bookingId: v.optional(v.id("bookings")),
        lastMessageAt: v.optional(v.number()),
        lastMessagePreview: v.optional(v.string()),
        lastMessageSenderId: v.optional(v.string()),
        unreadCounts: v.object({
            // keyed by userId — stored as JSON-safe object
            // we'll use a map pattern
            participant1: v.object({ userId: v.string(), count: v.number() }),
            participant2: v.object({ userId: v.string(), count: v.number() }),
        }),
    })
        .index("by_booking", ["bookingId"])
        .index("by_participant1", ["unreadCounts.participant1.userId"])
        .index("by_participant2", ["unreadCounts.participant2.userId"])
        .index("by_participantIds", ["participantIds"]),

    messages: defineTable({
        conversationId: v.id("conversations"),
        senderId: v.string(),
        type: v.union(
            v.literal("TEXT"),
            v.literal("IMAGE"),
            v.literal("SYSTEM"),
        ),
        text: v.optional(v.string()),
        imageUrl: v.optional(v.string()),
        replyTo: v.optional(
            v.object({
                messageId: v.id("messages"),
                senderId: v.string(),
                preview: v.string(), // truncated text or "📷 Photo"
            }),
        ),
        readBy: v.array(v.string()), // userIds who have read it
        createdAt: v.number(),
    })
        .index("by_conversation", ["conversationId"])
        .index("by_conversation_time", ["conversationId", "createdAt"]),

    posts: defineTable({
        creativeId: v.string(),
        caption: v.optional(v.string()),
        media: v.array(
            v.object({
                url: v.string(),
                type: v.union(v.literal("IMAGE"), v.literal("VIDEO")),
            }),
        ),
        serviceId: v.optional(v.id("services")),
        tags: v.array(v.string()),
        visibility: v.union(v.literal("PUBLIC"), v.literal("FOLLOWERS_ONLY")),
        stats: v.object({
            views: v.number(),
            likes: v.number(),
        }),
        createdAt: v.number(),
        updatedAt: v.optional(v.number()),
    })
        .index("by_creative", ["creativeId"])
        .index("by_service", ["serviceId"])
        .index("by_created", ["createdAt"]),

    postLikes: defineTable({
        postId: v.id("posts"),
        userId: v.string(),
        createdAt: v.number(),
    })
        .index("by_postId", ["postId"])
        .index("by_user", ["userId"])
        .index("by_user_post", ["userId", "postId"]),
    typingIndicators: defineTable({
        conversationId: v.id("conversations"),
        userId: v.string(),
        expiresAt: v.number(),
    })
        .index("by_conversation", ["conversationId"])
        .index("by_conversation_user", ["conversationId", "userId"]),
    noShowHistory: defineTable({
        userId: v.string(),
        clearedBy: v.string(), // admin userId
        clearedAt: v.number(),
        previousCount: v.number(), // what the count was before clearing
        note: v.optional(v.string()), // why it was cleared
    }).index("by_userId", ["userId"]),
    testers: defineTable({
        firstName: v.string(),
        lastName: v.string(),
        email: v.string(),
        phone: v.string(),
        city: v.string(),
        primaryRole: v.union(v.literal("CLIENT"), v.literal("CREATIVE")),
        status: v.union(
            v.literal("pending"),
            v.literal("added"),
            v.literal("contacted"),
            v.literal("rejected"),
            v.literal("registered"),
        ),
        notes: v.optional(v.string()),
        deviceOs: v.union(
            v.literal("IOS"),
            v.literal("ANDROID"),
            v.literal("BOTH"),
        ),
        updatedAt: v.number(),
    })
        .index("by_email", ["email"])
        .index("by_phone", ["phone"])
        .index("by_status", ["status"])
        .index("by_primaryRole", ["primaryRole"]),
    feedbackReports: defineTable({
        userId: v.string(),
        email: v.string(),
        type: v.union(v.literal("BUG"), v.literal("FEATURE")),
        title: v.string(),
        description: v.string(),
        screenshotUrl: v.optional(v.string()), // first image; kept for the app
        screenshots: v.optional(v.array(v.string())), // all images
        screenName: v.optional(v.string()),
        deviceInfo: v.string(),
        appVersion: v.string(),
        userRole: v.union(v.literal("CLIENT"), v.literal("CREATIVE")),
        status: v.union(
            v.literal("open"),
            v.literal("reviewed"),
            v.literal("resolved"),
            v.literal("closed"),
        ),
        notionUrl: v.optional(v.string()), // legacy: Notion links are no longer used
        updatedAt: v.optional(v.number()),
        resolvedBy: v.optional(v.id("profiles")),
        resolvedAt: v.optional(v.number()),
        // Where it came from. Reports from before this field were from the app.
        source: v.optional(
            v.union(v.literal("APP"), v.literal("ADMIN"), v.literal("WEBSITE")),
        ),
        reporterName: v.optional(v.string()),
        createdBy: v.optional(v.id("profiles")), // admin who added it
        // Triage, set by admins
        severity: v.optional(
            v.union(
                v.literal("LOW"),
                v.literal("MEDIUM"),
                v.literal("HIGH"),
                v.literal("CRITICAL"),
            ),
        ),
        ownerId: v.optional(v.id("profiles")),
        retestResult: v.optional(v.union(v.literal("PASS"), v.literal("FAIL"))),
    })
        .index("by_userId", ["userId"])
        .index("by_email", ["email"])
        .index("by_type", ["type"])
        .index("by_status", ["status"]),
    // Admin discussion thread under each bug report / feature request
    feedbackComments: defineTable({
        reportId: v.id("feedbackReports"),
        authorId: v.id("profiles"), // the admin who wrote it
        body: v.string(),
    }).index("by_reportId", ["reportId"]),
    // Wondar Big Ten pilot: one row per selected tester
    bigTenTesters: defineTable({
        email: v.string(), // lowercase; testers sign up with this address
        firstName: v.string(),
        lastName: v.optional(v.string()),
        role: v.union(v.literal("CLIENT"), v.literal("CREATIVE")),
        note: v.optional(v.string()),

        // Set by hand
        confirmed: v.boolean(),
        readyToTest: v.boolean(),
        ownerId: v.optional(v.id("profiles")), // admin following up with them

        // Stamped when the emails go out
        welcomeSentAt: v.optional(v.number()),
        guideSentAt: v.optional(v.number()),

        // Workflow results
        results: v.object({
            registration: BigTenResultUnion,
            access: BigTenResultUnion,
            core: BigTenResultUnion,
            navigation: BigTenResultUnion,
        }),
        resultNotes: v.optional(v.string()),
        testedAt: v.optional(v.number()),

        // Daily check-in reminder
        remindersMuted: v.boolean(),
        lastReminderAt: v.optional(v.number()),
        updatedAt: v.number(),
    }).index("by_email", ["email"]),
    // Everything sent to a Big Ten tester from the dashboard or the daily cron
    bigTenMessages: defineTable({
        testerId: v.id("bigTenTesters"),
        kind: v.union(
            v.literal("MANUAL"),
            v.literal("DAILY_REMINDER"),
            v.literal("WELCOME"),
            v.literal("GUIDE"),
        ),
        channel: v.union(v.literal("EMAIL"), v.literal("PUSH")),
        subject: v.string(),
        body: v.string(),
        sentBy: v.optional(v.id("profiles")), // empty for automatic sends
    }).index("by_testerId", ["testerId"]),
    // When each admin last opened a report, so the list can flag unread ones
    feedbackReads: defineTable({
        reportId: v.id("feedbackReports"),
        profileId: v.id("profiles"),
        lastReadAt: v.number(),
    }).index("by_profile_report", ["profileId", "reportId"]),
    // Messages from the website contact form. Separate from feedback reports;
    // an admin can move one into Feedback if it turns out to be a bug or idea.
    contactMessages: defineTable({
        name: v.string(),
        email: v.string(),
        topic: v.string(), // General, Support, Partnership, Press, Other
        message: v.string(),
        status: v.union(
            v.literal("NEW"),
            v.literal("HANDLED"),
            v.literal("ARCHIVED"),
        ),
        handledBy: v.optional(v.id("profiles")),
        handledAt: v.optional(v.number()),
        feedbackReportId: v.optional(v.id("feedbackReports")), // if moved
        ownerId: v.optional(v.id("profiles")), // admin looking after it
    })
        .index("by_status", ["status"])
        .index("by_email", ["email"]),
    quotes: defineTable({
        clientId: v.string(),
        creativeId: v.string(),
        title: v.string(),
        budget: v.number(), // cents — CURRENT proposed price
        proposedDate: v.string(), // ISO date
        startTime: v.string(),
        endTime: v.string(),
        // IANA timezone the date and times above were entered in. Missing on
        // quotes made before this field existed.
        timezone: v.optional(v.string()),
        details: v.string(),
        mediaUrls: v.optional(v.array(v.string())),
        // Where it happens. Missing on quotes made before this existed.
        locationMode: v.optional(BookingLocationModeUnion),
        clientLocation: v.optional(PlaceValidator),
        // Priced when the quote is sent, so both sides agree the same figures
        travelFee: v.optional(v.number()),
        travelCardFee: v.optional(v.number()),
        travelMiles: v.optional(v.number()),
        status: QuoteStatusUnion,
        awaitingRole: v.optional(QuoteAwaitingRoleUnion),
        declineReason: v.optional(v.string()),
        declineNote: v.optional(v.string()),
        respondBy: v.optional(v.number()),
        reminderSent: v.optional(v.boolean()),
        serviceId: v.optional(v.id("services")),
        bookingId: v.optional(v.id("bookings")),
        updatedAt: v.number(),
    })
        .index("by_clientId", ["clientId"])
        .index("by_creativeId", ["creativeId"])
        .index("by_status", ["status"])
        .index("by_respondBy", ["respondBy"]),
    quoteOffers: defineTable({
        quoteId: v.id("quotes"),
        fromRole: v.union(v.literal("CLIENT"), v.literal("CREATIVE")),
        budget: v.number(),
        proposedDate: v.string(),
        startTime: v.string(),
        endTime: v.string(),
        timezone: v.optional(v.string()),
        message: v.optional(v.string()),
        isFinal: v.optional(v.boolean()),
        createdAt: v.number(),
    }).index("by_quoteId", ["quoteId"]),
    deletionRequests: defineTable({
        email: v.string(),
        status: v.union(
            v.literal("pending"),
            v.literal("processing"),
            v.literal("completed"),
            v.literal("rejected"),
        ),
        updatedAt: v.number(),
    }).index("by_email", ["email"]),
});

export default schema;
