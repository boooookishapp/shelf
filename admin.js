// The owner's dashboard. This page holds no data itself: the database only answers people on its admin list (database/admin.sql).
import { getClient } from "./cloud.js";
import { icon } from "./art.js";
import { byId } from "./data.js";

const $ = (s, el = document) => el.querySelector(s), page = $("#in");
const esc = (s = "") => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const date = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const time = (d) => new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const local = (d) => date(d + "T12:00"); // a plain day, without shifting it across time zones
const MAX = 1000; // the most rows Supabase sends at once
const STATUS = { read: "Read", reading: "Reading", tbr: "To be read" };
const KIND = { suggestion: "Suggestion", problem: "Problem", question: "Question" };

let db, readers = [], messages = [], tab = location.hash === "#messages" ? "messages" : "readers", all = false;

const ask = async (q) => { const { data, error } = await q; if (error) throw error; return data; };
const empty = (t, more = "") => { page.innerHTML = `<div class="empty"><p>${t}</p>${more}</div>`; };
const fresh = () => messages.filter((m) => !m.done).length;

async function load() {
  try {
    db = await getClient();
    const { data: { session } } = await db.auth.getSession();
    const go = `<p><a class="btn red" href="./">Open Bookish</a></p>`;
    if (!session) return empty("Sign in to Bookish first, then open the dashboard from your account.", go);
    if (!(await ask(db.rpc("is_admin")))) return empty("This page is only for the Bookish team.", go);
    [readers, messages] = await Promise.all([ask(db.rpc("admin_readers")), ask(db.from("messages").select("*").order("created_at", { ascending: false }).limit(MAX))]);
    $("#again").hidden = false;
    paint();
  } catch { empty("Couldn't load the dashboard. Check your connection.", `<button class="btn" data-again>Try again</button>`); }
}

function paint() {
  const week = Date.now() - 7 * 864e5, sum = (k) => readers.reduce((n, r) => n + r[k], 0);
  const stats = [["Readers", readers.length], ["New this week", readers.filter((r) => new Date(r.joined) > week).length], ["Books", sum("books")], ["Books read", sum("finished")]];
  page.innerHTML = `<dl class="stats">${stats.map(([t, n]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join("")}</dl>
    <div class="seg" role="group" aria-label="View"><button data-tab="readers" aria-pressed="${tab === "readers"}">Readers</button><button data-tab="messages" aria-pressed="${tab === "messages"}">Messages${fresh() ? ` (${fresh()} new)` : ""}</button></div>
    ${tab === "readers" ? `<input id="find" type="search" placeholder="Search by email" aria-label="Search readers by email">` : ""}<div id="list"></div>`;
  paintList();
}

function paintList() {
  const list = $("#list");
  if (tab === "messages") {
    const show = messages.filter((m) => all || !m.done), old = messages.length - fresh();
    list.innerHTML = (show.map(message).join("") || `<p class="empty">${messages.length ? "You're all caught up." : "No messages yet. They'll show up here when readers write to Reader Care."}</p>`)
      + (old ? `<button class="link" data-all>${all ? "Hide done messages" : `Show ${plural(old, "done message")}`}</button>` : "")
      + (messages.length >= MAX ? `<p class="fine">Showing the newest ${MAX} messages.</p>` : "");
    return;
  }
  const q = $("#find").value.trim().toLowerCase(), show = readers.filter((r) => r.email.toLowerCase().includes(q));
  list.innerHTML = (show.map(reader).join("") || `<p class="empty">${q ? "No reader with that email." : "Nobody has registered yet."}</p>`)
    + `<p class="fine">${readers.length >= MAX ? `Showing the newest ${MAX} readers. ` : ""}People who use Bookish without an account aren't listed. Their books stay on their own phone.</p>`;
}

