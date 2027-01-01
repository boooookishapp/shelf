// Date maths for the Book Calendar. Dates are "YYYY-MM-DD" strings, which sort and compare as text.
const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** First and last day a book was read, or null when it isn't on the calendar. */
export function rangeOf(b, today) {
  if (!b || b.cal === false || !(b.start || b.end)) return null;
  const start = b.start || b.end;
  const end = b.end || (b.status === "reading" && today > start ? today : start);
  return [start, end < start ? start : end];
}

/** The Monday-first month: how many blanks come before day 1, then each date. */
export function monthDays(month) {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { blanks: (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, days: Array.from({ length: count }, (_, i) => iso(y, m, i + 1)) };
}

export function shiftMonth(month, by) {
  const [y, m] = month.split("-").map(Number), d = new Date(Date.UTC(y, m - 1 + by, 1));
  return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, 1).slice(0, 7);
}

/** Books being read on a day, earliest start first so each keeps its place from day to day. */
export const booksOn = (day, books, today) =>
  books.map((b) => ({ b, r: rangeOf(b, today) })).filter(({ r }) => r && r[0] <= day && day <= r[1])
    .sort((x, y) => x.r[0].localeCompare(y.r[0]) || x.b.id.localeCompare(y.b.id)).map(({ b }) => b);
