// Round three: leather for the Breviary, names for the Commonplace, a Reel less Hollywood.
import { BOOKS } from './flow-books.mjs';
import { grid, rng, mk, LOOKS } from './flow-looks.mjs';
const LOOKS_ = Object.fromEntries(Object.entries(LOOKS).map(([k, v]) => [k, v.looks[0]])), LOOKS_ALL = Object.fromEntries(Object.entries(LOOKS).map(([k, v]) => [k, v.looks]));
import { ART2, makeLook, mix, R2 } from './flow-looks2.mjs';

// leather: a grain from SVG noise, a soft light from the top left
const grain = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 -.12"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`);
const leather = (c) => `radial-gradient(ellipse at 28% 18%, rgba(255,240,210,.16), transparent 55%), radial-gradient(ellipse at 80% 100%, rgba(0,0,0,.38), transparent 60%), url('data:image/svg+xml,${grain}'), ${c}`;

function wormsHead(p, red) {
	const g = grid(96, 24), r = rng(53), hz = 14, sx = 61, sy = 10.2;
	const sun = red ? mix(p.accent2, '#f2c9a0', 0.3) : '#fbfaf6', glow = red ? mix(p.accent2, p.bg, 0.72) : mix(p.bg, '#ffffff', 0.35);
	for (let y = 0; y < hz; y++) for (let x = 0; x < 96; x++) { const d = Math.hypot((x - sx) / 2.4, y - sy); const base = mix(p.bg, p.ink2, 0.3 - y / 60); g.set(x, y, d < 7 ? mix(glow, base, d / 7) : base); }
	// the sun as a drawn disc, five across, its corners cut, so it reads round (an ellipse this small leaves a nub on top)
	['.###.', '#####', '#####', '#####', '.###.'].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') g.set(sx - 2 + i, Math.round(sy) - 2 + j, sun); }));
	// sea to the bottom, darkening toward the viewer
	for (let y = hz; y < 24; y++) for (let x = 0; x < 96; x++) g.set(x, y, mix(mix(p.accent, p.ink, 0.25), p.ink, (y - hz) / 14));
	// the sun's path: broken horizontal glints, narrow far off, wider near
	for (let y = hz + 1; y < 24; y++) { if (y % 2 === 0 && y > hz + 2) continue; const w = Math.floor((y - hz) / 3) + (r() < 0.5 ? 1 : 0); g.rect(sx - w, y, 2 * w + 1, 1, y < hz + 4 ? sun : r() < 0.6 ? sun : glow); }
	// the head: causeway, flat inner head, the gap, the pointed outer head, its tail
	const ridge = (x) => x < 20 ? 0 : x < 38 ? 1 : x < 44 ? 1 + (x - 38) * 0.75 : x < 55 ? 5.4 - (x - 44) * 0.04 : x < 59 ? 5 - (x - 55) * 1.1 : x < 63 ? 0.6 : x < 65 ? 0.6 + (x - 63) * 2.8 : x < 66 ? 6.4 : x < 68 ? 6.4 - (x - 66) * 2.4 : x < 74 ? 1.6 - (x - 68) * 0.16 : 0;
	const land = mix(p.ink, p.ink2, 0.12);
	for (let x = 0; x < 96; x++) { const h = Math.round(ridge(x)); if (h) g.rect(x, hz - h, 1, h, land); }
	g.rect(20, hz, 54, 1, land);
	// the near cliff top bottom left, and reeds: thin black stems with feathery heads, a few grey ones
	for (let x = 0; x < 34; x++) { const h = Math.round(5.5 - x * 0.14 + Math.sin(x / 3) * 0.5); g.rect(x, 24 - h, 1, h, p.ink); }
	for (let x = 80; x < 96; x++) { const h = Math.round(1 + (x - 80) * 0.2); g.rect(x, 24 - h, 1, h, p.ink); }
	const reed = (x0, h, lean, c) => {
		for (let t = 0; t < h; t++) g.set(x0 + lean * (t / h) ** 2, 23 - t, c);
		const tx = x0 + lean, ty = 23 - h; for (let k = 0; k < 4; k++) { g.set(tx + k * 0.5 * Math.sign(lean || 1), ty - k, c); if (k % 2) g.set(tx + k * 0.5 * Math.sign(lean || 1) + 1, ty - k, c); }
	};
	for (let i = 0; i < 15; i++) reed(1 + r() * 32, 7 + r() * 9, 1 + r() * 2.5, r() < 0.2 ? mix(p.ink2, p.bg, 0.35) : p.ink);
	for (let i = 0; i < 12; i++) reed(81 + r() * 14, 6 + r() * 10, 0.5 + r() * 2, r() < 0.25 ? mix(p.ink2, p.bg, 0.35) : p.ink);
	for (let i = 0; i < 6; i++) { const x0 = r() * 34, ly = 18 + r() * 4; for (let k = 0; k < 4; k++) g.set(x0 + k, ly - k * 0.6, p.ink); }
	return g;
}

