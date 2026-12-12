/** systemConfig key holding the latest gas prices, refreshed from the EIA each week. */
export const FUEL_PRICES_KEY = "fuel_prices";

/** systemConfig key for the price used when nothing better is known (cents per gallon). */
export const DEFAULT_GAS_PRICE_KEY = "gas_price_default_cents";

/** Used until the setting exists, and for addresses outside the US. */
export const DEFAULT_GAS_PRICE_CENTS = 350;

/** A price outside this range is treated as bad data and ignored. */
export const MIN_PLAUSIBLE_GAS_CENTS = 100;
export const MAX_PLAUSIBLE_GAS_CENTS = 1500;

export const EIA_URL = "https://api.eia.gov/v2/petroleum/pri/gnd/data/";

/** Regular gasoline, all formulations, retail. */
export const EIA_PRODUCT = "EPMR";

/** The areas the EIA publishes weekly: the US, its regions, and a few states. */
export const EIA_AREAS = [
    "NUS",
    "R1X",
    "R1Y",
    "R1Z",
    "R20",
    "R30",
    "R40",
    "R50",
    "SCA",
    "SCO",
    "SFL",
    "SMA",
    "SMN",
    "SNY",
    "SOH",
    "STX",
    "SWA",
] as const;

export type EiaArea = (typeof EIA_AREAS)[number];

/** The few states the EIA prices on their own. Every other state uses its region. */
export const STATE_AREAS: Record<string, EiaArea> = {
    CA: "SCA",
    CO: "SCO",
    FL: "SFL",
    MA: "SMA",
    MN: "SMN",
    NY: "SNY",
    OH: "SOH",
    TX: "STX",
    WA: "SWA",
};

/** The EIA's regions: New England, Central Atlantic, Lower Atlantic, Midwest, Gulf Coast, Rocky Mountain, West Coast. */
export const REGION_STATES: Record<
    "R1X" | "R1Y" | "R1Z" | "R20" | "R30" | "R40" | "R50",
    string[]
> = {
    R1X: ["CT", "ME", "MA", "NH", "RI", "VT"],
    R1Y: ["DE", "DC", "MD", "NJ", "NY", "PA"],
    R1Z: ["FL", "GA", "NC", "SC", "VA", "WV"],
    R20: [
        "IL",
        "IN",
        "IA",
        "KS",
        "KY",
        "MI",
        "MN",
        "MO",
        "NE",
        "ND",
        "OH",
        "OK",
        "SD",
        "TN",
        "WI",
    ],
    R30: ["AL", "AR", "LA", "MS", "NM", "TX"],
    R40: ["CO", "ID", "MT", "UT", "WY"],
    R50: ["AK", "AZ", "CA", "HI", "NV", "OR", "WA"],
};

/** Some phones give a state's full name instead of its two letters. */
export const STATE_CODES_BY_NAME: Record<string, string> = {
    "ALABAMA": "AL",
    "ALASKA": "AK",
    "ARIZONA": "AZ",
    "ARKANSAS": "AR",
    "CALIFORNIA": "CA",
    "COLORADO": "CO",
    "CONNECTICUT": "CT",
    "DELAWARE": "DE",
    "DISTRICT OF COLUMBIA": "DC",
    "FLORIDA": "FL",
    "GEORGIA": "GA",
    "HAWAII": "HI",
    "IDAHO": "ID",
    "ILLINOIS": "IL",
    "INDIANA": "IN",
    "IOWA": "IA",
    "KANSAS": "KS",
    "KENTUCKY": "KY",
    "LOUISIANA": "LA",
    "MAINE": "ME",
    "MARYLAND": "MD",
    "MASSACHUSETTS": "MA",
    "MICHIGAN": "MI",
    "MINNESOTA": "MN",
    "MISSISSIPPI": "MS",
    "MISSOURI": "MO",
    "MONTANA": "MT",
    "NEBRASKA": "NE",
    "NEVADA": "NV",
    "NEW HAMPSHIRE": "NH",
    "NEW JERSEY": "NJ",
    "NEW MEXICO": "NM",
    "NEW YORK": "NY",
    "NORTH CAROLINA": "NC",
    "NORTH DAKOTA": "ND",
    "OHIO": "OH",
    "OKLAHOMA": "OK",
    "OREGON": "OR",
    "PENNSYLVANIA": "PA",
    "RHODE ISLAND": "RI",
    "SOUTH CAROLINA": "SC",
    "SOUTH DAKOTA": "SD",
    "TENNESSEE": "TN",
    "TEXAS": "TX",
    "UTAH": "UT",
    "VERMONT": "VT",
    "VIRGINIA": "VA",
    "WASHINGTON": "WA",
    "WEST VIRGINIA": "WV",
    "WISCONSIN": "WI",
    "WYOMING": "WY",
};
