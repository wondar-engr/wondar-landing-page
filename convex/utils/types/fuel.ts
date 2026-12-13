import type { EiaArea } from "../constants/fuel";

/** Gas prices as stored: cents per gallon for each EIA area, and the week they are for. */
export interface FuelPrices {
    source: "EIA";
    /** The week the EIA prices are for (YYYY-MM-DD) */
    period: string;
    updatedAt: number;
    areas: Partial<Record<EiaArea, number>>;
}

export interface EiaRow {
    period?: unknown;
    duoarea?: unknown;
    value?: unknown;
}
