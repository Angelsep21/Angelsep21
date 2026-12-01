// Genera las tarjetas animadas con datos reales de GitHub (API GraphQL).
// Se ejecuta en GitHub Actions (.github/workflows/perfil.yml). Sin dependencias.
//
//   GITHUB_TOKEN=... GH_USER=Angelsep21 node scripts/generate-cards.mjs dist
//   node scripts/generate-cards.mjs dist --snake dist/snake-raw.svg   (enmarca la serpiente)
//   DATA_FILE=datos.json node scripts/generate-cards.mjs dist          (vista previa sin token)

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { C, MONTHS, SANS, SERIF, STAR4, esc, fmt, frame, heading, icon, rng } from "./theme.mjs";

const args = process.argv.slice(2);
const OUT = args[0] && !args[0].startsWith("--") ? args[0] : "dist";
const SNAKE = args.includes("--snake") ? args[args.indexOf("--snake") + 1] : null;
const USER = process.env.GH_USER ?? "Angelsep21";
const TOKEN = process.env.GITHUB_TOKEN;

const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;

// ---------------------------------------------------------------- datos
async function gql(query, variables = {}) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "profile-cards" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GraphQL ${res.status}: ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

const CALENDAR = `contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount contributionLevel } } }`;

async function fetchData() {
  if (!TOKEN) throw new Error("Falta GITHUB_TOKEN (o usa DATA_FILE para una vista previa)");
  const { user: u } = await gql(
    `query($login:String!){ user(login:$login){
      login name createdAt
      followers{ totalCount }
      pullRequests{ totalCount }
      issues{ totalCount }
      repositories(ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, first:100){
        totalCount
        nodes{ stargazerCount languages(first:12, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name color } } } }
      }
      contributionsCollection{ totalCommitContributions restrictedContributionsCount ${CALENDAR} }
    } }`,
    { login: USER },
  );

  // Calendario completo, año por año, para el total histórico y las rachas
  const first = new Date(u.createdAt).getUTCFullYear();
  const now = new Date().getUTCFullYear();
  const parts = [];
  for (let y = first; y <= now; y++) {
    const to = y === now ? new Date().toISOString() : `${y}-12-31T23:59:59Z`;
    parts.push(`y${y}: contributionsCollection(from:"${y}-01-01T00:00:00Z", to:"${to}"){ ${CALENDAR} }`);
  }
  const years = await gql(`query($login:String!){ user(login:$login){ ${parts.join("\n")} } }`, { login: USER });
  const today = new Date().toISOString().slice(0, 10);
  const allDays = Object.values(years.user)
    .flatMap((c) => c.contributionCalendar.weeks.flatMap((w) => w.contributionDays))
    .filter((d) => d.date <= today)
    .map((d) => ({ date: d.date, count: d.contributionCount }));

  const langs = new Map();
  for (const repo of u.repositories.nodes) {
    for (const e of repo.languages.edges) {
      const cur = langs.get(e.node.name) ?? { name: e.node.name, color: e.node.color ?? C.muted, size: 0 };
      cur.size += e.size;
      langs.set(e.node.name, cur);
    }
  }

  const cc = u.contributionsCollection;
  return {
    login: u.login,
    name: u.name || u.login,
    createdAt: u.createdAt,
    followers: u.followers.totalCount,
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    repos: u.repositories.totalCount,
    stars: u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0),
    commitsYear: cc.totalCommitContributions + cc.restrictedContributionsCount,
    lastYear: {
      total: cc.contributionCalendar.totalContributions,
      weeks: cc.contributionCalendar.weeks.map((w) =>
        w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: d.contributionLevel })),
      ),
    },
    allDays,
    languages: [...langs.values()].sort((a, b) => b.size - a.size),
  };
}

function streaks(allDays) {
  const days = [...allDays].sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // La racha actual no se rompe si hoy todavía no hay contribuciones
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let current = 0;
  while (i >= 0 && days[i].count > 0) {
    current++;
    i--;
  }
  return { longest, current, total: days.reduce((a, d) => a + d.count, 0) };
}

