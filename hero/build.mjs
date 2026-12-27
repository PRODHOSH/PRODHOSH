// Draws the panel at the top of the README: my avatar in characters, next to live numbers from GitHub.
// Plain Node 20 or newer, no packages.   GITHUB_TOKEN=... node hero/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LOGIN = 'PRODHOSH';
const here = path.dirname(fileURLToPath(import.meta.url));
const read = f => fs.readFileSync(path.join(here, f));
const font = f => read(f).toString('base64');
const art = JSON.parse(read('person.json'));

const THEME = {
  dark: { bg: '#151b23', edge: '#2a313c', ink: '#dbe5f1', dots: '#3d4754', key: '#ff7a66', num: '#8fd3c8', r: '#ff6b57', i: '#8fa3c0', h: '#7587a5', p: '#8fd3c8', n: '#e0a08f', l: '#e6edf5' },
  light: { bg: '#f6f8fa', edge: '#d1d9e0', ink: '#1f2a3a', dots: '#b9c2cc', key: '#c23320', num: '#14695f', r: '#cf3a26', i: '#4a5f82', h: '#1f2328', p: '#1c7a70', n: '#b3705f', l: '#1f2a3a' },
};

// ---------- numbers ----------
async function numbers() {
  const query = `query($login:String!,$q:String!){
    user(login:$login){ createdAt followers{totalCount} contributionsCollection{contributionCalendar{totalContributions}}
      all:repositories(ownerAffiliations:OWNER,privacy:PUBLIC){totalCount}
      repositories(first:100,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false){nodes{stargazerCount}} }
    search(query:$q,type:ISSUE){issueCount} }`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, 'content-type': 'application/json', 'user-agent': 'profile-readme' },
    body: JSON.stringify({ query, variables: { login: LOGIN, q: `author:${LOGIN} is:pr is:merged is:public` } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
  const u = json.data.user;
  return {
    repos: u.all.totalCount,
    stars: u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0),
    prs: json.data.search.issueCount,
    followers: u.followers.totalCount,
    year: u.contributionsCollection.contributionCalendar.totalContributions,
  };
}
const n = await numbers();
const f = x => x.toLocaleString('en-US');

// ---------- words ----------
const ROWS = [
  ['#', 'Prodhosh V S'],
  ['Role', 'CTO at Annexra'],
  ['Building', 'Quarry UI'],
  ['Study', 'CS at VIT Chennai'],
  ['Also', 'Data Science at IIT Madras'],
  ['Into', 'Agentic AI, fintech'],
  ['Open to', 'SDE roles, freelance'],
  ['#', 'What I build'],
  ['Web', 'React, Next.js, TypeScript'],
  ['3D', 'Three.js, GSAP, WebGL'],
  ['Apps', 'Swift, Java, C#'],
  ['Backend', 'Node.js, Python, Postgres'],
  ['Tools', 'npm CLIs, Chrome extensions'],
  ['#', 'On GitHub'],
  ['Contributions, 12 months', f(n.year), 1],
  ['Pull requests merged', f(n.prs), 1],
  ['Repos', f(n.repos), 1, 'Stars', f(n.stars)],
];

// ---------- drawing ----------
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const CW = 4, CH = 6.9, FS = CW / .6;
const T = (x, y, cls, s, extra = '') => `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" class="${cls}"${extra}>${esc(s)}</text>`;

// Each row is drawn one colour at a time. Rows down to the neck sit in their own group so the head can nod.
const NECK = 23;
function person(mode) {
  const { chars, cols } = art[mode];
  const line = r => {
    let o = '';
    for (const k of new Set(cols[r].replace(/ /g, ''))) {
      const s = [...chars[r]].map((ch, i) => (cols[r][i] === k ? ch : ' ')).join('').trimEnd(), at = s.search(/\S/);
      o += T(at * CW, r * CH + 6, k, s.slice(at));
    }
    return `<g class="row" style="animation-delay:${(r * .022).toFixed(2)}s">${o}</g>`;
  };
  const rows = (a, b) => Array.from({ length: b - a }, (_, i) => line(a + i)).join('');
  return `<g class="nod">${rows(0, NECK)}</g>${rows(NECK, art.ROWS)}`;
}

