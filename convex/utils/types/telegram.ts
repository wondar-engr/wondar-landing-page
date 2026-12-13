export interface BookingNames {
    orderNo: string;
    service: string;
    creative: string;
    client: string;
}

export interface QuoteNames {
    title: string;
    creative: string;
    client: string;
}

export interface MentionedNames {
    bookings: Record<string, BookingNames>;
    quotes: Record<string, QuoteNames>;
    users: Record<string, string>;
}
