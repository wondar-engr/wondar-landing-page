import type { BookingPrice, BookingPriceInput } from "./types/bookingPrice";

/**
 * The one place a booking's price is added up. The backend stores the result
 * on the booking and the app shows it, so they always agree.
 *
 * The booking fee is part of the service fee, so the grand total is the
 * service fee + travel fee + platform fee + sales tax. It is never added twice.
 */
export function bookingPrice(input: BookingPriceInput): BookingPrice {
    const travelFee = input.travelFee ?? 0;
    const taxUpfront = input.taxUpfront ?? 0;
    const taxFinal = input.taxFinal ?? 0;

    const dueNowBeforeTax = input.bookingFee + input.platformFee + travelFee;
    const dueLaterBeforeTax = Math.max(input.serviceFee - input.bookingFee, 0);
    const dueNow = dueNowBeforeTax + taxUpfront;
    const dueLater = dueLaterBeforeTax + taxFinal;

    return {
        serviceFee: input.serviceFee,
        bookingFee: input.bookingFee,
        travelFee,
        platformFee: input.platformFee,
        taxUpfront,
        taxFinal,
        taxTotal: taxUpfront + taxFinal,
        dueNowBeforeTax,
        dueLaterBeforeTax,
        dueNow,
        dueLater,
        grandTotal: dueNow + dueLater,
    };
}
