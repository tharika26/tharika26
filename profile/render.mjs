import fs from 'node:fs';
import sharp from 'sharp';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';

const here = p => new URL(p, import.meta.url);
const cfg = JSON.parse(fs.readFileSync(here('./config.json')));
const sample = !fs.existsSync(here('./data/github.json'));
const data = sample ? {
  commits: 120, prs: 8, issues: 4, stars: 3, repos: 6, total: 200,
  days: Array.from({ length: 365 }, (_, i) => ({ date: new Date(Date.now() - (364 - i) * 864e5).toISOString().slice(0, 10), n: (i * 7 % 11 > 6 || (i > 200 && i < 214)) ? i % 5 + 1 : 0 })),
  languages: { Python: 50, JavaScript: 30, HTML: 12, CSS: 8 }, top: []
} : JSON.parse(fs.readFileSync(here('./data/github.json')));

const themes = {
  light: { bg: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', sub: '#7A5E5A', sq: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'] },
  dark: { bg: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', sub: '#A98F8B', sq: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'] }
};
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
if (cfg.accent && cfg.accent.toUpperCase() !== '#E1141A') {
  const a = cfg.accent;
  themes.light.sq = [mix(a, '#ffffff', .9), mix(a, '#ffffff', .7), mix(a, '#ffffff', .4), a, mix(a, '#000000', .35)];
  themes.dark.sq = [mix(a, '#000000', .85), mix(a, '#000000', .6), mix(a, '#000000', .35), a, mix(a, '#ffffff', .3)];
}

const font = fs.readFileSync(here('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const T = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const R = (x, y, s, fill, delay, cls = 'p') => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * .18}" fill="${fill}"${delay == null ? '' : ` class="${cls}" style="animation-delay:${delay.toFixed(2)}s"`}/>`;
const G = (delay, inner, cls = 'p') => `<g class="${cls}" style="animation-delay:${delay.toFixed(2)}s">${inner}</g>`;

async function card(t, w, h, body, label = false) {
  if (label) body += T(w - 20, h - 14, 'Sample data', 14, t.sub, 'text-anchor="end"');
  const chars = [...body.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')).join('') || ' ';
  const f = (await subsetFont(font, chars, { targetFormat: 'woff2' })).toString('base64');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>
@font-face{font-family:J;src:url(data:font/woff2;base64,${f}) format("woff2")}
text{font-family:J,monospace}
.p,.d{transform-box:fill-box;transform-origin:center;animation:p 12s ease-out infinite both}
.d{animation-name:d}
@keyframes p{0%{opacity:0;transform:scale(.2)}5%,90%{opacity:1;transform:scale(1)}95%,100%{opacity:0;transform:scale(.2)}}
@keyframes d{0%{opacity:0;transform:translateY(-40px)}6%,90%{opacity:1;transform:translateY(0)}95%,100%{opacity:0}}
@keyframes n{0%,8%{opacity:1}22%,95%{opacity:0}100%{opacity:1}}
@keyframes w{0%,35%{opacity:0;transform:translateX(0)}36%{opacity:.3}55%{opacity:.3;transform:translateX(${47 * 16}px)}56%,100%{opacity:0}}
.n{animation:n 12s infinite}.w{animation:w 12s linear infinite}
@media (prefers-reduced-motion:reduce){.p,.d,.n,.w{animation:none}}
</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.bg}" stroke="${t.border}" stroke-width="2"/>${body}</svg>`;
}

const GL = Object.fromEntries('A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101711110F H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11111915131111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W1111111515150A X11110A040A1111 Y1111110A040404 Z1F01020408101F'.split(' ').map(s => [s[0], s.slice(1).match(/../g).map(h => parseInt(h, 16))]));

let face = null;
const photo = here('/profile/Avatar.png');
if (fs.existsSync(photo)) face = await sharp(fs.readFileSync(photo)).rotate().resize(40, 40, { fit: 'cover', position: 'attention' }).flatten({ background: '#fff' }).greyscale().raw().toBuffer({ resolveWithObject: true });

function header(t, dark) {
  let b = '';
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
    let lv;
    if (face) { const v = face.data[(y * 40 + x) * face.info.channels]; lv = v > 225 ? 0 : dark ? Math.ceil(v / 225 * 4) : Math.ceil((226 - v) / 226 * 4); }
    else { const head = Math.hypot(x - 20, y - 15) < 8, body = Math.hypot((x - 20) / 1.4, y - 40) < 12; lv = head || body ? 3 : 0; }
    b += R(30 + x * 9, 30 + y * 9, 8, t.sq[Math.max(0, Math.min(4, lv))], (x + y) * .025);
  }
  const name = [...cfg.name.toUpperCase()].filter(c => GL[c]).slice(0, 8);
  const cols = name.length * 6 - 1, c = Math.min(16, Math.floor(780 / cols));
  for (let x = 0; x < cols; x++) for (let y = 0; y < 7; y++) {
    const g = GL[name[Math.floor(x / 6)]], on = x % 6 < 5 && (g[y] >> (4 - x % 6)) & 1;
    b += R(450 + x * c, 110 + y * c, c - 3, t.sq[0], null);
    b += `<g opacity="0" class="n">${R(450 + x * c, 110 + y * c, c - 3, t.sq[(x * 5 + y * 3) % 7 % 3 + 1], null)}</g>`;
    if (on) b += R(450 + x * c, 110 + y * c, c - 3, t.sq[3], 1 + x * .05);
  }
  b += `<rect x="450" y="106" width="24" height="${7 * c + 4}" fill="#fff" opacity="0" class="w"/>`;
  return b + T(450, 280, clip(cfg.role, 55), 24, t.text) + T(450, 318, cfg.location, 20, t.sub);
}

const hash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(16).padStart(8, '0').slice(0, 7);
const about = t => T(40, 50, '$ git log --graph', 22, t.sub) + cfg.about.map((a, i) => {
  const y = 100 + i * 52;
  return (i ? G(i * .6, `<rect x="47" y="${y - 52}" width="4" height="40" fill="${t.sq[2]}"/>`) : '') + G(.3 + i * .6, R(40, y - 16, 18, t.sq[3]) + T(80, y, hash(a.msg), 20, t.sq[3]) + T(190, y, clip((i ? '' : '(HEAD -> main) ') + a.msg, 68), 20, t.text) + T(1240, y, a.date, 18, t.sub, 'text-anchor="end"'));
}).join('');

const iconOf = name => Object.values(icons).find(i => i.title?.toLowerCase() === (name.toLowerCase() === 'html' ? 'html5' : name.toLowerCase()));
const logo = (name, x, y, s, fill) => { const i = iconOf(name); return i ? `<path transform="translate(${x} ${y}) scale(${s / 24})" d="${i.path}" fill="${fill}"/>` : R(x, y, s, fill); };
const stack = cfg.stack.length ? cfg.stack.slice(0, 16) : Object.keys(data.languages).slice(0, 8);
const stackCard = t => stack.map((n, i) => {
  const x = 40 + (i % 8) * 151, y = 30 + Math.floor(i / 8) * 130;
  return G(i * .12, `<rect x="${x}" y="${y}" width="140" height="115" rx="12" fill="${t.sq[0]}"/>` + logo(n, x + 46, y + 18, 48, t.sq[3]) + T(x + 70, y + 98, clip(n, 14), 15, t.text, 'text-anchor="middle"'));
}).join('');

const stats = t => T(30, 44, 'Stats', 22, t.text) + [['Commits', data.commits], ['PRs', data.prs], ['Issues', data.issues], ['Stars', data.stars], ['Repos', data.repos]].map(([k, v], i) => {
  const x = 45 + i * 116, n = v ? Math.min(10, Math.max(1, Math.round(Math.log10(v + 1) * 3))) : 0;
  let b = '';
  for (let j = 0; j < n; j++) b += R(x + 20, 290 - j * 21, 19, t.sq[1 + Math.min(3, Math.floor(j / 2))], i * .15 + j * .1, 'd') ;
  return b + T(x + 30, 298 - n * 21, v, 20, t.text, 'text-anchor="middle"') + T(x + 30, 338, k, 16, t.sub, 'text-anchor="middle"');
}).join('');

function languages(t) {
  const all = Object.entries(data.languages).sort((a, b) => b[1] - a[1]), sum = all.reduce((a, e) => a + e[1], 0);
  if (!sum) return T(30, 44, 'Languages', 22, t.text) + T(30, 100, 'No public code yet', 18, t.sub);
  const top = all.slice(0, 4); if (all.length > 4) top.push(['Other', all.slice(4).reduce((a, e) => a + e[1], 0)]);
  const raw = top.map(e => e[1] / sum * 100), pc = raw.map(Math.floor);
  raw.map((v, i) => [v - pc[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - pc.reduce((a, b) => a + b, 0)).forEach(([, i]) => pc[i]++);
  const cols = [t.sq[3], t.sq[4], t.sq[2], t.sq[1], t.sq[0]];
  return T(30, 44, 'Languages', 22, t.text) + pc.flatMap((n, i) => Array(n).fill(i)).map((i, k) => R(30 + (k % 10) * 29, 62 + Math.floor(k / 10) * 29, 25, cols[i], k * .03)).join('')
    + top.map(([n], i) => R(350, 80 + i * 40, 18, cols[i]) + T(378, 95 + i * 40, `${clip(n, 14)} ${pc[i]}%`, 17, t.text)).join('');
}

function streak(t) {
  const d = data.days; let run = 0, best = 0, end = 0;
  d.forEach((x, i) => { run = x.n ? run + 1 : 0; if (run > best) { best = run; end = i; } });
  let cur = 0, i = d.length - 1; if (!d[i].n) i--; const last = i; while (i >= 0 && d[i].n) { cur++; i--; }
  const off = new Date(d[0].date).getUTCDay(), max = Math.max(1, ...d.map(x => x.n));
  let b = T(30, 44, 'Contribution streak', 22, t.text);
  d.forEach((x, k) => {
    const p = k + off, px = 30 + Math.floor(p / 7) * 17, py = 70 + (p % 7) * 17, on = best && k > end - best && k <= end;
    b += R(px, py, 14, t.sq[x.n ? Math.ceil(x.n / max * 4) : 0], Math.floor(p / 7) * .03);
    if (on) b += R(px, py, 14, t.sq[4], 2.5 + (k - end + best) * .15);
  });
  const range = (a, z) => `${d[a].date} to ${d[z].date}`;
  [[data.total, 'contributions', 'past year'], [cur, 'day current streak', cur ? range(last - cur + 1, last) : 'none yet'], [best, 'day longest streak', best ? range(end - best + 1, end) : 'none yet']]
    .forEach(([v, k, s], j) => { b += T(970, 72 + j * 72, v, 30, t.sq[3]) + T(1050, 68 + j * 72, k, 16, t.text) + T(970, 96 + j * 72, s, 13, t.sub); });
  return b;
}

const own = cfg.projects.length ? cfg.projects : data.top;
const projects = own.length ? own.slice(0, 4) : [1, 2, 3, 4].map(i => ({ name: `project-${i}`, link: `https://github.com/${cfg.username}`, text: 'Your project appears here', language: 'Python', tags: ['sample'] }));
const project = (t, p) => R(30, 30, 22, t.sq[3], 0) + T(64, 49, clip(p.name, 38), 22, t.text) + G(.3, T(30, 96, clip(p.text || '', 56), 16, t.sub)) + G(.6, R(30, 140, 14, t.sq[2]) + T(52, 153, [p.language, ...(p.tags || []).map(x => '#' + x)].filter(Boolean).join('  ').slice(0, 58), 15, t.text));
const heading = t => [0, 1, 2].map(i => R(30 + i * 30, 28, 24, t.sq[i + 1], i * .2)).join('') + T(130, 49, 'Projects', 26, t.text);
const link = (t, k) => G(.2, logo(k === 'email' ? 'Gmail' : k, 40, 30, 36, t.sq[3])) + T(96, 56, k === 'github' ? 'GitHub' : k === 'linkedin' ? 'LinkedIn' : k[0].toUpperCase() + k.slice(1), 22, t.text);
const footer = t => T(40, 46, '$ git push origin main', 22, t.text) + Array.from({ length: 40 }, (_, i) => R(40 + i * 30, 66, 24, t.sq[3], .5 + i * .08)).join('') + G(4, T(40, 130, 'Everything up-to-date', 20, t.sub));

fs.rmSync(here('./cards/'), { recursive: true, force: true });
fs.mkdirSync(here('./cards/'), { recursive: true });
const links = Object.entries(cfg.links).filter(([, v]) => v);
for (const [mode, t] of Object.entries(themes)) {
  const out = async (n, w, h, body, label) => fs.writeFileSync(here(`./cards/${n}-${mode}.svg`), await card(t, w, h, body, label));
  await out('header', 1280, 420, header(t, mode === 'dark'));
  await out('about', 1280, 300, about(t));
  await out('stack', 1280, 45 + Math.max(1, Math.ceil(stack.length / 8)) * 130, stackCard(t), sample && !cfg.stack.length);
  await out('stats', 630, 370, stats(t), sample);
  await out('languages', 630, 370, languages(t), sample);
  await out('streak', 1280, 290, streak(t), sample);
  await out('projects', 1280, 80, heading(t));
  for (const [i, p] of projects.entries()) await out(`project${i + 1}`, 630, 180, project(t, p), sample && !cfg.projects.length);
  for (const [k] of links) await out(`link-${k}`, 300, 96, link(t, k));
  await out('footer', 1280, 160, footer(t));
}

const pic = (n, w, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${n}-dark.svg"><img src="profile/cards/${n}-light.svg" width="${w}" alt="${esc(alt)}"></picture>`;
const a = (href, x) => `<a href="${esc(href)}">${x}</a>`;
const md = [
  pic('header', '100%', `${cfg.name}, ${cfg.role}, ${cfg.location}`),
  pic('about', '100%', 'About: ' + cfg.about.map(x => x.msg).join('; ')),
  pic('stack', '100%', 'Stack: ' + stack.join(', ')),
  pic('stats', '49%', 'GitHub stats') + '\n' + pic('languages', '49%', 'Languages used'),
  pic('streak', '100%', 'Contribution streak'),
  pic('projects', '100%', 'Projects'),
  projects.map((p, i) => a(p.link, pic(`project${i + 1}`, '49%', p.name))).join('\n'),
  links.map(([k, v]) => a(k === 'email' ? `mailto:${v}` : v, pic(`link-${k}`, '23%', k))).join('\n'),
  pic('footer', '100%', 'Everything up-to-date')
];
fs.writeFileSync(here('../README.md'), md.map(x => `<p align="center">\n${x}\n</p>`).join('\n') + '\n');
fs.writeFileSync(here('../preview.html'), ['light', 'dark'].map(m => `<div style="background:${m === 'dark' ? '#0d1117' : '#fff'};padding:16px"><div style="max-width:850px;margin:auto">${md.join('<br>').replace(/<source[^>]*>/g, '').replaceAll('-light.svg', `-${m}.svg`)}</div></div>`).join(''));
