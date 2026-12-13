/** A quote has no service setting its booking fee, so it takes this share. */
export const QUOTE_BOOKING_PERCENT = 30;

/** The fee settings that depend on each other. */
export const FEE_SETTING_KEYS = [
    "platform_fee_percent_creative",
    "booking_fee_percent_min",
    "booking_fee_percent_max",
] as const;
