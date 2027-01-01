const I = {
  hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 4 6 5 9-1 3-5 4-5 9M17 3c0 5-4 6-5 9 1 3 5 4 5 9M10 18h4"/>',
  binoculars: '<path d="M8 5h2v5h4V5h2l3 9"/><path d="M8 5 5 14"/><circle cx="7" cy="16" r="4"/><circle cx="17" cy="16" r="4"/><path d="M11 15h2"/>',
  flame: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-5 4-11 4 2 4 5 4 7 1 0 2-1 2-2 2 2 2 4 2 6 0 3-2 6-6 6Z"/><path d="M12 21c-2-1-2-4 0-6 2 2 2 5 0 6Z"/>',
  star: '<path fill="currentColor" d="m12 3 2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L12 17l-5.6 3.2 1.3-6.3L3 9.6l6.3-.7Z"/>',
  link: '<path d="M10 14a4 4 0 0 1 0-6l2-2a4 4 0 0 1 6 6l-1 1M14 10a4 4 0 0 1 0 6l-2 2a4 4 0 0 1-6-6l1-1"/>',
  heart: '<path d="M12 20C5 15 3 12 3 8.5a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1C21 12 19 15 12 20Z"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path fill="currentColor" d="M12 15c-3-2-4-3.5-4-5a2 2 0 0 1 4-.5 2 2 0 0 1 4 .5c0 1.5-1 3-4 5Z"/>',
  paw: '<g fill="currentColor"><ellipse cx="6" cy="11" rx="1.8" ry="2.4"/><ellipse cx="10" cy="6.5" rx="1.8" ry="2.5"/><ellipse cx="14.5" cy="6.5" rx="1.8" ry="2.5"/><ellipse cx="18.5" cy="11" rx="1.8" ry="2.4"/><path d="M12 11c3 0 5.5 4 5.5 6.5S14 19 12 19s-5.5 1-5.5-1.5S9 11 12 11Z"/></g>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="1.5"/><path d="M3.5 10h17M8 2.5V7M16 2.5V7M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
  die: '<path d="m12 2.5 8.5 5v9L12 21.5l-8.5-5v-9ZM3.5 7.5l8.5 5 8.5-5M12 12.5v9"/><path d="M12 7.5h.01M7 13v.01M8.5 16.5v.01M16.5 14.5v.01"/>',
  gift: '<rect x="4" y="11" width="16" height="10"/><path d="M3 7.5h18V11H3ZM12 7.5V21M12 7.5C9 7.5 7 6 7.5 4S11 3 12 7.5C13 3 16 2 16.5 4S15 7.5 12 7.5Z"/>',
  stack: '<path d="M4 6.5 12 3l8 3.5-8 3.5ZM4 6.5V10l8 3.5 8-3.5V6.5M4 10v4l8 3.5 8-3.5v-4M4 14v3.5L12 21l8-3.5V14"/>',
  stopwatch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5 15 10M10 2.5h4M12 2.5V6M18 6l1.5 1.5"/>',
  pin: '<path d="M12 21.5C7 15.5 5 12.5 5 9.5a7 7 0 0 1 14 0c0 3-2 6-7 12Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  spiral: '<path d="M12 12c1-1.5 3 0 2.5 1.8-.7 2.5-5 2.2-5.5-1C8.5 9 12 7 15 8.5c4 2 3.5 8-1 9.5-6 2-10-3-8.5-8C7 4.5 14 2.5 19 6"/>',
  shuffle: '<path d="M3 7h4c5 0 5 10 10 10h4M3 17h4c5 0 5-10 10-10h4M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  warning: '<path d="M12 3.5 22 20.5H2ZM12 10v5M12 17.8v.01"/>',
  mask: '<path d="M4 5c5 2 11 2 16 0 1 9-3 15-8 15S3 14 4 5Z"/><path d="M7.5 10.5c1-1 2-1 3 0M13.5 10.5c1-1 2-1 3 0M8.5 14.5c2 2.5 5 2.5 7 0"/>',
  splat: '<path fill="currentColor" d="M12 5c1 0 1-3 2-3s0 4 2 4 3-2 4-1-3 3-2 5 4 0 4 2-4 1-4 3 3 3 2 4-4-2-5-1 0 4-2 4-1-4-3-4-3 3-4 2 2-3 1-5-5 0-5-2 4-1 5-3-2-4-1-5 3 3 6 0Z"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3.5c0 4 1.5 5.5 4 5.5M17 5h3.5c0 4-1.5 5.5-4 5.5M12 14v4M8 21h8M9.5 18h5l.5 3H9Z"/>',
  gem: '<path d="M6.5 4h11L22 9.5 12 21 2 9.5ZM2 9.5h20M6.5 4 9 9.5 12 21l3-11.5L17.5 4M12 4 9 9.5M12 4l3 5.5"/>',
  people: '<g fill="currentColor"><circle cx="12" cy="7" r="3"/><circle cx="5" cy="9" r="2.3"/><circle cx="19" cy="9" r="2.3"/><path d="M7 19c0-5 2-8 5-8s5 3 5 8ZM1.5 18c0-4 1-6 3.5-6l1.5.5C5.5 14 5.3 16 5.3 18ZM22.5 18c0-4-1-6-3.5-6l-1.5.5c1 1.5 1.2 3.5 1.2 5.5Z"/></g>',
  tag: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15c2-3 2 2 4-.5s2 1.5 6 0"/>',
  snow: '<path d="M12 2.5v19M3.8 7.3l16.4 9.4M20.2 7.3 3.8 16.7M9.5 4 12 6.5 14.5 4M9.5 20l2.5-2.5 2.5 2.5M4 11l3.5-1-1-3.5M20 11l-3.5-1 1-3.5M4 13l3.5 1-1 3.5M20 13l-3.5 1 1 3.5"/>',
  speech: '<path d="M4 4.5h16v11h-9L6.5 20v-4.5H4Z"/><path d="M12 7v4M12 13.2v.01"/>',
  rewind: '<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5M12 8v4.5l3 2"/>',
  bag: '<path d="M5 8h14l1 13H4ZM8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"/>',
  camera: '<path d="M3 7.5h4L9 5h6l2 2.5h4V19H3Z"/><circle cx="12" cy="13" r="3.5"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="m3 17 5.5-5.5 4 4 3-3L21 18"/><circle cx="15.5" cy="8.5" r="1.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  back: '<path d="m15 4-8 8 8 8"/>',
  pencil: '<path d="m4 20 1-4.5L16.5 4 20 7.5 8.5 19ZM14 6.5l3.5 3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  next: '<path d="m9 4 8 8-8 8"/>',
  shelf: '<path d="M3 20.5h18M5 17V5h3.5v12M10.5 17V3.5H14V17M16 16.5 14.8 7l3-.4L19.2 16"/>',
  book: '<path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 19a2 2 0 0 1 2-2h13"/>',
  share: '<path d="M8 9H5.5v12h13V9H16M12 15V2.5M8.5 6 12 2.5 15.5 6"/>',
  dots: '<g fill="currentColor"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></g>',
  more: '<g fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></g>',
  down: '<path d="M12 4v16M5 13l7 7 7-7"/>',
  addbox: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  copy: '<rect x="8" y="8" width="12.5" height="12.5" rx="2"/><path d="M16 8V3.5H3.5V16H8"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c0-5 3-7.5 7.5-7.5s7.5 2.5 7.5 7.5"/>',
};
export const icon = (n) =>
  `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

const svg = (w, h, s) => `<svg class="decor" viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;
export const DECOR = {
  plant: svg(100, 130, `
    <g fill="#2f7d50"><path d="M50 92C28 88 10 70 14 42c8 2 12 8 14 14 0-8 2-14 6-18 10 12 18 32 16 54Z"/><path d="M50 92c22-4 40-22 36-50-8 2-12 8-14 14 0-8-2-14-6-18-10 12-18 32-16 54Z"/></g>
    <path fill="#3c9a63" d="M50 94C34 72 36 34 50 12c14 22 16 60 0 82Z"/>
    <path d="M50 92V26M50 74 26 54M50 74l24-20" stroke="#23613d" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path fill="#d9a566" d="M26 88h48l-7 42H33Z"/><path fill="#c08a4c" d="M23 84h54v10H23Z"/><path fill="#00000018" d="M58 94h15l-6 36H56Z"/>`),
  cat: svg(110, 78, `
    <path fill="#d98a3d" d="M12 78C4 52 24 28 54 30c34 0 50 22 46 48Z"/>
    <path fill="none" stroke="#c0722a" stroke-width="5" stroke-linecap="round" d="M26 44l6 12M40 36l5 12M54 34l2 11"/>
    <path fill="none" stroke="#c8792f" stroke-width="11" stroke-linecap="round" d="M14 71c16 4 30 3 40-1"/>
    <path fill="#e79a4b" d="M58 42 60 18l13 9h12l13-9 3 24c3 16-7 28-22 28S55 58 58 42Z"/>
    <path fill="#f3c9a0" d="M68 58c0-6 5-7 11-5 6-2 12-1 12 5s-6 10-12 10-11-4-11-10Z"/>
    <path d="M64 46c3 4 7 4 9 0M86 46c2 4 6 4 9 0M79 54v3m0 0c-2 3-5 3-6 1m6-1c2 3 5 3 6 1" stroke="#4a2a14" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path fill="#b8503f" d="M76 51h6l-3 4Z"/>`),
  lamp: svg(90, 130, `
    <radialGradient id="glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient><circle cx="45" cy="74" r="52" fill="url(#glow)"/>
    <path fill="#8d2a2a" d="M30 14h30l14 42H16Z"/><path fill="#ffe3a3" d="M16 56h58v4H16Z"/><path fill="#ffffff22" d="M34 14h8l-8 42H22Z"/>
    <path fill="#b58a4a" d="M42 60h6v58h-6Z"/><path fill="#9b743b" d="M26 130c0-9 8-14 19-14s19 5 19 14Z"/>`),
  mug: svg(110, 110, `
    <path d="M44 24c-6-8 6-10 0-20M58 24c-6-8 6-10 0-20" stroke="#e8d9c4" opacity=".55" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path fill="#a9bccb" d="M32 30h40v28c0 6-5 10-11 10H43c-6 0-11-4-11-10Z"/><path d="M72 36c14-2 14 20 0 19" stroke="#a9bccb" stroke-width="5" fill="none"/>
    <path fill="#8d2a2a" d="M52 58c-7-5-9-8-9-11a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 3-2 6-9 11Z"/>
    <path fill="#8d2a2a" d="M14 68h80v14H14Z"/><path fill="#efe2cb" d="M86 70h10v10H86Z"/><path fill="#2f3c46" d="M8 82h88v14H8Z"/><path fill="#efe2cb" d="M6 84h10v10H6Z"/><path fill="#c08f45" d="M16 96h84v14H16Z"/><path fill="#efe2cb" d="M92 98h10v10H92Z"/>
    <path d="M24 72h20M70 86h16M26 100h24" stroke="#ffffff55" stroke-width="2"/>`),
  rose: svg(80, 130, `
    <path d="M40 48v46" stroke="#34593a" stroke-width="4"/><path fill="#3f6e46" d="M40 74c-14 0-20-8-21-17 12 0 20 6 21 17ZM40 84c13 0 20-7 22-16-12 0-21 5-22 16Z"/>
    <path fill="#a51d22" d="M40 8c14-4 26 6 24 20-1 14-11 23-24 23S17 42 16 28C14 14 26 4 40 8Z"/>
    <path fill="none" stroke="#5e0d12" stroke-width="2.5" stroke-linecap="round" d="M40 27c4-4-3-8-7-4s0 12 7 12 13-7 9-14-15-9-22-3-5 21 4 25M58 22c3 10-3 21-15 23"/>
    <path fill="#c9d6dc" d="M29 88h22c-4 10 9 16 9 28 0 9-7 14-20 14s-20-5-20-14c0-12 13-18 9-28Z"/><path fill="#ffffff66" d="M30 104c-5 5-6 10-4 17l4 1c-2-7-1-12 3-18Z"/>`),
};
