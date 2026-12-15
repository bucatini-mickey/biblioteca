// Three looks per book: a cover and the book's busiest page in each, with pixel banners drawn in code.
import { BOOKS } from './flow-books.mjs';
import { H, frame } from './flow-kit.mjs';

// ---- pixel banners, 96×24, drawn from a few shapes in each look's colours ----
export function rng(seed) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function grid(w, h) { const g = Array.from({ length: h }, () => Array(w).fill(null)); g.set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h && c) g[y][x] = c; }; g.fill2 = (c) => { for (const r of g) r.fill(c); }; g.rect = (x, y, rw, rh, c) => { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) g.set(x + i, y + j, c); }; g.ell = (cx, cy, rx, ry, c, ring) => { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (ring ? d <= 1 && d > 0.62 : d <= 1) g.set(x, y, c); } }; return g; }
export function svg(g, w = 366) {
	const W = g[0].length, Hh = g.length; let r = '';
	g.forEach((row, y) => { let x = 0; while (x < W) { const c = row[x]; if (!c) { x++; continue; } let e = x; while (e < W && row[e] === c) e++; r += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${c}"></rect>`; x = e; } });
	return `<svg aria-hidden="true" viewBox="0 0 ${W} ${Hh}" width="${w}" height="${Math.round(w * Hh / W)}" shape-rendering="crispEdges" style="display: block">${r}</svg>`;
}
const ART = {
	dispatch(p) { const g = grid(96, 24); g.fill2(p.bg); for (let y = 2; y < 24; y += 3) for (let x = 0; x < 96; x++) g.set(x, y + Math.round(Math.sin(x / 6) * 0.8), p.line); [[22, 14, 10, 6], [52, 16, 6, 4], [76, 13, 8, 5]].forEach(([x, y, rx, ry], i) => { g.ell(x, y + 1, rx + 1, ry, p.line); g.ell(x, y, rx, ry, p.ink); g.ell(x - rx / 3, y - ry / 2.5, rx / 3, ry / 4, p.ink2); if (!i) g.ell(x, y, rx + 4, ry + 3.2, p.accent, true); }); return g; },
	sylva(p) { const g = grid(96, 24), r = rng(7); g.fill2(p.bg); g.rect(0, 19, 96, 5, p.ink2); for (let i = 0; i < 90; i++) g.set(r() * 96, 18 + r() * 6, [p.accent, p.line, p.ink][i % 3]); [[12, 7], [30, 5], [47, 9], [70, 6], [86, 4]].forEach(([x, s], i) => { g.rect(x - 1, 19 - s - 2, 2 + (s > 6 ? 1 : 0), s + 2, p.paper); g.ell(x, 19 - s - 2, s * 0.9, s * 0.55, i % 2 ? p.accent : p.ink2); g.rect(x - Math.floor(s * 0.9), 19 - s - 2, Math.ceil(s * 1.8) + 1, 1, p.ink); }); for (let x = 2; x < 96; x += 7) { g.set(x, 18, p.accent); g.set(x + 1, 17, p.accent); g.set(x + 2, 18, p.accent); } return g; },
	horarium(p) { const g = grid(96, 24); g.fill2(p.ink2); for (let y = 0; y < 24; y += 4) for (let x = (y / 4) % 2 ? 0 : 4; x < 96; x += 8) g.rect(x, y, 1, 4, p.ink); for (let y = 3; y < 24; y += 4) g.rect(0, y, 96, 1, p.ink); [18, 48, 78].forEach((cx, i) => { const lit = i < 2; for (let y = 3; y < 22; y++) for (let x = cx - 7; x <= cx + 7; x++) { const top = y < 10 ? ((x - cx) / 7) ** 2 + ((y - 10) / 7) ** 2 <= 1 : true; if (top) g.set(x, y, lit ? (y < 12 ? p.accent2 : p.accent) : p.bg); } g.rect(cx, 4, 1, 18, p.ink); g.rect(cx - 7, 13, 15, 1, p.ink); }); return g; },
	cellarium(p) { const g = grid(96, 24), r = rng(3); g.fill2(p.bg); g.rect(0, 20, 96, 2, p.ink2); g.rect(0, 22, 96, 2, p.ink); let x = 3; while (x < 92) { const w = 6 + Math.floor(r() * 5), h = 8 + Math.floor(r() * 8), c = [p.accent, p.ink2, p.line, p.accent2][Math.floor(r() * 4)]; g.rect(x, 20 - h, w, h, c); g.rect(x + 1, 20 - h - 2, w - 2, 2, p.ink); g.rect(x + 1, 20 - h + 2, 1, h - 4, p.paper); x += w + 2 + Math.floor(r() * 3); } return g; },
	commonplace(p) { const g = grid(96, 24); g.fill2(p.bg); for (let y = 4; y < 24; y += 4) g.rect(0, y, 96, 1, p.line); g.rect(10, 0, 1, 24, p.accent); g.rect(12, 0, 1, 24, p.accent); for (let i = 0; i < 26; i++) g.rect(54 + i, 21 - i * 0.75, 2, 1, i < 4 ? p.ink : p.ink2); g.ell(80, 17, 6, 5, p.ink); g.rect(77, 10, 7, 3, p.ink); g.rect(18, 7, 26, 1, p.ink2); g.rect(18, 11, 20, 1, p.ink2); g.rect(18, 15, 30, 1, p.ink2); g.rect(18, 19, 14, 1, p.ink2); return g; },
	reel(p) { const g = grid(96, 24); g.fill2(p.ink); for (let x = 1; x < 96; x += 4) { g.rect(x, 1, 2, 2, p.bg); g.rect(x, 21, 2, 2, p.bg); } for (let f = 0; f < 4; f++) { const x0 = 2 + f * 24; g.rect(x0, 5, 20, 14, p.bg); for (let a = 0; a < 7; a++) { const ang = Math.PI * (a + 1) / 8; for (let t = 0; t < 10; t++) g.set(x0 + 10 + Math.cos(ang) * t, 18 - Math.sin(ang) * t, f === 1 ? p.accent : p.ink2); } g.ell(x0 + 10, 18, 3, 2, p.accent); } return g; },
	rosetta(p) { const g = grid(96, 24), r = rng(11); g.fill2(p.bg); for (let y = 1; y < 24; y++) { const inset = Math.max(0, 6 - y); g.rect(14 + inset, y, 68 - inset * 2, 1, p.ink2); } [[4, 'a'], [11, 'b'], [18, 'c']].forEach(([y]) => { g.rect(17, y + 5, 62, 1, p.ink); for (let x = 18; x < 78; x += 2) { const k = r(); if (k < 0.35) g.rect(x, y, 1, 4, p.paper); else if (k < 0.6) g.rect(x, y + 1, 2, 1, p.paper); else if (k < 0.8) g.set(x, y + 2, p.paper); } }); g.rect(80, 2, 2, 2, p.accent); g.rect(12, 18, 2, 2, p.accent); return g; },
};

// ---- the looks ----
export const mk = (o) => ({ radius: '10px', ui: "'Inter', system-ui, sans-serif", titleW: 400, surface2: o.line, tabOn: o.ink, tabOnInk: o.bg, foot: o.bg, footLine: o.line, footInk: o.ink2, footOn: o.accent, desk: o.line, paper: o.surface, paperInk: o.ink, paperInk2: o.ink2, paperLine: o.line, bookTitle: o.title, bookBody: o.title, accent2: o.accent, ...o });
export const LOOKS = {
	dispatch: { page: 'Task', looks: [
		{ name: 'Sumi', note: 'Washi, one black ink in four strengths and a vermilion seal. Calm, quiet, Japanese.', keep: true },
		{ name: 'Signal', note: 'Swiss and plain: white, black, one red. Heavy grotesque titles, no ornament. The fastest to read.', fonts: 'family=Archivo:wght@500;800', t: mk({ bg: '#ffffff', surface: '#f5f5f5', ink: '#111111', ink2: '#555555', line: '#e1e1e1', accent: '#d40d12', onAccent: '#ffffff', title: "'Archivo', sans-serif", titleW: 800, radius: '4px', cloth: '#111111', clothInk: '#ffffff', gilt: '#ffffff', bookBody: "'Archivo', sans-serif" }) },
		{ name: 'Night shift', note: 'A dark control room in plex mono, teal for what runs and coral for what waits on you.', fonts: 'family=IBM+Plex+Mono:wght@400;600', t: mk({ bg: '#12161c', surface: '#1a2028', ink: '#e8edf2', ink2: '#9eabb8', line: '#2a323c', accent: '#ff7a59', onAccent: '#12161c', title: "'IBM Plex Mono', monospace", titleW: 600, cloth: '#0c0f13', clothInk: '#e8edf2', gilt: '#4fd1c5', bookBody: "'IBM Plex Mono', monospace", accent2: '#4fd1c5' }) },
	] },
	sylva: { page: 'Species', looks: [
		{ name: 'Herbarium', note: 'Rag paper, iron-gall ink, IM Fell and Crimson: an eighteenth-century field book.', keep: true },
		{ name: 'Copperplate', note: 'Bright white paper and black engraving, oxblood for danger only. Cormorant small capitals, like a Victorian plate book.', fonts: 'family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Cormorant+SC:wght@500', t: mk({ bg: '#fbfaf6', surface: '#ffffff', ink: '#141414', ink2: '#4a4a4a', line: '#d9d6cd', accent: '#2f3a2a', onAccent: '#fbfaf6', danger: '#7a1f1f', title: "'Cormorant SC', serif", ui: "'Cormorant Garamond', serif", radius: '0px', cloth: '#1e2a1f', clothInk: '#efe9d8', gilt: '#c9a960', bookBody: "'Cormorant Garamond', serif" }) },
		{ name: 'Watercolour', note: 'A modern field guide: soft greens, washes, Libre Caslon. Friendlier, still bookish.', fonts: 'family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400', t: mk({ bg: '#eef2e6', surface: '#fafcf5', ink: '#22301f', ink2: '#4c5a47', line: '#d3dcc6', accent: '#56762f', onAccent: '#fafcf5', danger: '#9a2b1e', title: "'Libre Caslon Text', serif", ui: "'Libre Caslon Text', serif", radius: '12px', cloth: '#56762f', clothInk: '#f6efd9', gilt: '#f6efd9', accent2: '#b07a3c' }) },
	] },
	horarium: { page: 'Work', looks: [
		{ name: 'Vellum', note: 'Black ink and red rubric on vellum, a blackletter title on the cover.', keep: true },
		{ name: 'Illuminated', note: 'Lapis blue and gold leaf, Cinzel capitals: the hours as an illuminated manuscript.', fonts: 'family=Cinzel:wght@500;700&family=EB+Garamond:ital@0;1', t: mk({ bg: '#f4ecd8', surface: '#fbf6e9', ink: '#1e1a2e', ink2: '#4f4860', line: '#e0d3b0', accent: '#1f3e8c', onAccent: '#fbf6e9', title: "'Cinzel', serif", titleW: 500, ui: "'EB Garamond', serif", cloth: '#1f3e8c', clothInk: '#f4ecd8', gilt: '#e2c06a', bookBody: "'EB Garamond', serif", accent2: '#e2c06a' }) },
		{ name: 'Dusk', note: 'Evening colours all day: plum dark, warm paper ink, a copper flame. Shippori Mincho; quiet for the practice.', fonts: 'family=Shippori+Mincho:wght@400;600', t: mk({ bg: '#1c1a24', surface: '#262330', ink: '#ece5d6', ink2: '#b2a998', line: '#37323f', accent: '#e08a5a', onAccent: '#1c1a24', title: "'Shippori Mincho', serif", titleW: 600, cloth: '#2b2636', clothInk: '#ece5d6', gilt: '#e0b67a', accent2: '#f2c27a' }) },
	] },
	cellarium: { page: 'Recipe', looks: [
		{ name: 'Cellar', note: 'Warm paper, Fraunces, a copper accent: the cellarer’s ledger.', keep: true },
		{ name: 'Farmhouse', note: 'Linen and sage green, Playfair Display: a country kitchen cookbook.', fonts: 'family=Playfair+Display:ital,wght@0,600;0,800;1,600', t: mk({ bg: '#f3efe6', surface: '#fffdf8', ink: '#22261f', ink2: '#555a4e', line: '#e2dccd', accent: '#3d6b4f', onAccent: '#fffdf8', title: "'Playfair Display', serif", titleW: 800, cloth: '#3d6b4f', clothInk: '#f3e1b0', gilt: '#f3e1b0', accent2: '#c4883c' }) },
		{ name: 'Chalkboard', note: 'A bistro’s board: dark slate, chalk white and mustard, a hand-lettered title.', fonts: 'family=Caveat+Brush', t: mk({ bg: '#1f2421', surface: '#2a302c', ink: '#f0eee6', ink2: '#b8bcb2', line: '#3a413c', accent: '#e8b04a', onAccent: '#1f2421', title: "'Caveat Brush', cursive", h1: 36, cloth: '#1f2421', clothInk: '#f0eee6', gilt: '#e8b04a', accent2: '#d0634a' }) },
	] },
	commonplace: { page: 'Today', looks: [
		{ name: 'Laid paper', note: 'IM Fell on laid paper, a red margin: the old commonplace book.', keep: true },
		{ name: 'Notebook', note: 'A black-covered notebook: cream, near-black ink, an orange ribbon. Newsreader; clean and quick.', fonts: 'family=Newsreader:ital,opsz,wght@0,6..72,500;1,6..72,500', t: mk({ bg: '#f6f1e4', surface: '#fffcf4', ink: '#1f1f1f', ink2: '#555048', line: '#e4dccb', accent: '#d04a1c', onAccent: '#fffcf4', title: "'Newsreader', serif", titleW: 500, cloth: '#1f1f1f', clothInk: '#e7dcc3', gilt: '#e7dcc3' }) },
		{ name: 'Index cards', coverSize: 44, note: 'Each list a card with a red rule, typewriter titles, cool desk grey. Good for lots of short lists.', fonts: 'family=Courier+Prime:wght@400;700', t: mk({ bg: '#e7ecf0', surface: '#ffffff', ink: '#1d2733', ink2: '#4d5a68', line: '#d0d8e0', accent: '#c0392b', onAccent: '#ffffff', title: "'Courier Prime', monospace", titleW: 700, radius: '3px', cloth: '#2c3e50', clothInk: '#f4f1ea', gilt: '#f4f1ea', accent2: '#2f6fb3' }) },
	] },
	reel: { page: 'Home', looks: [
		{ name: 'Intertitle', note: 'A silent film’s title card: black, cream letters, Limelight and gold stars.', keep: true },
		{ name: 'Deco', note: 'Midnight navy and champagne gold, Poiret One: a 1920s picture palace.', fonts: 'family=Poiret+One', t: mk({ bg: '#121722', surface: '#1b2232', ink: '#f2ead8', ink2: '#b4ad9c', line: '#2b3346', accent: '#e5c07b', onAccent: '#121722', title: "'Poiret One', sans-serif", titleW: 400, cloth: '#0d111a', clothInk: '#f2ead8', gilt: '#e5c07b', accent2: '#e5c07b' }) },
		{ name: 'Matinee', note: 'Light and showy: cream, red velvet, Abril Fatface, like a cinema programme.', fonts: 'family=Abril+Fatface', t: mk({ bg: '#f4ede1', surface: '#ffffff', ink: '#1a1a1a', ink2: '#5a524a', line: '#e3d8c6', accent: '#b3261e', onAccent: '#ffffff', title: "'Abril Fatface', serif", cloth: '#7a1c1a', clothInk: '#f2d59b', gilt: '#f2d59b', accent2: '#f2d59b' }) },
	] },
	rosetta: { page: 'Study', looks: [
		{ name: 'Teal', note: 'Alegreya on pale stone, a deep teal with a red label.', keep: true },
		{ name: 'Carved', note: 'Granite and ink, Cinzel capitals, a rust red: the stone itself.', fonts: 'family=Cinzel:wght@500;700&family=Alegreya:ital@0;1', t: mk({ bg: '#e8e4dc', surface: '#f5f2ec', ink: '#222222', ink2: '#52504c', line: '#d6d0c4', accent: '#8b2d1f', onAccent: '#f5f2ec', title: "'Cinzel', serif", titleW: 500, cloth: '#3a3734', clothInk: '#e8e4dc', gilt: '#d9cfbd', bookBody: "'Alegreya', serif" }) },
		{ name: 'Lab', note: 'A bright modern language lab: white, ultramarine, Space Grotesk. Most like a study app.', fonts: 'family=Space+Grotesk:wght@500;700', t: mk({ bg: '#ffffff', surface: '#f3f6fb', ink: '#0f1b2d', ink2: '#4a5568', line: '#e2e8f0', accent: '#3355ff', onAccent: '#ffffff', title: "'Space Grotesk', sans-serif", titleW: 700, radius: '14px', cloth: '#3355ff', clothInk: '#ffffff', gilt: '#ffffff', accent2: '#ff6b4a' }) },
	] },
};

export function looks() {
	const out = [];
	for (const b0 of BOOKS) {
		const spec = LOOKS[b0.id];
		spec.looks.forEach((L, li) => {
			const t = L.keep ? { ...b0.t, accent2: b0.t.accent2 || b0.t.accent } : L.t;
			const b = { ...b0, t, fonts: L.keep ? b0.fonts : L.fonts, coverSize: L.keep ? b0.coverSize : (L.coverSize || Math.min(56, Math.round(560 / Math.max(...b0.name.split(" ").map((w) => w.length))))) };
			const pal = { bg: t.bg, surface: t.surface, ink: t.ink, ink2: t.ink2, line: t.line, accent: t.accent, accent2: t.accent2 || t.accent, paper: t.surface };
			const art = ART[b0.id](pal);
			const banner = `<div style="margin: 10px 12px 0; border-radius: ${t.radius}; overflow: hidden; flex: none">${svg(art)}</div>`;
			// the cover device: a square cut from the banner
			const dev = grid(24, 24); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) dev[y][x] = art[y][x + 10];
			const bc = { ...b, deviceHtml: `<div style="border: 1px solid ${t.gilt}; padding: 4px">${svg(dev, 120)}</div>` };
			const tag = `${b0.file}-Look${li + 1}`;
			for (const sid of ['Cover', spec.page]) {
				const s0 = b0.screens.find((s) => s.id === sid);
				const s = { ...s0, bannerHtml: banner, banner: sid === 'Cover' ? s0.banner : true, h1size: L.t?.h1 || s0.h1size };
				const html = frame(bc, s, { prev: `${tag}-Cover.dc.html`, next: `${tag}-${spec.page}.dc.html`, n: sid === 'Cover' ? 1 : 2, of: 2 }, s.body(H(t), bc))
					.replace(/href="[A-Za-z]+-Contents\.dc\.html"/g, `href="${sid === 'Cover' ? `${tag}-${spec.page}` : `${tag}-Cover`}.dc.html"`);
				out.push({ file: `${tag}-${sid}.dc.html`, html, book: b0, look: L, li, sid });
			}
		});
	}
	return out;
}
