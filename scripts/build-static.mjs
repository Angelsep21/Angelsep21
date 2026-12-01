// Genera las piezas fijas del perfil en assets/: presentación, tecnologías,
// divisor y pie de página. Edita los textos/listas de abajo y ejecuta:
//
//   node scripts/build-static.mjs

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { C, MONO, SANS, SERIF, STAR4, esc, frame, heading, rng } from "./theme.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "assets");
const ICONS = JSON.parse(await readFile(join(HERE, "icons.json"), "utf8"));

// ---------------------------------------------------------------- contenido editable
const ABOUT = {
  focus: {
    label: "ENFOQUE ACTUAL",
    title: "Arquitecturas robustas",
    text: "y entornos de desarrollo estilizados",
    terminal: [
      [["$ ", C.gold], ["ollama run qwen2.5-coder", C.text]],
      [[">>> ", C.sky], ["diseña una API limpia y escalable", C.cream]],
      [["✓ ", C.gold], ["arquitectura lista · 0 errores", C.muted]],
    ],
  },
  exploring: {
    label: "EXPLORANDO",
    title: "IA Local",
    text: "Modelos que corren en mi propio hardware",
    chips: [["Gemma", "Qwen", "Ollama"], ["Aider", "Open Interpreter"]],
  },
};

const TECH = [
  { area: "Móvil", items: [["Flutter", "flutter"], ["Dart", "dart"]] },
  { area: "Web", items: [["Next.js", "nextdotjs"]] },
  { area: "Datos y GIS", items: [["PostgreSQL", "postgresql"], ["QGIS", "qgis"]] },
  { area: "IA local", items: [["Python", "python"], ["Ollama", "ollama"]] },
  { area: "Bajo nivel", items: [["Assembly", "asm"]] },
];

const FOOTER_TEXT = "Construyendo código bajo un cielo de estrellas";

const TYPING_LINES = ["Entusiasta de la IA Local", "Diseñando lógica y software robusto"];

