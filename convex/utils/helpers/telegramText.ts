import type { MentionedNames } from "../../lib/appActions/telegramNames";

/**
 * Finds the ids that Telegram messages print after a label ("Booking: ...",
 * "Creative: ...") and swaps them for readable names once they are looked up.
 * Details a message already spells out on other lines are not repeated.
 */

const ID_LINE =
    /(Booking ID|Booking|Quote ID|Creative|Client|User ID): ([a-z0-9]{25,40})\b/g;

export interface MentionedIds {
    bookingIds: string[];
    quoteIds: string[];
    userIds: string[];
}

export function findMentionedIds(text: string): MentionedIds {
    const bookings = new Set<string>();
    const quotes = new Set<string>();
    const users = new Set<string>();

    for (const [, label, id] of text.matchAll(ID_LINE)) {
        if (label.startsWith("Booking")) bookings.add(id);
        else if (label.startsWith("Quote")) quotes.add(id);
        else users.add(id);
    }

    return {
        bookingIds: [...bookings],
        quoteIds: [...quotes],
        userIds: [...users],
    };
}

/** True when some line already says "<label>: <something that is not an id>". */
function alreadyStates(text: string, label: string) {
    const line = new RegExp(`${label}:\\s*(\\S+)`, "g");
    return [...text.matchAll(line)].some(
        ([, value]) => !/^[a-z0-9]{25,40}$/.test(value),
    );
}

export function nameTheIds(text: string, names: MentionedNames) {
    const stated = {
        order: /Order( No)?:/i.test(text),
        service: alreadyStates(text, "Service"),
        creative: alreadyStates(text, "Creative"),
        client: alreadyStates(text, "Client"),
    };

    const lines = text.split("\n").flatMap(line => {
        let dropLine = false;

        const next = line.replace(
            ID_LINE,
            (whole, label: string, id: string) => {
                if (label.startsWith("Booking")) {
                    const b = names.bookings[id];
                    if (!b) return whole;
                    const parts = [
                        stated.order ? null : b.orderNo,
                        stated.service ? null : b.service,
                        stated.creative ? null : `creative ${b.creative}`,
                        stated.client ? null : `client ${b.client}`,
                    ].filter((part): part is string => part !== null);

                    // A line that only repeated what the message already says
                    if (parts.length === 0) {
                        dropLine = /^[^A-Za-z0-9]*(Booking ID|Booking): \S+\s*$/.test(
                            line,
                        );
                        return dropLine ? "" : b.orderNo;
                    }
                    return `Booking: ${parts.join(" · ")}`;
                }
                if (label.startsWith("Quote")) {
                    const q = names.quotes[id];
                    if (!q) return whole;
                    return `Quote: ${q.title} · creative ${q.creative} · client ${q.client}`;
                }
                const name = names.users[id];
                if (!name) return whole;
                return `${label === "User ID" ? "User" : label}: ${name}`;
            },
        );

        return dropLine ? [] : [next];
    });

    return lines.join("\n");
}
