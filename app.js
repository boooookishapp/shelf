import { PROMPTS, SPARES, EXTRAS, ALL, LINES, byId, applyWordings, wordingId, isOurs } from "./data.js";
import { rangeOf, monthDays, shiftMonth, booksOn } from "./calendar.js";
import { icon, DECOR } from "./art.js";
import { loadBooks, saveBook, removeBook, loadAll, putBook, wipe } from "./store.js";
import { cloudOn, getClient } from "./cloud.js";
import { syncBooks } from "./sync.js";
import { loadImage, readPhoto, searchBooks, restyle } from "./covers.js";
import { startCare, careButton } from "./care.js";
import { canInstall, openInstall, welcome } from "./install.js";

const $ = (s, el = document) => el.querySelector(s);
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const home = $("#home"), left = $("#left"), right = $("#right"), prompt = $("#prompt"), day = $("#day"), review = $("#review"), sheet = $("#sheet"), win = $("#win"), account = $("#account"), donate = $("#donate");

let books = {};
let filter = "all";
let homeScroll = [0, 0];
let tab = "shelf"; // which page hangs on the left of the wall
let page = 0; // 0: shelf or bingo card, 1: Book Calendar
let cameFromHome = false;

const book = (id) => books[id] || { id };
const isRead = (id) => book(id).status === "read";
const filled = (b) => !!(b.cover || b.title);
/** The read spare standing in for a square, if there is one. */
const coveredBy = (id) => SPARES.find((s) => isRead(s.id) && book(s.id).covers === id);
const squareDone = (id) => isRead(id) || !!coveredBy(id);
const wonLines = () => LINES.filter((l) => l.every((i) => squareDone(PROMPTS[i].id)));

const today = () => {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};

/* ---------- books ---------- */

function bookFace(p) {
  const b = book(p.id);
  if (b.cover) return `<img class="face" src="${esc(b.cover)}" alt="" draggable="false">`;
  const i = ALL.findIndex((q) => q.id === p.id);
  return `<span class="face cloth c${i % 8} o${i % 3}"><i>${p.no}</i>${icon(p.icon)}<b>${esc(b.title || p.name)}</b>${b.author ? `<em>${esc(b.author)}</em>` : ""}</span>`;
}
const label = (p) => {
  const b = book(p.id);
  const state = { read: "read", reading: "reading now", tbr: "to be read" }[b.status] || "no book yet";
  return `${p.name}. ${p.desc} ${b.title ? b.title + ", " : ""}${state}`;
};
const badge = (s) => (s === "read" ? `<span class="badge read">${icon("check")}</span>` : s === "reading" ? `<span class="badge reading">Reading</span>` : "");

const shelfItem = (p) => {
  const i = ALL.findIndex((q) => q.id === p.id);
  return `<a class="slot" href="#book-${p.id}" aria-label="${esc(label(p))}">
    <span class="sticky s${(i * 3) % 5} t${i % 4}">${p.extra ? `<b>${esc(book(p.id).title || p.name)}</b>${esc(book(p.id).author)}` : `${filled(book(p.id)) ? `<b>${esc(p.name)}</b>` : ""}${esc(p.desc)}`}</span>
    <span class="book">${bookFace(p)}${badge(squareDone(p.id) ? "read" : book(p.id).status)}</span></a>`;
};
const shelves = (items) => {
  let out = "";
  for (let i = 0; i < items.length; i += 3) out += `<div class="shelf">${items.slice(i, i + 3).join("")}</div>`;
  return out;
};

/* ---------- home ---------- */

function header(tab, extra = "") {
  const read = PROMPTS.filter((p) => squareDone(p.id)).length, lines = wonLines().length;
  return `<header class="top">${cloudOn ? `<button class="me" data-account aria-label="Account and backup">${icon("person")}</button>` : ""}
    <button class="me far" data-pan="1" aria-label="Book Calendar">${icon("calendar")}</button>
    <h1>Bookish</h1>
    <p>${read ? `${read} of 25 read${lines ? ` · ${lines} bingo${lines > 1 ? "s" : ""}` : ""}` : "25 prompts, 25 books, no excuses."}</p>
    </header>
    <div class="stick"><nav class="tabs" aria-label="View"><a href="#" ${tab === "shelf" ? 'aria-current="page"' : ""}>Bookshelf</a><a href="#bingo" ${tab === "bingo" ? 'aria-current="page"' : ""}>Bingo card</a></nav>${extra}</div>`;
}

const FILTERS = { all: "All", tbr: "TBR", reading: "Reading", read: "Read" };
const EMPTY = {
  tbr: "Nothing waiting yet. Tap a book under All and choose what you'll read for it.",
  reading: "No book on the go. Open one and tap Reading when you start.",
  read: "No finished books yet. Your first one will stand here.",
};

const care = cloudOn ? careButton : "";
const coffee = `<button class="slot donate" data-donate><span class="say-coffee">Donate a Coffee!</span>${DECOR.mug}</button>`;

function shelfView() {
  const count = (k) => ALL.filter((p) => book(p.id).status === k).length;
  const chips = Object.entries(FILTERS).map(([k, t]) =>
    `<button data-filter="${k}" aria-pressed="${filter === k}">${t}${k !== "all" && count(k) ? ` <small>${count(k)}</small>` : ""}</button>`).join("");
  let body;
  if (filter === "all") {
    const items = PROMPTS.map(shelfItem);
    // Decorations fill the five gaps left over on ten shelves of three.
    [[2, "plant"], [9, "cat"], [16, "lamp"], [21, "mug"], [29, "rose"]].forEach(([at, d]) => items.splice(at, 0, d === "mug" ? coffee
      : `<span class="slot">${DECOR[d]}</span>`));
    body = shelves(items) + `<h2 class="sign">Wild card / spare prompts</h2>` + shelves(SPARES.map(shelfItem))
      + `<h2 class="sign">My other books</h2>` + shelves([...EXTRAS.map(shelfItem), `<button class="slot" data-newbook><span class="book blank">${icon("plus")}Add any book</span></button>`]);
  } else {
    const items = ALL.filter((p) => book(p.id).status === filter).map(shelfItem);
    body = items.length ? shelves(items) : `<div class="shelf none"><p>${EMPTY[filter]}</p>${DECOR.cat}</div>`;
  }
  return `<main class="wood">${header("shelf", `<div class="chips" role="group" aria-label="Filter books">${chips}</div>`)}<div class="case">${body}</div>${care}</main>`;
}

