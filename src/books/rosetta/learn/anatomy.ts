/**
 * anatomy.ts - how a word is shown everywhere in the course: its root, affixes and endings each in their own ink
 * and underlined apart, with what each part says. No word of the language is shown without this.
 */
import type { Grid } from '../../../core/pterm.ts';
import { big, name, pic, wrap, CW, CH, type Dialect } from '../../../core/widgets.ts';
import type { Lexicon, Piece } from './morph.ts';
import { WORD } from './morph.ts';
import { isAffix, isEnding } from './plan.ts';

/** Root green, affix purple, ending blue. The underline is broken at each join, so colour is not the only sign. */
export const inkOf = (id: string) => (isEnding(id) ? 12 : isAffix(id) ? 14 : 11);

/** A word in its parts' inks, at a whole size. Returns the cell after it. */
export function parted(g: Grid, x: number, y: number, word: string, pieces: Piece[], k = 1): number {
	let at = x, from = 0;
	pieces.forEach((p) => {
		const letters = word.slice(from, from + p.m.length), n = letters.length * k, art = pic(g);
		from += p.m.length;
		big(art, at * CW, y * CH, letters, k);
		if (pieces.length > 1) art.rect(at * CW, (y + k) * CH - 1, n * CW - 3, 1);
		art.ink(inkOf(p.id));
		at += n;
	});
	name(g, x, y, word);
	return at;
}

/** The largest size, up to `most`, at which this many letters fit. */
export const size = (letters: number, w: number, most = 3) => Math.max(1, Math.min(most, Math.floor(w / Math.max(1, letters))));

/** One word drawn large. Returns the row under it. */
export function grand(g: Grid, lex: Lexicon, x: number, y: number, w: number, word: string, most = 3): number {
	const k = size([...word].length, w, most), r = lex.read(word);
	parted(g, x, y, word, r.pieces, k);
	return y + k;
}

/** A sentence with every word in its parts' inks; `tap` is told which word was tapped. Returns the row under it. */
export function sentence(g: Grid, lex: Lexicon, x: number, y: number, w: number, text: string, tap?: (word: string) => void, picked = ''): number {
	let row = y;
	for (const l of wrap(text, w)) {
		g.text(x, row, l, 1);
		for (const m of l.matchAll(WORD)) {
			const at = x + m.index, word = m[0];
			parted(g, at, row, word, lex.read(word).pieces);
			if (picked && picked === word) g.tint({ x: at, y: row, w: word.length, h: 1 }, null, 4);
			if (tap) g.hit({ x: at, y: row, w: word.length, h: 1 }, () => tap(word));
		}
		row++;
	}
	return row;
}

/** What each part of a word says, running on: "hund dog + -o thing + -n object". Returns the row under it. */
export function meanings(g: Grid, s: Dialect, lex: Lexicon, x: number, y: number, w: number, word: string, end = 999): number {
	let at = x, row = y;
	const ps = lex.read(word).pieces;
	ps.forEach((p, i) => {
		const left = p.k === 'root' && !p.id.startsWith('t:') ? p.m : lex.written(p.id), full = p.sure ? p.en : /^\p{Lu}/u.test(word) ? 'a name' : 'not in the course';
		const says = left.length + full.length + 3 > w ? full.split(/[,;:]/)[0] : full;
		const long = left.length + 1 + says.length + (i < ps.length - 1 ? 2 : 0);
		if (at > x && at + long > x + w) { at = x; row++; }
		if (row >= end) return;
		g.text(at, row, left, inkOf(p.id));
		const from = at + left.length + 1, ls = wrap(says, Math.max(4, x + w - from));
		ls.forEach((l, n) => { if (n) row++; if (row < end) at = g.text(from, row, l, s.dim); });
		if (i < ps.length - 1 && at + 2 <= x + w && row < end) at = g.text(at, row, ' +', s.rule) + 1;
	});
	return row + 1;
}

/** Every word of a text on rows of its own: the word, and beside it what its parts say. Stops at `end`. */
export function table(g: Grid, s: Dialect, lex: Lexicon, x: number, y: number, w: number, text: string, end: number): number {
	const words = [...new Set(text.match(WORD) ?? [])], col = Math.min(13, Math.max(...words.map((v) => v.length)) + 1);
	let row = y;
	for (const v of words) {
		if (row >= end) break;
		const r = lex.read(v);
		parted(g, x, row, v.slice(0, w), r.pieces);
		const over = v.length + 1 > col;
		if (r.pieces.length === 1 && r.sure) { wrap(r.pieces[0].en, w - col).slice(0, 2).forEach((l, i) => { if (row + i < end) g.text(x + (over ? v.length + 1 : col), row + i, l, s.dim); row += i; }); row++; continue; }
		row = meanings(g, s, lex, x + (over ? 1 : col), row + (over ? 1 : 0), w - (over ? 1 : col), v, end);
	}
	return row;
}
