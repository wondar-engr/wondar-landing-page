/** What goes into a booking's price. All amounts in cents. */
export interface BookingPriceInput {
    serviceFee: number;
    /** Part of the service fee, paid first. Not an extra charge. */
    bookingFee: number;
    /** The client's platform fee, card processing on travel included */
    platformFee: number;
    travelFee?: number;
    /** Sales tax on each payment, once known */
    taxUpfront?: number;
    taxFinal?: number;
}

export interface BookingPrice {
    serviceFee: number;
    bookingFee: number;
    travelFee: number;
    platformFee: number;
    taxUpfront: number;
    taxFinal: number;
    taxTotal: number;
    /** Paid after the creative accepts, before tax */
    dueNowBeforeTax: number;
    /** Paid before the service starts, before tax */
    dueLaterBeforeTax: number;
    /** Paid after the creative accepts, tax included */
    dueNow: number;
    /** Paid before the service starts, tax included */
    dueLater: number;
    /** Everything the client pays: both payments, tax included */
    grandTotal: number;
}