function bingoView() {
  const cells = PROMPTS.map((p) => {
    const b = book(p.id), spare = coveredBy(p.id), done = squareDone(p.id);
    const src = b.cover || (spare && book(spare.id).cover);
    return `<a class="cell ${done ? "done" : ""}" href="#book-${p.id}" aria-label="${p.no}. ${esc(label(p))}${spare ? ". Covered by " + esc(spare.name) : ""}">
      ${src ? `<img src="${esc(src)}" alt="">` : `<i>${p.no}</i>${icon(p.icon)}<b>${esc(p.name.replace(/^The /, "").replace("Recommendation", "Recom\u00admendation"))}</b>`}
      ${done ? `<span class="stamp">${icon("check")}</span>` : ""}</a>`;
  }).join("");
  const at = (i) => [(i % 5) + 0.5, Math.floor(i / 5) + 0.5];
  const strokes = wonLines().map((l) => {
    const [x1, y1] = at(l[0]), [x2, y2] = at(l[4]);
    const dx = Math.sign(x2 - x1) * 0.38, dy = Math.sign(y2 - y1) * 0.38;
    return `<line x1="${x1 - dx}" y1="${y1 - dy}" x2="${x2 + dx}" y2="${y2 + dy}"/>`;
  }).join("");
  const spares = SPARES.map((p) => `<li><a href="#book-${p.id}" aria-label="${esc(label(p))}"><span class="box">${isRead(p.id) ? icon("check") : ""}</span><span><b>${esc(p.name)}</b>${esc(p.desc)}</span></a><button data-edit="${p.id}" aria-label="Edit ${esc(p.name)}">${icon("pencil")}</button></li>`).join("");
  return `<main class="wood">${header("bingo")}<section class="card">
    <div class="letters" aria-hidden="true">${[..."BINGO"].map((l) => `<span>${l}</span>`).join("")}</div>
    <div class="grid">${cells}<svg class="strokes" viewBox="0 0 5 5" preserveAspectRatio="none" aria-hidden="true">${strokes}</svg></div>
    <h2>Wild card / spare prompts</h2>
    <p>Stuck on a square? Read a spare and use it to cover any one.</p>
    <ul class="spares">${spares}</ul>
    <button class="btn" data-edit="">${icon("plus")} Add a spare prompt</button></section>${care}</main>`;
}

home.addEventListener("click", (e) => {
  if (e.target.closest("[data-account]")) return openAccount();
  if (e.target.closest("[data-donate]")) return donate.showModal();
  const pan = e.target.closest("[data-pan]"), edit = e.target.closest("[data-edit]");
  if (pan) return panTo(+pan.dataset.pan);
  if (e.target.closest("[data-newbook]")) return newBook();
  if (edit) return openPrompt(byId[edit.dataset.edit]);
  const turn = e.target.closest("[data-turn]"), cell = e.target.closest("[data-day]");
  if (turn) {
    month = +turn.dataset.turn ? shiftMonth(month, +turn.dataset.turn) : today().slice(0, 7);
    paintRight();
    return $(`[data-turn="${turn.dataset.turn}"]`, right)?.focus({ preventScroll: true });
  }
  if (cell) return openDay(cell.dataset.day);
  const f = e.target.closest("[data-filter]");
  if (!f) return;
  filter = f.dataset.filter;
  paintLeft();
  $(`[data-filter="${filter}"]`).focus({ preventScroll: true });
});

/* ---------- the wall: swipe between the shelf and the calendar ---------- */

const paintLeft = () => { left.innerHTML = tab === "bingo" ? bingoView() : shelfView(); };
const paintRight = () => { right.innerHTML = calendarView(); };

const still = matchMedia("(prefers-reduced-motion: reduce)");
const panTo = (n, smooth = true) => home.scrollTo({ left: n ? right.offsetLeft - home.offsetLeft : 0, behavior: smooth && !still.matches ? "smooth" : "instant" });
/** The page out of sight can't be tabbed to or read aloud. */
function landed(n) {
  page = n;
  left.inert = n === 1;
  right.inert = n === 0;
}
let settle;
home.addEventListener("scroll", () => {
  clearTimeout(settle);
  settle = setTimeout(() => {
    if (home.hidden) return;
    const n = home.scrollLeft > home.clientWidth / 2 ? 1 : 0;
    if (n === page) return;
    landed(n);
    // Swiping isn't a step in the browser's history, but a reload should open the same page.
    history.replaceState(null, "", n ? "#calendar" : tab === "bingo" ? "#bingo" : "#");
  }, 90);
}, { passive: true });
/* Full screen: opened from the Home Screen, iOS can report the page one status bar shorter than the screen,
   which left an empty strip at the bottom. Use the real screen height there. */
const fit = () => {
  const whole = navigator.standalone && innerWidth === screen.width && Math.abs(screen.height - innerHeight) <= 80;
  document.documentElement.style.setProperty("--full", whole ? `${screen.height}px` : "100dvh");
};
fit();
addEventListener("resize", fit);
addEventListener("resize", () => { if (!home.hidden) panTo(page, false); });

/* ---------- book calendar ---------- */

