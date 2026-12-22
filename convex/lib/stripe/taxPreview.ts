"use node";

import { v } from "convex/values";
import { action } from "../../_generated/server";
import { internal } from "../../_generated/api";
import { getAuthUserId } from "@convex/auth";
import { getStripe, type Stripe } from "./index";
import { throwAppError } from "../../utils/helpers/error";
import {
    calculatePaymentTax,
    paymentTaxLines,
} from "../../utils/helpers/tax";
import type { TaxAddress, TaxPreview } from "../../utils/types/tax";
import { PlaceValidator } from "../../validators/place";
import { BookingLocationModeUnion } from "../../validators/unions/bookings";

const NO_TAX: TaxPreview = {
    enabled: false,
    unavailable: false,
    upfrontTax: 0,
    finalTax: 0,
    taxTotal: 0,
};

interface Parts {
    service: number;
    platformFee: number;
    travelFee: number;
}

const cents = (n: number) => Math.max(0, Math.round(n));

/**
 * Works out the tax on both payments of a booking. This is an estimate for
 * display: the tax actually charged is worked out again when each payment is
 * made. Never throws: if tax can't be worked out the screen says so.
 */
async function estimate(
    stripe: Stripe,
    context: {
        enabled: boolean;
        platformFeeTaxable: boolean;
        travelFeeTaxable: boolean;
        serviceTaxCode: string;
        address: TaxAddress | null;
    },
    upfront: Parts,
    final: Parts,
): Promise<TaxPreview> {
    if (!context.enabled) return NO_TAX;
    // Nothing to tax on, the same as at payment time
    if (!context.address) return { ...NO_TAX, enabled: true };

    try {
        const [upfrontTax, finalTax] = await Promise.all(
            [upfront, final].map(async parts => {
                const lines = paymentTaxLines(parts, context);
                if (lines.length === 0) return 0;
                const calculation = await calculatePaymentTax(stripe, {
                    currency: "usd",
                    lines,
                    address: context.address as TaxAddress,
                });
                return calculation.taxAmount;
            }),
        );
        return {
            enabled: true,
            unavailable: false,
            upfrontTax,
            finalTax,
            taxTotal: upfrontTax + finalTax,
        };
    } catch (err) {
        console.error("[Tax] Preview failed", err);
        return { ...NO_TAX, enabled: true, unavailable: true };
    }
}

/**
 * Tax estimate for the booking review screen, before the booking exists.
 * The amounts are the ones the screen is showing, in cents.
 */
export const previewTax = action({
    args: {
        serviceId: v.id("services"),
        serviceFee: v.number(),
        bookingFee: v.number(),
        platformFee: v.number(),
        travelFee: v.number(),
        locationMode: v.optional(BookingLocationModeUnion),
        clientLocation: v.optional(PlaceValidator),
    },
    handler: async (ctx, args): Promise<TaxPreview> => {
        const userId = await getAuthUserId(ctx);
        if (!userId) throwAppError("Please sign in again.");

        const context = await ctx.runQuery(
            internal.lib.internalQueries.tax.getTaxPreviewContext,
            {
                serviceId: args.serviceId,
                locationMode: args.locationMode,
                clientLocation: args.clientLocation,
            },
        );

        const serviceFee = cents(args.serviceFee);
        const bookingFee = Math.min(cents(args.bookingFee), serviceFee);
        return await estimate(
            getStripe(),
            context,
            {
                service: bookingFee,
                platformFee: cents(args.platformFee),
                travelFee: cents(args.travelFee),
            },
            { service: serviceFee - bookingFee, platformFee: 0, travelFee: 0 },
        );
    },
});

/** Tax estimate for a booking that exists, for its confirmation and detail. */
export const previewBookingTax = action({
    args: { bookingId: v.id("bookings") },
    handler: async (ctx, { bookingId }): Promise<TaxPreview> => {
        const userId = await getAuthUserId(ctx);
        if (!userId) throwAppError("Please sign in again.");

        const booking = await ctx.runQuery(
            internal.lib.internalQueries.stripe.getBookingForPaymentInternal,
            { bookingId },
        );
        if (
            !booking ||
            (booking.clientId !== userId && booking.creativeId !== userId)
        ) {
            throwAppError("Booking not found.");
        }

        const context = await ctx.runQuery(
            internal.lib.internalQueries.tax.getTaxContext,
            { bookingId },
        );

        const platformFee = booking.platformClientFeeAmount;
        const travelFee = booking.travelFee ?? 0;
        return await estimate(
            getStripe(),
            context,
            {
                service: Math.max(
                    booking.upfrontChargeAmount - platformFee - travelFee,
                    0,
                ),
                platformFee,
                travelFee,
            },
            { service: booking.remainingDueAmount, platformFee: 0, travelFee: 0 },
        );
    },
});
