/**
 * kit.ts - what every book does on a page: a button with a finger's worth of room, a list that turns its
 * pages when it will not fit, and running text laid out the same way. Nothing scrolls.
 */
import type { Grid, Rect } from '../core/pterm.ts';
import { button, wrap, type Dialect } from '../core/widgets.ts';
import type { Host } from './book.ts';

export interface Block { text: string; ink?: number; gap?: boolean; indent?: number }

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
		if (at > 0) tap(g, h, r.x, y, '<', () => (pages[key] = at - 1));
		if (at < count - 1) tap(g, h, r.x + r.w - 3, y, '>', () => (pages[key] = at + 1));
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