let month = today().slice(0, 7);
const longDate = (iso, opts) => new Date(iso + "T12:00").toLocaleDateString("en-US", opts);
const nameOf = (b) => b.title || byId[b.id].name;
/** Books whose prompt still exists. */
const mine = () => ALL.map((p) => books[p.id]).filter(Boolean);

function calendarView() {
  const now = today(), { blanks, days } = monthDays(month), all = mine();
  let readingDays = 0;
  const cells = days.map((d, i) => {
    const on = booksOn(d, all, now);
    if (on.length) readingDays++;
    const room = on.length > 4 ? 3 : 4;
    const covers = on.slice(0, room).map((b) => {
      const ended = b.status === "read" && rangeOf(b, now)[1] === d;
      return `<a class="mini ${ended ? "ended" : ""}" href="#book-${b.id}" aria-label="${esc(nameOf(b))}${ended ? `, finished${b.rating ? `, ${b.rating} stars` : ""}` : ""}">${bookFace(byId[b.id])}${ended && b.rating ? `<span class="rate" aria-hidden="true">${"★".repeat(b.rating)}<i>${"★".repeat(5 - b.rating)}</i></span>` : ""}</a>`;
    }).join("");
    return `<div class="day ${(blanks + i) % 7 === 6 ? "sun" : ""} ${d === now ? "now" : ""}"><button data-day="${d}" aria-label="${longDate(d, { weekday: "long", month: "long", day: "numeric" })}${on.length ? "" : ", add a book"}"><span>${i + 1}</span></button>
      ${on.length ? `<div class="minis ${on.length > 1 ? "many" : ""}">${covers}${on.length > room ? `<span class="more">+${on.length - room}</span>` : ""}</div>` : ""}</div>`;
  }).join("");
  return `<main class="wall"><header class="top"><button class="me" data-pan="0" aria-label="Back to the ${tab === "bingo" ? "bingo card" : "bookshelf"}">${icon("shelf")}</button>
      <h1>Book Calendar</h1><p>${readingDays ? `${readingDays} reading day${readingDays > 1 ? "s" : ""} this month` : "Tap a day to add a book."}</p></header>
    <section class="hung"><div class="month"><h2 aria-live="polite">${longDate(month + "-01", { month: "long", year: "numeric" })}</h2>
        ${month !== now.slice(0, 7) ? `<button class="link" data-turn="0">Today</button>` : ""}
        <button class="turn" data-turn="-1" aria-label="Previous month">${icon("back")}</button><button class="turn" data-turn="1" aria-label="Next month">${icon("next")}</button></div>
      <div class="week" aria-hidden="true">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<span>${d}</span>`).join("")}</div>
      <div class="days">${`<div class="day"></div>`.repeat(blanks)}${cells}${`<div class="day"></div>`.repeat((7 - (blanks + days.length) % 7) % 7)}</div></section>
    <div class="ledge">${DECOR.plant}${DECOR.cat}${coffee}</div>${care}</main>`;
}

/** Saves a change to a book that isn't open on the review page. */
async function setBook(id, change) {
  books[id] = { ...book(id), ...change };
  repaintHome();
  try { await saveBook(books[id]); syncSoon(); } catch { alert("Couldn't save. Your phone may be out of storage."); }
}

/** Starts a book that belongs to no prompt. It is only saved once the reader adds something to it. */
let draft = "";
function newBook(start = {}) {
  draft = "x" + Date.now().toString(36);
  books[draft] = { id: draft, ...start };
  applyWordings(books);
  location.hash = "#book-" + draft;
}
/** Leaving an extra book with nothing in it takes it away again. */
function dropIfEmpty(id) {
  const b = books[id];
  if (!/^x/.test(id) || !b || filled(b) || b.author || b.review) return;
  delete books[id];
  if (id !== draft) removeBook(id).then(syncSoon).catch(() => {});
  applyWordings(books);
}

const row = (b, attrs, note) => `<li><${attrs}><span class="thumb">${bookFace(byId[b.id])}</span><span><b>${esc(nameOf(b))}</b>${esc(note)}</span></${attrs.split(" ")[0]}></li>`;
function openDay(d) {
  const now = today(), all = mine(), on = booksOn(d, all, now);
  const off = all.filter((b) => filled(b) && !rangeOf(b, now));
  const span = (b) => [b.start, b.end].filter(Boolean).map((x) => longDate(x, { month: "short", day: "numeric" })).join(" to ");
  day.dataset.date = d;
  day.innerHTML = `<div class="bar"><h2 id="day-title" tabindex="-1" autofocus>${longDate(d, { weekday: "short", month: "long", day: "numeric" })}</h2><button class="link" data-shut>Close</button></div>
    ${on.length ? `<ul class="hits">${on.map((b) => row(b, `a href="#book-${b.id}"`, byId[b.id].name)).join("")}</ul>` : ""}
    <h3>Add a book</h3>
    <button class="btn red" data-newbook>${icon("plus")} Find any book</button>
    <h3>Or pick from your bookshelf</h3>
    ${off.length ? `<ul class="hits">${off.map((b) => row(b, `button data-put="${b.id}"`, span(b) ? `Hidden. Show it again on ${span(b)}` : d > now ? "Plan to start this day" : b.status === "read" ? "Finished this day" : "Started this day")).join("")}</ul>`
      : `<p>Every book on your shelf is already on the calendar.</p>`}
    <button class="btn" data-shelf>Go to the bookshelf</button>`;
  day.showModal();
}
day.addEventListener("click", (e) => {
  const put = e.target.closest("[data-put]");
  if (put) {
    const b = book(put.dataset.put), d = day.dataset.date;
    day.close();
    if (b.start || b.end) { month = (b.start || b.end).slice(0, 7); setBook(b.id, { cal: undefined }); }
    else if (b.status === "read") setBook(b.id, { end: d, cal: undefined });
    else setBook(b.id, { start: d, cal: undefined, status: d > today() ? b.status : "reading" });
  } else if (e.target.closest("[data-newbook]")) {
    const d = day.dataset.date;
    day.close();
    newBook({ start: d, status: d > today() ? "tbr" : "reading" });
  } else if (e.target.closest("[data-shelf]")) {
    day.close();
    tab = "shelf"; filter = "all";
    paintLeft();
    panTo(0);
  } else if (e.target === day || e.target.closest("[data-shut], a")) day.close();
});

/* ---------- spare prompts ---------- */

let editing; // the spare being reworded, or undefined for a new one

function openPrompt(p) {
  editing = p;
  prompt.innerHTML = `<div class="bar"><h2 id="prompt-title" tabindex="-1" autofocus>${p ? "Edit spare prompt" : "New spare prompt"}</h2><button class="link" data-shut>Close</button></div>
    <form><label>Name<input name="title" maxlength="40" required autocomplete="off" placeholder="The Rainy Day Read" value="${esc(p?.name)}"></label>
      <label>What kind of book?<textarea name="desc" maxlength="120" rows="3" placeholder="A book to read under a blanket.">${esc(p?.desc)}</textarea></label>
      <p class="say" role="status"></p><button class="btn red">${p ? "Save" : "Add prompt"}</button></form>
    ${p?.own ? `<button class="link" data-drop>Remove this prompt</button>` : p?.edited ? `<button class="link" data-drop>Use the original wording</button>` : ""}`;
  prompt.showModal();
}
async function saveWording(work) {
  try {
    await work();
    applyWordings(books);
    repaintHome();
    syncSoon();
    prompt.close();
  } catch { $(".say", prompt).textContent = "Couldn't save. Your phone may be out of storage."; }
}
prompt.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = e.target.title.value.trim(), review = e.target.desc.value.trim().replace(/\s+/g, " ");
  if (!title) return void ($(".say", prompt).textContent = "Give the prompt a name.");
  const id = wordingId(editing?.id || "u" + Date.now().toString(36));
  saveWording(async () => { await saveBook({ id, title, review }); books[id] = { id, title, review }; });
});
prompt.addEventListener("click", (e) => {
  const drop = e.target.closest("[data-drop]");
  if (e.target === prompt || e.target.closest("[data-shut]")) return prompt.close();
  if (!drop) return;
  const { id, own } = editing;
  if (own && books[id] && !drop.dataset.sure) { drop.dataset.sure = 1; drop.textContent = "Its book goes too. Tap again to remove"; return; }
  saveWording(async () => {
    for (const k of own && books[id] ? [id, wordingId(id)] : [wordingId(id)]) { await removeBook(k); delete books[k]; }
  });
});

/* ---------- review page ---------- */

let current; // prompt being edited

const doodle = (d, cls) => `<svg class="doodle ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
const STAR = "m12 3 2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L12 17l-5.6 3.2 1.3-6.3L3 9.6l6.3-.7Z";
const HEART = "M12 20C5 15 3 12 3 8.5a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1C21 12 19 15 12 20Z";
const SPRIG = "M12 23C12 14 11 8 14 1M12 18c-5 0-7-3-7-6 4 0 7 2 7 6ZM12 13c5 0 7-3 7-6-4 0-7 2-7 6ZM12 10C8 9 7 6 8 4c3 1 5 3 4 6Z";