Object.assign(ART2, {
	// Worm's Head at sunset from the cliffs: the causeway, the inner head, the sun in the gap, the outer head; reeds in front
	worm(p) { return wormsHead(p, false); },
	wormRed(p) { return wormsHead(p, true); },
	// the shore again, without the rock: mist, a far island, a figure walking at the waterline, two gulls
	shore2(p) {
		const g = grid(96, 24), r = rng(43);
		for (let y = 0; y < 12; y++) g.rect(0, y, 96, 1, mix(p.bg, p.ink2, 0.05 + y / 60));
		// Mumbles, seen across Swansea Bay: the headland coming in from the right, low hills falling to the point, two islets, the lighthouse on the outer one, the pier
		const far = mix(p.accent, p.bg, 0.5), near = mix(p.accent, p.bg, 0.38);
		for (let x = 66; x < 96; x++) { const u = (x - 66) / 30; const h = Math.round(1.5 + u * 5.5 + Math.sin(u * 9) * 0.8); g.rect(x, 12 - h, 1, h, u > 0.55 ? near : far); }
		for (let x = 68; x < 96; x += 3) g.set(x + (x % 2), 11, mix(p.bg, '#ffffff', 0.5));
		g.rect(63, 10, 2, 2, far); g.rect(62, 11, 4, 1, far);
		g.rect(57, 10, 4, 2, far); g.rect(58, 9, 2, 1, far);
		g.rect(58, 6, 1, 3, '#fbfaf6'); g.set(58, 5, mix(p.ink, p.bg, 0.2)); g.set(59, 7, mix(p.bg, '#ffffff', 0.2));
		g.rect(70, 12, 6, 1, mix(p.ink2, p.bg, 0.3)); g.set(76, 11, mix(p.ink2, p.bg, 0.3));
		g.rect(0, 12, 96, 1, mix(p.bg, '#ffffff', 0.5));
		for (let y = 13; y < 18; y++) for (let x = 0; x < 96; x++) g.set(x, y, r() < 0.06 ? mix(p.accent, '#ffffff', 0.35) : mix(p.accent, p.ink, (y - 13) * 0.04));
		for (let x = 0; x < 96; x++) g.set(x, 18 + Math.round(Math.sin(x / 7) * 0.6), mix(p.bg, '#ffffff', 0.6));
		for (let y = 19; y < 24; y++) g.rect(0, y, 96, 1, mix(p.ink2, p.bg, 0.6 - (y - 19) * 0.05));
		const fx = 30; g.ell(fx, 11.6, 0.9, 1.1, p.ink); g.rect(fx - 1, 13, 3, 5, p.ink); g.rect(fx - 1, 18, 1, 2, p.ink); g.rect(fx + 1, 18, 1, 2, p.ink); g.set(fx + 2, 14, p.ink);
		for (let y = 20; y < 24; y++) g.set(fx + (y - 20) * 0.3, y, mix(p.ink2, p.bg, 0.3));
		[[46, 4], [52, 6]].forEach(([x, y]) => { g.set(x - 1, y, p.ink); g.set(x, y + 1, p.ink); g.set(x + 1, y, p.ink); });
		return g;
	},
	// a flat plain under rain, a road of bare poplars running to the horizon, one figure on it
	plain(p) {
		const g = grid(96, 24), r = rng(47), hz = 13, vx = 48;
		for (let y = 0; y < hz; y++) g.rect(0, y, 96, 1, mix(p.bg, p.ink2, 0.08 + y / 45));
		for (let y = hz; y < 24; y++) g.rect(0, y, 96, 1, mix(p.ink2, p.ink, (y - hz) / 28));
		for (let y = hz; y < 24; y++) { const half = 0.5 + (y - hz) * 1.3; g.rect(Math.round(vx - half), y, Math.round(half * 2), 1, mix(p.ink2, p.bg, 0.45)); }
		for (let k = 0; k < 8; k++) {
			const t = (k / 7) ** 1.6, y = hz + 1 + t * 10, h = 3 + t * 16, off = 3 + (y - hz) * 2.4;
			for (const x of [vx - off, vx + off]) { const w = Math.max(1, Math.round(h * 0.16)); for (let j = 0; j < h; j++) { const ww = Math.max(1, Math.round(w * Math.sin((j + 1) / h * Math.PI) + 0.4)); g.rect(Math.round(x - ww / 2), Math.round(y - h + j), ww, 1, mix(p.ink, p.bg, 0.15 * (1 - t))); } }
		}
		g.rect(vx + 1, hz + 3, 1, 2, p.ink); g.set(vx + 1, hz + 2, p.ink);
		for (let i = 0; i < 28; i++) { const x0 = r() * 96, y0 = r() * 12; g.set(x0, y0, mix(p.ink2, p.bg, 0.35)); g.set(x0 - 0.5, y0 + 1, mix(p.ink2, p.bg, 0.55)); }
		return g;
	},
	// Czech cubist facets: crystal planes in gold shades
	facets(p) {
		const g = grid(96, 24); g.fill2(p.bg);
		const sh = [p.accent, mix(p.accent, p.bg, 0.35), mix(p.accent, p.bg, 0.6), mix(p.accent, p.bg, 0.8)];
		for (let y = 0; y < 24; y++) for (let x = 0; x < 96; x++) {
			const cx = Math.floor(x / 24) * 24 + 12, dx = x - cx, dy = y - 12;
			const ax = Math.abs(dx), ay = Math.abs(dy);
			if (ax + ay * 1.2 > 13) continue;
			const k = dx >= 0 ? (dy < 0 ? 0 : 2) : (dy < 0 ? 1 : 3);
			g.set(x, y, ax + ay * 1.2 > 11.5 ? p.accent : sh[k]);
		}
		for (let x = 0; x < 96; x += 24) { g.rect(x, 0, 1, 24, sh[3]); }
		return g;
	},
	// sumi grass bent by the wind, a red sun, rain
	inkgrass(p) {
		const g = grid(96, 24), r = rng(31); g.fill2(p.bg);
		g.ell(72, 8, 6, 6, p.accent);
		g.rect(0, 22, 96, 2, p.ink); for (let i = 0; i < 34; i++) { const x0 = i * 2.8 + r() * 2, h = 5 + r() * 11 * (0.5 + 0.5 * Math.sin(i / 4)), lean = 0.35 + r() * 0.3; for (let t = 0; t < h; t++) g.set(x0 + t * t * lean / h, 22 - t, i % 3 ? p.ink : p.ink2); }
		for (let i = 0; i < 10; i++) { const x0 = r() * 96, y0 = r() * 10; for (let t = 0; t < 4; t++) g.set(x0 - t * 0.5, y0 + t, mix(p.ink2, p.bg, 0.4)); }
		return g;
	},
	// a grey shore: sky, a dark sea, a rock and one small figure
	shore(p) {
		const g = grid(96, 24), r = rng(41);
		for (let y = 0; y < 12; y++) g.rect(0, y, 96, 1, mix(p.bg, p.ink2, y / 40));
		g.rect(0, 12, 96, 1, mix(p.bg, '#ffffff', 0.5));
		for (let y = 13; y < 18; y++) for (let x = 0; x < 96; x++) g.set(x, y, r() < 0.08 ? mix(p.accent, '#ffffff', 0.3) : p.accent);
		for (let y = 18; y < 24; y++) g.rect(0, y, 96, 1, mix(p.ink2, p.bg, 0.55 - (y - 18) * 0.05));
		g.ell(76, 19, 9, 4, p.ink); g.ell(73, 17.5, 3, 1.4, mix(p.ink, p.bg, 0.3));
		g.rect(34, 13, 2, 6, p.ink); g.rect(33, 15, 4, 3, p.ink); g.ell(35, 12, 1.2, 1.4, p.ink); g.rect(34, 19, 1, 2, p.ink); g.rect(36, 19, 1, 2, p.ink);
		return g;
	},
});

