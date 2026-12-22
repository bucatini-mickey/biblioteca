// node tools/make-site-atlas.mjs   Rosemary only: the public Film Atlas on the hobby site (films/ there).
// Run tools/make-reel.mjs first. Writes, into the site's films/ folder:
//   atlas.json        favourites, films, lists (shelved), film tags, challenges and events (from diary tags),
//                     the diary and reviews: what Letterboxd already shows, less what data/public-atlas.json holds back
//   banners/wormshead.png   the banner: Worm's Head at sunset (the other scenes were retired on 15 Dec 2026)
// The Ask tree reads films/picks-by-mood.json, which the atlas's tools/site.py writes (my 3.5★+ films and their feel).
// Nothing from IMDb or MovieLens beyond what picks-by-mood.json already carries.
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, crc32 } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { grid, rng } from './design/flow-looks.mjs';
import { mix } from './design/flow-looks2.mjs';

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
	listTags: ['state', 'recom:for-me'], // recommendations for friends are public, on their own shelf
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
// Each list links to its full address on the profile (the export's file name is the list's slug): the short boxd.it
// links of lists can open an error page, in the Letterboxd app above all.
const profile = reel.profile?.value ?? {};
const listUrl = (l) => (profile.user ? `https://letterboxd.com/${profile.user.toLowerCase()}/list/${l.id}/` : l.url);
const lists = val('lists').filter(listOk).map((l) => ({ id: l.id, n: l.name.trim(), a: l.about || undefined, on: l.on, u: listUrl(l), tg: l.tg?.length ? l.tg : undefined, f: (l.films ?? []).map((x) => film(x.t, x.y, x.u)) }));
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
	{ t: 'For friends', q: tagged('recom:friends', true), sort: (a, b) => a.n.localeCompare(b.n) },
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
const fav = (profile.favourites ?? []).map((x) => film(x.t, x.y));
const year = String(new Date().getFullYear());
const counts = { films: val('films').length, year: new Set(val('diary').filter((d) => d.d?.startsWith(year)).map((d) => key(d.t, d.y))).size, lists: lists.length, watchlist: val('watchlist').length };

const data = { built: new Date().toISOString().slice(0, 10), user: profile.user, joined: profile.joined, counts, fav, F, lists, shelves, events, diary };
writeFileSync(join(out, 'atlas.json'), JSON.stringify(data));

// ---------------------------------------------------------------- the banner, as PNG
function png(w, h, rgb) {
	const raw = Buffer.alloc((w * 3 + 1) * h);
	for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
	const chunk = (type, body) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), tb = Buffer.concat([Buffer.from(type), body]); len.writeUInt32BE(body.length); crc.writeUInt32BE(crc32(tb) >>> 0); return Buffer.concat([len, tb, crc]); };
	const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
	return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const put = (buf, i, h) => { buf[i * 3] = parseInt(h.slice(1, 3), 16); buf[i * 3 + 1] = parseInt(h.slice(3, 5), 16); buf[i * 3 + 2] = parseInt(h.slice(5, 7), 16); };
mkdirSync(join(out, 'banners'), { recursive: true });
{
	const px = wormsHead(3), w = px[0].length, h = px.length, rgb = Buffer.alloc(w * h * 3);
	px.forEach((row, y) => row.forEach((c, x) => put(rgb, y * w + x, c ?? '#ecebe7')));
	writeFileSync(join(out, 'banners', 'wormshead.png'), png(w, h, rgb));
	// and painted: the one the site shows. As PNG it is ~480 KB, so it goes out as WebP (~70 KB) through ffmpeg
	const p = paint(px, '#ecebe7'), tmp = join(out, 'banners', 'wormshead-paint.png');
	writeFileSync(tmp, png(p.w, p.h, p.rgb));
	const ff = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', tmp, '-c:v', 'libwebp', '-quality', '88', '-compression_level', '6', join(out, 'banners', 'wormshead-paint.webp')]);
	if (ff.status === 0) unlinkSync(tmp); else console.warn('ffmpeg not found: the painted banner stays a PNG; the site wants wormshead-paint.webp');
}

/** Pixel art toward an impressionist painting: every square repainted as a few short brush strokes, each nudged,
 * turned and tinted a little, sometimes in a neighbour's colour so edges break as brushwork does (Monet's broken
 * colour); then the whole drifts gently, as if brushed slightly out of line, and softens. k strokes-pixels to a
 * square. The random is seeded, so the picture is the same every build. */