function reviewView(p) {
  const b = book(p.id);
  const seg = Object.entries(FILTERS).slice(1).map(([k, t]) => `<button data-status="${k}">${t}</button>`).join("");
  const open = PROMPTS.filter((q) => !isRead(q.id) && (!coveredBy(q.id) || b.covers === q.id));
  return `<main class="paper">
    <button class="back" aria-label="Back">${icon("back")}</button>
    <header><h1>Book review</h1><p class="pill">${p.spare || p.extra ? "" : p.no + ". "}${esc(p.name)}</p></header>
    <p class="bubble">${esc(p.desc)}</p>
    ${doodle(STAR, "d1")}${doodle(HEART, "d2")}${doodle(SPRIG, "d3")}
    <div class="cols">
      <div class="coverbox"><button class="cover" data-add><span data-face></span></button><button class="link" data-add data-addlabel></button></div>
      <div class="info blue">
        <label for="f-title">${icon("book")} Title</label><textarea id="f-title" rows="1" maxlength="300" placeholder="Book title" autocomplete="off">${esc(b.title)}</textarea>
        <label for="f-author">${icon("person")} Author</label><textarea id="f-author" rows="1" maxlength="300" placeholder="Who wrote it?" autocomplete="off">${esc(b.author)}</textarea>
        <span class="lab" id="l-rate">${icon("star")} Rating</span>
        <div class="stars" role="group" aria-labelledby="l-rate">${[1, 2, 3, 4, 5].map((n) => `<button data-star="${n}" aria-label="${n} star${n > 1 ? "s" : ""}">${icon("star")}</button>`).join("")}</div>
      </div>
    </div>
    <div class="seg" role="group" aria-label="Status">${seg}</div>
    <section class="dates beige"><div><label for="f-start">Started</label><input type="date" id="f-start" value="${esc(b.start)}"></div>
      <div><label for="f-end">Finished</label><input type="date" id="f-end" value="${esc(b.end)}"></div><p role="status" data-days></p>
      <div class="oncal"><button class="btn" data-cal></button><button class="link" data-see>See it</button></div></section>
    <section class="blue mine"><h2><label for="f-review">My review</label></h2>
      <textarea id="f-review" rows="6" maxlength="20000" placeholder="What stayed with you?">${esc(b.review)}</textarea>${doodle(HEART, "d4")}</section>
    ${p.spare ? `<section class="beige covers"><label for="f-covers">Use this spare to cover</label>
      <select id="f-covers"><option value="">No square</option>${open.map((q) => `<option value="${q.id}" ${b.covers === q.id ? "selected" : ""}>${q.no}. ${esc(q.name)}</option>`).join("")}</select>
      <p>It counts on your bingo card once this book is read.</p></section>` : ""}
    <p class="foot"><span role="status" data-saved>Saves as you go</span><button class="link" data-clear hidden>${p.extra ? "Remove this book" : "Clear this book"}</button></p>
  </main>`;
}

