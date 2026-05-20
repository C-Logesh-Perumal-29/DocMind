/** Format a date in Asia/Kolkata, 12-hour clock (e.g. 3:45 PM). */
export function formatIst12h(date) {
    const d = parseApiDate(date);
    return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    }).format(d);
}
export function parseApiDate(input) {
    if (input instanceof Date)
        return input;
    const trimmed = input.trim();
    if (!trimmed)
        return new Date(NaN);
    // Interpret naive backend timestamps as UTC to avoid local-time drift.
    const hasExplicitTz = /(?:Z|[+-]\d{2}:\d{2})$/i.test(trimmed);
    return new Date(hasExplicitTz ? trimmed : `${trimmed}Z`);
}
