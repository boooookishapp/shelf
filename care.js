// Reader Care: the button at the end of each page and the form behind it. Works signed out too, for readers who can't sign in.
import { getClient } from "./cloud.js";
import { icon } from "./art.js";

const box = document.querySelector("#care");
export const careButton = `<button class="care-open" data-care>${icon("speech")}Reader Care</button>`;
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const KINDS = { suggestion: ["Suggestion", "What would make Bookish better?"], problem: ["Problem", "What went wrong, and what were you doing?"], question: ["Question", "What would you like to know?"] };
const PROBLEMS = { too_many: "We've had a lot of messages just now. Please try again in an hour." };

const top = `<div class="bar"><h2 id="care-title" tabindex="-1" autofocus>Reader Care</h2><button class="link" data-shut>Close</button></div>`;
function form(user) {
  box.innerHTML = `${top}<p>Found a problem or have an idea? Tell us.</p>
    <form><div class="seg" role="group" aria-label="What is it about?">${Object.entries(KINDS).map(([k, [t]], i) => `<button type="button" data-kind="${k}" aria-pressed="${!i}">${t}</button>`).join("")}</div>
      <label>Your message<textarea name="body" rows="5" maxlength="2000" required placeholder="${KINDS.suggestion[1]}"></textarea></label>
      ${user ? `<p>We'll reply to ${esc(user.email)}.</p>` : `<label>Your email, if you'd like a reply<input type="email" name="email" maxlength="254" autocomplete="email"></label>`}
      <button class="btn red">Send</button></form><p class="say" role="status"></p>`;
  box.dataset.for = user?.id || "";
}

export function startCare(getUser) {
  document.querySelector("#home").addEventListener("click", (e) => {
    if (!e.target.closest("[data-care]")) return;
    const user = getUser(), typed = box.querySelector("textarea")?.value;
    // Closing by accident keeps the message. It starts over once sent, or if someone else signs in.
    if (!typed || box.dataset.for !== (user?.id || "")) form(user);
    box.showModal();
  });
  box.addEventListener("click", (e) => {
    const k = e.target.closest("[data-kind]");
    if (e.target === box || e.target.closest("[data-shut]")) return box.close();
    if (!k) return;
    for (const b of box.querySelectorAll("[data-kind]")) b.setAttribute("aria-pressed", b === k);
    box.querySelector("textarea").placeholder = KINDS[k.dataset.kind][1];
  });
  box.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, say = box.querySelector(".say"), btn = f.querySelector(".btn"), body = f.body.value.trim();
    if (!body) return void (say.textContent = "Write a message first.");
    btn.disabled = true;
    say.textContent = "Sending…";
    try {
      const { error } = await (await getClient()).rpc("send_message", {
        kind: box.querySelector("[aria-pressed=true]").dataset.kind, body, email: f.email?.value.trim() || "", device: navigator.userAgent.slice(0, 300),
      });
      if (error) say.textContent = PROBLEMS[error.message] || "That didn't send. Check your connection and email, then try again.";
      else {
        box.innerHTML = `${top}<p class="sent" role="status">Thank you! Your message is with us.</p><button class="btn" data-shut>Done</button>`;
        box.querySelector(".btn").focus();
      }
    } catch { say.textContent = "Can't reach the server. Check your connection and try again."; }
    btn.disabled = false;
  });
}