const brev = { bg: '#fbf8f1', surface: '#ffffff', ink: '#161412', ink2: '#5a544c', line: '#e6dfd2', accent: '#b4261c', onAccent: '#ffffff', title: "'EB Garamond', serif", titleW: 600, ui: "'EB Garamond', serif", radius: '2px' };
const brevFonts = 'family=EB+Garamond:ital,wght@0,400;0,600;1,400';
const deco = { bg: '#121722', surface: '#1b2232', ink: '#f2ead8', ink2: '#b4ad9c', line: '#2b3346', accent: '#e5c07b', onAccent: '#121722', title: "'Poiret One', sans-serif", titleW: 400, cloth: '#0d111a', clothInk: '#f2ead8', gilt: '#e5c07b', accent2: '#e5c07b' };
const agenda = { art: 'agenda', devX: 6, from: 'keep' };

export const R3 = {
	horarium: { head: 'The Breviary, bound in leather. Same pages inside; three bindings.', page: 'Work', looks: [
		{ name: 'Breviary, tan calf', art: 'breviary', devX: 2, fonts: brevFonts, note: 'Tan calfskin, gilt frame and title. The warmest; reads as a well-used book.', t: mk({ ...brev, cloth: '#7a4a2a', clothCss: leather('#7a4a2a'), clothInk: '#f3e6cc', gilt: '#e6c47c' }) },
		{ name: 'Breviary, oxblood morocco', art: 'breviary', devX: 2, fonts: brevFonts, note: 'Deep red goatskin with gold: echoes the red rubrics inside.', t: mk({ ...brev, cloth: '#5a1a1a', clothCss: leather('#5a1a1a'), clothInk: '#f3e3cc', gilt: '#e2bf6e' }) },
		{ name: 'Breviary, green goatskin', art: 'breviary', devX: 2, fonts: brevFonts, note: 'Bottle-green leather and gold: quieter, and distinct from Cellarium’s brown on the shelf.', t: mk({ ...brev, cloth: '#23382c', clothCss: leather('#23382c'), clothInk: '#efe6cf', gilt: '#d9b866' }) },
	] },
	commonplace: { head: 'Your look, the open book. Names to try on the cover: it sits on a shelf with Biblioteca, Horarium and Cellarium, so Latin or Italian fits.', page: 'Today', covers: true, looks: [
		{ name: 'Promemoria', ...agenda, rename: 'Promemoria', line: 'Lest I forget', sub: 'Today, soon, and some day', note: 'Italian (from Latin) for a reminder, “for memory”. Exactly what a to-do list is.' },
		{ name: 'Taccuino', ...agenda, rename: 'Taccuino', line: 'A pocket notebook', sub: 'Lists, plans and notes, a page to each', note: 'Italian for a small notebook. Homely, and pairs with Biblioteca.' },
		{ name: 'Daybook', ...agenda, rename: 'Daybook', line: 'The day’s business', sub: 'Today, soon, and some day', note: 'Plain English: the book a clerk kept of each day’s business. The clearest name.' },
	] },
	reel: { head: 'Less Hollywood. The sample films are now yours in spirit (Tarr, Bergman, Kurosawa, Švankmajer, the Czech new wave, Japanese ghost films), and three looks from that cinema.', page: 'Home', looks: [
		{ name: 'Deco, Prague', art: 'facets', devX: 0, fonts: 'family=Poiret+One', note: 'The deco you liked, moved to Prague: Czech cubist crystal facets in place of the sunburst.', t: mk({ ...deco }) },
		{ name: 'Ink and rain', art: 'inkgrass', devX: 60, fonts: 'family=Shippori+Mincho+B1:wght@500;700', note: 'Washi, sumi ink and one red sun; grass bent by wind and rain. Japanese studio programmes of the fifties.', t: mk({ bg: '#f1ece1', surface: '#faf7f0', ink: '#1a1714', ink2: '#5c554c', line: '#e0d8c8', accent: '#b8322a', onAccent: '#faf7f0', title: "'Shippori Mincho B1', serif", titleW: 700, radius: '4px', cloth: '#1a1714', clothInk: '#f1ece1', gilt: '#e6dccb', accent2: '#b8322a' }) },
		{ name: 'Silence', art: 'shore', devX: 26, fonts: 'family=Instrument+Serif:ital@0;1', note: 'A grey northern shore, black and white with a slate sea. Bergman and Tarr: still, cold, serious.', t: mk({ bg: '#ecebe7', surface: '#f7f6f3', ink: '#141414', ink2: '#5e5e5a', line: '#d9d8d2', accent: '#3d4f5c', onAccent: '#f7f6f3', title: "'Instrument Serif', serif", h1: 36, radius: '2px', cloth: '#1b1d1f', clothInk: '#ecebe7', gilt: '#ecebe7', accent2: '#9a2a22' }) },
	] },
};