const grow = (t) => { t.style.height = "auto"; t.style.height = t.scrollHeight + t.offsetHeight - t.clientHeight + "px"; };
document.fonts?.addEventListener("loadingdone", () => review.querySelectorAll("textarea").forEach(grow));

/** Refreshes everything on the page that is not being typed into. */
function paintReview() {
  const b = book(current.id);
  $("[data-face]", review).innerHTML = bookFace(current);
  $(".cover", review).setAttribute("aria-label", b.cover ? "Change cover" : "Add cover");
  $("[data-addlabel]", review).textContent = b.cover ? "Change cover" : "Add cover";
  review.querySelectorAll("[data-star]").forEach((s) => {
    s.classList.toggle("on", s.dataset.star <= (b.rating || 0));
    s.setAttribute("aria-pressed", String(+s.dataset.star === b.rating));
  });
  review.querySelectorAll("[data-status]").forEach((s) => s.setAttribute("aria-pressed", String(s.dataset.status === b.status)));
  for (const k of ["start", "end"]) {
    const f = $("#f-" + k, review);
    if (f.value !== (b[k] || "")) f.value = b[k] || "";
    f.classList.toggle("empty", !b[k]);
  }
  const days = $("[data-days]", review);
  const wrong = b.start && b.end && b.end < b.start;
  const n = Math.round((new Date(b.end) - new Date(b.start)) / 864e5) + 1;
  days.classList.toggle("bad", !!wrong);
  days.textContent = wrong ? "The finish date is before the start date." : b.start && b.end ? `Read in ${n} day${n > 1 ? "s" : ""}` : "";
  const on = !!rangeOf(b, today()), cal = $("[data-cal]", review);
  cal.innerHTML = on ? `${icon("check")} On your Book Calendar` : `${icon("calendar")} Add to Book Calendar`;
  cal.setAttribute("aria-pressed", String(on));
  $("[data-see]", review).hidden = !on;
  $("[data-clear]", review).hidden = !books[current.id];
  review.querySelectorAll("textarea").forEach(grow);
}

async function update(change) {
  const before = wonLines().length;
  const id = current.id;
  if (id === draft) draft = "";
  const b = { ...book(id), ...change };
  if (!b.status && (b.title || b.cover)) b.status = "tbr";
  books[id] = b;
  paintReview();
  const after = wonLines().length;
  if (after > before) celebrate(after);
  const note = $("[data-saved]", review);
  try {
    await saveBook(b);
    syncSoon();
    if (note) note.textContent = "Saved";
  } catch {
    if (note) note.textContent = "Couldn't save. Your phone may be out of storage.";
  }
}

review.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  const b = book(current.id);
  if (t.matches(".back")) cameFromHome ? history.back() : location.replace("#");
  else if (t.hasAttribute("data-add")) openSheet();
  else if (t.dataset.star) update({ rating: +t.dataset.star === b.rating ? 0 : +t.dataset.star });
  else if (t.dataset.status) {
    const s = t.dataset.status;
    if (s === "tbr") update({ status: s, start: "", end: "" });
    if (s === "reading") update({ status: s, start: b.start || today(), end: "" });
    if (s === "read") update({ status: s, end: b.end || today() });
  } else if (t.hasAttribute("data-cal")) {
    if (rangeOf(b, today())) update({ cal: false });
    else if (b.start || b.end) update({ cal: undefined });
    else update(b.status === "read" ? { end: today(), cal: undefined } : { start: today(), status: "reading", cal: undefined });
  } else if (t.hasAttribute("data-see")) {
    month = rangeOf(b, today())[1].slice(0, 7);
    location.hash = "#calendar";
  } else if (t.hasAttribute("data-clear")) {
    if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = current.extra ? "Tap again to remove it" : "Tap again to clear it all"; return; }
    delete books[current.id];
    if (current.id !== draft) removeBook(current.id).then(syncSoon).catch(() => {});
    if (current.extra) { applyWordings(books); return cameFromHome ? history.back() : location.replace("#"); }
    showReview(current);
  }
});
review.addEventListener("input", (e) => {
  const key = e.target.id.slice(2);
  if (["title", "author", "review"].includes(key)) update({ [key]: e.target.value.replace(key === "review" ? "" : /\n/g, "") });
});
review.addEventListener("change", (e) => {
  const b = book(current.id), v = e.target.value;
  if (e.target.id === "f-covers") update({ covers: v });
  if (e.target.id === "f-start") update({ start: v, status: v && b.status !== "read" ? "reading" : b.status });
  if (e.target.id === "f-end") update({ end: v, status: v ? "read" : b.status });
});

function showReview(p) {
  current = p;
  review.innerHTML = reviewView(p);
  review.hidden = false;
  home.hidden = true;
  paintReview();
  scrollTo(0, 0);
}

/* ---------- add a cover ---------- */

let job = 0; // increases whenever earlier photo or search work should be ignored
let photo = null; // { img, zoom, x, y } with x/y the crop centre, 0 to 1

const say = (t) => { $("[data-say]", sheet).textContent = t; };

