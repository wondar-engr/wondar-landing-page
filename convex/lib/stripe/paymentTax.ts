import type { ActionCtx } from "../../_generated/server";
import { internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import type { Stripe } from "./index";
import { throwAppError } from "../../utils/helpers/error";
import {
    calculatePaymentTax,
    paymentTaxLines,
} from "../../utils/helpers/tax";
import type { TaxCalculation, TaxLineInput } from "../../utils/types/tax";

export interface PaymentTax {
    calculation: TaxCalculation;
    lines: TaxLineInput[];
    state: string;
    city: string;
    postalCode: string;
    categoryGroup?: string;
}

/**
 * Sales tax for one payment, or null when tax is switched off or the booking
 * has no address to work it out on. Stripe returns zero until the state is
 * registered in the Stripe dashboard.
 */
export async function taxForPayment(
    ctx: ActionCtx,
    stripe: Stripe,
    booking: Doc<"bookings">,
    parts: { service: number; platformFee: number; travelFee: number },
): Promise<PaymentTax | null> {
    const context = await ctx.runQuery(
        internal.lib.internalQueries.tax.getTaxContext,
        { bookingId: booking._id },
    );
    if (!context.enabled) return null;

    if (!context.address) {
        console.warn(
            `[Tax] No usable address on booking ${booking._id}; tax skipped`,
        );
        return null;
    }

    const lines = paymentTaxLines(parts, context);
    const calculation = await calculatePaymentTax(stripe, {
        currency: booking.currency || "usd",
        lines,
        address: context.address,
    });

    // The charge must be exactly the lines plus the tax
    const expected = lines.reduce((sum, line) => sum + line.amount, 0);
    if (calculation.amountTotal !== expected + calculation.taxAmount) {
        console.error("[Tax] Total does not add up", {
            expected,
            calculation,
        });
        throwAppError(
            "We couldn't calculate the tax for this payment. Please try again in a moment.",
        );
    }

    return {
        calculation,
        lines,
        state: context.address.state,
        city: context.address.city,
        postalCode: context.address.postalCode,
        categoryGroup: context.categoryGroup,
    };
}

/** Keeps the tax answer next to the payment. Never fails the payment. */
export async function recordTax(
    ctx: ActionCtx,
    booking: Doc<"bookings">,
    phase: "UPFRONT" | "FINAL",
    paymentIntentId: string,
    tax: PaymentTax,
) {
    try {
        await ctx.runMutation(
            internal.lib.internalMuts.tax.recordTaxCalculation,
            {
                bookingId: booking._id,
                stripePaymentIntentId: paymentIntentId,
                stripeCalculationId: tax.calculation.stripeCalculationId,
                phase,
                currency: booking.currency || "usd",
                state: tax.state,
                city: tax.city,
                postalCode: tax.postalCode,
                categoryGroup: tax.categoryGroup,
                taxAmount: tax.calculation.taxAmount,
                taxableAmount: tax.calculation.taxableAmount,
                amountTotal: tax.calculation.amountTotal,
                lines: tax.lines,
                breakdown: tax.calculation.breakdown,
                calculatedAt: tax.calculation.taxDate * 1000,
            },
        );
    } catch (err) {
        console.error(
            `[Tax] Could not save the tax record for ${paymentIntentId}`,
            err,
        );
    }
}
