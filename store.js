// Each book is one IndexedDB record, keyed by its prompt id. Everything stays on the device.
const open = new Promise((ok, no) => {
  const r = indexedDB.open("reading-bingo", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("books", { keyPath: "id" });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const run = async (mode, fn) => {
  const tx = (await open).transaction("books", mode);
  const req = fn(tx.objectStore("books"));
  return new Promise((ok, no) => {
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
};
/** Every record, including cleared ones. */
export const loadAll = async () => Object.fromEntries((await run("readonly", (s) => s.getAll())).map((b) => [b.id, b]));
export const putBook = (b) => run("readwrite", (s) => s.put(b));
export const wipe = () => run("readwrite", (s) => s.clear());

export const loadBooks = async () => Object.fromEntries(Object.entries(await loadAll()).filter(([, b]) => !b.deleted));
export const saveBook = (b) => putBook({ ...b, updated: Date.now() });
export const removeBook = (id) => putBook({ id, deleted: true, updated: Date.now() });
