/** widgets.ts - the shared hand of every book: the dialect, lettering at any size, wood, buttons and rules. */
import { KANJI } from './kanji.ts';
import { HANGUL } from './hangul.ts';
import { Grid, shade, type Palette, type Rect } from './pterm.ts';
import { Pic } from './tiles.ts';
import { texturaGlyph } from './textura.ts';
import { face } from './face.ts';

export const CW = 8, CH = 16;

export interface Dialect {
	palette: Palette;
	ground: number; ink: number; dim: number; warn: number; accent: number; rule: number; good: number;
	/** The room behind the bookcase. */
	wall: number;
	dark: boolean;
}

export const LAMP: Dialect = {
	palette: ['#17100a', '#2f2114', '#6e5636', '#d3bd90', '#fbeecb', '#fff8e4', '#f4b942', '#d96a28', '#ff9a5c', '#7c2a1c', '#b4d482', '#34512a', '#8ab4dc', '#243a5e', '#5e3560', '#6e4626'],
	ground: 0, ink: 4, dim: 3, warn: 8, accent: 6, rule: 2, good: 10, wall: 0, dark: true
};

export const WOODCUT: Dialect = {
	palette: ['#17100b', '#46372a', '#a8916c', '#d9c9a4', '#f1e6cc', '#fbf4e2', '#c08a1e', '#b4561c', '#8c1c12', '#6e1810', '#5c7a3a', '#2f4a22', '#3a5c80', '#1f2f4c', '#4e2a50', '#6e4a28'],
	ground: 4, ink: 0, dim: 1, warn: 8, accent: 8, rule: 2, good: 11, wall: 4, dark: false
};

export const pic = (g: Grid) => new Pic(g, CW, CH);
export const rows8 = (b: Uint8Array) => Array.from({ length: CH }, (_, y) => Array.from({ length: CW }, (_, x) => b[y * CW + x] === 1));

/** Lettering at any whole size, placed by pixel. */
export function big(p: Pic, px: number, py: number, s: string, k: number) {
	for (const ch of s) {
		if (ch !== ' ') p.bitmap(px, py, rows8(face(ch)), k);
		px += CW * k;
	}
}
export function sideways(p: Pic, px: number, py: number, s: string) {
	const len = s.length * CW;
	[...s].forEach((ch, i) => {
		if (ch === ' ') return;
		const b = face(ch);
		for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (b[y * CW + x]) p.dot(px + y, py + len - 1 - (i * CW + x));
	});
}

export function blackletter(g: Grid, r: { x: number; y: number; w: number }, s: string, ink: number) {
	const rows = Array.from({ length: 12 }, () => '');
	for (const ch of s) {
		if (ch === ' ') { rows.forEach((_, i) => (rows[i] += '...')); continue; }
		const gl = texturaGlyph(ch, ch !== ch.toLowerCase())!;
		const wide = Math.max(...gl.map((v) => v.length));
		for (let y = 0; y < 12; y++) rows[y] += (gl[y] ?? '').padEnd(wide, '.') + '.';
	}
	const k = Math.max(1, Math.min(3, Math.floor((r.w * CW) / rows[0].length)));
	const p = pic(g);
	p.bitmap(r.x * CW + Math.floor((r.w * CW - rows[0].length * k) / 2), r.y * CH + 4, rows, k);
	p.ink(ink);
}

/** A sawn board: grain lines run its length and part round a knot. */
export function grain(g: Grid, r: Rect, bg: number, fg: number, seed: number, gap = 6) {
	g.fill(r, ' ', fg, bg);
	const p = pic(g);
	const x0 = r.x * CW, y0 = r.y * CH, w = r.w * CW, h = r.h * CH;
	const knots = Array.from({ length: Math.ceil((w * h) / 40000) }, (_, k) => ({ x: x0 + ((k * 211 + seed * 97 + 40) % w), y: y0 + ((k * 89 + seed * 41 + 9) % h) }));
	for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
		let v = y + 2.4 * Math.sin((x + seed * 40) / 53) + 1.4 * Math.sin((x + y * 3) / 29);
		let knot = false;
		for (const k of knots) {
			const dy = y - k.y, d = Math.hypot((x - k.x) / 2.6, dy);
			if (d < 6) knot = Math.round(d / 1.5) % 2 === 0;
			else if (d < 20) v += Math.sign(dy) * (20 - d) * 0.5;
		}
		const line = (((Math.round(v) % gap) + gap) % gap) === 0 && (x * 7 + Math.round(v) * 13) % 37 > 7;
		if (knot || line) p.dot(x, y);
	}
	p.ink(fg);
}

function board(g: Grid, s: Dialect, r: Rect) {
	if (s.dark) grain(g, r, 15, shade(15, 2), r.y);
	else grain(g, r, 4, 0, r.y, 5);
	const p = pic(g);
	p.rect(r.x * CW, r.y * CH, r.w * CW, 2);
	p.rect(r.x * CW, (r.y + r.h) * CH - 2, r.w * CW, 2);
	p.ink(s.dark ? 6 : 0);
}

// ---- widgets -------------------------------------------------------------------------------