// ---------------------------------------------------------------- presentación
function aboutCard() {
  const w = 1000;
  const h = 250;
  const { focus, exploring } = ABOUT;

  // Terminal con texto que se escribe solo (ciclo de 10 s)
  const tx = 32;
  const ty = 118;
  const CH = 7.6; // ancho fijo por carácter (textLength) para que el cursor coincida
  const DUR = 10;
  const windows = [
    [0.4, 2.0],
    [2.5, 4.6],
    [5.1, 6.6],
  ];
  const lines = focus.terminal
    .map((parts, i) => {
      const y = ty + 46 + i * 22;
      const x0 = tx + 16;
      let x = x0;
      const spans = parts
        .map(([t, color]) => {
          const len = [...t].length;
          const el = `<text x="${x.toFixed(1)}" y="${y}" textLength="${(len * CH).toFixed(1)}" lengthAdjust="spacingAndGlyphs" style="font:400 13px ${MONO};fill:${color}" xml:space="preserve">${esc(t)}</text>`;
          x += len * CH;
          return el;
        })
        .join("");
      const full = x - x0;
      const [a, b] = windows[i].map((t) => (t / DUR).toFixed(3));
      const kt = `0;${a};${b};0.95;1`;
      const isLast = i === focus.terminal.length - 1;
      // Cursor: visible mientras se escribe la línea (y al final, parpadeando, en la última)
      const cursorOpacity = isLast ? `0;1;1;1;0` : `0;1;0;0;0`;
      return `<clipPath id="k-tl${i}"><rect x="${x0}" y="${y - 14}" height="20" width="0"><animate attributeName="width" values="0;0;${full.toFixed(1)};${full.toFixed(1)};0" keyTimes="${kt}" dur="${DUR}s" repeatCount="indefinite"/></rect></clipPath>
<g clip-path="url(#k-tl${i})">${spans}</g>
<rect x="${x0}" y="${y - 12}" width="7" height="15" fill="${C.gold}" opacity="0"><animate attributeName="x" values="${x0};${x0};${(x0 + full + 2).toFixed(1)};${(x0 + full + 2).toFixed(1)};${x0}" keyTimes="${kt}" dur="${DUR}s" repeatCount="indefinite"/><animate attributeName="opacity" values="${cursorOpacity}" keyTimes="${kt}" calcMode="discrete" dur="${DUR}s" repeatCount="indefinite"/></rect>`;
    })
    .join("\n");

  const terminal = `<g class="k-up" style="animation-delay:.45s">
<rect x="${tx}" y="${ty}" width="448" height="108" rx="10" fill="#071233" stroke="${C.border}"/>
<circle cx="${tx + 16}" cy="${ty + 14}" r="4" fill="#E8892B"/><circle cx="${tx + 30}" cy="${ty + 14}" r="4" fill="${C.gold}"/><circle cx="${tx + 44}" cy="${ty + 14}" r="4" fill="#6FA3E0"/>
<text x="${tx + 224}" y="${ty + 18}" text-anchor="middle" style="font:400 11px ${MONO};fill:${C.muted}">~/proyectos</text>
<path d="M${tx} ${ty + 27}h448" stroke="${C.border}" stroke-opacity=".7"/>
${lines}
</g>`;

  // Icono de órbita (izquierda) e icono de red neuronal (derecha)
  const orbit = `<g class="k-up"><circle cx="50" cy="52" r="15" fill="none" stroke="${C.sky}" stroke-opacity=".5" stroke-dasharray="3 3"/>
<circle cx="50" cy="52" r="6" fill="${C.gold}"/><circle cx="50" cy="52" r="11" fill="url(#k-halo)" opacity=".6"/>
<g><animateTransform attributeName="transform" type="rotate" from="0 50 52" to="360 50 52" dur="5s" repeatCount="indefinite"/><circle cx="65" cy="52" r="2.6" fill="${C.cream}"/></g></g>`;

  const nodes = [
    [532, 44],
    [532, 62],
    [550, 38],
    [550, 53],
    [550, 68],
    [566, 53],
  ];
  const edges = [
    [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 5], [3, 5], [4, 5],
  ];
  const net = `<g class="k-up" style="animation-delay:.1s">${edges
    .map(([a, b], i) => `<path class="k-edge" d="M${nodes[a][0]} ${nodes[a][1]}L${nodes[b][0]} ${nodes[b][1]}" style="animation-delay:${(i * 0.18).toFixed(2)}s"/>`)
    .join("")}${nodes
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${C.gold}"><animate attributeName="r" values="2.6;3.8;2.6" dur="2.4s" begin="${(i * 0.3).toFixed(1)}s" repeatCount="indefinite"/></circle>`)
    .join("")}</g>`;

  const block = (x, d, delay) => `<g class="k-up" style="animation-delay:${delay}s">
<text x="${x}" y="47" style="font:700 11px ${SANS};fill:${C.muted};letter-spacing:2.5px">${esc(d.label)}</text>
<text x="${x}" y="74" style="font:700 23px ${SERIF};fill:${C.gold}">${esc(d.title)}</text>
<text x="${x}" y="97" style="font:400 14px ${SANS};fill:${C.text}">${esc(d.text)}</text></g>`;

  // Chips
  let ci = 0;
  const chips = exploring.chips
    .map((row, ri) =>
      row
        .map((name, i) => {
          const prev = row.slice(0, i).reduce((a, n) => a + n.length * 8.4 + 58, 0);
          const x = 532 + prev;
          const y = 124 + ri * 50;
          const cw = name.length * 8.4 + 46;
          const n = ci++;
          return `<g class="k-pop" style="animation-delay:${(0.6 + n * 0.12).toFixed(2)}s"><g class="k-chip" style="animation-delay:${(2 + n * 0.7).toFixed(1)}s">
<rect x="${x}" y="${y}" width="${cw.toFixed(1)}" height="36" rx="18" fill="${C.panel}" stroke="${C.border}"/>
<path d="${STAR4(x + 17, y + 18, 5)}" fill="${C.gold}"/>
<text x="${x + 29}" y="${y + 23}" style="font:600 14px ${SANS};fill:${C.cream}">${esc(name)}</text></g></g>`;
        })
        .join("\n"),
    )
    .join("\n");

  return frame({
    w,
    h,
    seed: 3,
    css: `.k-div{stroke-dasharray:18 82;animation:k-div 4s linear infinite}
