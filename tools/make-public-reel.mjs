// node tools/make-public-reel.mjs   Rosemary only: the public Film Atlas, one page with its content inside, into
// dist/reel-public/index.html (never in git). Run tools/make-reel.mjs first. What goes in: the profile, films, diary,
// reviews, watchlist and lists from data/reel-import.json, less what data/public-reel.json holds back
// ({ "hideLists": [list ids], "hideTags": [tags whose lists stay private], "noReviews": true }); no posters (the
// backdrops are film stills); and for Pick, films the owner has seen, ranked for each mood by the atlas's score for
// that mood and the owner's own rating.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const own = join(root, 'node_modules/esbuild/lib/main.js');
const esbuild = (await import(pathToFileURL(existsSync(own) ? own : join(root, '../Game Dev/Grimoire/node_modules/esbuild/lib/main.js')).href)).default;
const lb = process.env.LETTERBOXD ?? join(root, '../Letterboxd');

const reel = JSON.parse(readFileSync(join(root, 'data/reel-import.json'), 'utf8')).reel;
const hold = existsSync(join(root, 'data/public-reel.json')) ? JSON.parse(readFileSync(join(root, 'data/public-reel.json'), 'utf8')) : {};
const value = (k) => reel[k]?.value;
const at = Date.now();
const out = {};
for (const k of ['profile', 'films', 'diary', 'watchlist', 'moods']) out[k] = value(k);
if (!hold.noReviews) out.reviews = value('reviews');
out.lists = (value('lists') ?? []).filter((l) => !(hold.hideLists ?? []).includes(l.id) && !(l.tg ?? []).some((t) => (hold.hideTags ?? []).includes(t)));

// the recommendations: the films the owner has seen, each mood's from the atlas's fit of every watched film to it
// (atlas.db), ranked by that fit and the owner's own rating. Only titles, years, runtimes, slugs and the owner's
// ratings go out: the fits come from IMDb and MovieLens data, which are for personal use (see the atlas's README)
const { DatabaseSync } = await import('node:sqlite');
const db = new DatabaseSync(join(lb, 'atlas/atlas.db'), { readOnly: true });
const hidden = new Set(hold.hideMoods ?? []);
out.moods = (out.moods ?? []).filter((m) => !hidden.has(m.id));
const recs = {};
for (const m of db.prepare('SELECT id, rt_min, rt_max FROM mood').all()) {
	if (!out.moods.some((x) => x.id === m.id)) continue;
	const rows = db.prepare(`SELECT f.title t, f.year y, f.rt rt, f.lb lb, f.my_rating r, s.pct pct FROM score s JOIN film f ON f.id = s.film
		WHERE f.watched = 1 AND s.mood = ? AND f.type IN ('movie', 'tvMovie', 'video') AND s.pct > 0.6 AND (f.my_rating IS NULL OR f.my_rating >= 3)`).all(m.id);
	recs[m.id] = rows.filter((x) => x.rt && (!m.rt_max || x.rt <= m.rt_max) && (!m.rt_min || x.rt >= m.rt_min))
		.map((x) => ({ ...x, k: 0.6 * x.pct + 0.4 * (x.r ? x.r / 5 : 0.6) })).sort((a, b) => b.k - a.k).slice(0, 60)
		.map((x, i) => ({ t: x.t, y: x.y, r: x.r || undefined, lb: x.lb || undefined, rt: x.rt, s: 100 - i })); // (s: its place, not its fit)
}
out.recs = recs;
const records = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { at, value: v }]));

const built = await esbuild.build({ entryPoints: ['src/public-reel.ts'], bundle: true, format: 'iife', target: 'es2022', minify: true, write: false, charset: 'utf8', absWorkingDir: root, loader: { '.woff2': 'empty' }, define: { REEL: JSON.stringify(records) } });
const js = built.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const dir = join(root, 'dist/reel-public');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Film Atlas</title></head>
<body style="margin:0;background:#0d0c0b"><script>${js}</script></body></html>
`);
const n = Object.values(recs).reduce((a, l) => a + l.length, 0);
console.log(`built dist/reel-public/index.html (${(js.length / 1024).toFixed(0)} KB): ${out.films.length} films, ${out.lists.length} lists, ${out.moods.length} moods, ${n} picks`);