function openSheet() {
  job++; photo = null;
  const b = book(current.id);
  sheet.innerHTML = `<div class="bar"><h2 id="sheet-title" tabindex="-1" autofocus>Find your book</h2><button class="link" data-close>Close</button></div>
    <div class="pick"><label class="btn red">${icon("camera")} Take a photo<input type="file" accept="image/*" capture="environment"></label>
      <label class="btn">${icon("photo")} Choose a photo<input type="file" accept="image/*"></label></div>
    <p class="hint">Snap the front cover, or the barcode on the back, and we'll look it up.</p>
    <div data-photo hidden><div class="crop"><canvas width="400" height="600"></canvas></div>
      <div class="cropside"><p>Drag to line up the cover.</p><label>Zoom<input type="range" min="1" max="4" step="0.01" value="1"></label><button class="btn red" data-use>Use my photo</button></div></div>
    <form><label for="q">Search by title, author or ISBN</label><div><input id="q" type="search" enterkeyhint="search" autocomplete="off" value="${esc([b.title, b.author].filter(Boolean).join(" "))}"><button class="btn">Search</button></div></form>
    <p class="say" role="status" data-say></p><ul class="hits"></ul>`;
  sheet.showModal();
}
const closeSheet = () => { job++; sheet.close(); };
sheet.addEventListener("close", () => { job++; });

function cropRect() {
  const { img, zoom } = photo, iw = img.naturalWidth, ih = img.naturalHeight;
  const h = Math.min(ih, iw * 1.5) / zoom, w = h / 1.5;
  photo.x = Math.min(1 - w / iw / 2, Math.max(w / iw / 2, photo.x));
  photo.y = Math.min(1 - h / ih / 2, Math.max(h / ih / 2, photo.y));
  return { x: photo.x * iw - w / 2, y: photo.y * ih - h / 2, w, h };
}
function drawCrop() {
  const r = cropRect();
  $("canvas", sheet).getContext("2d").drawImage(photo.img, r.x, r.y, r.w, r.h, 0, 0, 400, 600);
}

async function gotPhoto(file) {
  const mine = ++job;
  $(".hits", sheet).innerHTML = "";
  say("Opening your photo…");
  const url = URL.createObjectURL(file);
  let img;
  try { img = await loadImage(url); } catch { if (mine === job) say("That file couldn't be opened as a photo. Try another one."); return; }
  if (mine !== job) return;
  photo = { img, zoom: 1, x: 0.5, y: 0.5 };
  $("[data-photo]", sheet).hidden = false;
  $("[type=range]", sheet).value = 1;
  drawCrop();
  say("Reading the cover… the first time can take a little longer.");
  try {
    const phrases = await readPhoto(img);
    if (mine !== job) return;
    if (!phrases.length) return say("Couldn't read the words on this cover. Type the title above, or use your photo.");
    $("#q").value = phrases[0];
    await find(phrases);
  } catch {
    if (mine === job) say("Couldn't read the photo right now. Type the title above, or use your photo.");
  }
}

async function find(phrases) {
  const mine = ++job, list = $(".hits", sheet);
  list.innerHTML = "";
  say("Searching…");
  try {
    const { q, hits } = await searchBooks(phrases);
    if (mine !== job) return;
    if (!hits.length) return say("No match. Try just the title, or use your own photo.");
    $("#q").value = q;
    say("Tap your book.");
    list.innerHTML = hits.map((h, i) => `<li><button data-hit="${i}">${h.thumb ? `<img src="${h.thumb}" alt="" loading="lazy">` : `<span class="nocover">No cover</span>`}<span><b>${esc(h.title)}</b>${esc(h.author)}</span></button></li>`).join("");
    list.hits = hits;
  } catch {
    if (mine === job) say("The book search isn't answering. Check your connection and try again.");
  }
}

async function choose(hit) {
  const mine = ++job;
  const change = { title: hit.title, author: hit.author };
  say("Putting it on your shelf…");
  if (hit.cover) {
    try { change.cover = restyle(await loadImage(hit.cover)); } catch { if (mine === job) say("That cover wouldn't load. Try another edition."); return; }
  } else change.cover = photo ? restyle(photo.img, cropRect()) : "";
  if (mine === job) applyBook(change);
}
function applyBook(change) {
  closeSheet();
  if (change.title) { $("#f-title").value = change.title; $("#f-author").value = change.author; }
  update(change);
}

sheet.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (e.target === sheet || t?.hasAttribute("data-close")) closeSheet();
  else if (t?.hasAttribute("data-use")) applyBook({ cover: restyle(photo.img, cropRect()) });
  else if (t?.dataset.hit) choose($(".hits", sheet).hits[t.dataset.hit]);
});
sheet.addEventListener("change", (e) => {
  if (e.target.type === "file" && e.target.files[0]) { gotPhoto(e.target.files[0]); e.target.value = ""; }
});
sheet.addEventListener("input", (e) => {
  if (e.target.type === "range") { photo.zoom = +e.target.value; drawCrop(); }
});
sheet.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("#q").value.trim();
  $("#q").blur();
  if (q) find([q]);
});
let drag = null;
sheet.addEventListener("pointerdown", (e) => {
  if (e.target.matches("canvas")) { drag = [e.clientX, e.clientY]; e.target.setPointerCapture(e.pointerId); }
});
sheet.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const r = cropRect(), box = e.target.getBoundingClientRect();
  photo.x -= ((e.clientX - drag[0]) / box.width) * (r.w / photo.img.naturalWidth);
  photo.y -= ((e.clientY - drag[1]) / box.height) * (r.h / photo.img.naturalHeight);
  drag = [e.clientX, e.clientY];
  drawCrop();
});
for (const t of ["pointerup", "pointercancel"]) sheet.addEventListener(t, () => (drag = null));

/* ---------- bingo! ---------- */

