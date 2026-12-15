// node tools/make-site-atlas.mjs   Rosemary only: the public Film Atlas on the hobby site (films/ there).
// Run tools/make-reel.mjs first. Writes, into the site's films/ folder:
//   atlas.json        favourites, films, lists (shelved), film tags, challenges and events (from diary tags),
//                     the diary and reviews: what Letterboxd already shows, less what data/public-atlas.json holds back
//   banners/*.png     the four banners: Worm's Head, the reeds at night, Kuroneko's bamboo, Faust's theatre
// The Ask tree reads films/picks-by-mood.json, which the atlas's tools/site.py writes (my 3.5★+ films and their feel).
// Nothing from IMDb or MovieLens beyond what picks-by-mood.json already carries.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, crc32 } from 'node:zlib';
import { THEMES, Buf, develop } from '../src/books/reel/themes.ts';
import { bannerPixels } from '../src/books/banner.ts';
import { reel as reelBook } from '../src/books/reel/page.ts';
import { expand } from '../src/core/pterm.ts';
import { PICTURE, CUBE } from '../src/core/tiles.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = process.env.SITE ?? join(root, '../Hobby-Portfolio/bucatini-mickey.github.io');
const out = join(site, 'films');
const reel = JSON.parse(readFileSync(join(root, 'data/reel-import.json'), 'utf8')).reel;
const val = (k) => reel[k]?.value ?? [];

// what stays private: tags by prefix or whole, lists by tag or id (data/public-atlas.json overrides these)
const holdFile = join(root, 'data/public-atlas.json');
const hold = {
	tagPrefixes: ['with', 'state', 'venue', 'platform', 'screen', 'recom', 'proj', 'tv'],
	tags: ['random pick', 'need to rewatch', 'profile'],
	tagPatterns: ['^4insta'],
	listTags: ['recom:friends', 'state', 'recom:for-me'],
	lists: [],
	reviews: true,
	...(existsSync(holdFile) ? JSON.parse(readFileSync(holdFile, 'utf8')) : {})
};
const tagOk = (t) => !hold.tags.includes(t) && !hold.tagPrefixes.includes(t.split(':')[0]) && !hold.tagPatterns.some((p) => new RegExp(p).test(t));
const listOk = (l) => !hold.lists.includes(l.id) && !(l.tg ?? []).some((g) => hold.listTags.some((h) => g === h || g.startsWith(h + ':')));

// ---------------------------------------------------------------- films: one table, everything points into it
const key = (t, y) => `${t}|${y ?? ''}`;
const F = [], at = new Map();
function film(t, y, u) {
	const k = key(t, y);
	if (!at.has(k)) { at.set(k, F.length); F.push({ t, y: y || undefined, u: u || undefined }); }
	const f = F[at.get(k)];
	if (u && !f.u) f.u = u;
	return at.get(k);
}
for (const w of val('films')) { const f = F[film(w.t, w.y, w.u)]; f.seen = 1; if (w.r) f.r = w.r; }
const ask = JSON.parse(readFileSync(join(out, 'picks-by-mood.json'), 'utf8'));
const col = Object.fromEntries(ask.cols.map((c, i) => [c, i]));
for (const a of ask.F) {
	const f = F[film(a[col.t], a[col.y])];
	Object.assign(f, { rt: a[col.rt] || undefined, dir: a[col.dir] || undefined, c: a[col.c] || undefined, lb: a[col.lb] || undefined, liked: a[col.liked] || undefined });
}

// diary: each watch with its public tags; a film's tags are every tag its watches carried
const diary = val('diary').map((d) => {
	const i = film(d.t, d.y), tg = (d.tg ?? []).filter(tagOk);
	F[i].tg = [...new Set([...(F[i].tg ?? []), ...tg])].sort();
	return { d: d.d, f: i, r: d.r || undefined, re: d.re || undefined };
});
if (hold.reviews) for (const r of val('reviews')) if (r.text?.trim()) (F[film(r.t, r.y)].rv ??= []).push({ d: r.d, x: r.text });