@keyframes k-div{to{stroke-dashoffset:-100}}
.k-edge{stroke:${C.sky};stroke-width:1.2;stroke-opacity:.35;animation:k-edge 2.4s ease-in-out infinite}
@keyframes k-edge{50%{stroke-opacity:.95;stroke:${C.gold}}}
.k-pop{transform-box:fill-box;transform-origin:center;animation:k-pop .6s cubic-bezier(.3,1.6,.5,1) both}
@keyframes k-pop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
.k-chip rect{animation:k-chip 3.5s ease-in-out infinite;animation-delay:inherit}
@keyframes k-chip{0%,30%,100%{stroke:${C.border};fill:${C.panel}}12%{stroke:${C.gold};fill:#163679}}`,
    defs: `<linearGradient id="k-vline" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.gold}" stop-opacity="0"/><stop offset=".5" stop-color="${C.gold}" stop-opacity=".9"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></linearGradient>`,
    label: `Sobre mí. ${focus.label}: ${focus.title} ${focus.text}. ${exploring.label}: ${exploring.title} — ${exploring.chips.flat().join(", ")}.`,
    body: `${orbit}
${block(76, focus, 0.05)}
${terminal}
<path d="M500 28V222" stroke="${C.border}" stroke-opacity=".8"/>
<path class="k-div" d="M500 28V222" stroke="url(#k-vline)" stroke-width="2" pathLength="100"/>
${net}
${block(582, exploring, 0.15)}
${chips}`,
  });
}

// ---------------------------------------------------------------- tecnologías
const ASM_ICON = `<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="5" y="5" width="14" height="14" rx="2.5"/><path d="M9 2v3M12 2v3M15 2v3M9 19v3M12 19v3M15 19v3M2 9h3M2 12h3M2 15h3M19 9h3M19 12h3M19 15h3"/></g><text x="12" y="14.6" text-anchor="middle" style="font:700 5.6px ${MONO}" fill="currentColor">ASM</text>`;

function techCard() {
  const w = 1000;
  const h = 290;
  const colW = 188;
  const x0 = 30;
  const tiles = [];
  TECH.forEach((col, ci) => {
    const cx = x0 + ci * colW;
    tiles.push(`<g class="k-up" style="animation-delay:${(0.15 + ci * 0.12).toFixed(2)}s">
<text x="${cx + 4}" y="92" style="font:700 11px ${SANS};fill:${C.muted};letter-spacing:2px">${esc(col.area.toUpperCase())}</text>
<rect class="k-ul" x="${cx + 4}" y="100" width="28" height="2.5" rx="1.2" fill="${C.gold}" style="animation-delay:${(0.5 + ci * 0.12).toFixed(2)}s"/></g>`);
    col.items.forEach(([name, key], ii) => {
      const x = cx;
      const y = 116 + ii * 80;
      const n = ci * 2 + ii;
      const glyph = key === "asm" ? ASM_ICON : `<path d="${ICONS[key]}" fill="currentColor"/>`;
      tiles.push(`<g class="k-up" style="animation-delay:${(0.3 + ci * 0.12 + ii * 0.1).toFixed(2)}s"><g class="k-float" style="animation-delay:-${((n * 0.73) % 5).toFixed(2)}s">
<rect x="${x}" y="${y}" width="172" height="64" rx="14" fill="${C.panel}" stroke="${C.border}"/>
<circle class="k-glow" cx="${x + 34}" cy="${y + 32}" r="22" fill="url(#k-halo)" style="animation-delay:-${((n * 0.9) % 4).toFixed(2)}s"/>
<g transform="translate(${x + 19} ${y + 17}) scale(1.25)" color="${C.gold}">${glyph}</g>
<text x="${x + 64}" y="${y + 37}" style="font:600 15px ${SANS};fill:${C.cream}">${esc(name)}</text>
</g></g>`);
    });
  });

  return frame({
    w,
    h,
    seed: 17,
    css: `.k-ul{transform-box:fill-box;transform-origin:left;animation:k-ul .8s cubic-bezier(.3,.7,.2,1) both}
@keyframes k-ul{from{transform:scaleX(0)}to{transform:none}}
.k-float{animation:k-float 5s ease-in-out infinite}
@keyframes k-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.k-glow{opacity:.18;animation:k-glow 4s ease-in-out infinite}
@keyframes k-glow{50%{opacity:.5}}
.k-sweep{animation:k-sweep 8s ease-in-out 1.5s infinite;transform:translateX(-200px)}
@keyframes k-sweep{0%{transform:translateX(-200px)}45%,100%{transform:translateX(1200px)}}`,
    defs: `<linearGradient id="k-sweepg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.sky}" stop-opacity="0"/><stop offset=".5" stop-color="${C.sky}" stop-opacity=".09"/><stop offset="1" stop-color="${C.sky}" stop-opacity="0"/></linearGradient>
<clipPath id="k-card"><rect width="${w}" height="${h}" rx="16"/></clipPath>`,
    label: `Tecnologías: ${TECH.map((c) => `${c.area}: ${c.items.map((i) => i[0]).join(", ")}`).join("; ")}`,
    body: `${heading("Tecnologías", 32, 36, "Herramientas con las que construyo")}
<g clip-path="url(#k-card)"><rect class="k-sweep" x="0" y="0" width="160" height="${h}" fill="url(#k-sweepg)" transform="skewX(-12)"/></g>
${tiles.join("\n")}`,
  });
}

