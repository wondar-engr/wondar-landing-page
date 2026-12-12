import {
    DEFAULT_GAS_PRICE_CENTS,
    EIA_AREAS,
    MAX_PLAUSIBLE_GAS_CENTS,
    MIN_PLAUSIBLE_GAS_CENTS,
    REGION_STATES,
    STATE_AREAS,
    STATE_CODES_BY_NAME,
    type EiaArea,
} from "./constants/fuel";

/** Gas prices as stored: cents per gallon for each EIA area, and the week they are for. */
export interface FuelPrices {
    source: "EIA";
    /** The week the EIA prices are for (YYYY-MM-DD) */
    period: string;
    updatedAt: number;
    areas: Partial<Record<EiaArea, number>>;
}

interface EiaRow {
    period?: unknown;
    duoarea?: unknown;
    value?: unknown;
}

const isArea = (value: unknown): value is EiaArea =>
    typeof value === "string" &&
    (EIA_AREAS as readonly string[]).includes(value);

/**
 * Turns the EIA's answer into prices. For each area the newest week wins.
 * Rows that are missing a field, or that look wrong, are skipped.
 */
export function parseEiaPrices(json: unknown): FuelPrices | null {
    const rows = (json as { response?: { data?: EiaRow[] } } | null)?.response
        ?.data;
    if (!Array.isArray(rows)) return null;

    const newest: Partial<Record<EiaArea, { period: string; cents: number }>> =
        {};

    for (const row of rows) {
        if (typeof row.period !== "string" || !isArea(row.duoarea)) continue;
        const dollars = Number(row.value);
        if (!Number.isFinite(dollars)) continue;
        const cents = Math.round(dollars * 100);
        if (
            cents < MIN_PLAUSIBLE_GAS_CENTS ||
            cents > MAX_PLAUSIBLE_GAS_CENTS
        ) {
            continue;
        }
        const current = newest[row.duoarea];
        if (!current || row.period > current.period) {
            newest[row.duoarea] = { period: row.period, cents };
        }
    }

    const areas = Object.fromEntries(
        Object.entries(newest).map(([area, v]) => [area, v.cents]),
    ) as FuelPrices["areas"];
    const periods = Object.values(newest).map(v => v.period);
    if (periods.length === 0) return null;

    return {
        source: "EIA",
        period: periods.sort().at(-1) ?? "",
        updatedAt: Date.now(),
        areas,
    };
}

/** The EIA region a US state belongs to, or null if it isn't one. */
function regionOf(state: string) {
    return (
        (Object.entries(REGION_STATES).find(([, states]) =>
            states.includes(state),
        )?.[0] as keyof typeof REGION_STATES | undefined) ?? null
    );
}

/**
 * Cents per gallon for a US state: its own price when the EIA publishes one,
 * else its region's, else the US average, else the fallback. Anything that
 * isn't a known US state (for example, an address abroad) gets the fallback.
 */
export function gasPriceFor(
    prices: FuelPrices | null | undefined,
    state: string | undefined,
    fallbackCents = DEFAULT_GAS_PRICE_CENTS,
): { cents: number; basis: EiaArea | "FALLBACK" } {
    const given = state?.trim().toUpperCase() ?? "";
    const code = STATE_CODES_BY_NAME[given] ?? given;
    const region = regionOf(code);
    if (!prices || !region) return { cents: fallbackCents, basis: "FALLBACK" };

    const own = STATE_AREAS[code];
    const order: EiaArea[] = [...(own ? [own] : []), region, "NUS"];
    for (const area of order) {
        const cents = prices.areas[area];
        if (cents !== undefined) return { cents, basis: area };
    }
    return { cents: fallbackCents, basis: "FALLBACK" };
}
