// Round three: leather for the Breviary, names for the Commonplace, a Reel less Hollywood.
import { BOOKS } from './flow-books.mjs';
import { grid, rng, mk } from './flow-looks.mjs';
import { ART2, makeLook, mix } from './flow-looks2.mjs';

// leather: a grain from SVG noise, a soft light from the top left
const grain = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 -.12"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`);
const leather = (c) => `radial-gradient(ellipse at 28% 18%, rgba(255,240,210,.16), transparent 55%), radial-gradient(ellipse at 80% 100%, rgba(0,0,0,.38), transparent 60%), url('data:image/svg+xml,${grain}'), ${c}`;

Object.assign(ART2, {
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

export const CHOSEN = {
	dispatch: 'Round 2: Sumi, new stones.', sylva: 'Round 2: Herbarium, new plate.', cellarium: 'Round 2, 1: Cellar + sage.', rosetta: 'Round 2, 3: Phrasebook.',
	horarium: 'Breviary (round 2, 1); binding still to pick, below.', commonplace: 'The open-book look (round 2, 1); name still to pick, below.', reel: 'Deco (round 1, B), to be made less Hollywood: round 3 below.',
};

export function looks3() {
	const out = [], heads = {};
	for (const [id, spec] of Object.entries(R3)) {
		const b0 = BOOKS.find((b) => b.id === id); heads[id] = spec.head;
		spec.looks.forEach((L, li) => out.push(...makeLook(b0, L, li, `${b0.file}-R3-${li + 1}`, spec.page, spec.covers ? ['Cover'] : undefined)));
	}
	return { out, heads };
}