const SIL = { fonts: 'family=Instrument+Serif:ital@0;1', t: mk({ bg: '#ecebe7', surface: '#f7f6f3', ink: '#141414', ink2: '#5e5e5a', line: '#d9d8d2', accent: '#3d4f5c', onAccent: '#f7f6f3', title: "'Instrument Serif', serif", h1: 36, radius: '2px', cloth: '#1b1d1f', clothInk: '#ecebe7', gilt: '#ecebe7', accent2: '#9a2a22' }) };
export const R4 = {
	reel: { head: 'Silence, chosen. The rock is gone; two pictures to pick from, both drawn with more care (the level of the Ink and rain sun).', page: 'Home', looks: [
		{ name: 'Silence, Swansea Bay', art: 'shore2', devX: 48, ...SIL, note: 'The shore without the rock, looking across Swansea Bay to Mumbles: the headland, its two islets and the lighthouse on the horizon, one figure at the waterline, two gulls.' },
		{ name: 'Silence, the plain', art: 'plain', devX: 36, ...SIL, note: 'A flat plain in the rain, a road of bare poplars to the horizon, one small figure on it. Tarr.' },
	] },
};
export const R5 = {
	reel: { head: 'Worm’s Head at sunset, seen from the Rhossili cliffs, with reeds in front. Drawn from the shape of the head, not traced from the photo: the causeway, the flat inner head, the sun in the gap, the pointed outer head.', page: 'Home', looks: [
		{ name: 'Silence, Worm’s Head', art: 'worm', devX: 49, ...SIL, note: 'Black and white throughout: a white sun in the gap, its path on the water, black reeds with a few pale ones catching the light.' },
		{ name: 'Silence, Worm’s Head, red sun', art: 'wormRed', devX: 49, ...SIL, note: 'The same, with the one colour Silence allows: a low red sun and its glow. Still black and white everywhere else.' },
	] },
};
export function looks5() {
	const out = [], heads = {};
	for (const [id, spec] of Object.entries(R5)) {
		const b0 = BOOKS.find((b) => b.id === id); heads[id] = spec.head;
		spec.looks.forEach((L, li) => out.push(...makeLook(b0, L, li, `${b0.file}-R5-${li + 1}`, spec.page)));
	}
	return { out, heads };
}
export function looks4() {
	const out = [], heads = {};
	for (const [id, spec] of Object.entries(R4)) {
		const b0 = BOOKS.find((b) => b.id === id); heads[id] = spec.head;
		spec.looks.forEach((L, li) => out.push(...makeLook(b0, L, li, `${b0.file}-R4-${li + 1}`, spec.page)));
	}
	return { out, heads };
}

