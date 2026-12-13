import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { getConfigNumber } from "./config";

/** A quote has no service setting its booking fee, so it takes this share. */
const QUOTE_BOOKING_PERCENT = 30;

/**
 * The fees on a booking made from a quote, from the admin settings. The
 * booking fee is 30%, moved inside the allowed range if need be.
 */
export async function quoteBookingFees(
    ctx: QueryCtx | MutationCtx,
    budget: number,
) {
    const [clientPercent, creativePercent, minPercent, maxPercent] =
        await Promise.all([
            getConfigNumber(ctx, "platform_fee_percent_client", 5),
            getConfigNumber(ctx, "platform_fee_percent_creative", 15),
            getConfigNumber(ctx, "booking_fee_percent_min", 20),
            getConfigNumber(ctx, "booking_fee_percent_max", 50),
        ]);
    const bookingPercent = Math.min(
        maxPercent,
        Math.max(minPercent, QUOTE_BOOKING_PERCENT),
    );
    const share = (percent: number) => Math.round((budget * percent) / 100);

    return {
        clientPercent,
        creativePercent,
        bookingFee: share(bookingPercent),
        clientFee: share(clientPercent),
        creativeFee: share(creativePercent),
    };
}
