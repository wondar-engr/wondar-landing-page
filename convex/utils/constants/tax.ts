/** Settings that control sales tax. All live in systemConfig. */
export const TAX_ENABLED_KEY = "tax_collection_enabled";

/** Whether the platform fee the client pays is taxed. Ask the tax specialist. */
export const TAX_PLATFORM_FEE_KEY = "tax_platform_fee_taxable";

/** Whether the travel fee is taxed. Ask the tax specialist. */
export const TAX_TRAVEL_FEE_KEY = "tax_travel_fee_taxable";

/** The settings that are plain on or off switches. */
export const TAX_SWITCH_KEYS = [
    TAX_ENABLED_KEY,
    TAX_PLATFORM_FEE_KEY,
    TAX_TRAVEL_FEE_KEY,
] as const;

/** A Stripe tax code, like txcd_20030000. */
export const TAX_CODE_PATTERN = /^txcd_\d{8}$/;

/** Used for any category group that has no tax code of its own. */
export const DEFAULT_TAX_CODE_KEY = "tax_code_default";

/**
 * Stripe's "General - Services" code. Check it against Stripe's tax code list
 * before going live, and set the right code on each category group.
 */
export const DEFAULT_SERVICE_TAX_CODE = "txcd_20030000";

/** Stripe's "Nontaxable" code, for the parts of a payment that are not taxed. */
export const NON_TAXABLE_TAX_CODE = "txcd_00000000";

export const TAX_COUNTRY = "US";
