// Newest change wins, book by book. A cleared book is kept as { deleted: true } so the clearing syncs too.
const CHALLENGE = "2027"; // next year's card can live in the same table under its own name

export const toRow = (b, userId) => ({
  user_id: userId, challenge: CHALLENGE, prompt_id: b.id,
  title: b.title || "", author: b.author || "", cover: b.cover || "", rating: b.rating || 0, status: b.status || "",
  review: b.review || "", started: b.start || null, finished: b.end || null, covers_prompt: b.covers || "",
  extra: b.cal === false ? { cal: false } : {}, // false: kept off the Book Calendar
  deleted: !!b.deleted, updated: b.updated || 1,
});
export const fromRow = (r) => (r.deleted ? { id: r.prompt_id, deleted: true, updated: r.updated } : {
  id: r.prompt_id, title: r.title, author: r.author, cover: r.cover, rating: r.rating, status: r.status,
  review: r.review, start: r.started || "", end: r.finished || "", covers: r.covers_prompt, updated: r.updated,
  ...(r.extra?.cal === false && { cal: false }),
});

export async function syncBooks(db, userId, local, isKnown) {
  const check = ({ data, error }) => { if (error) throw error; return data; };
  const rows = (cols) => db.from("books").select(cols).eq("challenge", CHALLENGE);
  const remote = Object.fromEntries(check(await rows("prompt_id,updated")).map((r) => [r.prompt_id, r.updated]));

  const push = Object.values(local).filter((b) => (b.updated || 1) > (remote[b.id] || 0));
  const want = Object.keys(remote).filter((id) => isKnown(id) && remote[id] > (local[id] ? local[id].updated || 1 : 0));

  // One at a time: covers make each row fairly large.
  for (const b of push) check(await db.from("books").upsert(toRow(b, userId)));
  return want.length ? check(await rows("*").in("prompt_id", want)).map(fromRow) : [];
}
