// Photo -> words -> book search -> cover restyled to sit on the shelf.
// The photo is read on the phone; only the words found on it are sent to the book search.
const W = 400, H = 600;

const script = (src) => new Promise((ok, no) => {
  if (document.querySelector(`script[src="${src}"]`)?.dataset.ready) return ok();
  const s = Object.assign(document.createElement("script"), { src, crossOrigin: "anonymous" });
  s.onload = () => { s.dataset.ready = "1"; ok(); };
  s.onerror = () => { s.remove(); no(new Error("offline")); };
  document.head.append(s);
});

export const loadImage = (src) => new Promise((ok, no) => {
  const i = new Image();
  if (/^https/.test(src)) i.crossOrigin = "anonymous";
  i.onload = () => ok(i);
  i.onerror = () => no(new Error("image"));
  i.src = src;
});

const shrink = (img, max) => {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c;
};

async function readBarcode(img) {
  await script("https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js");
  try {
    const small = await loadImage(shrink(img, 1200).toDataURL("image/jpeg", 0.9));
    const text = (await new ZXing.BrowserMultiFormatReader().decodeFromImageElement(small)).getText();
    return /^97[89]\d{10}$/.test(text) ? text : null;
  } catch { return null; } // no barcode in the picture
}

let worker;
async function readWords(img) {
  await script("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js");
  worker ??= Tesseract.createWorker("eng");
  worker.catch(() => (worker = null));
  const w = await worker;
  await w.setParameters({ tessedit_pageseg_mode: "11" }); // sparse text: covers are not paragraphs
  const { data } = await w.recognize(shrink(img, 1100));
  return data.words
    .map((x) => ({ t: x.text.replace(/[^\p{L}\p{N}'’-]/gu, ""), c: x.confidence, h: x.bbox.y1 - x.bbox.y0 }))
    .filter((x) => x.c > 55 && x.t.length > 1);
}

/** Returns search phrases to try, best first. */
export async function readPhoto(img) {
  const isbn = await readBarcode(img).catch(() => null);
  if (isbn) return [isbn];
  const words = await readWords(img);
  // Titles and authors are the biggest words on a cover.
  const biggest = (n) => {
    const keep = new Set([...words].sort((a, b) => b.h - a.h).slice(0, n));
    return words.filter((x) => keep.has(x)).map((x) => x.t).join(" ");
  };
  return [...new Set([8, 5, 3, 2].map(biggest))].filter(Boolean);
}

async function openLibrary(q) {
  const isbn = q.replace(/[\s-]/g, "");
  const query = /^(\d{13}|\d{9}[\dXx])$/.test(isbn) ? "isbn:" + isbn : q;
  const url = new URL("https://openlibrary.org/search.json");
  url.search = new URLSearchParams({ q: query, fields: "title,author_name,cover_i", limit: 12 });
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("search " + res.status);
  return (await res.json()).docs.map((d) => ({
    title: d.title,
    author: (d.author_name || []).slice(0, 2).join(" & "),
    thumb: d.cover_i && `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`,
    cover: d.cover_i && `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`,
  }));
}

/** Tries each phrase until one finds books. */
export async function searchBooks(phrases) {
  for (const q of phrases) {
    const hits = await openLibrary(q);
    if (hits.length) return { q, hits: hits.sort((a, b) => !!b.cover - !!a.cover) };
  }
  return { q: phrases[0], hits: [] };
}

/** Repaints a cover in the shelf's warm, printed look. `crop` is {x,y,w,h} in image pixels. */
export function restyle(img, crop) {
  const iw = img.naturalWidth, ih = img.naturalHeight, ratio = iw / ih;
  if (!crop) {
    // Near-2:3 covers keep their edges; odd shapes are cropped from the middle.
    if (ratio > 0.58 && ratio < 0.76) crop = { x: 0, y: 0, w: iw, h: ih };
    else if (ratio > W / H) crop = { x: (iw - (ih * W) / H) / 2, y: 0, w: (ih * W) / H, h: ih };
    else crop = { x: 0, y: (ih - (iw * H) / W) / 2, w: iw, h: (iw * H) / W };
  }
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const wash = (mode, fill, alpha) => {
    g.globalCompositeOperation = mode; g.globalAlpha = alpha; g.fillStyle = fill; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  };
  g.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, W, H);
  wash("saturation", "#808080", 0.16);
  wash("soft-light", "#e0a765", 0.32);
  wash("multiply", "#f7e8cf", 0.85);
  wash("lighten", "#2b1d16", 0.9);

  const px = g.getImageData(0, 0, W, H);
  for (let i = 0; i < px.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 15;
    px.data[i] += n; px.data[i + 1] += n; px.data[i + 2] += n;
  }
  g.putImageData(px, 0, 0);

  const spine = g.createLinearGradient(0, 0, 40, 0);
  [[0, "#0005"], [0.25, "#fff3"], [0.5, "#0004"], [0.7, "#fff2"], [1, "#0000"]].forEach(([o, k]) => spine.addColorStop(o, k));
  g.fillStyle = spine; g.fillRect(0, 0, 40, H);
  const edge = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 380);
  edge.addColorStop(0, "#3a1f0e00"); edge.addColorStop(1, "#3a1f0e55");
  g.fillStyle = edge; g.fillRect(0, 0, W, H);
  return c.toDataURL("image/jpeg", 0.84);
}