const reader = (r) => `<details class="row" data-reader="${esc(r.id)}"><summary><span><b>${esc(r.email)}</b>
  <small>${r.books ? [plural(r.books, "book"), r.finished && `${r.finished} read`, r.reading && `${r.reading} reading`, r.tbr && `${r.tbr} to be read`].filter(Boolean).join(" · ") : "No books yet"}</small>
  <small>Joined ${date(r.joined)}${r.confirmed ? r.last_active ? ` · Last active ${date(r.last_active)}` : "" : " · Email not confirmed"}</small></span>${icon("next")}</summary><div data-books></div></details>`;

function book(b) {
  const from = b.prompt_name || byId[b.prompt_id]?.name || "Extra book", days = [b.started, b.finished].filter(Boolean).map(local).join(" to ");
  // Only pictures stored with the book: a web address here could be used to track whoever opens this page.
  return `<li>${/^data:image\//.test(b.cover) ? `<img src="${esc(b.cover)}" alt="">` : `<span class="nocover">No cover</span>`}<div><b>${esc(b.title || "Untitled")}</b>
    ${b.author ? `<small>${esc(b.author)}</small>` : ""}<small>${esc(from)}</small>
    <small>${[STATUS[b.status], days].filter(Boolean).join(" · ")}</small>${b.rating ? `<small class="gold" role="img" aria-label="${plural(b.rating, "star")}">${"★".repeat(b.rating)}</small>` : ""}</div></li>`;
}

const message = (m) => `<article class="row msg"><small><span class="tag ${esc(m.kind)}">${KIND[m.kind]}</span> ${time(m.created_at)}</small>
  <p>${esc(m.body)}</p><small>${m.email ? esc(m.email) : "No email left"}${m.user_id ? "" : " · Not signed in"}</small>${m.device ? `<small>${esc(device(m.device))}</small>` : ""}
  <div class="acts">${m.email ? `<a class="btn" href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Your message to Bookish")}&body=${encodeURIComponent(`\n\nYou wrote:\n${m.body.slice(0, 600)}`)}">Reply by email</a>` : ""}<button class="btn" data-done="${m.id}">${m.done ? "Mark as new" : "Mark as done"}</button></div></article>`;
const device = (ua) => [/iPhone|iPad/.test(ua) ? "iPhone or iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "Other device",
  /Instagram/.test(ua) ? "Instagram" : /FBA[NV]/.test(ua) ? "Facebook" : /CriOS|Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : /iPhone|iPad/.test(ua) ? "Home Screen app" : ""].filter(Boolean).join(", ");

page.addEventListener("toggle", async (e) => {
  const d = e.target, into = $("[data-books]", d);
  if (!d.open || d.dataset.ready) return;
  d.dataset.ready = 1;
  into.innerHTML = `<p class="fine">Loading books…</p>`;
  try {
    const rows = await ask(db.rpc("admin_books", { reader: d.dataset.reader }));
    into.innerHTML = rows.length ? `<ul class="books">${rows.map(book).join("")}</ul>` : `<p class="fine">No books on this shelf yet.</p>`;
  } catch { delete d.dataset.ready; into.innerHTML = `<p class="say">Couldn't load these books. Close and open to try again.</p>`; }
}, true);
page.addEventListener("input", (e) => { if (e.target.id === "find") paintList(); });
page.addEventListener("click", async (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.hasAttribute("data-again")) load();
  else if (t.hasAttribute("data-all")) { all = !all; paintList(); }
  else if (t.dataset.tab) { tab = t.dataset.tab; history.replaceState(null, "", "#" + tab); paint(); $(`[data-tab=${tab}]`).focus(); }
  else if (t.dataset.done) {
    const m = messages.find((x) => x.id === +t.dataset.done);
    t.disabled = true;
    try { await ask(db.from("messages").update({ done: !m.done }).eq("id", m.id)); m.done = !m.done; paint(); }
    catch { t.disabled = false; t.textContent = "Didn't save. Try again"; }
  }
});

$("#home-link").innerHTML = icon("back");
$("#again").innerHTML = icon("rewind");
$("#again").addEventListener("click", load);
load();
