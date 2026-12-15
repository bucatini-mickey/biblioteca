// Round two of the looks, after the first set of notes: the chosen looks with better banners,
// and new looks where nothing landed yet (Horarium, Rosetta), a mix for Cellarium, names for Commonplace.
import { BOOKS } from './flow-books.mjs';
import { H, frame } from './flow-kit.mjs';
import { grid, svg, rng, mk, LOOKS } from './flow-looks.mjs';

const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => '#' + hx(a).map((v, i) => Math.round(v + (hx(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

// a shaded blob: light from the top left, four tones
function blob(g, cx, cy, rx, ry, base, bg, r, opts = {}) {
	const tones = [base, mix(base, bg, 0.22), mix(base, bg, 0.42), mix(base, bg, 0.62)];
	const wob = Array.from({ length: 16 }, () => 1 + (r() - 0.5) * 0.18);
	const inside = (x, y) => { const a = Math.atan2(y - cy, x - cx); const k = wob[((Math.round((a + Math.PI) / (2 * Math.PI) * 16)) % 16)]; return ((x - cx) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2 <= 1; };
	for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
		if (!inside(x, y)) { if (opts.shadow && inside(x - 2, y - 1) && y >= cy) g.set(x, y, opts.shadow); continue; }
		const l = -0.55 * (x - cx) / rx - 0.85 * (y - cy) / ry;
		g.set(x, y, tones[l > 0.6 ? 3 : l > 0.15 ? 2 : l > -0.4 ? 1 : 0]);
	}
	return inside;
}

export const ART2 = {
	// raked gravel that rings each stone, stones with real shading and a little moss, a vermilion seal
	stones(p) {
		const g = grid(96, 24), r = rng(5);
		const S = [[23, 13, 9, 5.5], [52, 15, 5, 3.4], [74, 12, 7, 4.4]];
		const groove = mix(p.bg, p.ink, 0.16), ridge = mix(p.bg, '#ffffff', 0.45);
		for (let y = 0; y < 24; y++) for (let x = 0; x < 96; x++) {
			let d = 99; for (const [cx, cy, rx, ry] of S) d = Math.min(d, (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * (rx + ry) / 2);
			const k = d < 8 ? Math.floor(d) : Math.round(y + Math.sin(x / 9) * 0.7);
			const m = ((k % 3) + 3) % 3;
			g.set(x, y, m === 0 ? groove : p.bg);
		}
		const shadow = mix(p.bg, p.ink, 0.3);
		S.forEach(([cx, cy, rx, ry], i) => {
			const ins = blob(g, cx, cy, rx, ry, p.ink, p.bg, r, { shadow });
			if (i === 0) for (let y = cy - ry; y < cy - ry + 3; y++) for (let x = cx - rx; x < cx + 2; x++) if (ins(x, y) && r() < 0.55) g.set(x, y, r() < 0.5 ? '#6b7d3c' : '#8a9a4e');
		});
		g.rect(86, 2, 7, 7, p.accent); [[87, 3], [88, 3], [89, 3], [91, 3], [87, 5], [89, 5], [90, 5], [91, 5], [88, 7], [90, 7], [91, 7]].forEach(([x, y]) => g.set(x, y, mix(p.accent, '#ffffff', 0.7)));
		return g;
	},
	// a forest floor with proper species: a cep, fly agarics, a hedgehog fungus, a fern
	fungi(p) {
		const g = grid(96, 24), r = rng(9);
		g.fill2(p.bg);
		
		const soil = mix('#5a4630', p.bg, 0.2), litter = ['#8a5a2a', '#b07a3a', '#6b4a2a', '#9a8a4a', '#4f6b33'];
		g.rect(0, 20, 96, 4, soil); for (let i = 0; i < 140; i++) g.set(r() * 96, 19 + r() * 5, litter[i % 5]);
		const stem = (x, top, w, h, c) => { for (let y = top; y < top + h; y++) { const ww = w + (y > top + h - 3 ? 1 : 0); g.rect(x - Math.floor(ww / 2), y, ww, 1, c); g.set(x + Math.ceil(ww / 2) - 1, y, mix(c, '#5a4630', 0.25)); } };
		const cap = (x, y, rx, ry, c, spots) => { for (let j = -ry; j <= 0; j++) for (let i = -rx; i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) { const l = -0.5 * i / rx - 0.9 * j / ry; g.set(x + i, y + j, l > 0.75 ? mix(c, '#ffffff', 0.25) : l < 0.1 ? mix(c, '#000000', 0.25) : c); } g.rect(x - rx + 1, y + 1, 2 * rx - 1, 1, mix(c, '#000000', 0.4)); if (spots) for (let k = 0; k < spots; k++) g.set(x + Math.round((r() - 0.5) * rx * 1.4), y - Math.round(r() * ry * 0.8), '#f4eee0'); };
		// fern
		for (let i = 0; i < 16; i++) { const x = 3 + i * 0.5, y = 19 - i; g.set(x, y, '#4f6b33'); if (i > 2 && i % 2) { g.rect(x - 3, y, 3, 1, '#5f7d3c'); g.rect(x + 1, y + 1, 3, 1, '#5f7d3c'); } }
		// cep
		stem(18, 12, 6, 8, '#e9dcc0'); cap(18, 12, 8, 5, '#7a4a26');
		// fly agarics, a big and a young one
		stem(31, 11, 2, 9, '#f2ece0'); g.rect(29, 13, 5, 1, '#f2ece0'); cap(31, 11, 5, 3, '#b8322a', 6);
		stem(37, 16, 2, 4, '#f2ece0'); cap(37, 16, 3, 2, '#c4422a', 2);
		// hedgehog fungus
		stem(52, 14, 3, 6, '#ecdcc0'); cap(52, 14, 6, 3, '#d9a865');
		// a troop of little brown caps
		[[62, 17, 2], [65, 16, 3], [69, 17, 2], [72, 18, 1]].forEach(([x, y, s]) => { stem(x, y, 1, 20 - y, '#d8c9a8'); cap(x, y, s + 1, Math.max(1, s - 1), '#8a5a2a'); });
		// another cep and grass
		stem(84, 13, 5, 7, '#e9dcc0'); cap(84, 13, 7, 4, '#6a3e20');
		for (let i = 0; i < 18; i++) { const x = Math.floor(r() * 96), h = 2 + Math.floor(r() * 3); g.rect(x, 20 - h, 1, h, '#5f7d3c'); }
		return g;
	},
	// a deco sunburst with stepped wings
	fan(p) {
		const g = grid(96, 24); g.fill2(p.bg);
		const dim = mix(p.accent, p.bg, 0.65);
		for (let y = 0; y < 24; y++) for (let x = 20; x < 76; x++) { const dx = x - 48, dy = 23 - y, rr = Math.hypot(dx, dy); if (dy < 0) continue; const a = Math.atan2(dy, dx); if (rr < 5) g.set(x, y, p.accent); else if (rr < 20) g.set(x, y, Math.floor(a / (Math.PI / 13)) % 2 ? p.accent : dim); else if (rr < 21.2) g.set(x, y, p.accent); }
		for (let s = 0; s < 4; s++) { const y = 6 + s * 4, w = 16 - s * 3; g.rect(2 + s * 3, y, w, 1, p.accent); g.rect(94 - s * 3 - w, y, w, 1, p.accent); }
		g.rect(0, 23, 96, 1, p.accent);
		[[8, 2], [14, 4], [84, 3], [90, 1]].forEach(([x, y]) => g.set(x, y, p.ink));
		return g;
	},
	// a printed page: a red initial, red hour marks, two columns of black text
	breviary(p) {
		const g = grid(96, 24), r = rng(4); g.fill2(p.bg);
		g.rect(3, 2, 14, 14, p.accent); const L = [[0, 0, 1, 10], [7, 0, 1, 10], [0, 4, 8, 1]]; L.forEach(([x, y, w, h]) => g.rect(6 + x, 4 + y, w, h, p.bg));
		const line = (x0, x1, y) => { let x = x0; while (x < x1) { const w = 2 + Math.floor(r() * 5); g.rect(x, y, Math.min(w, x1 - x), 1, p.ink); x += w + 1; } };
		for (let y = 3; y < 23; y += 3) { line(y < 17 ? 20 : 3, 52, y); line(58, 93, y); }
		[[58, 3], [58, 12], [20, 9], [3, 21]].forEach(([x, y]) => { g.rect(x, y, 3, 1, p.bg); g.rect(x, y - 1, 2, 3, p.accent); });
		g.rect(55, 1, 1, 22, mix(p.bg, p.ink, 0.2));
		return g;
	},
	// the sun's arc over the day, its place now, the hours ticked on the horizon
	almanac(p) {
		const g = grid(96, 24); const sky = [mix(p.bg, p.accent2, 0.05), mix(p.bg, p.accent2, 0.14), mix(p.bg, p.accent2, 0.24)];
		for (let y = 0; y < 19; y++) g.rect(0, y, 96, 1, sky[Math.floor(y / 7)]);
		for (let x = 0; x < 96; x++) { const h = 19 - Math.round(1.5 + Math.sin(x / 11) * 1.5 + Math.sin(x / 5) * 0.6); g.rect(x, h, 1, 24 - h, p.ink2); g.set(x, h, mix(p.ink2, p.bg, 0.4)); }
		for (let i = 0; i <= 40; i++) { const t = i / 40, x = 8 + t * 80, y = 18 - Math.sin(t * Math.PI) * 15; if (i % 2 === 0) g.set(x, y, p.ink2); }
		for (let h = 0; h <= 8; h++) g.rect(8 + h * 10, 21, 1, 2, p.bg);
		const t = 0.3, sx = 8 + t * 80, sy = 18 - Math.sin(t * Math.PI) * 15; g.ell(sx, sy, 3.2, 3.2, p.accent);
		for (let a = 0; a < 8; a++) { const an = a * Math.PI / 4; g.set(sx + Math.cos(an) * 5, sy + Math.sin(an) * 5, p.accent); }
		return g;
	},
	// a station clock at terce between two enamel signs
	enamel(p) {
		const g = grid(96, 24); g.fill2(p.bg);
		[[3, 30], [63, 30]].forEach(([x, w]) => { g.rect(x, 7, w, 10, p.accent); g.rect(x + 1, 8, w - 2, 1, p.bg); g.rect(x + 1, 15, w - 2, 1, p.bg); for (let i = x + 4; i < x + w - 4; i += 3) g.rect(i, 11, 2, 2, p.bg); });
		g.ell(48, 12, 11.4, 11.4, p.ink); g.ell(48, 12, 10, 10, '#fbf9f2');
		for (let h = 0; h < 12; h++) { const a = h * Math.PI / 6; for (let k = 7.5; k < 9.5; k += 0.5) g.set(48 + Math.cos(a) * k, 12 + Math.sin(a) * k, p.ink); }
		for (let k = 0; k < 7; k++) g.set(48 - k * 0.98, 12, p.ink); for (let k = 0; k < 8.5; k++) g.set(48, 12 - k, p.ink);
		for (let k = -2; k < 8; k++) g.set(48 + k * 0.5, 12 + k * 0.87, p.accent2); g.ell(48, 12, 1.2, 1.2, p.accent2);
		return g;
	},
	// one shelf of many kitchens: jar, clay pot, oil bottle, tin, basket, rice sack, mortar
	shelf(p) {
		const g = grid(96, 24), r = rng(2); g.fill2(p.bg);
		g.rect(0, 20, 96, 2, mix('#7a5230', p.bg, 0.1)); g.rect(0, 22, 96, 2, mix('#5a3a20', p.bg, 0.1));
		const glass = mix('#cfe0d8', p.bg, 0.3);
		g.rect(3, 9, 9, 11, glass); g.rect(4, 7, 7, 2, p.ink2); for (let i = 0; i < 40; i++) g.set(4 + r() * 7, 12 + r() * 8, ['#7a5a3a', '#5a4a2a', '#9a7a4a'][i % 3]); g.rect(4, 10, 1, 8, '#ffffff');
		const pot = '#b5653a'; g.ell(20, 15, 6, 5, pot); g.rect(17, 8, 7, 3, pot); g.rect(16, 8, 9, 1, mix(pot, '#000000', 0.3)); g.rect(15, 15, 11, 1, mix(pot, '#ffffff', 0.3)); g.rect(18, 19, 5, 1, mix(pot, '#000000', 0.3));
		g.rect(29, 7, 5, 13, '#8a8a3a'); g.rect(30, 3, 3, 4, '#8a8a3a'); g.rect(30, 2, 3, 1, p.ink); g.rect(29, 12, 5, 4, '#efe3c0'); g.rect(30, 8, 1, 3, '#c4c47a');
		g.rect(38, 10, 9, 10, '#c0392b'); g.rect(38, 13, 9, 3, '#f2d36b'); g.rect(38, 10, 9, 1, '#8a8a8a'); g.rect(38, 19, 9, 1, '#8a8a8a');
		for (let y = 12; y < 20; y++) for (let x = 50; x < 62; x++) g.set(x, y, (x + y) % 2 ? '#c4a060' : '#9a7a40'); g.rect(50, 11, 12, 1, '#7a5a30'); g.ell(52, 11, 1.4, 1.4, '#d0634a'); g.ell(56, 10, 1.6, 1.6, '#e8b04a'); g.ell(59, 11, 1.4, 1.4, '#6b8a3a');
		g.rect(65, 9, 10, 11, '#efe8d8'); g.rect(67, 6, 6, 3, '#efe8d8'); g.rect(66, 8, 8, 1, '#a07a4a'); g.rect(66, 13, 8, 3, '#3d6b4f'); g.rect(74, 10, 1, 10, '#d8cfb8');
		g.ell(84, 17, 6, 3, '#7a7a74'); g.rect(78, 14, 13, 1, '#5a5a54'); for (let k = 0; k < 9; k++) g.rect(86 + k * 0.6, 14 - k, 2, 1, '#9a7a4a');
		return g;
	},
	// a market table: heaps of spice in bowls
	market(p) {
		const g = grid(96, 24), r = rng(6); g.fill2(p.bg);
		for (let y = 17; y < 24; y++) for (let x = 0; x < 96; x++) g.set(x, y, (Math.floor(x / 4) + Math.floor(y / 2)) % 2 ? mix(p.accent2, p.bg, 0.55) : mix(p.accent2, p.bg, 0.75));
		const heaps = ['#e0a526', '#b8321e', '#7d9a4a', '#c4542a', '#3a302a', '#d9c7a0', '#9a4a8a'];
		heaps.forEach((c, i) => { const x = 8 + i * 13; for (let j = 0; j < 6; j++) for (let k = -6; k <= 6; k++) if ((k / 6) ** 2 + (j / 6) ** 2 <= 1) g.set(x + k, 16 + j, j === 0 ? mix('#5a3a20', p.bg, 0.1) : '#7a5230'); for (let j = 0; j < 6; j++) for (let k = -5; k <= 5; k++) if ((k / 5) ** 2 + (j / 6) ** 2 <= 1) g.set(x + k, 15 - j, r() < 0.15 ? mix(c, '#ffffff', 0.3) : r() < 0.15 ? mix(c, '#000000', 0.25) : c); });
		return g;
	},
	// an open book from above: a ticked list on the left, a ribbon on the right
	agenda(p) {
		const g = grid(96, 24); g.fill2(mix(p.bg, p.ink, 0.12));
		g.rect(6, 1, 84, 22, p.surface); g.rect(47, 1, 2, 22, mix(p.surface, p.ink, 0.18)); g.rect(6, 22, 84, 1, mix(p.surface, p.ink, 0.25));
		[[4, 1, 18], [9, 1, 14], [14, 0, 20], [19, 0, 11]].forEach(([y, done, w]) => { g.rect(10, y - 1, 3, 3, p.ink2); g.set(11, y, p.surface); if (done) { g.set(10, y - 1, p.accent); g.set(11, y, p.accent); g.set(12, y - 1, p.accent); g.set(13, y - 2, p.accent); } g.rect(16, y, w, 1, done ? mix(p.ink2, p.surface, 0.5) : p.ink2); });
		for (let y = 4; y < 22; y += 3) g.rect(53, y, 28 - (y % 7), 1, mix(p.ink2, p.surface, 0.3));
		g.rect(84, 0, 3, 24, p.accent); g.set(84, 23, mix(p.bg, p.ink, 0.12)); g.set(86, 23, mix(p.bg, p.ink, 0.12));
		return g;
	},
	// a stack of index cards, tabbed, with a clip
	cards(p) {
		const g = grid(96, 24); g.fill2(p.bg);
		[[14, 6, mix(p.surface, p.ink, 0.12)], [10, 4, mix(p.surface, p.ink, 0.06)], [6, 2, p.surface]].forEach(([x, y, c], i) => { g.rect(x, y, 64, 20 - y + 2, c); g.rect(x + 8 + i * 18, y - 2, 14, 2, i === 2 ? p.accent : i === 1 ? p.accent2 : mix(p.ink2, p.bg, 0.4)); });
		g.rect(6, 6, 64, 1, p.accent); for (let y = 10; y < 22; y += 3) g.rect(6, y, 64, 1, mix(p.accent2, p.surface, 0.6));
		g.rect(10, 4, 30, 1, p.ink);
		[[12, 9, 1], [12, 12, 0], [12, 15, 0]].forEach(([x, y, d]) => { g.rect(x, y - 1, 3, 3, p.ink2); g.set(x + 1, y, p.surface); if (d) g.set(x + 1, y, p.accent); g.rect(x + 5, y, 20 + y, 1, p.ink2); });
		g.rect(58, 0, 3, 9, '#9aa3ad'); g.rect(59, 1, 1, 7, p.bg);
		
		return g;
	},
	// flashcards: a glyph, an arrow, its reading
	flash(p) {
		const g = grid(96, 24), r = rng(13); g.fill2(p.bg);
		[[6, p.surface], [54, p.surface]].forEach(([x, c], i) => { g.rect(x + 1, 3, 36, 19, mix(p.bg, p.ink, 0.1)); g.rect(x, 2, 36, 19, c); g.rect(x, 2, 36, 1, i ? p.accent2 : p.accent); });
		const glyph = [[0, 0, 9, 1], [4, 0, 1, 11], [0, 5, 9, 1], [1, 8, 3, 1], [6, 7, 3, 1], [0, 10, 3, 1], [6, 10, 3, 1]]; glyph.forEach(([x, y, w, h]) => g.rect(19 + x, 6 + y, w, h, p.ink));
		for (let k = 0; k < 8; k++) g.rect(44 + k, 11, 1, 1, p.ink2); g.set(50, 10, p.ink2); g.set(50, 12, p.ink2); g.set(49, 9, p.ink2); g.set(49, 13, p.ink2);
		let x = 59; while (x < 85) { const w = 2 + Math.floor(r() * 4); g.rect(x, 9, w, 3, p.ink); x += w + 1; } g.rect(59, 15, 18, 1, p.ink2);
		return g;
	},
	// a map: sea, coasts, pins and a dotted route between them
	atlas(p) {
		const g = grid(96, 24), r = rng(21); const sea = p.bg, land = '#eadcb4';
		for (let y = 0; y < 24; y++) for (let x = 0; x < 96; x++) { const v = Math.sin(x / 7.3) + Math.sin(y / 4.1 + x / 13) + Math.sin((x + y) / 9.7) * 0.8; g.set(x, y, v > 0.6 ? land : (y % 6 === 0 && x % 4 < 2) ? mix(sea, p.ink, 0.08) : sea); }
		for (let y = 1; y < 24; y++) for (let x = 1; x < 96; x++) if (g[y][x] === land && (g[y - 1][x] !== land || g[y][x - 1] !== land)) g[y][x] = mix(land, p.ink, 0.35);
		const pins = [[10, 7], [30, 16], [49, 6], [70, 15], [87, 8]];
		for (let i = 0; i < pins.length - 1; i++) { const [a, b] = pins[i], [c, d] = pins[i + 1]; for (let t = 0; t <= 1; t += 0.05) if (Math.round(t * 20) % 2 === 0) g.set(a + (c - a) * t, b + (d - b) * t - Math.sin(t * Math.PI) * 3, p.accent); }
		pins.forEach(([x, y], i) => { g.ell(x, y - 2, 1.6, 1.6, i === 2 ? p.accent2 : p.accent); g.set(x, y, p.ink); });
		return g;
	},
	// speech bubbles in different scripts
	bubbles(p) {
		const g = grid(96, 24), r = rng(17); g.fill2(p.bg);
		const bub = (x, y, w, h, c, tail) => { g.rect(x + 1, y, w - 2, h, c); g.rect(x, y + 1, w, h - 2, c); g.rect(tail ? x + w - 5 : x + 3, y + h, 2, 2, c); g.set(tail ? x + w - 4 : x + 2, y + h + 2, c); };
		bub(3, 2, 28, 9, p.surface); bub(36, 9, 26, 9, p.accent, 1); bub(66, 3, 27, 9, p.surface); bub(8, 14, 22, 7, mix(p.accent2, p.bg, 0.1));
		let x = 6; while (x < 28) { const w = 1 + Math.floor(r() * 3); g.rect(x, 5, w, 3, p.ink); x += w + 1; }
		for (let k = 0; k < 4; k++) { g.rect(40 + k * 5, 12, 4, 1, p.bg); g.rect(41 + k * 5, 12, 1, 4, p.bg); g.rect(43 + k * 5, 14, 1, 2, p.bg); }
		for (let k = 0; k < 4; k++) { g.ell(71 + k * 6, 7, 2, 2, p.ink, true); g.rect(70 + k * 6, 9, 3, 1, p.ink); }
		for (let k = 0; k < 6; k++) { g.rect(11 + k * 3, 16, 2, 1, p.ink); g.set(11 + k * 3, 17, p.ink); }
		return g;
	},
};

const t0 = (id) => BOOKS.find((b) => b.id === id).t;
export const R2 = {
	dispatch: { head: 'Kept A (Sumi). The stones are redrawn: shaded, moss on the big one, the gravel raked in rings round each stone, and a seal stamp instead of the red ring.', page: 'Task', looks: [
		{ name: 'Sumi, new stones', art: 'stones', from: 'keep', note: 'Same look as A. Shading, moss and raked rings in the banner; the cover device is the big stone.' },
	] },
	sylva: { head: 'Kept A (Herbarium). The fungi are drawn as species now: a cep, fly agarics, a hedgehog, a troop of little brown caps, and a fern.', page: 'Species', looks: [
		{ name: 'Herbarium, new plate', art: 'fungi', from: 'keep', note: 'Same look as A, with a proper forest-floor banner. This is the level of drawing to aim for in the Atelier.' },
	] },
	horarium: { head: 'Nothing landed yet, so three new directions: printed, astronomical, mechanical.', page: 'Work', looks: [
		{ name: 'Breviary', art: 'breviary', devX: 2, note: 'A printed book of hours: black text, red rubrics and a red initial, white paper. Two colours only. EB Garamond.', fonts: 'family=EB+Garamond:ital,wght@0,400;0,600;1,400', t: mk({ bg: '#fbf8f1', surface: '#ffffff', ink: '#161412', ink2: '#5a544c', line: '#e6dfd2', accent: '#b4261c', onAccent: '#ffffff', title: "'EB Garamond', serif", titleW: 600, ui: "'EB Garamond', serif", radius: '2px', cloth: '#161412', clothInk: '#f2ead8', gilt: '#d8483a' }) },
		{ name: 'Almanac', art: 'almanac', devX: 20, note: 'The day as the sun’s arc: where it is now, the hours ticked along the horizon. Sky blue and ochre, Spectral. Ties the hours to daylight.', fonts: 'family=Spectral:ital,wght@0,500;0,700;1,500', t: mk({ bg: '#f2f1ea', surface: '#fbfaf5', ink: '#1d2a3a', ink2: '#56616e', line: '#dcdcd0', accent: '#d8912b', onAccent: '#1d2a3a', title: "'Spectral', serif", titleW: 500, cloth: '#24405e', clothInk: '#f2f1ea', gilt: '#e8b25a', accent2: '#3d6e9e' }) },
		{ name: 'Enamel', art: 'enamel', devX: 36, note: 'A station clock and enamel signs: cream, deep green, a red second hand. Barlow Condensed. Plain, punctual, a timetable for the day.', fonts: 'family=Barlow+Condensed:wght@500;700', t: mk({ bg: '#f2efe6', surface: '#fbf9f2', ink: '#151a17', ink2: '#4c544f', line: '#dcd8cc', accent: '#1f4d3a', onAccent: '#f2efe6', title: "'Barlow Condensed', sans-serif", titleW: 700, ui: "'Inter', system-ui, sans-serif", radius: '6px', cloth: '#1f4d3a', clothInk: '#f2efe6', gilt: '#f2efe6', accent2: '#c8312a', h1: 34 }) },
	] },
	cellarium: { head: 'A and B mixed. The shelf now holds vessels from many kitchens (glass jar, clay pot, oil, a tin, a basket of chillies, a rice sack, a mortar), so no one cuisine owns the look.', page: 'Recipe', looks: [
		{ name: 'Cellar + sage', art: 'shelf', devX: 12, note: 'A’s warm paper and Fraunces, B’s sage green for actions, copper kept for accents.', fonts: 'family=Fraunces:opsz,wght@9..144,400;9..144,600', t: mk({ ...t0('cellarium'), accent: '#3d6b4f', onAccent: '#fffdf8', accent2: '#a4532a', cloth: '#6b3a1f', gilt: '#e9c99a', clothInk: '#f3e6cf' }) },
		{ name: 'Market', art: 'market', devX: 2, note: 'B’s Playfair and linen, A’s rust: heaps of spice on a market cloth. Warm, busy, works for any cuisine. Recipes could carry a cuisine tag.', fonts: 'family=Playfair+Display:ital,wght@0,600;0,800;1,600', t: mk({ bg: '#f3efe6', surface: '#fffdf8', ink: '#22261f', ink2: '#555a4e', line: '#e2dccd', accent: '#9c3f1f', onAccent: '#fffdf8', title: "'Playfair Display', serif", titleW: 800, cloth: '#3d6b4f', clothInk: '#f3e1b0', gilt: '#f3e1b0', accent2: '#3d6b4f' }) },
	] },
	commonplace: { head: 'A and C, renamed, with pictures that say what they are. The old banner was a ruled page, a quill and an inkpot; it did not read. Other names to consider: Daybook, Vade Mecum, Marginalia.', page: 'Today', looks: [
		{ name: 'Agenda (A)', art: 'agenda', devX: 6, rename: 'Agenda', line: 'Things to be done', sub: 'Today, soon, and some day', from: 'keep', note: '“Agenda” is Latin for “things to be done”, which is exactly the book, and it sits with Horarium and Cellarium. Picture: an open book with a ticked list and a ribbon.' },
		{ name: 'Memoranda (C)', art: 'cards', devX: 4, rename: 'Memoranda', line: 'Things to be remembered', sub: 'Lists, plans and notes, a card to each', from: 2, coverSize: 40, note: '“Memoranda”: things to be remembered, also Latin. Picture: a tabbed stack of index cards (Today, ASAP, Later) with a clip.' },
	] },
	reel: { head: 'Kept B (Deco). The banner is now a deco sunburst with stepped wings, not a film strip.', page: 'Home', looks: [
		{ name: 'Deco, sunburst', art: 'fan', devX: 36, from: 1, note: 'Same look as B with a picture-palace sunburst. The cover device is the fan.' },
	] },
	rosetta: { head: 'Three new ideas: C made quieter, a map, and a pocket phrasebook.', page: 'Study', looks: [
		{ name: 'Lab, quiet', art: 'flash', devX: 10, note: 'C toned down: warm off-white, ink blue, coral only for small things. Space Grotesk titles. Flashcards in the banner.', fonts: 'family=Space+Grotesk:wght@500;700', t: mk({ bg: '#f7f6f2', surface: '#ffffff', ink: '#1b2333', ink2: '#5a6272', line: '#e6e3dc', accent: '#2b4a8b', onAccent: '#ffffff', title: "'Space Grotesk', sans-serif", titleW: 700, radius: '12px', cloth: '#1f3260', clothInk: '#f7f6f2', gilt: '#f7f6f2', accent2: '#e8735a' }) },
		{ name: 'Atlas', art: 'atlas', devX: 38, note: 'An old school atlas: pale sea, sand coasts, a red route between the languages you study. Spectral. Good if languages are places you go.', fonts: 'family=Spectral:ital,wght@0,500;0,700;1,500', t: mk({ bg: '#e3ecee', surface: '#f8f6ef', ink: '#1f2d3a', ink2: '#52606c', line: '#cfdadc', accent: '#b8392b', onAccent: '#ffffff', title: "'Spectral', serif", titleW: 500, cloth: '#2c4a5a', clothInk: '#f3ecd9', gilt: '#e6cf9a', accent2: '#d9a441' }) },
		{ name: 'Phrasebook', art: 'bubbles', devX: 4, note: 'A pocket phrasebook: red cloth, white pages, speech bubbles in several scripts. Source Serif. Friendly and practical.', fonts: 'family=Source+Serif+4:ital,opsz,wght@0,8..60,600;1,8..60,500', t: mk({ bg: '#fbf7f0', surface: '#ffffff', ink: '#1e1b18', ink2: '#5e5750', line: '#ebe3d6', accent: '#b8322a', onAccent: '#ffffff', title: "'Source Serif 4', serif", titleW: 600, cloth: '#b8322a', clothInk: '#fff7e8', gilt: '#fff7e8', accent2: '#f2c14e' }) },
	] },
};

// one look of one book: its cover and key screen as artboards
export function makeLook(b0, L, li, tag, page, sids = ['Cover', page]) {
	const out = [];
	const L1 = L.from === undefined ? null : L.from === 'keep' ? LOOKS[b0.id].looks[0] : LOOKS[b0.id].looks[L.from];
	const t = L.t || (L1.keep ? { ...b0.t, accent2: b0.t.accent2 || b0.t.accent } : L1.t);
	const fonts = L.fonts || (L1.keep ? b0.fonts : L1.fonts);
	const name = L.rename || b0.name;
	const coverSize = L.coverSize || (L1?.keep && !L.rename ? b0.coverSize : Math.min(56, Math.round(560 / Math.max(...name.split(' ').map((w) => w.length)))));
	const b = { ...b0, name, t, fonts, coverSize, coverLine: L.line, coverSub: L.sub };
	const pal = { bg: t.bg, surface: t.surface, ink: t.ink, ink2: t.ink2, line: t.line, accent: t.accent, accent2: t.accent2 || t.accent };
	const art = ART2[L.art](pal);
	const banner = `<div style="margin: 10px 12px 0; border-radius: ${t.radius}; overflow: hidden; flex: none">${svg(art)}</div>`;
	const dx = L.devX ?? 10; const dev = grid(24, 24); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) dev[y][x] = art[y][x + dx];
	const bc = { ...b, deviceHtml: `<div style="border: 1px solid ${t.gilt}; padding: 4px">${svg(dev, 120)}</div>` };
	for (const sid of sids) {
		const s0 = b0.screens.find((s) => s.id === sid);
		const s = { ...s0, bannerHtml: banner, banner: sid === 'Cover' ? s0.banner : true, h1size: t.h1 || s0.h1size };
		const one = sids.length === 1;
		const html = frame(bc, s, { prev: `${tag}-Cover.dc.html`, next: `${tag}-${page}.dc.html`, n: sid === 'Cover' ? 1 : 2, of: one ? 1 : 2 }, s.body(H(t), bc))
			.replace(/href="[A-Za-z]+-Contents\.dc\.html"/g, `href="${one ? `${tag}-Cover` : sid === 'Cover' ? `${tag}-${page}` : `${tag}-Cover`}.dc.html"`);
		out.push({ file: `${tag}-${sid}.dc.html`, html, book: b0, look: L, li, sid });
	}
	return out;
}

export function looks2() {
	const out = [], heads = {};
	for (const b0 of BOOKS) {
		const spec = R2[b0.id]; heads[b0.id] = spec.head;
		spec.looks.forEach((L, li) => out.push(...makeLook(b0, L, li, `${b0.file}-R2-${li + 1}`, spec.page)));
	}
	return { out, heads };
}
