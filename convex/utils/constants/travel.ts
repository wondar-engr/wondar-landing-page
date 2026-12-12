/** The furthest a creative can be asked to travel to a client, in miles. */
export const MAX_TRAVEL_MILES = 50;

/** systemConfig key: wear and tear added per mile driven, in cents. */
export const TRAVEL_WEAR_KEY = "travel_wear_cents_per_mile";
export const DEFAULT_TRAVEL_WEAR_CENTS = 25;

/** systemConfig key: how far a car goes on a gallon. */
export const TRAVEL_MPG_KEY = "travel_miles_per_gallon";
export const DEFAULT_TRAVEL_MPG = 25;

/** Card processing on the travel fee, added to the client's platform fee. */
export const TRAVEL_CARD_FEE_PERCENT = 2.9;