// ---------------------------------------------------------------- tarjeta: estadísticas
function statsCard(d, s) {
  const w = 495;
  const h = 230;
  const rows = [
    ["commit", "Commits (último año)", fmt(d.commitsYear)],
    ["pr", "Pull requests", fmt(d.prs)],
    ["issue", "Issues", fmt(d.issues)],
    ["repo", "Repositorios públicos", fmt(d.repos)],
    ["star", "Estrellas recibidas", fmt(d.stars)],
    ["flame", "Racha más larga", plural(s.longest, "día", "días")],
  ];
  const list = rows
    .map(([ic, label, val], i) => {
      const y = 72 + i * 25;
      return `<g class="k-up" style="animation-delay:${(0.25 + i * 0.12).toFixed(2)}s">${icon(ic, 26, y - 12)}<text class="k-lb" x="52" y="${y}">${label}</text><text class="k-vl" x="300" y="${y}" text-anchor="end">${esc(val)}</text></g>`;
    })
    .join("\n");

  const cx = 400;
  const cy = 122;
  const r = 52;
  const ring = `<g class="k-up" style="animation-delay:.2s">
<circle cx="${cx}" cy="${cy}" r="${r + 20}" fill="url(#k-halo)" opacity=".25"><animate attributeName="opacity" values=".15;.4;.15" dur="4s" repeatCount="indefinite"/></circle>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.track}" stroke-width="9"/>
<circle class="k-ring" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="url(#k-gold)" stroke-width="9" stroke-linecap="round" pathLength="100" transform="rotate(-90 ${cx} ${cy})"/>
<g><animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="10s" repeatCount="indefinite"/>
<circle cx="${cx}" cy="${cy - r}" r="8" fill="url(#k-halo)"/><circle cx="${cx}" cy="${cy - r}" r="3" fill="#FFFBE6"/></g>
<text x="${cx}" y="${cy + 7}" text-anchor="middle" style="font:700 28px ${SERIF};fill:${C.cream}">${fmt(s.total)}</text>
<text x="${cx}" y="${cy + 25}" text-anchor="middle" class="k-st">contribuciones</text>
<text x="${cx}" y="${cy + r + 36}" text-anchor="middle" class="k-st">desde ${new Date(d.createdAt).getUTCFullYear()}</text>
</g>`;

  return frame({
    w,
    h,
    seed: 11,
    css: `.k-ring{stroke-dasharray:100;stroke-dashoffset:100;animation:k-draw 1.8s cubic-bezier(.3,.7,.2,1) .4s forwards}
@keyframes k-draw{to{stroke-dashoffset:0}}`,
    label: `Estadísticas de GitHub: ${fmt(s.total)} contribuciones totales, ${d.commitsYear} commits en el último año, ${d.prs} pull requests, ${d.issues} issues, ${d.repos} repositorios públicos, ${d.stars} estrellas, racha más larga de ${plural(s.longest, "día", "días")}`,
    body: `${heading("Estadísticas")}\n${list}\n${ring}`,
  });
}

