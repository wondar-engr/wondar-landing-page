import type Stripe from "stripe";
import { STATE_CODES_BY_NAME } from "../constants/fuel";
import { NON_TAXABLE_TAX_CODE, TAX_COUNTRY } from "../constants/tax";
import type {
    TaxAddress,
    TaxCalculation,
    TaxLineInput,
} from "../types/tax";
import { throwAppError } from "./error";

/** "GA" or "Georgia" to "GA". Null when it isn't a US state. */
export function toStateCode(state: string): string | null {
    const s = state.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(s)) return s;
    return STATE_CODES_BY_NAME[s] ?? null;
}

/** The address tax is worked out on: where the service takes place. */
export function taxAddressFromLocation(
    location:
        | {
              address: string;
              city: string;
              state: string;
              zipCode: string;
          }
        | undefined,
): TaxAddress | null {
    if (!location) return null;
    const state = toStateCode(location.state);
    if (!state || !location.zipCode.trim()) return null;
    return {
        line1: location.address.trim(),
        city: location.city.trim(),
        state,
        postalCode: location.zipCode.trim(),
    };
}

interface PaymentTaxSettings {
    serviceTaxCode: string;
    platformFeeTaxable: boolean;
    travelFeeTaxable: boolean;
}

/**
 * The parts of one payment, each with the tax code it is taxed under.
 * Parts that are not taxed still go in (as nontaxable), so Stripe's record
 * covers everything the client paid.
 */
export function paymentTaxLines(
    parts: {
        /** Service money in this payment: the booking fee, or the balance */
        service: number;
        platformFee: number;
        travelFee: number;
    },
    settings: PaymentTaxSettings,
): TaxLineInput[] {
    const lines: TaxLineInput[] = [
        {
            kind: "SERVICE",
            amount: parts.service,
            taxCode: settings.serviceTaxCode,
        },
        {
            kind: "PLATFORM_FEE",
            amount: parts.platformFee,
            taxCode: settings.platformFeeTaxable
                ? settings.serviceTaxCode
                : NON_TAXABLE_TAX_CODE,
        },
        {
            kind: "TRAVEL",
            amount: parts.travelFee,
            taxCode: settings.travelFeeTaxable
                ? settings.serviceTaxCode
                : NON_TAXABLE_TAX_CODE,
        },
    ];
    return lines.filter(line => line.amount > 0);
}

function errorCode(err: unknown): string | undefined {
    if (typeof err === "object" && err !== null && "code" in err) {
        const code = (err as { code?: unknown }).code;
        return typeof code === "string" ? code : undefined;
    }
    return undefined;
}

/**
 * Asks Stripe Tax what to charge on top of these lines. Stripe only charges
 * tax in states registered in the dashboard; elsewhere the answer is zero.
 * Throws a message the client can read when tax can't be worked out, so a
 * payment never goes through with the tax silently left off.
 */
export async function calculatePaymentTax(
    stripe: Stripe,
    {
        currency,
        lines,
        address,
    }: {
        currency: string;
        lines: TaxLineInput[];
        address: TaxAddress;
    },
): Promise<TaxCalculation> {
    let calculation: Stripe.Tax.Calculation;
    try {
        calculation = await stripe.tax.calculations.create({
            currency,
            line_items: lines.map(line => ({
                amount: line.amount,
                reference: line.kind,
                tax_code: line.taxCode,
                tax_behavior: "exclusive",
            })),
            customer_details: {
                address: {
                    line1: address.line1,
                    city: address.city,
                    state: address.state,
                    postal_code: address.postalCode,
                    country: TAX_COUNTRY,
                },
                address_source: "shipping",
            },
        });
    } catch (err) {
        console.error("[Tax] Calculation failed", err);
        if (errorCode(err) === "customer_tax_location_invalid") {
            throwAppError(
                "We couldn't work out the tax for this booking's address. Please check the address and try again.",
            );
        }
        throwAppError(
            "We couldn't calculate the tax for this payment. Please try again in a moment.",
        );
    }

    if (!calculation.id) {
        throwAppError(
            "We couldn't calculate the tax for this payment. Please try again in a moment.",
        );
    }

    const breakdown = calculation.tax_breakdown.map(entry => ({
        state: entry.tax_rate_details.state ?? undefined,
        taxType: entry.tax_rate_details.tax_type ?? undefined,
        percentage: entry.tax_rate_details.percentage_decimal,
        taxableAmount: entry.taxable_amount,
        amount: entry.amount,
        reason: entry.taxability_reason,
    }));

    return {
        stripeCalculationId: calculation.id,
        taxAmount: calculation.tax_amount_exclusive,
        amountTotal: calculation.amount_total,
        taxableAmount: Math.max(0, ...breakdown.map(b => b.taxableAmount)),
        breakdown,
        taxDate: calculation.tax_date,
    };
}