function celebrate(lines) {
  const full = lines === LINES.length;
  win.innerHTML = `<div class="letters">${[..."BINGO"].map((l) => `<span>${l}</span>`).join("")}</div>
    <h2 id="win-title">${full ? "The whole card. All 25." : lines === 1 ? "Your first line of five!" : `That's ${lines} lines now!`}</h2>
    <button class="btn red" data-go>See my card</button><button class="link" data-stay>Keep writing</button>`;
  win.showModal();
}
win.addEventListener("click", (e) => {
  if (e.target.closest("[data-go]")) { win.close(); cameFromHome = false; location.hash = "#bingo"; }
  else if (e.target === win || e.target.closest("[data-stay]")) win.close();
});

/* ---------- account and backup ---------- */

let user = null, syncing = null, syncTimer, syncNote = "";

const setSyncNote = (t) => { syncNote = t; const el = $("[data-sync]", account); if (el) el.textContent = t; };
const syncSoon = () => { if (user) { clearTimeout(syncTimer); syncTimer = setTimeout(sync, 1500); } };

/** Resolves true once this phone and the database match. */
function sync() {
  if (!user) return Promise.resolve(false);
  return (syncing ??= runSync(user.id).finally(() => (syncing = null)));
}
async function runSync(uid) {
  setSyncNote("Backing up…");
  try {
    // A different reader signed in: their shelf replaces the previous reader's on this phone.
    const owner = localStorage.getItem("shelf-owner");
    if (owner && owner !== uid) { await wipe(); books = {}; applyWordings(books); repaintHome(); }
    localStorage.setItem("shelf-owner", uid);
    const fresh = await syncBooks(await getClient(), uid, await loadAll(), isOurs);
    const now = await loadAll(); // the reader may have typed while we were waiting
    for (const b of fresh) {
      if ((now[b.id]?.updated || 0) >= b.updated) continue;
      await putBook(b);
      if (b.deleted) delete books[b.id]; else books[b.id] = b;
    }
    if (fresh.length) { applyWordings(books); repaintHome(); }
    setSyncNote("Your shelf is backed up.");
    return true;
  } catch {
    setSyncNote("Couldn't back up just now. Your books are safe on this phone, and we'll try again.");
    return false;
  }
}
function repaintHome() {
  if (home.hidden) return;
  const at = [left.scrollTop, right.scrollTop];
  paintLeft(); paintRight();
  [left.scrollTop, right.scrollTop] = at;
}

/** True from opening a reset link until the new password is saved. Read now, because Supabase clears the address. */
let resetting = /[#&]type=recovery(&|$)/.test(location.hash);
const howTo = () => canInstall() ? `<button class="link" data-how>Put Bookish on your Home Screen</button>` : "";
function accountView(mode = "in", note = "", email = "") {
  if (resetting) mode = "new";
  const top = (t) => `<div class="bar"><h2 id="account-title" tabindex="-1" autofocus>${t}</h2><button class="link" data-shut>Close</button></div>`;
  if (mode === "new") {
    account.innerHTML = `${top("New password")}<p>Choose a new password${user ? ` for ${esc(user.email)}` : ""}. Use at least 8 characters.</p>
      <form data-mode="new"><label>New password<input type="password" name="password" minlength="8" autocomplete="new-password" required></label>
        <button class="btn red">Save password</button></form><p class="say" role="status" data-note>${esc(note)}</p>`;
    return;
  }
  if (user) {
    account.innerHTML = `${top("Your shelf")}${note && `<p>${esc(note)}</p>`}<p>Signed in as ${esc(user.email)}</p><p role="status" data-sync>${esc(syncNote)}</p><button class="btn" data-out>Sign out</button>${howTo()}`;
    offerDashboard();
    return;
  }
  if (mode === "forgot") {
    account.innerHTML = `${top("Reset password")}<p>Type the email you signed up with. We'll send you a link to choose a new password.</p>
      <form data-mode="forgot"><label>Email<input type="email" name="email" autocomplete="email" value="${esc(email)}" required></label>
        <button class="btn red">Send the link</button></form><p class="say" role="status" data-note>${esc(note)}</p>
      <button class="link" data-mode="in">Back to sign in</button>`;
    return;
  }
  const make = mode === "up";
  account.innerHTML = `${top(make ? "Create an account" : "Sign in")}
    <p>${make ? "Back up your shelf and open it on any device." : "Open your backed-up shelf on this phone."} Your titles, dates, ratings, reviews and covers are stored online.${make ? " The Bookish team can see your email and book list, to run the app and help you." : ""}</p>
    <form data-mode="${mode}"><label>Email<input type="email" name="email" autocomplete="email" required></label>
      <label>Password<input type="password" name="password" minlength="8" autocomplete="${make ? "new-password" : "current-password"}" required></label>
      <button class="btn red">${make ? "Create account" : "Sign in"}</button></form>
    <p class="say" role="status" data-note>${esc(note)}</p>
    ${make ? "" : `<button class="link" data-mode="forgot">Forgot password?</button>`}<button class="link" data-mode="${make ? "in" : "up"}">${make ? "I already have an account" : "Create an account"}</button>${howTo()}`;
}
/** Only the owner gets a link to the dashboard. The database decides; for everyone else nothing appears. */
async function offerDashboard() {
  const btn = $("[data-out]", account);
  try {
    const db = await getClient(), { data: yes } = await db.rpc("is_admin");
    if (!yes) return;
    const { count } = await db.from("messages").select("id", { count: "exact", head: true }).eq("done", false);
    if (btn.isConnected) btn.insertAdjacentHTML("beforebegin", `<a class="btn red" href="admin.html${count ? "#messages" : ""}">Dashboard${count ? ` (${count} new message${count > 1 ? "s" : ""})` : ""}</a>`);
  } catch { /* offline: no link this time */ }
}
function openAccount() { accountView(); account.showModal(); }

