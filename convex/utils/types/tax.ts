/** How a category's work reaches the client, which can change how it is taxed. */
export type TaxDelivery = "SERVICE" | "DIGITAL" | "PHYSICAL";

export interface CategoryTaxCode {
    /** Matched to a service category by name */
    name: string;
    taxCode: string;
    delivery: TaxDelivery;
    /** Flagged for the tax specialist to confirm */
    needsReview: boolean;
}

/** An estimate of the tax on a booking, for the screens that show prices. */
export interface TaxPreview {
    /** Tax collection is switched on */
    enabled: boolean;
    /** Tax is switched on but couldn't be worked out just now */
    unavailable: boolean;
    /** Tax on the payment made after the creative accepts, in cents */
    upfrontTax: number;
    /** Tax on the remaining balance, in cents */
    finalTax: number;
    taxTotal: number;
}

/** What Stripe Tax said for one tax code at the checked address. */
export interface TaxCodeCheckRow {
    taxCode: string;
    /** Tax on the test sale, in cents. Missing when the check failed. */
    taxCents?: number;
    /** For example "GA 4% + GA 3%" */
    rates?: string;
    reason?: string;
    error?: string;
    categories: number;
    categoryNames: string[];
}

export interface TaxCodeCheck {
    address: TaxAddress;
    /** The test sale, in cents */
    amount: number;
    checked: number;
    results: TaxCodeCheckRow[];
}

/** The parts of a payment that tax can be worked out on. */
export type TaxLineKind = "SERVICE" | "TRAVEL" | "PLATFORM_FEE";

export interface TaxLineInput {
    kind: TaxLineKind;
    /** Cents, before tax */
    amount: number;
    taxCode: string;
}

/** Where the service takes place, which is where the tax is worked out. */
export interface TaxAddress {
    line1: string;
    city: string;
    /** Two-letter US state code */
    state: string;
    postalCode: string;
}

export interface TaxLineResult {
    kind: TaxLineKind;
    amount: number;
    taxCode: string;
}

export interface TaxBreakdownEntry {
    /** Two-letter state code, when the tax belongs to a state */
    state?: string;
    taxType?: string;
    /** For example "6.25" */
    percentage: string;
    taxableAmount: number;
    amount: number;
    reason: string;
}

/** What Stripe Tax answered for one payment. */
export interface TaxCalculation {
    stripeCalculationId: string;
    /** Tax added on top of the payment, in cents. Zero until registered. */
    taxAmount: number;
    /** Everything the client pays: the lines plus the tax. */
    amountTotal: number;
    taxableAmount: number;
    breakdown: TaxBreakdownEntry[];
    taxDate: number;
}