export function button(g: Grid, s: Dialect, x: number, y: number, label: string, on = false): number {
	const n = label.length + 2;
	const bg = on ? s.accent : s.ground, fg = on ? (s.dark ? 0 : 5) : s.ink;
	g.fill({ x, y, w: n, h: 1 }, ' ', fg, bg);
	const p = pic(g);
	big(p, (x + 1) * CW, y * CH, label, 1);
	if (!on) {
		// a nailed tin label: a whole outline, its corners cut
		const px = x * CW + 2, py = y * CH, w = n * CW - 4;
		p.rect(px + 2, py, w - 4, 1);
		p.rect(px + 2, py + CH - 1, w - 4, 1);
		p.rect(px, py + 2, 2, CH - 4);
		p.rect(px + w - 2, py + 2, 2, CH - 4);
		p.dot(px + 1, py + 1); p.dot(px + w - 2, py + 1); p.dot(px + 1, py + CH - 2); p.dot(px + w - 2, py + CH - 2);
	}
	p.ink(fg);
	name(g, x, y, label);
	return x + n;
}

const names = new WeakMap<Grid, { x: number; y: number; label: string }[]>();
/** Note what is lettered at a cell when the letters were cut into tiles and cannot be read back. */
export function name(g: Grid, x: number, y: number, label: string) {
	let list = names.get(g);
	if (!list) names.set(g, list = []);
	list.push({ x, y, label });
}
export function forget(g: Grid) { names.delete(g); }
/** The cell of a word on the page: a button's label or plain lettering. */
export function find(g: Grid, label: string): { x: number; y: number } | null {
	const cut = names.get(g)?.find((n) => n.label === label);
	if (cut) return { x: cut.x, y: cut.y };
	const rows = g.toText().split('\n');
	for (let y = 0; y < rows.length; y++) { const x = rows[y].indexOf(label); if (x >= 0) return { x, y }; }
	return null;
}

/** Break prose into lines no longer than `w` cells. */
export function wrap(s: string, w: number): string[] {
	const out: string[] = [];
	let line = '';
	for (let word of s.split(/\s+/).filter(Boolean)) {
		while (word.length > w) { if (line) { out.push(line); line = ''; } out.push(word.slice(0, w)); word = word.slice(w); }
		if (!line) line = word;
		else if (line.length + 1 + word.length <= w) line += ' ' + word;
		else { out.push(line); line = word; }
	}
	if (line) out.push(line);
	return out;
}

export function rule(g: Grid, s: Dialect, x: number, y: number, w: number) {
	const p = pic(g);
	// a scored line, broken where the knife lifted
	for (let i = 0; i < w * CW; i++) if (i % 47 > 2) p.dot(x * CW + i, y * CH + 7);
	p.ink(s.rule);
}

export function heading(g: Grid, s: Dialect, x: number, y: number, w: number, label: string) {
	g.text(x, y, label, s.accent, s.ground);
	const p = pic(g);
	const from = (x + label.length + 1) * CW, to = (x + w) * CW;
	p.rect(from, y * CH + 6, to - from, 1);
	p.rect(from, y * CH + 9, to - from, 1);
	p.ink(s.rule);
}

/** The surface a screen is written on, with its edge; returns the space inside. */
export function leaf(g: Grid, s: Dialect, r: Rect): Rect {
	g.fill(r, ' ', s.ink, s.ground);
	const sides = [{ x: r.x, y: r.y, w: 1, h: r.h }, { x: r.x + r.w - 1, y: r.y, w: 1, h: r.h }];
	for (const side of sides) {
		g.fill(side, ' ', s.ink, s.dark ? 15 : s.ground);
		const p = pic(g);
		const x = side.x * CW, y0 = side.y * CH, h = side.h * CH;
		if (s.dark) {
			// the oak frame: grain running down it, a brass nail every so often
			for (let y = y0; y < y0 + h; y++) for (const dx of [1, 5]) if ((y + dx * 31) % 53 > 6) p.dot(x + dx + Math.round(Math.sin(y / 31 + dx)), y);
			p.ink(shade(15, 2));
			for (let y = y0 + 6; y < y0 + h - 6; y += 96) p.rect(x + 2, y, 4, 4);
			p.ink(6);
		} else {
			// a relief block's border: gouge cuts left in the margin
			p.rect(x + 1, y0, 2, h);
			for (let y = y0; y < y0 + h - 8; y += 8) for (let i = 0; i < 4; i++) p.rect(x + 4, y + i + 2, 4 - i, 1);
			p.ink(0);
		}
	}
	return { x: r.x + 1, y: r.y, w: r.w - 2, h: r.h };
}


/** A kanji mark (src/core/kanji.ts) or a Hangeul letter or block (src/core/hangul.ts) across two cells, in one ink. Returns the cell after it. */
export function mark(g: Grid, x: number, y: number, ch: string, ink: number): number {
	const rows = KANJI[ch] ?? HANGUL[ch];
	if (!rows) { g.text(x, y, '?', ink); return x + 2; }
	const p = pic(g);
	p.bitmap(x * CW, y * CH, rows);
	p.ink(ink);
	name(g, x, y, ch);
	return x + 2;
}

/** A Hangeul or kanji word as marks, `k` art pixels to a glyph pixel (1 or 2). Returns the cell after it. */
export function marks(g: Grid, x: number, y: number, text: string, ink: number, k = 1): number {
	const p = pic(g);
	[...text].forEach((ch, i) => { const rows = KANJI[ch] ?? HANGUL[ch]; if (rows) p.bitmap((x + i * 2 * k) * CW, y * CH, rows, k); });
	p.ink(ink);
	return x + [...text].length * 2 * k;
}
