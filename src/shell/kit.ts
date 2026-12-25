/**
 * kit.ts - what every book does on a page: the corner that leads out, the dock at the bottom that holds the
 * book's sections, a button with a finger's worth of room, and lists and running text that turn their pages
 * when they will not fit. Nothing scrolls.
 */
import type { Grid, Rect } from '../core/pterm.ts';
import { big, button, name, pic, rule, wrap, CW, CH, type Dialect } from '../core/widgets.ts';
import type { Host } from './book.ts';

export interface Block { text: string; ink?: number; gap?: boolean; indent?: number }

export interface Way { label: string; tap: () => void }

/**
 * The top corner, a row clear of the screen's edge: three small books lead to the shelf, and beside them,
 * deeper inside a book, the way back.
 */
export function corner(g: Grid, s: Dialect, x: number, y: number, library: () => void, back?: Way) {
	const p = pic(g), px = x * CW, py = y * CH;
	p.rect(px, py + 3, 4, 11);
	p.rect(px + 5, py + 1, 4, 13);
	p.rect(px + 10, py + 5, 4, 9);
	p.rect(px, py + 15, 15, 1);
	p.ink(s.accent);
	g.text(x + 3, y, 'Library', s.dim, s.ground);
	name(g, x, y, '< Library');
	const top = Math.max(0, y - 1);
	g.hit({ x, y: top, w: 11, h: y + 2 - top }, library);
	if (!back) return;
	const end = button(g, s, x + 12, y, back.label);
	g.hit({ x: x + 11, y: top, w: end - x - 10, h: y + 2 - top }, back.tap);
}

/** The book's own sections, spread along the bottom where a thumb reaches. It takes the three rows above `end`. */
export function dock(g: Grid, s: Dialect, x: number, w: number, end: number, items: (Way & { on?: boolean; lead?: boolean })[]) {
	rule(g, s, x, end - 3, w);
	const y = end - 2;
	// the room left over is shared evenly, so a long name never crowds its neighbour
	const letters = items.reduce((a, it) => a + it.label.length, 0);
	if (letters + 2 * items.length > w) { tightDock(g, s, x, y, w, end, items, letters); return; }
	const spare = (w - letters - 2 * items.length) / items.length;
	let across = x;
	items.forEach((it, i) => {
		const n = it.label.length + 2, from = Math.round(across), at = Math.round(across + spare / 2);
		across += n + spare;
		const to = i === items.length - 1 ? x + w : Math.round(across);
		if (it.on) g.fill({ x: at, y, w: n, h: 1 }, ' ', s.dark ? 0 : 5, s.accent);
		// a book's main way in (lead) keeps the accent even when another page is open
		g.text(at + Math.floor((n - it.label.length) / 2), y, it.label, it.on ? (s.dark ? 0 : 5) : it.lead ? s.accent : s.ink, it.on ? s.accent : s.ground);
		name(g, at, y, it.label);
		g.hit({ x: from, y: end - 3, w: to - from, h: 3 }, it.tap);
	});
}

/** The same where the names only just fit: a cell between them, and half a cell of colour round the one that is open. */
function tightDock(g: Grid, s: Dialect, x: number, y: number, w: number, end: number, items: (Way & { on?: boolean; lead?: boolean })[], letters: number) {
	const gap = (w - letters) / Math.max(1, items.length - 1);
	let across = x;
	for (const it of items) {
		const at = Math.round(across), n = it.label.length;
		if (it.on) {
			const p = pic(g);
			p.rect(at * CW - 4, y * CH, 4, CH);
			p.rect((at + n) * CW, y * CH, 4, CH);
			p.ink(s.accent);
		}
		g.text(at, y, it.label, it.on ? (s.dark ? 0 : 5) : it.lead ? s.accent : s.ink, it.on ? s.accent : s.ground);
		name(g, at, y, it.label);
		g.hit({ x: Math.round(across - gap / 2), y: end - 3, w: Math.round(n + gap), h: 3 }, it.tap);
		across += n + gap;
	}
}

