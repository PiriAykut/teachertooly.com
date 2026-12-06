// YYYY-MM-DD of a moment, on this device's clock or in the given zone.
export const dayOf = (date, timeZone) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", ...(timeZone ? { timeZone } : {}) }).format(date);