function svg(mode, phone, still) {
  const c = THEME[mode], W = phone ? 380 : 846, fs1 = phone ? 12 : 12.6, cw = fs1 * .6, lh = phone ? 22 : 22.6;
  const k = phone ? .8 : 1.02, artH = art.ROWS * CH * k, ax = phone ? (W - art.COLS * CW * k) / 2 : 14;
  const x0 = phone ? 18 : 466, x1 = W - (phone ? 18 : 26); let y = phone ? Math.round(24 + artH + 34) : 40; const y0 = y;
  let rows = '', d = 0;
  for (const [key, val, num, k2, v2] of ROWS) {
    const cols = Math.floor((x1 - x0) / cw); let g = '';
    if (key === '#') {
      if (y !== y0) y += lh * .55;
      const w = val.length * cw + 10;
      g = T(x0, y, 'head', val) + `<path class="rule" d="M${(x0 + w).toFixed(1)} ${(y - 4).toFixed(1)}H${x1}"/>`;
    } else {
      const pair = (a, b, xa, xb) => { const N = Math.floor((xb - xa) / cw) - a.length - b.length - 2; return T(xa, y, 'key', a) + T(xb - (b.length + 1) * cw - N * cw, y, 'dots', '.'.repeat(Math.max(0, N))) + T(xb - b.length * cw, y, num ? 'num' : 'val', b); };
      const mid = x0 + Math.floor(cols / 2) * cw;
      g = k2 ? pair(key, val, x0, mid - cw) + pair(k2, v2, mid + cw, x1) : pair(key, val, x0, x1);
    }
    rows += `<g class="in" style="animation-delay:${(.25 + d++ * .06).toFixed(2)}s">${g}</g>`; y += lh;
  }
  const H = Math.round(y - lh + (phone ? 24 : 28));
  const anim = still ? '' : `
.in{animation:in .5s cubic-bezier(.2,.7,.2,1) backwards}@keyframes in{from{opacity:0;transform:translateY(6px)}}
.row{animation:row .12s linear backwards}@keyframes row{from{opacity:0}}
.nod{animation:nod 1.1s steps(1) infinite}@keyframes nod{50%{transform:translateY(1.6px)}}`;
  const css = `@font-face{font-family:A;src:url(data:font/woff2;base64,${font('mono.woff2')})}@font-face{font-family:B;src:url(data:font/woff2;base64,${font('mono500.woff2')})}
text{white-space:pre;font:${fs1}px B,ui-monospace,Menlo,Consolas,monospace}
.art text{font:${FS.toFixed(3)}px A,ui-monospace,Menlo,Consolas,monospace}text,.art text{font-variant-ligatures:none;font-feature-settings:"calt" 0,"liga" 0}
.r{fill:${c.r}}.i{fill:${c.i}}.h{fill:${c.h}}.p{fill:${c.p}}.n{fill:${c.n}}.l{fill:${c.l}}
.head{fill:${c.ink};font-family:A,ui-monospace,Menlo,Consolas,monospace}.rule{stroke:${c.dots}}.key{fill:${c.key}}.dots{fill:${c.dots}}.val{fill:${c.ink}}.num{fill:${c.num}}${anim}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><style>${css}</style><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="12" fill="${c.bg}" stroke="${c.edge}"/><g class="art" transform="translate(${ax.toFixed(1)} ${(phone ? 24 : H - artH - 1).toFixed(1)}) scale(${k})">${person(mode)}</g>${rows}</svg>`;
}
const out = path.join(here, '../assets/hero');
fs.mkdirSync(out, { recursive: true });
for (const mode of ['dark', 'light']) for (const phone of [0, 1]) for (const still of [0, 1])
  fs.writeFileSync(path.join(out, `${phone ? 'phone' : 'wide'}-${mode}${still ? '-still' : ''}.svg`), svg(mode, phone, still));
console.log(n);
