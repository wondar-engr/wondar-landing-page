/** A reason these fee settings can't be saved together, or null when fine. */
export function validateFeeSettings({
    creativePercent,
    minBookingPercent,
    maxBookingPercent,
}: {
    creativePercent: number;
    minBookingPercent: number;
    maxBookingPercent: number;
}): string | null {
    if (minBookingPercent < creativePercent) {
        return `The smallest booking fee can't be below the creative fee (${creativePercent}%), because Wondar's fee is taken out of the booking fee.`;
    }
    if (maxBookingPercent < minBookingPercent) {
        return "The largest booking fee can't be below the smallest.";
    }
    if (maxBookingPercent > 100) {
        return "A booking fee can't be more than 100% of the service fee.";
    }
    return null;
}
