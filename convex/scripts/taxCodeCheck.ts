"use node";

import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { CATEGORY_TAX_CODES } from "../data/categoryTaxCodes";
import { getStripe } from "../lib/stripe";
import { calculatePaymentTax } from "../utils/helpers/tax";
import type {
    TaxAddress,
    TaxCodeCheck,
    TaxCodeCheckRow,
} from "../utils/types/tax";

/**
 * Asks Stripe Tax what each category's tax code is charged at one address,
 * so the tax specialist can see which categories Stripe taxes there.
 *
 * Use it in Stripe test mode with a test registration for the state. Each
 * check is a billed tax calculation in live mode, so live keys are refused
 * unless allowLive is true. Before a state is registered everything comes
 * back as zero.
 *
 * Run: npx convex run scripts/taxCodeCheck:run
 */
export const run = internalAction({
    args: {
        // Default: Atlanta City Hall, a public address in Georgia
        line1: v.optional(v.string()),
        city: v.optional(v.string()),
        state: v.optional(v.string()),
        postalCode: v.optional(v.string()),
        // The test sale, in cents
        amount: v.optional(v.number()),
        allowLive: v.optional(v.boolean()),
    },
    handler: async (ctx, args): Promise<TaxCodeCheck> => {
        const secretKey = process.env.STRIPE_SECRET_KEY ?? "";
        if (secretKey.startsWith("sk_live") && !args.allowLive) {
            throw new Error(
                "This deployment uses a live Stripe key and each check is billed. Use test mode, or pass allowLive.",
            );
        }

        const address: TaxAddress = {
            line1: args.line1 ?? "55 Trinity Ave SW",
            city: args.city ?? "Atlanta",
            state: args.state ?? "GA",
            postalCode: args.postalCode ?? "30303",
        };
        const amount = args.amount ?? 10000;

        // From the data file, so it works on a deployment with no categories
        const namesByCode = new Map<string, string[]>();
        for (const entry of CATEGORY_TAX_CODES) {
            const names = namesByCode.get(entry.taxCode) ?? [];
            names.push(entry.name);
            namesByCode.set(entry.taxCode, names);
        }
        const codes = [...namesByCode.entries()].map(
            ([taxCode, categoryNames]) => ({ taxCode, categoryNames }),
        );
        const stripe = getStripe();

        const results: TaxCodeCheckRow[] = [];
        for (const { taxCode, categoryNames } of codes) {
            try {
                const calc = await calculatePaymentTax(stripe, {
                    currency: "usd",
                    lines: [{ kind: "SERVICE", amount, taxCode }],
                    address,
                });
                results.push({
                    taxCode,
                    taxCents: calc.taxAmount,
                    // Per jurisdiction, like "GA 4 + GA 3"
                    rates: calc.breakdown
                        .map(b => `${b.state ?? "?"} ${b.percentage}%`)
                        .join(" + "),
                    reason: calc.breakdown[0]?.reason ?? "no breakdown",
                    categories: categoryNames.length,
                    categoryNames,
                });
            } catch (err) {
                results.push({
                    taxCode,
                    error: err instanceof Error ? err.message : String(err),
                    categories: categoryNames.length,
                    categoryNames,
                });
            }
        }

        return { address, amount, checked: results.length, results };
    },
});
