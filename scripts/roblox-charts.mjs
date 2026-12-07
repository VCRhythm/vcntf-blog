#!/usr/bin/env node
/**
 * Charts for "Roblox Is Coming Back. Watch the Hours."
 * (src/content/posts/post13-roblox-watch-the-hours.md)
 *
 *   node scripts/roblox-charts.mjs            write public/charts/roblox/*.svg
 *   node scripts/roblox-charts.mjs --tables   print the data tables that sit under each chart
 *
 * Figures come from notes/games/roblox-growth (Roblox investor materials,
 * Rolimon's, TIKR). Recheck them against the filings before publishing, as the
 * post's draft note says, and change them here.
 *
 * Each chart is 330 units wide and drawn to stay legible at phone width, so
 * labels are kept short. The page writes the SVGs inline (src/lib/charts.ts),
 * where they take their colors from the theme.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const OUT_DIR = fileURLToPath(new URL('../public/charts/roblox/', import.meta.url));

// ---------------------------------------------------------------- data ----

// [quarter, hours engaged (billions), bookings per hour (cents)]
const QUARTERS = [
  ['Q1 2023', 14.493, 5.339],
  ['Q2 2023', 13.986, 5.582],
  ['Q3 2023', 16.04, 5.234],
  ['Q4 2023', 15.501, 7.269],
  ['Q1 2024', 16.7, 5.533],
  ['Q2 2024', 17.4, 5.489],
  ['Q3 2024', 20.7, 5.454],
  ['Q4 2024', 18.7, 7.283],
  ['Q1 2025', 21.7, 5.562],
  ['Q2 2025', 27.4, 5.248],
  ['Q3 2025', 39.6, 4.854],
  ['Q4 2025', 35.2, 6.312],
  ['Q1 2026', 31.1, 5.566],
  ['Q2 2026', 28.8, 5.406],
  ['Q3 2026', 33.8, 5.021],
];
const isHoliday = (k) => k % 4 === 3;

// [report date, full-year 2026 bookings outlook in $B (midpoint, low, high), RBLX move next session (%)]
// Ranges come from the guided growth on 2025 bookings of $6,788M: +22% to +26% in February,
// +8% to +12% in April. October is Q1-Q3 actuals plus the Q4 guide of $1.89B to $2.00B.
const OUTLOOK = [
  ['Feb 5', 8.42, 8.28, 8.55, null],
  ['Apr 30', 7.46, 7.33, 7.6, -18.3],
  ['Jul 30', null, null, null, -26.9],
  ['Oct 29', 6.93, 6.88, 6.99, -18.1],
];

// Third-quarter bookings ($M) and the two ways to split the fall between them.
const START = ['Q3 2025', 1922];
const END = ['Q3 2026', 1697];
const SPLITS = [
  [['Fewer', 'payers', -295], ['More spend', 'per payer', 74]],
  [['Fewer', 'hours', -282], ['Higher rate', 'per hour', 57]],
];

// [game, best month, average concurrent players in the best month (millions), in November 2025]
const HITS = [
  ['Grow a Garden', 'July 2025', 2.57, 0.252],
  ['Steal a Brainrot', 'August 2025', 1.25, 0.83],
  ['99 Nights in the Forest', 'September 2025', 1.98, 1.42],
];
const players = (m) => (m >= 1 ? `${m.toFixed(2)}M` : `${Math.round(m * 1000)}K`);

// 2027 bookings ($B): [name, how it was built, value]
const MODELS = [
  ['First model', 'payers × spend per payer', 6.39],
  ['Street consensus', 'November 2026', 7.84],
  ['Final model', 'hours × rate per hour', 7.94],
];
const FY26 = 6.93; // Q1-Q3 actuals plus the Q4 guidance midpoint

// --------------------------------------------------------------- drawing ----
// Colors are the blog's own variables. The fallbacks are the light theme, so a
// chart still reads when its file is opened on its own.
const INK = 'var(--ink,#1a1a1a)';
const SOFT = 'var(--ink-soft,#6b6b6b)';
const MUTE = 'var(--c-mute,#878787)';
const GRID = 'var(--rule,#e2e2e2)';
const AXIS = 'var(--c-axis,#c4c4c4)';
const BAND = 'var(--code-bg,#f4f4f4)';
const SURFACE = 'var(--bg,#ffffff)';
const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";

const W = 330;
const RIGHT = 328; // right edge of the plots, where the hover readout ends
const MINUS = '−';
const CENTS = '¢';
const f = (n) => String(Math.round(n * 10) / 10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pct = (n) => `${MINUS}${Math.abs(n).toFixed(1)}%`;

function txt(x, y, s, { tone = 'soft', anchor = 'start', cls } = {}) {
  return `<text${cls ? ` class="${cls}"` : ''} x="${f(x)}" y="${f(y)}" font-size="10" text-anchor="${anchor}" style="fill:${tone === 'ink' ? INK : SOFT}">${esc(s)}</text>`;
}

function rule(x1, y1, x2, y2, color = GRID, width = 1) {
  return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke-width="${width}" vector-effect="non-scaling-stroke" style="stroke:${color}"/>`;
}

function dot(x, y, color = INK, r = 4.5) {
  return `<circle class="mark" cx="${f(x)}" cy="${f(y)}" r="${r}" stroke="${SURFACE}" stroke-width="2" vector-effect="non-scaling-stroke" style="fill:${color}"/>`;
}

// A column: square where it meets the baseline, 4px rounded at the data end.
function column(x, w, yTop, yBase) {
  const r = Math.min(4, w / 2);
  const d = `M${f(x)} ${f(yBase)}V${f(yTop + r)}Q${f(x)} ${f(yTop)} ${f(x + r)} ${f(yTop)}H${f(x + w - r)}Q${f(x + w)} ${f(yTop)} ${f(x + w)} ${f(yTop + r)}V${f(yBase)}Z`;
  return `<path class="mark" d="${d}" style="fill:${INK}"/>`;
}

// A bar that shows a change between two levels. It has no baseline, so both ends are rounded.
function step(cx, w, yA, yB, color) {
  return `<rect class="mark" x="${f(cx - w / 2)}" y="${f(Math.min(yA, yB))}" width="${f(w)}" height="${f(Math.abs(yB - yA))}" rx="4" style="fill:${color}"/>`;
}

// A pointer target holding its marks. A readout appears at the top right of the
// chart while the pointer is on the zone.
function hit([x, y, w, h], tip, marks = '', tipY = 11) {
  return `<g class="hit"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="transparent"/>${marks}`
    + txt(RIGHT, tipY, tip, { tone: 'ink', anchor: 'end', cls: 'tip' }) + '</g>';
}

function chart(slug, title, desc, height, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-labelledby="${slug}-title ${slug}-desc" font-family="${FONT}">`
    + `<title id="${slug}-title">${esc(title)}</title><desc id="${slug}-desc">${esc(desc)}</desc>${body}</svg>`;
}

// --------------------------------------------------------- 1. The scoreboard ----

function guidanceReset() {
  const L = 58;
  const x = (v) => L + ((v - 6.7) / 2.2) * 186; // $6.7B to $8.9B
  const base = 122;
  let g = txt(0, 11, '2026 outlook, $ billions') + txt(RIGHT, 11, 'RBLX, next session', { anchor: 'end', cls: 'chart-note' });

  for (const v of [7, 7.5, 8, 8.5]) {
    g += rule(x(v), 24, x(v), base) + txt(x(v), base + 14, v.toFixed(1), { anchor: 'middle' });
  }
  g += rule(L, base, 244, base, AXIS);

  OUTLOOK.forEach(([date, mid, low, high, stock], i) => {
    const y = 36 + 24 * i;
    const stockText = stock === null ? '' : ` · stock ${pct(stock)}`;
    let marks = txt(0, y + 3.5, date, { tone: 'ink' });
    let tip;
    if (mid === null) {
      marks += txt(x(7.5) + 6, y + 3.5, 'No full-year guide');
      tip = `${date}: guide ended${stockText}`;
    } else {
      const range = `<line class="mark" x1="${f(x(low))}" y1="${y}" x2="${f(x(high))}" y2="${y}" stroke-width="5" stroke-linecap="round" vector-effect="non-scaling-stroke" style="stroke:${MUTE}"/>`;
      marks += range + dot(x(mid), y) + txt(x(mid), y - 9, mid.toFixed(2), { tone: 'ink', anchor: 'middle' });
      tip = `${date}: $${mid.toFixed(2)}B${i === 3 ? ' implied' : ''}${stockText}`;
    }
    if (stock !== null) marks += txt(RIGHT, y + 3.5, pct(stock), { tone: 'ink', anchor: 'end' });
    g += hit([0, y - 12, RIGHT, 24], tip, marks);
  });

  g += txt(0, 156, 'Source: Roblox shareholder letters; RBLX daily closes.');
  return chart('guidance', 'Roblox’s 2026 bookings outlook came down at each report',
    'The full-year 2026 bookings outlook was $8.42 billion in February, $7.46 billion in April and $6.93 billion implied by the October guide. '
    + 'Roblox gave no full-year number in July. The stock fell 18.3%, 26.9% and 18.1% in the sessions after the April, July and October reports.',
    162, g);
}

// ------------------------------------------------ 2. Volume, not price ----

function bookingsBridge() {
  const L = 10;
  const w = 16;
  const y = (v) => 30 + (1960 - v) * 0.24; // $1,960M at the top, $1,560M at the bottom
  const centers = [61, 123, 207, 269];
  const money = (n) => `$${n.toLocaleString('en-US')}M`;
  let g = txt(0, 11, 'Bookings, $ millions');

  // The totals are lines, not bars, so a truncated axis cuts nothing off.
  g += rule(L, y(START[1]), RIGHT, y(START[1]), AXIS) + txt(L, y(START[1]) - 5, `${START[0]}: ${money(START[1])}`, { tone: 'ink' });
  g += rule(L, y(END[1]), RIGHT, y(END[1]), AXIS) + txt(RIGHT, y(END[1]) - 5, `${END[0]}: ${money(END[1])}`, { tone: 'ink', anchor: 'end' });

  SPLITS.forEach((steps, s) => {
    let level = START[1];
    steps.forEach(([l1, l2, effect], j) => {
      const i = s * 2 + j;
      const cx = centers[i];
      const from = level;
      level += effect;
      const sign = effect < 0 ? MINUS : '+';
      if (j === 0) g += rule(cx, y(level), centers[i + 1], y(level)); // the level the next step starts from
      g += hit([cx - 30, 26, 60, 78], `${l1} ${l2}: ${sign}$${Math.abs(effect)}M`,
        step(cx, w, y(from), y(level), effect < 0 ? INK : MUTE));
      g += txt(cx, 118, sign + Math.abs(effect), { tone: 'ink', anchor: 'middle' })
        + txt(cx, 132, l1, { anchor: 'middle' })
        + txt(cx, 144, l2, { anchor: 'middle' });
    });
  });

  g += txt(0, 162, 'Source: Roblox investor data sheets. Figures rounded.');
  return chart('bridge', 'Fewer payers or fewer hours cost about $290M each. Higher spend or rate gave back $57M to $74M',
    `Third-quarter bookings fell from $${START[1]} million in 2025 to $${END[1]} million in 2026, a fall of $225 million. `
    + 'Split by payers, fewer payers cost $295 million and higher spend per payer added $74 million. '
    + 'Split by hours, fewer hours cost $282 million and a higher rate per hour added $57 million.', 168, g);
}

// ------------------------------------------------ 3. Hours are the metric ----

function hoursAndRate() {
  const L = 26;
  const gap = 5; // between years
  const slot = (292 - L - 3 * gap) / 15; // columns stop short of the right edge, which leaves room for the last labels
  const xOf = (k) => L + Math.floor(k / 4) * (4 * slot + gap) + ((k % 4) + 0.5) * slot;
  const yHours = (h) => 96 - (h / 42) * 72; // 0 to 42 billion hours
  const yRate = (c) => 124 + (7.6 - c) * (56 / 3.2); // 4.4¢ to 7.6¢
  const outside = QUARTERS.filter((_, k) => !isHoliday(k)).map(([, , c]) => c);
  const last = QUARTERS.length - 1;
  let g = txt(0, 11, 'Hours played, billions');

  for (const t of [0, 10, 20, 30, 40]) {
    g += rule(L, yHours(t), RIGHT, yHours(t)) + txt(L - 5, yHours(t) + 3.5, t, { anchor: 'end' });
  }
  g += rule(L, 96, RIGHT, 96, AXIS);

  g += txt(0, 116, 'Bookings per hour, cents');
  g += `<circle class="chart-note" cx="184" cy="112.5" r="4" style="fill:${MUTE}"/>` + txt(193, 116, 'Holiday quarter', { cls: 'chart-note' });

  // Where every quarter outside the holidays has landed since 2023.
  g += `<rect x="${L}" y="${f(yRate(Math.max(...outside)))}" width="${RIGHT - L}" height="${f(yRate(Math.min(...outside)) - yRate(Math.max(...outside)))}" style="fill:${BAND}"/>`;

  QUARTERS.forEach(([label, hours, rate], k) => {
    const x = xOf(k);
    const y = yRate(rate);
    let marks = column(x - 5.5, 11, yHours(hours), 96) + dot(x, y, isHoliday(k) ? MUTE : INK);
    if (k === 10) { // the record quarter, which also had the lowest rate
      marks += txt(x, yHours(hours) - 5, hours.toFixed(1), { tone: 'ink', anchor: 'middle' })
        + txt(x + 9, y + 3.5, `${rate.toFixed(2)}${CENTS}`, { tone: 'ink' });
    }
    if (k === last) { // where things stand
      marks += txt(x, yHours(hours) - 5, hours.toFixed(1), { tone: 'ink', anchor: 'middle' })
        + txt(x + 9, y + 3.5, `${rate.toFixed(2)}${CENTS}`, { tone: 'ink' });
    }
    g += hit([x - slot / 2, 20, slot, 160], `${label} · ${hours.toFixed(1)}B hours · ${rate.toFixed(2)}${CENTS}`, marks);
  });

  g += rule(L, 180, RIGHT, 180, AXIS);
  for (const t of [5, 6, 7]) g += txt(L - 5, yRate(t) + 3.5, `${t}${CENTS}`, { anchor: 'end' });

  for (const [k, year] of [[1.5, 2023], [5.5, 2024], [9.5, 2025], [12.5, 2026]]) {
    g += txt(xOf(k), 194, year, { anchor: 'middle' });
  }

  g += txt(0, 210, 'Source: Roblox investor data. Rate: bookings ÷ hours.');
  return chart('hours', 'Bookings per hour is steady outside the holiday quarter, so bookings follow hours',
    'Columns: hours played each quarter from the first quarter of 2023 to the third quarter of 2026, peaking at 39.6 billion in the third quarter of 2025. '
    + 'Dots: bookings per hour, between 4.85 and 5.58 cents in every quarter outside the fourth-quarter holidays, which run 6.3 to 7.3 cents.',
    216, g);
}

// --------------------------- 4. The hits were fading before the age checks ----

function hitsBeforeChecks() {
  const L = 132;
  const x = (m) => L + (m / 3.4) * 190; // 0 to 3.4 million players
  const base = 122;
  let g = txt(0, 11, 'Concurrent players per month, 2025');
  g += `<circle class="chart-note" cx="4.5" cy="21.5" r="4" style="fill:${INK}"/>` + txt(13, 25, 'November 2025', { cls: 'chart-note' });
  g += `<circle class="chart-note" cx="104.5" cy="21.5" r="4" style="fill:${MUTE}"/>` + txt(113, 25, 'best month', { cls: 'chart-note' });

  for (const t of [0, 1, 2, 3]) {
    g += rule(x(t), 36, x(t), base) + txt(x(t), base + 14, t ? `${t}M` : '0', { anchor: 'middle' });
  }

  HITS.forEach(([game, bestMonth, best, nov], i) => {
    const y = 56 + 28 * i;
    const fall = Math.round((1 - nov / best) * 100);
    const link = `<line class="mark" x1="${f(x(nov))}" y1="${y}" x2="${f(x(best))}" y2="${y}" stroke-width="2" vector-effect="non-scaling-stroke" style="stroke:${MUTE}"/>`;
    const marks = txt(0, y + 3.5, game, { tone: 'ink' })
      + link + dot(x(best), y, MUTE) + dot(x(nov), y)
      + txt(RIGHT, y + 3.5, `${MINUS}${fall}%`, { tone: 'ink', anchor: 'end' });
    g += hit([0, y - 13, RIGHT, 26], `${game}: ${players(best)} to ${players(nov)}`, marks, 25);
  });
  g += rule(L, base, RIGHT, base, AXIS);

  g += txt(0, 150, 'Source: Rolimon’s monthly averages (third-party tracker).');
  return chart('hits', 'By November 2025 the three 2025 hits were 28% to 90% below their best months',
    'Monthly average concurrent players for three Roblox games, from their best month to November 2025. '
    + 'Grow a Garden fell 90%, Steal a Brainrot 34% and 99 Nights in the Forest 28%. '
    + 'Mandatory chat age checks began in December 2025.', 156, g);
}

// ------------------------------------------ 5. Why I changed my mind ----

function forecast() {
  const L = 136;
  const x = (v) => L + ((v - 6) / 2.4) * 186; // $6B to $8.4B
  const base = 118;
  let g = txt(0, 11, 'Bookings, $ billions');

  g += rule(L, base, RIGHT, base, AXIS);
  g += rule(x(FY26), 24, x(FY26), base, AXIS) + txt(x(FY26), 20, `2026: $${FY26}B`, { anchor: 'middle' });

  MODELS.forEach(([name, how, value], i) => {
    const y = 44 + 32 * i;
    const marks = txt(0, y - 3, name, { tone: 'ink' }) + txt(0, y + 9, how)
      + dot(x(value), y) + txt(x(value) + 9, y + 3.5, value.toFixed(2), { tone: 'ink' });
    g += hit([0, y - 15, RIGHT, 30], `${name}: $${value.toFixed(2)}B`, marks);
  });

  // The distance between the two models.
  const a = x(MODELS[0][2]);
  const b = x(MODELS[2][2]);
  g += rule(a, 130, a, 134, INK) + rule(a, 132, b, 132, INK) + rule(b, 130, b, 134, INK);
  g += txt((a + b) / 2, 146, `$${(MODELS[2][2] - MODELS[0][2]).toFixed(2)}B apart`, { tone: 'ink', anchor: 'middle' });

  g += txt(0, 162, 'Source: author’s models; TIKR consensus, November 2026.');
  return chart('forecast', 'Two forecasts for 2027 bookings, $1.55B apart',
    'The first model, built from payers and spend per payer, gives 2027 bookings of $6.39 billion. The Street consensus is $7.84 billion. '
    + `The final model, built from hours and the rate per hour, gives $7.94 billion. 2026 bookings are $${FY26} billion.`, 168, g);
}

// ---------------------------------------------------------------- run ----

const CHARTS = {
  'guidance-reset': [guidanceReset, [
    ['Report', 'Full-year 2026 bookings outlook', 'RBLX, next session'],
    ['February 5', '$8.42B (22% to 26% growth)', ''],
    ['April 30', '$7.46B (8% to 12% growth)', `${MINUS}18.3%`],
    ['July 30', 'Full-year guide ended', `${MINUS}26.9%`],
    ['October 29', '$6.93B implied by the Q4 guide', `${MINUS}18.1%`],
  ]],
  'bookings-bridge': [bookingsBridge, [
    ['Split of the $225M fall', 'Volume', 'Rate'],
    ['Payers', `${MINUS}$295M (35.8M to 30.3M)`, '+$74M ($17.88 to $18.69 a month)'],
    ['Hours', `${MINUS}$282M (39.6B to 33.8B)`, `+$57M (4.85${CENTS} to 5.02${CENTS})`],
  ]],
  'hours-and-rate': [hoursAndRate, [['Quarter', 'Hours played (billions)', 'Bookings per hour']]
    .concat(QUARTERS.map(([q, h, c]) => [q, h.toFixed(1), `${c.toFixed(2)}${CENTS}`]))],
  'hits-before-age-checks': [hitsBeforeChecks, [['Game', 'Best month', 'November 2025', 'Change']]
    .concat(HITS.map(([game, month, best, nov]) => [game, `${players(best)} (${month})`, players(nov), `${MINUS}${Math.round((1 - nov / best) * 100)}%`]))],
  '2027-forecast': [forecast, [['Forecast for 2027 bookings', 'Built from', 'Value']]
    .concat([['2026 estimate', 'Three quarters of actuals plus the Q4 guidance midpoint', `$${FY26}B`]], MODELS.map(([name, how, v]) => [name, how, `$${v.toFixed(2)}B`]))],
};

function table(rows) {
  return rows.map((r, i) => `| ${r.join(' | ')} |${i ? '' : `\n|${r.map(() => '---').join('|')}|`}`).join('\n');
}

if (process.argv.includes('--tables')) {
  for (const [name, [, rows]] of Object.entries(CHARTS)) console.log(`\n<!-- ${name} -->\n${table(rows)}\n`);
} else {
  await mkdir(OUT_DIR, { recursive: true });
  for (const [name, [draw]] of Object.entries(CHARTS)) await writeFile(join(OUT_DIR, `${name}.svg`), draw(), 'utf8');
  console.log(`Wrote ${Object.keys(CHARTS).length} charts to ${OUT_DIR}`);
}