export interface Gauge { n: string | number; label: string; ink?: number; tap?: () => void }

/**
 * The dashboard line every book keeps under its title: a few numbers that matter today, lettered double
 * size, each with a short label under it. Three rows tall; a tap on one opens what it counts.
 */
export function gauges(g: Grid, s: Dialect, x: number, y: number, w: number, items: Gauge[]) {
	const each = Math.floor(w / items.length);
	items.forEach((it, i) => {
		const at = x + i * each, n = String(it.n);
		const p = pic(g);
		big(p, at * CW, y * CH, n, 2);
		p.ink(it.ink ?? s.accent);
		name(g, at, y, `${n} ${it.label}`);
		g.text(at, y + 2, it.label.slice(0, each - 1), s.dim);
		if (it.tap) g.hit({ x: at, y, w: each, h: 3 }, it.tap);
	});
}

export function kit(s: Dialect) {
	const pages: Record<string, number> = {};

	function tap(g: Grid, h: Host, x: number, y: number, label: string, fn: () => void, on = false): number {
		const end = button(g, s, x, y, label, on);
		g.hit({ x, y, w: end - x, h: 2 }, () => { fn(); h.redraw(); });
		return end;
	}

	/** Buttons in a row that wraps. Returns the row after the last. */
	function row(g: Grid, h: Host, r: Rect, items: { label: string; on?: boolean; tap: () => void }[]): number {
		let x = r.x, y = r.y;
		for (const it of items) {
			if (x + it.label.length + 2 > r.x + r.w && x > r.x) { x = r.x; y += 2; }
			x = tap(g, h, x, y, it.label, it.tap, it.on) + 1;
		}
		return y + 2;
	}

	function turner(g: Grid, h: Host, r: Rect, key: string, count: number): number {
		const at = Math.max(0, Math.min(pages[key] ?? 0, count - 1)), y = r.y + r.h - 1;
		if (count < 2) return at;
		const label = `${at + 1} of ${count}`;
		g.text(r.x + Math.floor((r.w - label.length) / 2), y, label, s.dim);
		if (at > 0) tap(g, h, r.x, y, ' < ', () => (pages[key] = at - 1));
		if (at < count - 1) tap(g, h, r.x + r.w - 5, y, ' > ', () => (pages[key] = at + 1));
		return at;
	}

	/** Which of `total` entries, each `tall` rows, are on the page now. */
	function pager(g: Grid, h: Host, r: Rect, key: string, total: number, tall: number): [number, number] {
		let per = Math.max(1, Math.floor(r.h / tall));
		if (total <= per) return [0, total];
		per = Math.max(1, Math.floor((r.h - 2) / tall));
		const at = turner(g, h, r, key, Math.ceil(total / per));
		return [at * per, Math.min(total, (at + 1) * per)];
	}

	/** Running text, wrapped and cut into pages. */
	function flow(g: Grid, h: Host, r: Rect, key: string, blocks: Block[]) {
		const lines: { text: string; ink: number; x: number }[] = [];
		for (const b of blocks) {
			if (b.gap && lines.length) lines.push({ text: '', ink: 0, x: 0 });
			for (const text of wrap(b.text, r.w - (b.indent ?? 0))) lines.push({ text, ink: b.ink ?? s.ink, x: b.indent ?? 0 });
		}
		const sheets: (typeof lines)[] = [];
		const per = lines.length <= r.h ? r.h : Math.max(1, r.h - 2);
		for (let i = 0; i < lines.length; i += per) {
			const sheet = lines.slice(i, i + per);
			while (sheet.length && !sheet[0].text) sheet.shift();
			if (sheet.length) sheets.push(sheet);
		}
		const at = turner(g, h, r, key, sheets.length);
		sheets[at]?.forEach((l, i) => g.text(r.x + l.x, r.y + i, l.text, l.ink));
	}

	return { tap, row, pager, flow, turn: (key: string, to = 0) => (pages[key] = to) };
}