export const CHOSEN = {
	dispatch: 'Round 2: Sumi, new stones.', sylva: 'Round 2: Herbarium, new plate.', cellarium: 'Round 2, 1: Cellar + sage.', rosetta: 'Round 2, 3: Phrasebook.',
	horarium: 'Round 3, 2: Breviary in oxblood morocco.', commonplace: 'Round 3, 2: the open-book look, renamed Taccuino.', reel: 'Round 5, 2: Silence, Worm’s Head with a red sun.',
};

export function looks3() {
	const out = [], heads = {};
	for (const [id, spec] of Object.entries(R3)) {
		const b0 = BOOKS.find((b) => b.id === id); heads[id] = spec.head;
		spec.looks.forEach((L, li) => out.push(...makeLook(b0, L, li, `${b0.file}-R3-${li + 1}`, spec.page, spec.covers ? ['Cover'] : undefined)));
	}
	return { out, heads };
}

// ---- the final looks: one per book ----
export const FINAL = [
	['dispatch', R2.dispatch.looks[0], 'Task'],
	['sylva', R2.sylva.looks[0], 'Species'],
	['horarium', R3.horarium.looks[1], 'Work'],
	['cellarium', R2.cellarium.looks[0], 'Recipe'],
	['commonplace', R3.commonplace.looks[1], 'Today'],
	['reel', R5.reel.looks[1], 'Home'],
	['rosetta', R2.rosetta.looks[2], 'Study'],
];
export function finalLooks() {
	const out = [];
	FINAL.forEach(([id, L, page], i) => { const b0 = BOOKS.find((b) => b.id === id); out.push(...makeLook(b0, L, i, `Final-${b0.file}`, page)); });
	return out;
}
// the spec a build reads: name, fonts, colour tokens, the pictures to draw
export function finalSpec() {
	return FINAL.map(([id, L, page]) => {
		const b0 = BOOKS.find((b) => b.id === id);
		const L1 = L.from === 'keep' ? LOOKS_[id] : L.from !== undefined ? LOOKS_ALL[id][L.from] : null;
		const t = L.t || (L1 && L1.keep ? { ...b0.t } : L1.t);
		const pick = ['bg', 'surface', 'ink', 'ink2', 'line', 'accent', 'onAccent', 'accent2', 'danger', 'cloth', 'clothInk', 'gilt', 'title', 'titleW', 'ui', 'bookTitle', 'bookBody', 'radius'];
		const tokens = Object.fromEntries(pick.filter((k) => t[k] !== undefined).map((k) => [k, t[k]]));
		if (t.clothCss) tokens.binding = 'leather';
		return { id, file: b0.file, name: L.rename || b0.name, look: L.name, note: L.note, fonts: L.fonts || (L1 && L1.keep ? b0.fonts : L1?.fonts) || b0.fonts, coverLine: L.line, coverSub: L.sub, keyPage: page, banner: { art: L.art, size: '96x24' }, coverDevice: { from: 'banner', x: L.devX ?? 10, size: '24x24' }, tokens };
	});
}
