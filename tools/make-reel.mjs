// node tools/make-reel.mjs [export folder]   Rosemary only: the Film Atlas's content, from the newest Letterboxd export
// and the film atlas, into data/reel-import.json (never in git). Reads only.
//   profile, diary, ratings, reviews, watchlist, lists  from the export's CSV files
//   picks for each mood: unseen films the atlas ranks highest for it (Letterboxd/atlas/export/atlas.json)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lb = process.env.LETTERBOXD ?? join(root, '../Letterboxd'); // a worktree can point it at the real folder
const dir = process.argv[2] ?? join(lb, readdirSync(lb).filter((d) => /^export-\d{4}-\d\d-\d\d$/.test(d)).sort().pop());

/** RFC 4180 rows (quoted fields may hold commas, quotes and line breaks). */
function csv(text) {
	const rows = [];
	let row = [], f = '', q = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
		if (c === '"') q = true;
		else if (c === ',') { row.push(f); f = ''; }
		else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
		else f += c;
	}
	if (f || row.length) { row.push(f); rows.push(row); }
	return rows;
}
const table = (file) => {
	const [head, ...rows] = csv(readFileSync(join(dir, file), 'utf8')).filter((r) => r.length > 1);
	return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
};
const num = (v) => (v === '' || v === undefined ? undefined : Number(v));
const tags = (t) => (t ? t.split(',').map((x) => x.trim()).filter(Boolean) : undefined);

const profile = table('profile.csv')[0];
const ratings = table('ratings.csv');
const byUri = new Map(ratings.map((r) => [r['Letterboxd URI'], r]));
const watched = table('watched.csv');
for (const w of watched) if (!byUri.has(w['Letterboxd URI'])) byUri.set(w['Letterboxd URI'], w);

const diary = table('diary.csv').map((d) => ({ d: d['Watched Date'] || d.Date, t: d.Name, y: num(d.Year), r: num(d.Rating), re: d.Rewatch === 'Yes' || undefined, tg: tags(d.Tags) }))
	.sort((a, b) => b.d.localeCompare(a.d));
const reviews = table('reviews.csv').map((r) => ({ d: r['Watched Date'] || r.Date, t: r.Name, y: num(r.Year), r: num(r.Rating), text: r.Review }))
	.sort((a, b) => b.d.localeCompare(a.d));
const films = [...byUri.values()].map((r) => ({ t: r.Name, y: num(r.Year), r: num(r.Rating), on: r.Date, u: r['Letterboxd URI'] || undefined })).sort((a, b) => a.t.localeCompare(b.t));
const watchlist = table('watchlist.csv').map((w) => ({ t: w.Name, y: num(w.Year), on: w.Date, u: w['Letterboxd URI'] || undefined })).sort((a, b) => b.on.localeCompare(a.on));

const lists = readdirSync(join(dir, 'lists')).filter((f) => f.endsWith('.csv')).map((f) => {
	const text = readFileSync(join(dir, 'lists', f), 'utf8');
	// One parse of the whole file: a description can hold blank lines inside its quotes, so the films start at the
	// row headed Position, not after the first blank line.
	const all = csv(text).filter((r) => r.length > 1), at = all.findIndex((r) => r[0] === 'Position');
	const m = at < 0 ? all : all.slice(0, at);
	const info = Object.fromEntries(m[0].map((h, i) => [h, m[1]?.[i] ?? '']));
	const items = (at < 0 ? [] : all.slice(at + 1)).map((r) => ({ t: r[1], y: num(r[2]), u: r[3] || undefined }));
	return { id: f.replace(/\.csv$/, ''), name: info.Name, about: info.Description || undefined, on: info.Date, tg: tags(info.Tags), url: info.URL || undefined, films: items };
}).sort((a, b) => a.name.localeCompare(b.name));

// what each pick already is to you: seen, on the watchlist, owned, wanted soon (shown by colour)
const key = (t, y) => `${String(t).toLowerCase()}|${y ?? ''}`;
const inList = (tag) => new Set(lists.filter((l) => l.tg?.includes(tag)).flatMap((l) => l.films.map((f) => key(f.t, f.y))));
const seenSet = new Set(films.map((f) => key(f.t, f.y))), wlSet = new Set(watchlist.map((f) => key(f.t, f.y)));
const ownSet = new Set([...inList('owned'), ...diary.filter((d) => d.tg?.includes('owned')).map((d) => key(d.t, d.y))]);
const hiSet = inList('watchlist:priority:high');

const favourites = (profile['Favorite Films'] || '').split(',').map((u) => byUri.get(u.trim())).filter(Boolean).map((r) => ({ t: r.Name, y: num(r.Year) }));

// picks: the atlas's own mood scores, one base64 letter per mood
let moods = [], picks = {};
const atlasFile = join(lb, 'atlas/export/atlas.json');
if (existsSync(atlasFile)) {
	const atlas = JSON.parse(readFileSync(atlasFile, 'utf8'));
	const col = Object.fromEntries(atlas.cols.map((c, i) => [c, i]));
	const seen = new Set(atlas.W.map((w) => w[3]));
	const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
	moods = atlas.moods.map((m) => ({ id: m.id, name: m.name, group: m.grp, blurb: m.blurb }));
	const unseen = atlas.F.filter((f) => !seen.has(f[col.lb]) && f[col.rt] >= 40 && f[col.type] === 0);
	atlas.moods.forEach((m, i) => {
		picks[m.id] = unseen.map((f) => ({ f, s: B64.indexOf(f[col.moods][i] ?? 'A') / 63 }))
			.filter((x) => x.s > 0 && (!m.rt_max || x.f[col.rt] <= m.rt_max))
			.map((x) => ({ ...x, k: 0.55 * x.s + 0.3 * x.f[col.taste] + 0.15 * x.f[col.qual] })).sort((a, b) => b.k - a.k).slice(0, 80)
			.map(({ f, s }) => { const k = key(f[col.t], f[col.y]); return { t: f[col.t], y: f[col.y], lb: f[col.lb] || undefined, rt: f[col.rt], dir: f[col.dir] || undefined, c: f[col.c] || undefined, wl: f[col.wl] || wlSet.has(k) ? 1 : undefined, seen: seenSet.has(k) ? 1 : undefined, own: ownSet.has(k) ? 1 : undefined, hi: hiSet.has(k) ? 1 : undefined, s: Math.round(s * 100) }; });
	});
}

// the user's custom posters, made 8-bit by tools/make-posters.py (keys 'Title|Year')
const postersFile = join(root, 'data/reel-posters.json');
const posters = existsSync(postersFile) ? JSON.parse(readFileSync(postersFile, 'utf8')) : {};
const all = { profile: { joined: profile['Date Joined'], user: profile.Username, favourites }, diary, reviews, films, watchlist, lists, moods, picks, posters };
const at = Date.now();
writeFileSync(join(root, 'data/reel-import.json'), JSON.stringify({ reel: Object.fromEntries(Object.entries(all).map(([k, v]) => [k, { at, value: v }])) }));
console.log(`owned ${ownSet.size}, high priority ${hiSet.size}`);
console.log(`data/reel-import.json from ${dir.split(/[\\/]/).pop()}: ${diary.length} diary, ${films.length} films, ${reviews.length} reviews, ${watchlist.length} watchlist, ${lists.length} lists, ${moods.length} moods`);