// ---------------------------------------------------------------- lists, shelved as the book shelves them
const lists = val('lists').filter(listOk).map((l) => ({ id: l.id, n: l.name.trim(), a: l.about || undefined, on: l.on, u: l.url, tg: l.tg?.length ? l.tg : undefined, f: (l.films ?? []).map((x) => film(x.t, x.y, x.u)) }));
const has = (l, tag, exact = false) => (l.tg ?? []).some((g) => g === tag || (!exact && g.startsWith(tag + ':')));
const tagged = (tag, exact) => (l) => has(l, tag, exact);
const DECADE = /^(\d{4})s top 4$/i, SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const SHELVES = [
	{ t: 'Favourites', kids: [
		{ t: 'Top 4s by decade', q: (l) => DECADE.test(l.n), sort: (a, b) => a.n.localeCompare(b.n) },
		{ t: 'Other top 4s', q: tagged('top4') },
		{ t: 'Decade favourites', q: tagged('era') },
		{ t: 'Personal picks', q: tagged('picks', true) },
		{ t: 'Genre favourites', q: tagged('picks:genre') },
		{ t: 'Nation or culture', q: tagged('picks:culture') }] },
	{ t: 'Browse', kids: [
		{ t: 'Featured', q: tagged('featured') },
		{ t: 'Moods', q: tagged('browse:moods') },
		{ t: 'Story archetypes', q: tagged('browse:archetype') },
		{ t: 'Seasons', q: tagged('browse:seasons'), sort: (a, b) => SEASONS.findIndex((x) => a.n.toLowerCase().includes(x)) - SEASONS.findIndex((x) => b.n.toLowerCase().includes(x)) }] },
	{ t: 'Rankings', kids: [
		{ t: 'Directors', q: (l) => has(l, 'rank:director') || (/^ranking/i.test(l.id) && !has(l, 'rank:series') && !has(l, 'rank:label') && !has(l, 'rank:genre')) },
		{ t: 'Series', q: tagged('rank:series') },
		{ t: 'Labels', q: tagged('rank:label') },
		{ t: 'Other rankings', q: tagged('rank') }] },
	{ t: 'Collection', kids: [
		{ t: 'Physical collection', q: (l) => l.id === 'my-physical-collection' },
		{ t: 'Blu-ray wishlists', q: tagged('wishlist') }] },
	{ t: 'Watchlists', q: tagged('watchlist') }
];
const used = new Set();
function shelve(node) {
	if (node.kids) {
		const kids = node.kids.map(shelve).filter((k) => k.l?.length || k.k?.length);
		return { t: node.t, k: kids };
	}
	const got = lists.map((l, i) => [l, i]).filter(([l, i]) => !used.has(i) && node.q(l));
	if (node.sort) got.sort(([a], [b]) => node.sort(a, b));
	got.forEach(([, i]) => used.add(i));
	return { t: node.t, l: got.map(([, i]) => i) };
}
const shelves = SHELVES.map(shelve).filter((s) => s.l?.length || s.k?.length);
const rest = lists.map((_, i) => i).filter((i) => !used.has(i));
if (rest.length) shelves.push({ t: 'Other lists', l: rest.sort((a, b) => lists[a].n.localeCompare(lists[b].n)) });

// ---------------------------------------------------------------- challenges and events: from the diary's tags
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function eventName(tag) {
	const p = tag.split(':');
	if (p[0] === 'event') {
		const [, y, m, kind, name] = p, month = MONTHS[Number(m) - 1] ?? '';
		return { n: name ? cap(name) : `${month} ${kind ?? 'event'}`, when: `${month} ${y}`.trim(), on: `${y}-${m}`, kind: kind ?? 'event' };
	}
	return { n: cap(p.slice(1).join(' ').replace(/(\d+)/, '$1')) + ' challenge', when: '', on: '', kind: 'challenge' };
}
const evTags = new Map();
for (const d of val('diary')) for (const t of d.tg ?? []) if (/^(event|challenge):/.test(t) && tagOk(t)) {
	if (!evTags.has(t)) evTags.set(t, new Set());
	evTags.get(t).add(film(d.t, d.y));
}
const all = [...evTags].map(([tag, fs]) => ({ tag, ...eventName(tag), f: [...fs] }));
// a challenge:* tag on the same watches as an event names that event (challenge:daily:1 + event:2026:01:challenge)
const same = (a, b) => a.f.length === b.f.length && a.f.every((i) => b.f.includes(i));
const events = all.filter((e) => e.tag.startsWith('event:')).map((e) => {
	const c = all.find((x) => x.tag.startsWith('challenge:') && same(x, e));
	return c ? { ...e, n: cap(c.tag.split(':')[1]) + ' challenge', also: c.tag } : e;
}).concat(all.filter((x) => x.tag.startsWith('challenge:') && !all.some((e) => e.tag.startsWith('event:') && same(x, e))))
	.sort((a, b) => (b.on || '').localeCompare(a.on || ''));