function paint(px, bg, { k = 4, per = 4, len = 2.4, wid = 0.9, turn = 0.55, tint = 10, mix: borrow = 0.25, jit = 0.55, drift = [2.4, 1.4], seed = 9 } = {}) {
	const h = px.length, w = px[0].length, W = w * k, H = h * k;
	let s = seed;
	const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
	const at = (x, y) => hex(px[Math.min(h - 1, Math.max(0, y))][Math.min(w - 1, Math.max(0, x))] ?? bg);
	const can = new Float32Array(W * H * 3);
	// the squares underneath, so no gaps show between strokes
	for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const c = at(Math.floor(X / k), Math.floor(Y / k)); can.set(c, (Y * W + X) * 3); }
	const order = [];
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let j = 0; j < per; j++) order.push(y * w + x);
	for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
	for (const o of order) {
		const x = o % w, y = Math.floor(o / w);
		const c = r() < borrow ? at(x + Math.round(r() * 2 - 1), y + Math.round(r() * 2 - 1)) : at(x, y);
		const t = (r() * 2 - 1) * tint, warm = (r() * 2 - 1) * tint * 0.5;
		const col = [c[0] + t + warm, c[1] + t, c[2] + t - warm];
		const cx = (x + 0.5 + (r() * 2 - 1) * jit) * k, cy = (y + 0.5 + (r() * 2 - 1) * jit) * k, a = (r() * 2 - 1) * turn;
		const rx = (len * k * (0.7 + r() * 0.6)) / 2, ry = (wid * k * (0.7 + r() * 0.6)) / 2, ca = Math.cos(a), sa = Math.sin(a);
		for (let Y = Math.max(0, Math.floor(cy - rx)); Y <= Math.min(H - 1, Math.ceil(cy + rx)); Y++) for (let X = Math.max(0, Math.floor(cx - rx)); X <= Math.min(W - 1, Math.ceil(cx + rx)); X++) {
			const dx = X + 0.5 - cx, dy = Y + 0.5 - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry;
			if (u * u + v * v <= 1) can.set(col, (Y * W + X) * 3);
		}
	}
	// the drift: smooth noise, longer across than down (as strokes run), moves where each point is read from; reading
	// between points blends them, which is the softening
	const cell = [26, 11], gw = Math.ceil(W / cell[0]) + 2, gh = Math.ceil(H / cell[1]) + 2, nx = Float32Array.from({ length: gw * gh }, () => r() * 2 - 1), ny = Float32Array.from({ length: gw * gh }, () => r() * 2 - 1);
	const sm = (t) => t * t * (3 - 2 * t);
	const noise = (g, X, Y) => { const fx = X / cell[0], fy = Y / cell[1], ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy), q = (a, b) => g[(iy + b) * gw + ix + a]; return (q(0, 0) * (1 - tx) + q(1, 0) * tx) * (1 - ty) + (q(0, 1) * (1 - tx) + q(1, 1) * tx) * ty; };
	const read = (X, Y, ch) => can[(Math.min(H - 1, Math.max(0, Y)) * W + Math.min(W - 1, Math.max(0, X))) * 3 + ch];
	const rgb = Buffer.alloc(W * H * 3);
	for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
		const sx = X + noise(nx, X, Y) * drift[0], sy = Y + noise(ny, X, Y) * drift[1], x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
		for (let ch = 0; ch < 3; ch++) {
			const v = (read(x0, y0, ch) * (1 - fx) + read(x0 + 1, y0, ch) * fx) * (1 - fy) + (read(x0, y0 + 1, ch) * (1 - fx) + read(x0 + 1, y0 + 1, ch) * fx) * fy;
			rgb[(Y * W + X) * 3 + ch] = Math.max(0, Math.min(255, Math.round(v)));
		}
	}
	return { w: W, h: H, rgb };
}

const kb = (f) => (readFileSync(join(out, f)).length / 1024).toFixed(0) + ' KB';
console.log(`films/atlas.json (${kb('atlas.json')}): ${F.length} films (${counts.films} seen), ${lists.length} lists on ${shelves.length} shelves, ${events.length} challenges and events, ${diary.length} diary, ${F.filter((f) => f.rv).length} with reviews`);
console.log('films/banners/wormshead.png, wormshead-paint.webp');

/** Worm's Head at sunset (the Film Atlas banner, tools/design/flow-looks3.mjs), drawn again with s squares to each of
 * the book's: the same scene, place for place, in the book's colours, with the sun, its path, the headland's line and
 * the reeds in finer squares. */
