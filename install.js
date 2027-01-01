/* The welcome screen: shows first-time visitors on a phone how to put Bookish on their Home Screen. */
import { icon } from "./art.js";

const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // iPads can say they are Macs
const isAndroid = /Android/.test(ua);
const installed = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
/** Pages opened inside another app (Instagram, Facebook, TikTok...) can't be installed from there. */
const inApp = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Snapchat|Pinterest|Twitter|Line\/|; wv\)/i.test(ua) || (isIOS && !/Safari\//.test(ua));
/** On iPhone the steps are for Safari, so other browsers are sent there too. */
const wrongBrowser = inApp || (isIOS && /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA\//.test(ua));
const SEEN = "install-seen";

const box = document.querySelector("#install");
let os = isAndroid ? "android" : "iphone", offer = null, done = false;

/** True when the steps are worth offering: on a phone, and not already in the installed app. */
export const canInstall = () => (isIOS || isAndroid) && !installed();

const step = (pic, text, tip = "") => `<li><span class="pic">${icon(pic)}</span><div>${text}${tip && `<small>${tip}</small>`}</div></li>`;

function paint() {
  const own = (os === "android") === isAndroid, browser = os === "android" ? "Chrome" : "Safari";
  const steps = os === "iphone"
    ? step("share", "Tap <b>Share</b>", "Can't see it? Tap the menu button next to the web address first.")
      + step("addbox", "Scroll down and tap <b>Add to Home Screen</b>")
      + step("check", "Tap <b>Add</b>", "If you see <b>Open as Web App</b>, keep it on.")
    : step("dots", "Tap the <b>three dots</b> at the top of Chrome")
      + step("addbox", "Tap <b>Install and create shortcut</b>", "Some phones say <b>Add to Home screen</b> or <b>Install app</b>.")
      + step("check", "Tap <b>Install</b>");
  const body = done ? `<p class="lead">Bookish is installed. Close this page and open it from your Home Screen.</p>`
    : own && wrongBrowser ? `<p class="lead">${inApp ? "You're inside another app, so Bookish can't be installed from here yet." : "On iPhone, these steps work in Safari."}</p>
      <ol>${inApp ? step("dots", `Open this app's <b>menu</b>, then tap <b>Open in browser</b>`, `Or copy the link and paste it into ${browser}.`) : step("copy", "Copy the link and paste it into <b>Safari</b>")}
        ${step("next", `When Bookish opens in ${browser}, this page shows you the next steps`)}</ol>
      <button class="btn red" data-copy>Copy the link</button><p class="say" role="status"></p>`
    : own && offer ? `<p class="lead">One tap, and it opens like any other app.</p><button class="btn red" data-install>Install Bookish</button>`
    : `<ol>${steps}</ol>${os === "iphone" ? `<p class="note">Do this before you add books. Books added in Safari don't move to the app unless you sign in.</p>` : ""}`;
  box.innerHTML = `<div class="hello"><img src="icons/icon-192.png" width="84" height="84" alt="">
      <h2 id="install-title" tabindex="-1" autofocus>${done ? "All set!" : "Put Bookish on your phone"}</h2>${done ? "" : "<p>It's free, and there's no app store needed.</p>"}</div>
    <div class="howto">${done ? "" : `<div class="seg"><button data-os="iphone" aria-pressed="${os === "iphone"}">iPhone</button><button data-os="android" aria-pressed="${os === "android"}">Android</button></div>`}${body}</div>
    <button class="link" data-skip>${done ? "Close" : "Not now, use it in the browser"}</button>`;
}

export function openInstall() { paint(); box.showModal(); box.scrollTop = 0; }

/** Opens by itself once: on a first visit, before any books are saved. */
export function welcome(hasBooks) {
  let seen = false;
  try { seen = !!localStorage.getItem(SEEN); } catch { /* storage is off, so show it */ }
  // A link from a sign-up email carries its own details in the address; leave those visits alone.
  const fromEmail = /access_token|error_code|[?&]code=/.test(location.href);
  if (canInstall() && !seen && !hasBooks && !fromEmail) openInstall();
}

box.addEventListener("close", () => { try { localStorage.setItem(SEEN, "1"); } catch { /* it will simply show again */ } });
box.addEventListener("click", async (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.hasAttribute("data-skip")) box.close();
  else if (t.dataset.os) { os = t.dataset.os; paint(); box.querySelector(`[data-os=${os}]`).focus(); }
  else if (t.hasAttribute("data-copy")) {
    const url = location.origin + location.pathname, say = box.querySelector(".say");
    try { await navigator.clipboard.writeText(url); say.textContent = "Copied."; } catch { say.textContent = `Type this address instead: ${url.replace("https://", "")}`; }
  } else if (t.hasAttribute("data-install") && offer) {
    const asked = offer;
    offer = null; // the browser lets each offer be used once
    asked.prompt();
    const { outcome } = await asked.userChoice;
    if (outcome !== "accepted" && !done) paint();
  }
});

// Android browsers that can install with one tap say so here.
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e; if (box.open) paint(); });
addEventListener("appinstalled", () => { done = true; offer = null; if (box.open) paint(); });
