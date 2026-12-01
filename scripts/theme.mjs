// Tema visual compartido por todas las tarjetas: cielo nocturno azul + dorado.
// Todas las clases y animaciones usan el prefijo "k-" para no chocar con el SVG
// de la serpiente (Platane/snk), que se incrusta dentro de una tarjeta.

export const C = {
  bg1: "#0A1A4A",
  bg2: "#132E6B",
  border: "#24489A",
  gold: "#F7D117",
  cream: "#FFF3B0",
  text: "#DCE8FF",
  muted: "#8EA7D6",
  track: "#1B3570",
  sky: "#A5C8EC",
  panel: "#0B1E52",
};
export const SERIF = "Georgia,'Times New Roman',serif";
export const SANS = "'Segoe UI',Ubuntu,Helvetica,Arial,sans-serif";
export const MONO = "'Cascadia Code',Consolas,'SFMono-Regular',Menlo,'Courier New',monospace";
export const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const fmt = (n) => new Intl.NumberFormat("es-MX").format(n);

/** Generador pseudoaleatorio determinista (mismas estrellas en cada build). */
export function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE_CSS = `
.k-t{font:700 19px ${SERIF};fill:${C.gold}}
.k-st{font:400 12px ${SANS};fill:${C.muted}}
.k-lb{font:400 13px ${SANS};fill:${C.text}}
.k-vl{font:700 13px ${SANS};fill:${C.gold}}
.k-sky circle{animation:k-tw 3s ease-in-out infinite}
@keyframes k-tw{0%,100%{opacity:.15}50%{opacity:.9}}
.k-glint{stroke-dasharray:7 93;animation:k-glint 8s linear infinite}
@keyframes k-glint{to{stroke-dashoffset:-100}}
.k-up{animation:k-up .8s cubic-bezier(.2,.7,.2,1) both}
@keyframes k-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.k-spin{transform-box:fill-box;transform-origin:center;animation:k-spin 9s linear infinite}
@keyframes k-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

/** Marco común: fondo degradado, estrellas que titilan y un destello que recorre el borde. */
export function frame({ w, h, label, body, css = "", seed = 7, defs = "", starDensity = 5200 }) {
  const r = rng(seed);
  const stars = Array.from({ length: Math.round((w * h) / starDensity) }, () => {
    const x = (r() * (w - 20) + 10).toFixed(0);
    const y = (r() * (h - 20) + 10).toFixed(0);
    const rad = [0.7, 0.9, 1.1, 1.4][Math.floor(r() * 4)];
    return `<circle cx="${x}" cy="${y}" r="${rad}" fill="#FFF6D0" style="animation-duration:${(2 + r() * 3).toFixed(1)}s;animation-delay:-${(r() * 5).toFixed(1)}s"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<defs>
<linearGradient id="k-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.bg1}"/><stop offset="1" stop-color="${C.bg2}"/></linearGradient>
<radialGradient id="k-halo"><stop offset="0" stop-color="#FFF0A0" stop-opacity=".75"/><stop offset="1" stop-color="#F2E27B" stop-opacity="0"/></radialGradient>
<linearGradient id="k-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE98A"/><stop offset="1" stop-color="#E8A93A"/></linearGradient>
${defs}
</defs>
<style>${BASE_CSS}${css}</style>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="16" fill="url(#k-bg)" stroke="${C.border}"/>
<g class="k-sky">${stars}</g>
<rect class="k-glint" x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="16" fill="none" stroke="${C.gold}" stroke-width="1.6" stroke-linecap="round" pathLength="100"/>
${body}
</svg>
`;
}

/** Estrella de cuatro puntas centrada en (x, y). */
export const STAR4 = (x, y, s) =>
  `M${x} ${y - s}L${x + s * 0.28} ${y - s * 0.28}L${x + s} ${y}L${x + s * 0.28} ${y + s * 0.28}L${x} ${y + s}L${x - s * 0.28} ${y + s * 0.28}L${x - s} ${y}L${x - s * 0.28} ${y - s * 0.28}Z`;

/** Título de tarjeta con estrella giratoria. */
export const heading = (text, x = 32, y = 30, sub) =>
  `<g class="k-spin"><path d="${STAR4(x, y, 8)}" fill="${C.gold}"/></g><text class="k-t k-up" x="${x + 16}" y="${y + 7}">${esc(text)}</text>` +
  (sub ? `\n<text class="k-st k-up" x="${x + 16}" y="${y + 27}" style="animation-delay:.15s">${esc(sub)}</text>` : "");

// Iconos de línea 16x16
const ICONS = {
  commit: `<circle cx="8" cy="8" r="3.2"/><path d="M0.8 8h4M11.2 8h4"/>`,
  pr: `<circle cx="4" cy="3.5" r="1.9"/><circle cx="4" cy="12.5" r="1.9"/><circle cx="12" cy="12.5" r="1.9"/><path d="M4 5.4v5.2M12 10.6V7a2.5 2.5 0 0 0-2.5-2.5H7.5M9 3l-1.5 1.5L9 6"/>`,
  issue: `<circle cx="8" cy="8" r="6.5"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/>`,
  repo: `<path d="M3 2.5h8.5a1 1 0 0 1 1 1V13H4.2A1.7 1.7 0 0 1 2.5 11.3V3a.5.5 0 0 1 .5-.5zM2.5 11.3A1.7 1.7 0 0 1 4.2 9.6h8.3M5.5 13v2l1-.7 1 .7v-2"/>`,
  star: `<path d="M8 1.3l2 4.1 4.5.6-3.3 3.1.8 4.5L8 11.5l-4 2.1.8-4.5L1.5 6l4.5-.6z"/>`,
  flame: `<path d="M8 15c-3 0-5-2-5-4.8C3 7 6 5.6 6.2 1.5 9 3 9.6 5.5 9.3 7.5c.8-.4 1.4-1.2 1.6-2.2C12.3 6.6 13 8.3 13 10.2 13 13 11 15 8 15z"/>`,
};
export const icon = (name, x, y) =>
  `<g transform="translate(${x} ${y})" fill="none" stroke="${C.gold}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" color="${C.gold}">${ICONS[name]}</g>`;