function wormsHead(s) {
	const p = { bg: '#ecebe7', ink: '#141414', ink2: '#5e5e5a', accent: '#3d4f5c', accent2: '#9a2a22' };
	const W = 96 * s, H = 24 * s, g = grid(W, H), r = rng(53), hz = 14, sx = 61, sy = 10.2, HZ = hz * s;
	const sun = mix(p.accent2, '#f2c9a0', 0.3), glow = mix(p.accent2, p.bg, 0.72);
	// sky, paling to the glow around the sun, in bands a square deep (so it steps, as the small one does)
	for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) { const u = (x + 0.5) / s, v = (y + 0.5) / s, d = Math.hypot((u - sx) / 2.4, v - sy); const base = mix(p.bg, p.ink2, 0.3 - v / 60); g.set(x, y, d < 7 ? mix(glow, base, Math.round((d / 7) * 6) / 6) : base); }
	// the sun, a round disc
	const cx = (sx + 0.5) * s, cy = (Math.round(sy) + 0.5) * s, rad = 2.5 * s;
	for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= rad) g.set(x, y, sun);
	// sea, darkening toward the viewer
	for (let y = HZ; y < H; y++) for (let x = 0; x < W; x++) g.set(x, y, mix(mix(p.accent, p.ink, 0.25), p.ink, Math.round(((y / s - hz) / 14) * 10) / 10));
	// the sun's path: broken glints every other row, narrow far off, wider near
	for (let y = HZ + 1; y < H; y += 2) {
		const t = y / s - hz, w = (t / 3 + r() * 0.5) * s, near = t > 4;
		for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) if (!near || r() < 0.8) g.set(x, y, t < 4 || r() < 0.65 ? sun : glow);
	}
	// the head: causeway, flat inner head, the gap, the pointed outer head, its tail
	const ridge = (x) => x < 20 ? 0 : x < 38 ? 1 : x < 44 ? 1 + (x - 38) * 0.75 : x < 55 ? 5.4 - (x - 44) * 0.04 : x < 59 ? 5 - (x - 55) * 1.1 : x < 63 ? 0.6 : x < 65 ? 0.6 + (x - 63) * 2.8 : x < 66 ? 6.4 : x < 68 ? 6.4 - (x - 66) * 2.4 : x < 74 ? 1.6 - (x - 68) * 0.16 : 0;
	const land = mix(p.ink, p.ink2, 0.12);
	for (let x = 0; x < W; x++) { const h = Math.round(ridge((x + 0.5) / s) * s); if (h) g.rect(x, HZ - h, 1, h, land); }
	g.rect(20 * s, HZ, 54 * s, Math.ceil(s / 2), land);
	// the near cliff tops, bottom left and right
	for (let x = 0; x < 34 * s; x++) { const u = x / s, h = Math.round((5.5 - u * 0.14 + Math.sin(u / 3) * 0.5) * s); g.rect(x, H - h, 1, h, p.ink); }
	for (let x = 80 * s; x < W; x++) { const h = Math.round((1 + (x / s - 80) * 0.2) * s); g.rect(x, H - h, 1, h, p.ink); }
	// reeds: thin stems with feathery plumes, a few grey; more of them, finer
	const reed = (x0, h, lean, c) => {
		x0 *= s; h *= s; lean *= s;
		for (let t = 0; t < h; t++) g.set(x0 + lean * (t / h) ** 2, H - 1 - t, c);
		// the plume: a spine leaning on downwind, and fine strands off it, each combed downwind and drooping at its end
		const tx = x0 + lean, ty = H - 1 - h, d = Math.sign(lean || 1), len = 4 * s;
		for (let k = 0; k < len; k++) g.set(tx + k * 0.45 * d, ty - k, c);
		for (let k = 1; k < len; k += 1 + Math.floor(r() * 2)) {
			const n = 2 + Math.floor(r() * (k < len * 0.6 ? 4 : 2)), bx = tx + k * 0.45 * d, by = ty - k;
			for (let j = 1; j <= n; j++) g.set(bx + j * d, by + Math.floor((j * j) / 3), c);
		}
	};
	const grey = mix(p.ink2, p.bg, 0.35);
	for (let i = 0; i < 26; i++) reed(1 + r() * 32, 7 + r() * 9, 1 + r() * 2.5, r() < 0.2 ? grey : p.ink);
	for (let i = 0; i < 18; i++) reed(81 + r() * 14, 6 + r() * 10, 0.5 + r() * 2, r() < 0.25 ? grey : p.ink);
	for (let i = 0; i < 10; i++) { const x0 = r() * 34 * s, ly = (18 + r() * 4) * s; for (let k = 0; k < 4 * s; k++) g.set(x0 + k, ly - k * 0.6, p.ink); }
	return g;
}