// ---------------------------------------------------------------- favourites and counts
const profile = reel.profile?.value ?? {};
const fav = (profile.favourites ?? []).map((x) => film(x.t, x.y));
const year = String(new Date().getFullYear());
const counts = { films: val('films').length, year: new Set(val('diary').filter((d) => d.d?.startsWith(year)).map((d) => key(d.t, d.y))).size, lists: lists.length, watchlist: val('watchlist').length };

const data = { built: new Date().toISOString().slice(0, 10), user: profile.user, joined: profile.joined, counts, fav, F, lists, shelves, events, diary };
writeFileSync(join(out, 'atlas.json'), JSON.stringify(data));

// ---------------------------------------------------------------- the four banners, as PNG
function png(w, h, rgb) {
	const raw = Buffer.alloc((w * 3 + 1) * h);
	for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
	const chunk = (type, body) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), tb = Buffer.concat([Buffer.from(type), body]); len.writeUInt32BE(body.length); crc.writeUInt32BE(crc32(tb) >>> 0); return Buffer.concat([len, tb, crc]); };
	const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
	return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const pal = [...expand(reelBook().dialect().palette)];
const hex = (i) => (i >= PICTURE ? CUBE[i - PICTURE] : pal[i]) ?? '#000000';
const put = (buf, i, h) => { buf[i * 3] = parseInt(h.slice(1, 3), 16); buf[i * 3 + 1] = parseInt(h.slice(3, 5), 16); buf[i * 3 + 2] = parseInt(h.slice(5, 7), 16); };
mkdirSync(join(out, 'banners'), { recursive: true });
const W = 384, H = 128, SEED = 20261215;
const banners = [];
for (const [file, id] of [['reeds', 'onibaba-night'], ['kuroneko', 'kuroneko'], ['faust', 'faust']]) {
	const t = THEMES.find((x) => x.id === id), b = new Buf(W, H), ink = new Uint16Array(W * H);
	t.scene(b, SEED);
	develop({ set: (x, y, i) => { if (x >= 0 && y >= 0 && x < W && y < H) ink[y * W + x] = i; } }, b, 0, 0, t.ramps, SEED % 997);
	const rgb = Buffer.alloc(W * H * 3);
	for (let i = 0; i < W * H; i++) put(rgb, i, hex(ink[i]));
	writeFileSync(join(out, 'banners', file + '.png'), png(W, H, rgb));
	banners.push({ id: file, n: t.name, after: t.after, w: W, h: H });
}
{
	const px = bannerPixels('reel'), w = px[0].length, h = px.length, rgb = Buffer.alloc(w * h * 3);
	px.forEach((row, y) => row.forEach((c, x) => put(rgb, y * w + x, c ?? '#ecebe7')));
	writeFileSync(join(out, 'banners', 'wormshead.png'), png(w, h, rgb));
	banners.unshift({ id: 'wormshead', n: "Worm's Head", after: 'Rhossili, Gower', w, h });
}
writeFileSync(join(out, 'banners', 'banners.json'), JSON.stringify(banners));

const kb = (f) => (readFileSync(join(out, f)).length / 1024).toFixed(0) + ' KB';
console.log(`films/atlas.json (${kb('atlas.json')}): ${F.length} films (${counts.films} seen), ${lists.length} lists on ${shelves.length} shelves, ${events.length} challenges and events, ${diary.length} diary, ${F.filter((f) => f.rv).length} with reviews`);
console.log(`films/banners: ${banners.map((b) => b.id).join(', ')}`);
