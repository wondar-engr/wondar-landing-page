import type { Doc } from "../../_generated/dataModel";

/** The open days and hours as one string, to tell whether a schedule changed. */
export function scheduleKey(
    availability: Doc<"services">["availability"] | undefined,
) {
    return (availability ?? [])
        .filter(d => d.selected)
        .map(d => `${d.day}:${d.start}-${d.end}`)
        .sort()
        .join("|");
}
