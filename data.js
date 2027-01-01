// The 25 prompts from the poster, in card order, plus the six spares.
const P = (id, name, desc, icon) => ({ id: String(id), no: id, name, desc, icon });

export const PROMPTS = [
  P(1, "The Dust Collector", "A book that's been on your TBR for over a year.", "hourglass"),
  P(2, "A Fresh Face", "A book by an author you've never read before.", "binoculars"),
  P(3, "The Old Flame", "An author you used to love but haven't read recently.", "flame"),
  P(4, "One Word Wonder", "A book with a one‑word title.", "star"),
  P(5, "Trust Issues", "A book recommended by a friend you don't usually take recs from.", "link"),
  P(6, "The Cover Crush", "A book you picked solely because you loved the cover.", "heart"),
  P(7, "The Hype Train", "A book you've seen EVERYWHERE on BookTok or social media.", "phone"),
  P(8, "The Underdog", "A book with fewer than 1,000 Goodreads ratings.", "paw"),
  P(9, "The Backlist", "A book published at least 10 years ago.", "calendar"),
  P(10, "The Wild Card", "A book from a genre you don't normally read.", "die"),
  P(11, "The Blind Date", "Pick a book without reading the synopsis.", "gift"),
  P(12, "The Long Haul", "A book that's at least 500 pages.", "stack"),
  P(13, "The Quick Fix", "A book under 250 pages.", "stopwatch"),
  P(14, "The Local Connection", "A book set in your home state or a place you've visited.", "pin"),
  P(15, "The Rabbit Hole", "A book that sends you down an internet research rabbit hole.", "spiral"),
  P(16, "The Plot Thickens", "A book with a twist you genuinely did not see coming.", "shuffle"),
  P(17, "The Red Flag", "A book featuring a toxic relationship, suspicious spouse or questionable character.", "warning"),
  P(18, "The Unreliable Narrator", "A book told by an unreliable narrator.", "mask"),
  P(19, "The Dark Side", "A psychological thriller, darker than what you normally read.", "splat"),
  P(20, "The Popular Kid", "A book with a 4+ Goodreads rating.", "trophy"),
  P(21, "The Hidden Gem", "A book recommended by a librarian or independent bookstore employee.", "gem"),
  P(22, "The Peer Pressure", "A book that at least three people in your friend group have already read.", "people"),
  P(23, "The Name Game", "A book with a person's name in the title.", "tag"),
  P(24, "The Calendar Pick", "A book with a season, month, or holiday in the title.", "snow"),
  P(25, "The Wild Recommendation", "Let someone else choose your next read. No veto power!", "speech"),
];

const W = (n, name, desc, icon) => ({ id: "w" + n, no: "★", name, desc, icon, spare: true });
const BUILT_IN = [
  W(1, "The Nostalgia Read", "A book that takes you back.", "rewind"),
  W(2, "The Impulse Buy", "A book you bought on a whim.", "bag"),
  W(3, "The Name Drop", "A book someone famous talked about.", "speech"),
  W(4, "The Guilty Pleasure", "A book you love and won't apologize for.", "heart"),
  W(5, "The Short & Sweet", "A little book you can finish fast.", "stopwatch"),
  W(6, "The Christmas Pick", "A book for the holidays.", "gift"),
];

// Readers can reword a spare or add their own. Each wording is saved like a book, under "p_" + the spare's id,
// with the name as its title and the description as its review, so it is stored and backed up the same way.
export const wordingId = (id) => "p_" + id;
export const isOurs = (id) => /^(p_)?(\d+|w\d+|u\w+)$|^x\w+$/.test(id);
// Books read outside the card have ids starting with "x" and no prompt of their own.
export let SPARES, EXTRAS, ALL, byId;
export function applyWordings(saved) {
  const reword = (p) => {
    const w = saved[wordingId(p.id)];
    return w?.title ? { ...p, name: w.title, desc: w.review || "", edited: true } : p;
  };
  const own = Object.keys(saved).filter((k) => /^p_u/.test(k)).sort()
    .map((k) => reword({ id: k.slice(2), no: "★", name: "", desc: "", icon: "star", spare: true, own: true }));
  SPARES = [...BUILT_IN.map(reword), ...own];
  EXTRAS = Object.keys(saved).filter((k) => /^x/.test(k)).sort()
    .map((id) => ({ id, no: "", name: "Extra book", desc: "Just for you, outside the bingo card.", icon: "book", extra: true }));
  ALL = [...PROMPTS, ...SPARES, ...EXTRAS];
  byId = Object.fromEntries(ALL.map((p) => [p.id, p]));
}
applyWordings({});

// Winning lines as indexes into PROMPTS.
const r5 = [0, 1, 2, 3, 4];
export const LINES = [
  ...r5.map((r) => r5.map((c) => r * 5 + c)),
  ...r5.map((c) => r5.map((r) => r * 5 + c)),
  r5.map((i) => i * 6),
  r5.map((i) => (i + 1) * 4),
];