// ---------------------------------------------------------------- divisor
function divider() {
  const r = rng(42);
  const dots = [300, 380, 470, 730, 820, 900]
    .map((x) => `<circle class="d-tw" cx="${x}" cy="20" r="${(1.3 + r() * 1).toFixed(1)}" fill="#FFE98A" style="animation-delay:-${(r() * 3).toFixed(1)}s"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 40" width="1200" height="40" role="presentation" aria-hidden="true">
<defs>
<linearGradient id="d-line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.gold}" stop-opacity="0"/><stop offset=".5" stop-color="${C.gold}" stop-opacity=".7"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></linearGradient>
<linearGradient id="d-pulse" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF8D2" stop-opacity="0"/><stop offset=".5" stop-color="#FFF8D2"/><stop offset="1" stop-color="#FFF8D2" stop-opacity="0"/></linearGradient>
<clipPath id="d-clip"><rect x="100" y="17" width="1000" height="6"/></clipPath>
</defs>
<style>
.d-tw{animation:d-tw 3s ease-in-out infinite}
@keyframes d-tw{0%,100%{opacity:.3}50%{opacity:1}}
.d-l{animation:d-l 4.5s ease-in-out infinite}
.d-r{animation:d-r 4.5s ease-in-out infinite}
@keyframes d-l{0%{transform:translateX(510px);opacity:0}10%,85%{opacity:1}100%{transform:translateX(10px);opacity:0}}
@keyframes d-r{0%{transform:translateX(600px);opacity:0}10%,85%{opacity:1}100%{transform:translateX(1100px);opacity:0}}
.d-star{transform-box:fill-box;transform-origin:center;animation:d-star 6s ease-in-out infinite}
@keyframes d-star{0%,100%{transform:rotate(0) scale(1)}50%{transform:rotate(90deg) scale(1.2)}}
.d-halo{transform-box:fill-box;transform-origin:center;animation:d-halo 3s ease-in-out infinite}
@keyframes d-halo{0%,100%{opacity:.15;transform:scale(.8)}50%{opacity:.55;transform:scale(1.3)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect x="100" y="19.5" width="1000" height="1" fill="url(#d-line)"/>
<g clip-path="url(#d-clip)"><rect class="d-l" x="0" y="19" width="90" height="2" fill="url(#d-pulse)"/><rect class="d-r" x="0" y="19" width="90" height="2" fill="url(#d-pulse)"/></g>
${dots}
<circle class="d-halo" cx="600" cy="20" r="13" fill="#F7D117" opacity=".25"/>
<path class="d-star" d="${STAR4(600, 20, 13)}" fill="${C.gold}"/>
</svg>
`;
}

// ---------------------------------------------------------------- pie de página
function footer() {
  const w = 1000;
  const h = 170;
  const r = rng(8);
  const hill = (base, amp, seed, color, extra = "") => {
    const rr = rng(seed);
    let d = `M0 ${h}L0 ${base}`;
    for (let x = 0; x <= w; x += 50) d += `L${x} ${(base + Math.sin(x / 90 + seed) * amp + rr() * 4).toFixed(1)}`;
    return `<path d="${d}L${w} ${h}Z" fill="${color}" ${extra}/>`;
  };
  const houses = Array.from({ length: 16 }, (_, i) => {
    const x = 70 + i * 56 + r() * 18;
    const y = 132 + r() * 8;
    const hw = 20 + r() * 14;
    return `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${hw.toFixed(0)}" height="${(h - y).toFixed(0)}" fill="#0B1740"/><path d="M${(x - 2).toFixed(0)} ${y.toFixed(0)}l${(hw / 2 + 2).toFixed(0)} -8l${(hw / 2 + 2).toFixed(0)} 8z" fill="#0B1740"/>` +
      `<rect class="f-win" x="${(x + hw / 2 - 2).toFixed(0)}" y="${(y + 6).toFixed(0)}" width="4" height="5" fill="${["#F4D03F", "#F4C430", "#E8892B"][i % 3]}" style="animation-delay:-${(r() * 6).toFixed(1)}s"/>`;
  }).join("");
  return frame({
    w,
    h,
    seed: 77,
    starDensity: 2600,
    css: `.f-win{animation:f-win 6s ease-in-out infinite}
@keyframes f-win{0%,100%{opacity:1}50%{opacity:.45}}
.f-hill{animation:f-hill 12s ease-in-out infinite alternate}
@keyframes f-hill{to{transform:translateX(-25px)}}
.f-txt{animation:k-up 1.2s cubic-bezier(.2,.7,.2,1) .3s both}
.f-moon{transform-box:fill-box;transform-origin:center;animation:f-moon 6s ease-in-out infinite}
@keyframes f-moon{50%{transform:scale(1.15);opacity:.8}}
.f-met{opacity:0;animation:f-met 10s ease-in 3s infinite}
@keyframes f-met{0%{opacity:0;transform:translate(150px,18px)}3%{opacity:1}11%{opacity:0;transform:translate(330px,70px)}100%{opacity:0;transform:translate(330px,70px)}}`,
    defs: `<linearGradient id="f-tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFBE6"/><stop offset="1" stop-color="#FFFBE6" stop-opacity="0"/></linearGradient>
<clipPath id="f-clip"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="15"/></clipPath>`,
    label: FOOTER_TEXT,
    body: `<g class="f-moon"><circle cx="905" cy="48" r="36" fill="url(#k-halo)" opacity=".5"/></g>
<path d="M906 30a18 18 0 1 0 15 25a14 14 0 0 1-15-25z" fill="#F6C945"/>
<g class="f-met"><line x1="0" y1="0" x2="-90" y2="-30" stroke="url(#f-tail)" stroke-width="2" stroke-linecap="round"/><circle r="2.2" fill="#FFFBE6"/></g>
<g clip-path="url(#f-clip)">
<g class="f-hill">${hill(128, 7, 2, "#16336F", 'opacity=".9"').replace(`L${w} ${h}Z`, `L${w + 40} 130L${w + 40} ${h}Z`)}</g>
${hill(146, 5, 5, "#0E2258")}
${houses}
<rect x="0" y="${h - 10}" width="${w}" height="10" fill="#060C28"/>
</g>
<g class="f-txt"><path d="${STAR4(500 - 292, 72, 6)}" fill="${C.gold}" class="k-spin"/><path d="${STAR4(500 + 292, 72, 6)}" fill="${C.gold}" class="k-spin"/>
<text x="500" y="79" text-anchor="middle" style="font:italic 700 22px ${SERIF};fill:${C.cream}">${esc(FOOTER_TEXT)}</text></g>`,
  });
}

// ---------------------------------------------------------------- texto que se escribe solo
function typing() {
  const w = 760;
  const h = 60;
  const CH = 10.6; // ancho por carácter (textLength) para que cursor y recorte coincidan
  const y = 37;
  const timeline = [];
  let t = 0.3;
  for (const line of TYPING_LINES) {
    const len = [...line].length;
    const L = len * CH;
    const start = (w - L) / 2;
    const typed = t + len * 0.065;
    const hold = typed + 1.8;
    const gone = hold + len * 0.028;
    timeline.push({ line, L, start, t0: t, t1: typed, t2: hold, t3: gone });
    t = gone + 0.35;
  }
  const dur = t;
  const k = (v) => (v / dur).toFixed(4);

  const texts = timeline
    .map(({ line, L, start, t0, t1, t2, t3 }, i) => `<clipPath id="ty${i}"><rect x="${start.toFixed(1)}" y="8" height="44" width="0"><animate attributeName="width" values="0;0;${L.toFixed(1)};${L.toFixed(1)};0;0" keyTimes="0;${k(t0)};${k(t1)};${k(t2)};${k(t3)};1" dur="${dur.toFixed(2)}s" repeatCount="indefinite"/></rect></clipPath>
<text clip-path="url(#ty${i})" x="${start.toFixed(1)}" y="${y}" textLength="${L.toFixed(1)}" lengthAdjust="spacingAndGlyphs" style="font:600 19px ${MONO};fill:${C.gold}" xml:space="preserve">${esc(line)}</text>`)
    .join("\n");

  // El cursor sigue a la línea activa
  const xs = [];
  const ks = [];
  timeline.forEach(({ L, start, t0, t1, t2, t3 }) => {
    xs.push(start, start, start + L + 3, start + L + 3, start);
    ks.push(t0, t0, t1, t2, t3);
  });
  xs.unshift(timeline[0].start);
  ks.unshift(0);
  xs.push(timeline[0].start);
  ks.push(dur);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(TYPING_LINES.join(" · "))}">
<title>${esc(TYPING_LINES.join(" · "))}</title>
<defs><linearGradient id="ty-bg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.bg1}"/><stop offset="1" stop-color="${C.bg2}"/></linearGradient></defs>
<style>
.ty-cur{animation:ty-blink 1s steps(1) infinite}
@keyframes ty-blink{50%{opacity:0}}
.ty-glint{stroke-dasharray:10 90;animation:ty-glint 6s linear infinite}
@keyframes ty-glint{to{stroke-dashoffset:-100}}
.ty-star{transform-box:fill-box;transform-origin:center;animation:ty-spin 6s linear infinite}
@keyframes ty-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${(h - 2) / 2}" fill="url(#ty-bg)" stroke="${C.border}"/>
<rect class="ty-glint" x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${(h - 2) / 2}" fill="none" stroke="${C.gold}" stroke-width="1.6" stroke-linecap="round" pathLength="100"/>
<path class="ty-star" d="${STAR4(36, h / 2, 9)}" fill="${C.gold}"/>
<path class="ty-star" d="${STAR4(w - 36, h / 2, 9)}" fill="${C.gold}" style="animation-direction:reverse"/>
${texts}
<rect class="ty-cur" x="${timeline[0].start.toFixed(1)}" y="18" width="3" height="24" rx="1" fill="${C.cream}"><animate attributeName="x" values="${xs.map((v) => v.toFixed(1)).join(";")}" keyTimes="${ks.map(k).join(";")}" dur="${dur.toFixed(2)}s" repeatCount="indefinite"/></rect>
</svg>
`;
}

// ---------------------------------------------------------------- main
await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, "about.svg"), aboutCard());
await writeFile(join(OUT, "tech.svg"), techCard());
await writeFile(join(OUT, "divider.svg"), divider());
await writeFile(join(OUT, "footer.svg"), footer());
await writeFile(join(OUT, "typing.svg"), typing());
console.log("assets/ actualizado: about.svg, tech.svg, divider.svg, footer.svg, typing.svg");
