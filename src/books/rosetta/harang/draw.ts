/**
 * draw.ts - Harang put on the grid: the strokes of a setting painted pixel by pixel with a pen, then cut into
 * cells. No font is involved, so nothing has to be installed. A cell holds Harang or text, never both.
 */
import type { Grid } from '../../../core/pterm.ts';
import { name, pic, CW, CH } from '../../../core/widgets.ts';
import type { Design, Setting } from './script.ts';

const NIB: Record<Design, number> = { bloko: 1.3, vocho: 0.8, stupoj: 0.9 };

/** The pixels the pen covers where it touches: a small upright brush for small letters, a slanted nib for large. */
function nib(design: Design, k: number): [number, number][] {
	const long = NIB[design] * k;
	if (long < 3) return [[0, 0], [1, 0]];
	const out = new Map<string, [number, number]>(), a = (35 * Math.PI) / 180;
	for (let t = -long / 2; t <= long / 2; t += 0.5) for (const thick of [0, 0.7]) {
		const q: [number, number] = [Math.round(t * Math.cos(a) + thick), Math.round(-t * Math.sin(a))];
		out.set(q.join(), q);
	}
	return [...out.values()];
}

/** The cells a setting takes at `k` art pixels to a unit. */
export const cells = (s: Setting, k: number) => ({ w: Math.max(1, Math.ceil((s.w * k + 3) / CW)), h: Math.max(1, Math.ceil((s.h * k + 3) / CH)) });

/** Paint a setting with its top left at cell (x, y), each part in `ink(part)`. */
export function paint(g: Grid, x: number, y: number, s: Setting, design: Design, k: number, ink: (part: number) => number) {
	const brush = nib(design, k), inks = new Map<number, Setting['strokes']>();
	for (const st of s.strokes) { const c = ink(st.part); (inks.get(c) ?? inks.set(c, []).get(c)!).push(st); }
	const ox = x * CW + 1, oy = y * CH + 1;
	for (const [colour, list] of inks) {
		const p = pic(g);
		for (const { line } of list) {
			const stamp = (a: number, b: number) => { const px = Math.round(ox + a * k), py = Math.round(oy + b * k); for (const [dx, dy] of brush) p.dot(px + dx, py + dy); };
			if (line.length === 1) stamp(...line[0]);
			for (let i = 1; i < line.length; i++) {
				const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * k * 2));
				for (let j = 0; j <= n; j++) stamp(a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n);
			}
		}
		p.ink(colour);
	}
}

/** Where the words of a line of text fall in a column `w` cells wide: each word's cell, and the rows in all. */
export function flow(words: Setting[], w: number, k: number) {
	const at: { x: number; y: number }[] = [];
	let x = 0, y = 0, tall = 0;
	for (const s of words) {
		const c = cells(s, k);
		if (x && x + c.w > w) { x = 0; y += tall; tall = 0; }
		at.push({ x, y });
		x += c.w + 1;
		tall = Math.max(tall, c.h);
	}
	return { at, rows: y + tall };
}

/** A label for the tests and the screenshot script: what is written here, though no letter of it is in any cell. */
export const tag = (g: Grid, x: number, y: number, what: string) => name(g, x, y, what);