const AUTH_ERRORS = {
  invalid_credentials: "That email and password don't match. Try again.",
  email_not_confirmed: "Open the link in the email we sent you first, then sign in.",
  user_already_exists: "That email already has an account. Sign in instead.",
  weak_password: "Choose a longer password.",
  same_password: "That's your old password. Choose a different one.",
  email_address_not_authorized: "We can't send emails to that address yet. Please message Bookish Shelf for help.",
  over_email_send_rate_limit: "Too many emails were sent. Try again in an hour.",
};
const OLD_LINK = "That link has expired or was already used. Send a new one.";
account.addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target, note = $("[data-note]", account), btn = $(".btn", form), { mode } = form.dataset;
  const email = form.email?.value.trim(), password = form.password?.value, back = location.origin + location.pathname;
  btn.disabled = true;
  note.textContent = "One moment…";
  try {
    const { auth } = await getClient();
    const { data, error } = mode === "up" ? await auth.signUp({ email, password, options: { emailRedirectTo: back } })
      : mode === "forgot" ? await auth.resetPasswordForEmail(email, { redirectTo: back })
      : mode === "new" ? await auth.updateUser({ password })
      : await auth.signInWithPassword({ email, password });
    if (mode === "new" && error?.name === "AuthSessionMissingError") { resetting = false; accountView("forgot", OLD_LINK); }
    else if (error?.status >= 500 && /up|forgot/.test(mode)) note.textContent = "We couldn't send the email just now. Your details are fine. Please try again later.";
    else if (error) note.textContent = AUTH_ERRORS[error.code] || "That didn't work. Check your details and connection, then try again.";
    else if (mode === "forgot") note.textContent = "If that email has an account, the link is on its way. Check your spam folder too.";
    else if (mode === "new") {
      resetting = false;
      accountView("in", `Your new password is saved.${canInstall() ? " If Bookish is on your Home Screen, open it there and sign in with the new password." : ""}`);
    } else if (!data.session) accountView("in", "Check your email and open the link, then sign in here.");
  } catch { note.textContent = "Can't reach the server. Check your connection and try again."; }
  btn.disabled = false;
});
account.addEventListener("click", async (e) => {
  const t = e.target.closest("button");
  if (e.target === account || t?.hasAttribute("data-shut")) account.close();
  else if (t?.hasAttribute("data-how")) { account.close(); openInstall(); }
  else if (t?.dataset.mode) accountView(t.dataset.mode, "", $("[name=email]", account)?.value);
  else if (t?.hasAttribute("data-out")) {
    if (!(await sync()) && !t.dataset.sure) { t.dataset.sure = 1; t.textContent = "Not backed up. Sign out anyway?"; return; }
    await (await getClient()).auth.signOut({ scope: "local" });
  }
});

async function startCloud() {
  const { auth } = await getClient();
  auth.onAuthStateChange((_event, session) => {
    const was = user?.id;
    user = session?.user ?? null;
    if (was === user?.id) return;
    if (account.open) accountView();
    setTimeout(sync); // Supabase asks that no calls are made inside this callback
  });
  addEventListener("online", sync);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
}

donate.addEventListener("click", (e) => { if (e.target === donate || e.target.closest("[data-shut]")) donate.close(); });

/* ---------- routing ---------- */

function route() {
  if (sheet.open) closeSheet();
  for (const d of [win, day, prompt]) if (d.open) d.close();
  const p = byId[location.hash.match(/^#book-(\w+)$/)?.[1]];
  if (!review.hidden && current.id !== p?.id) dropIfEmpty(current.id);
  if (p) {
    if (!home.hidden && left.innerHTML) { homeScroll = [left.scrollTop, right.scrollTop]; cameFromHome = true; }
    showReview(p);
    if (p.id === draft) openSheet();
    return;
  }
  const back = home.hidden && cameFromHome;
  const n = location.hash === "#calendar" ? 1 : 0;
  if (!n) tab = location.hash === "#bingo" ? "bingo" : "shelf";
  paintLeft(); paintRight();
  home.hidden = false;
  review.hidden = true;
  review.innerHTML = "";
  scrollTo(0, 0);
  [left.scrollTop, right.scrollTop] = back ? homeScroll : [0, 0];
  landed(n);
  panTo(n, false);
  cameFromHome = false;
}

history.scrollRestoration = "manual";
try {
  books = await loadBooks();
  applyWordings(books);
} catch {
  const note = Object.assign(document.createElement("p"), { className: "trouble", textContent: "Saving is off in this browser, so books added now won't be kept." });
  document.body.prepend(note);
}
addEventListener("hashchange", route);
route();
welcome(Object.keys(books).length > 0);
if (cloudOn && resetting) openAccount();
else if (cloudOn && /[#&]error_code=otp_expired/.test(location.hash)) {
  history.replaceState(null, "", location.pathname);
  accountView("forgot", OLD_LINK);
  account.showModal();
}
if (cloudOn) { startCloud().catch(() => {}); startCare(() => user); }
navigator.storage?.persist?.();

/* Updates: a phone can keep the app open in the background for days, so ask for a new version each time it comes back.
   Once one is in place, load it, but only from the shelf, bingo or calendar page with nothing open.
   For this to work, every release must change the cache name in sw.js. */
if ("serviceWorker" in navigator) {
  const sw = navigator.serviceWorker;
  let fresh = false, had = !!sw.controller;
  const refresh = () => { if (fresh && !home.hidden && !document.querySelector("dialog[open]")) location.reload(); };
  sw.addEventListener("controllerchange", () => { fresh = had; had = true; refresh(); });
  sw.register("sw.js").then((reg) => document.addEventListener("visibilitychange", () => {
    if (!document.hidden) reg.update().catch(() => {});
    refresh();
  })).catch(() => {});
  addEventListener("hashchange", () => setTimeout(refresh));
}