// ---------------------------------------------------------------- tarjeta: lenguajes
function langsCard(d) {
  const w = 495;
  const h = 230;
  const total = d.languages.reduce((a, l) => a + l.size, 0) || 1;
  const top = d.languages.slice(0, 6);
  const barX = 26;
  const barW = w - 52;

  let acc = 0;
  const segs = top
    .map((l, i) => {
      const segW = (l.size / total) * barW;
      const x = barX + acc;
      acc += segW;
      return `<rect class="k-grow" x="${x.toFixed(1)}" y="60" width="${Math.max(segW, 0.5).toFixed(1)}" height="12" fill="${l.color}" style="animation-delay:${(0.3 + i * 0.12).toFixed(2)}s"/>`;
    })
    .join("");
  const rest = acc < barW - 0.5 ? `<rect x="${(barX + acc).toFixed(1)}" y="60" width="${(barW - acc).toFixed(1)}" height="12" fill="${C.track}"/>` : "";

  const items = top
    .map((l, i) => {
      const x = 26 + (i % 2) * 230;
      const y = 110 + Math.floor(i / 2) * 40;
      const pct = (l.size / total) * 100;
      const bw = 200;
      return `<g class="k-up" style="animation-delay:${(0.5 + i * 0.1).toFixed(2)}s">
<circle cx="${x + 6}" cy="${y - 4}" r="5" fill="${l.color}"><animate attributeName="r" values="5;6.3;5" dur="2.6s" begin="${(i * 0.4).toFixed(1)}s" repeatCount="indefinite"/></circle>
<text class="k-lb" x="${x + 18}" y="${y}">${esc(l.name)}</text><text class="k-vl" x="${x + bw}" y="${y}" text-anchor="end">${pct.toFixed(1)}%</text>
<rect x="${x}" y="${y + 9}" width="${bw}" height="4" rx="2" fill="${C.track}"/>
<rect class="k-grow" x="${x}" y="${y + 9}" width="${Math.max((pct / 100) * bw, 3).toFixed(1)}" height="4" rx="2" fill="${l.color}" style="animation-delay:${(0.7 + i * 0.1).toFixed(2)}s"/>
</g>`;
    })
    .join("\n");

  return frame({
    w,
    h,
    seed: 23,
    css: `.k-grow{transform-box:fill-box;transform-origin:left;animation:k-grow 1s cubic-bezier(.3,.7,.2,1) both}
@keyframes k-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.k-shine{animation:k-shine 4.5s ease-in-out 1.8s infinite;transform:translateX(-80px)}
@keyframes k-shine{0%{transform:translateX(-80px)}60%,100%{transform:translateX(${barW + 80}px)}}`,
    defs: `<clipPath id="k-bar"><rect x="${barX}" y="60" width="${barW}" height="12" rx="6"/></clipPath>
<linearGradient id="k-shineg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    label: `Lenguajes más usados: ${top.map((l) => `${l.name} ${((l.size / total) * 100).toFixed(1)}%`).join(", ") || "sin datos"}`,
    body: `${heading("Lenguajes más usados")}
<g clip-path="url(#k-bar)">${rest}${segs}<rect class="k-shine" x="${barX}" y="60" width="60" height="12" fill="url(#k-shineg)"/></g>
${items}${top.length ? "" : `<text class="k-st" x="${w / 2}" y="135" text-anchor="middle">Aún no hay lenguajes en repositorios públicos</text>`}`,
  });
}

// ---------------------------------------------------------------- tarjeta: constelación
function constellationCard(d, s) {
  const w = 1000;
  const h = 290;
  const weeks = d.lastYear.weeks;
  const cell = 16.4;
  const gx = 74;
  const gy = 128;
  const LEVEL = { FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
  const r = rng(99);

  const dots = [];
  const stars = [];
  const path = [];
  const months = [];
  let best = { count: 0, date: null };
  let activeDays = 0;
  let lastMonth = -1;

  weeks.forEach((week, wi) => {
    const first = week[0];
    if (first) {
      const m = Number(first.date.slice(5, 7)) - 1;
      if (m !== lastMonth && Number(first.date.slice(8, 10)) <= 7) {
        months.push(`<text class="k-st" x="${(gx + wi * cell).toFixed(1)}" y="${gy - 14}">${MONTHS[m]}</text>`);
        lastMonth = m;
      }
    }
    for (const day of week) {
      const x = +(gx + wi * cell).toFixed(1);
      const y = +(gy + new Date(`${day.date}T00:00:00Z`).getUTCDay() * cell).toFixed(1);
      const delay = (0.25 + wi * 0.028).toFixed(2);
      if (day.count > 0) {
        activeDays++;
        if (day.count > best.count) best = { count: day.count, date: day.date };
        const lvl = LEVEL[day.level] ?? 1;
        path.push(`${x} ${y}`);
        const sparkle = lvl >= 2 ? `<path d="${STAR4(x, y, 3.2 + lvl * 1.3)}" fill="${C.cream}" opacity=".9"/>` : "";
        stars.push(
          `<g class="k-pop" style="animation-delay:${delay}s"><g class="k-twk" style="animation-duration:${(2.2 + r() * 2.6).toFixed(1)}s;animation-delay:-${(r() * 4).toFixed(1)}s">` +
            `<circle cx="${x}" cy="${y}" r="${(5 + lvl * 2.4).toFixed(1)}" fill="url(#k-halo)"/>${sparkle}<circle cx="${x}" cy="${y}" r="${(1.6 + lvl * 0.55).toFixed(1)}" fill="#FFFBE6"/></g>` +
            `<title>${esc(`${plural(day.count, "contribución", "contribuciones")} el ${day.date}`)}</title></g>`,
        );
      } else {
        dots.push(`<circle cx="${x}" cy="${y}" r="1.5" style="animation-delay:${delay}s"/>`);
      }
    }
  });

  const pills = [
    ["Último año", fmt(d.lastYear.total)],
    ["Días activos", fmt(activeDays)],
    ["Racha actual", plural(s.current, "día", "días")],
    ["Racha más larga", plural(s.longest, "día", "días")],
  ]
    .map(([k, v], i) => {
      const x = 548 + i * 110;
      return `<g class="k-up" style="animation-delay:${(0.2 + i * 0.1).toFixed(1)}s"><rect x="${x}" y="24" width="100" height="46" rx="10" fill="${C.panel}" stroke="${C.border}"/>
<text x="${x + 50}" y="44" text-anchor="middle" style="font:700 15px ${SANS};fill:${C.gold}">${esc(v)}</text>
<text x="${x + 50}" y="61" text-anchor="middle" style="font:400 10.5px ${SANS};fill:${C.muted}">${k}</text></g>`;
    })
    .join("\n");

  const weekdays = [
    [1, "lun"],
    [3, "mié"],
    [5, "vie"],
  ]
    .map(([i, t]) => `<text class="k-st" x="${gx - 14}" y="${(gy + i * cell + 4).toFixed(1)}" text-anchor="end">${t}</text>`)
    .join("");

  const gridW = weeks.length * cell;
  const lx = Math.round(gx + gridW - 150);
  const ly = h - 24;
  const legend = `<g class="k-up" style="animation-delay:1.6s"><text class="k-st" x="${lx}" y="${ly + 4}">menos</text>
<circle cx="${lx + 50}" cy="${ly}" r="1.5" fill="#3A5BA8"/>${[1, 2, 3, 4]
    .map((l) => `<circle cx="${lx + 50 + l * 18}" cy="${ly}" r="${(3 + l * 1.4).toFixed(1)}" fill="url(#k-halo)"/><circle cx="${lx + 50 + l * 18}" cy="${ly}" r="${(1.6 + l * 0.55).toFixed(1)}" fill="#FFFBE6"/>`)
    .join("")}
<text class="k-st" x="${lx + 136}" y="${ly + 4}">más</text></g>`;

  const bestTxt = best.date
    ? `Mejor día: ${plural(best.count, "contribución", "contribuciones")} · ${Number(best.date.slice(8, 10))} ${MONTHS[Number(best.date.slice(5, 7)) - 1]} ${best.date.slice(0, 4)}`
    : "Cada contribución encenderá una estrella";

  return frame({
    w,
    h,
    seed: 5,
    css: `.k-grid circle{fill:#3A5BA8;animation:k-dot .5s ease-out both}
@keyframes k-dot{from{opacity:0}to{opacity:.55}}
.k-pop{transform-box:fill-box;transform-origin:center;animation:k-pop .7s cubic-bezier(.3,1.6,.5,1) both}
@keyframes k-pop{from{opacity:0;transform:scale(0)}to{opacity:1;transform:scale(1)}}
.k-twk{animation:k-twk 3s ease-in-out infinite}
@keyframes k-twk{0%,100%{opacity:.6}50%{opacity:1}}
.k-line{fill:none;stroke:${C.sky};stroke-width:1;stroke-opacity:.45;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;animation:k-line 3.2s ease-in-out 1.8s forwards}
@keyframes k-line{to{stroke-dashoffset:0}}
.k-beam{opacity:0;animation:k-beam 7s ease-in-out 2.5s infinite}
@keyframes k-beam{0%{opacity:0;transform:translateX(0)}8%,45%{opacity:1}55%,100%{opacity:0;transform:translateX(${Math.round(gridW + 60)}px)}}`,
    defs: `<linearGradient id="k-beamg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.sky}" stop-opacity="0"/><stop offset=".5" stop-color="${C.sky}" stop-opacity=".16"/><stop offset="1" stop-color="${C.sky}" stop-opacity="0"/></linearGradient>`,
    label: `Constelación de contribuciones: ${d.lastYear.total} contribuciones en el último año, ${plural(activeDays, "día activo", "días activos")}, racha actual de ${plural(s.current, "día", "días")} y racha más larga de ${plural(s.longest, "día", "días")}`,
    body: `${heading("Constelación de contribuciones", 32, 36, "Cada estrella es un día con contribuciones en el último año")}
${pills}
${months.join("")}${weekdays}
<rect class="k-beam" x="${gx - 60}" y="${gy - 10}" width="60" height="${(7 * cell + 4).toFixed(0)}" fill="url(#k-beamg)"/>
<g class="k-grid">${dots.join("")}</g>
${path.length > 1 ? `<path class="k-line" d="M${path.join("L")}" pathLength="1"/>` : ""}
${stars.join("\n")}
<text class="k-st k-up" x="${gx - 8}" y="${ly + 4}" style="animation-delay:1.6s">${esc(bestTxt)}</text>
${legend}`,
  });
}

// ---------------------------------------------------------------- tarjeta: serpiente
// Incrusta el SVG de Platane/snk dentro de una tarjeta con el mismo estilo.
function snakeCard(raw) {
  const w = 1000;
  const h = 300;
  const open = raw.match(/<svg[^>]*>/)[0];
  const viewBox = open.match(/viewBox="([^"]+)"/)[1];
  const [, , vw, vh] = viewBox.split(/\s+/).map(Number);
  const sw = 880;
  const sh = Math.round((vh / vw) * sw);
  const inner = raw.slice(raw.indexOf(open) + open.length, raw.lastIndexOf("</svg>"));
  return frame({
    w,
    h,
    seed: 31,
    // Fuerza la paleta del tema aunque snk cambie de colores (variables CSS de snk)
    css: `:root{--cb:#0000!important;--cs:${C.gold}!important;--ce:#13285E!important;--c0:#13285E!important;--c1:#2B4F9E!important;--c2:#4F86D0!important;--c3:#A5C8EC!important;--c4:#FFF3B0!important}`,
    label: "Serpiente animada que recorre el calendario de contribuciones del último año",
    body: `${heading("Serpiente de contribuciones", 32, 36, "Recorre el calendario del último año y se come cada contribución")}
<g class="k-up" style="animation-delay:.3s"><svg x="${(w - sw) / 2}" y="${h - sh - 14}" width="${sw}" height="${sh}" viewBox="${viewBox}">${inner}</svg></g>`,
  });
}

// ---------------------------------------------------------------- main
await mkdir(OUT, { recursive: true });
if (SNAKE) {
  await writeFile(join(OUT, "snake.svg"), snakeCard(await readFile(SNAKE, "utf8")));
  console.log(`Serpiente enmarcada en ${OUT}/snake.svg`);
} else {
  const data = process.env.DATA_FILE ? JSON.parse(await readFile(process.env.DATA_FILE, "utf8")) : await fetchData();
  const s = streaks(data.allDays);
  await writeFile(join(OUT, "stats.svg"), statsCard(data, s));
  await writeFile(join(OUT, "langs.svg"), langsCard(data));
  await writeFile(join(OUT, "constellation.svg"), constellationCard(data, s));
  console.log(`Tarjetas generadas en ${OUT}/ · ${fmt(s.total)} contribuciones · racha ${s.current}/${s.longest}`);
}
