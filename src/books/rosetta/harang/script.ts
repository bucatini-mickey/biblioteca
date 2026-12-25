/**
 * script.ts - Harang, Mickey's own letters for Esperanto, as far as the shapes go: which letters a part of a word
 * takes, and where each stroke of a word falls. Three candidate designs, to be compared in real lessons:
 *   bloko   consonants and vowels stacked into syllable blocks; common pairs may be one letter
 *   vocho   one pen stroke a letter, read down the page
 *   stupoj  one stroke a letter, grown from the Latin ones
 * No screen and no store. Lengths are in the units of the drawings (a Blocks letter is 5 units wide).
 */
import { BLOCK, BLOCK_GLIDE, BLOCK_PAIR, BLOCK_VOWEL, STUPOJ, VOCO, type Stroke } from './data.ts';

export type Design = 'bloko' | 'vocho' | 'stupoj';
export interface Script { design: Design; /** Blocks only: common pairs as one letter */ pairs: boolean }

export const DESIGNS: { id: Design; name: string; idea: string; downward: boolean }[] = [
	{ id: 'bloko', name: 'Blocks', idea: 'A consonant says where it is made and how; a syllable stacks into one block.', downward: true },
	{ id: 'vocho', name: 'Voĉo', idea: 'One stroke a letter. The foot says where, a curl adds air, upside down adds voice.', downward: true },
	{ id: 'stupoj', name: 'Ŝtupoj', idea: 'One stroke, grown from Latin. A hook above is the hat, a tail below is voice.', downward: false }
];

export type Kind = 'root' | 'pre' | 'suf' | 'end';
/** A part of a word to be written; `ink` is carried through to the drawing. */
export interface Part { m: string; k: Kind; ink: number }

const VOWELS = 'aeiou';
const isVowel = (t: string) => VOWELS.includes(t[0]);

// which sounds join on to a consonant: s and n before it, r and l after it (r5/combos.py)
const S_BEFORE = 'ptk', N_BEFORE = 'tdkgĝf', TAKES = 'pbtdkgfv';

/** The letters of one part: single letters, or in Blocks with pairs on, a joined pair as one. */
export function tokens(part: string, sc: Script): string[] {
	const p = [...part.toLowerCase()];
	if (sc.design !== 'bloko' || !sc.pairs) return p;
	const out: string[] = [];
	for (let i = 0; i < p.length;) {
		const ch = p[i], nxt = p[i + 1] ?? '', after = p[i + 2] ?? '';
		if (VOWELS.includes(ch)) {
			if (nxt && 'jŭ'.includes(nxt) && !(after && VOWELS.includes(after)) && BLOCK_GLIDE[ch + nxt]) { out.push(ch + nxt); i += 2; }
			else { out.push(ch); i++; }
			continue;
		}
		let pre = '', core = ch, j = i + 1;
		if (nxt && ((ch === 's' && S_BEFORE.includes(nxt)) || (ch === 'n' && N_BEFORE.includes(nxt)))) { pre = ch; core = nxt; j = i + 2; }
		const post = TAKES.includes(core) && (p[j] === 'r' || p[j] === 'l') ? p[j] : '';
		const joined = pre + core + post;
		if (joined.length > 1 && BLOCK_PAIR[joined]) { out.push(joined); i = j + post.length; }
		else { out.push(ch); i++; }
	}
	return out;
}

/** The strokes of one letter (or joined pair), or undefined for a sign Harang has no letter for. */
export function strokesOf(t: string, design: Design): Stroke[] | undefined {
	if (design === 'vocho') return VOCO[t];
	if (design === 'stupoj') return STUPOJ[t];
	return BLOCK_VOWEL[t] ?? BLOCK_GLIDE[t] ?? BLOCK[t] ?? BLOCK_PAIR[t];
}
/** Whether this is one of the letters that can be learnt (and not a full stop or a foreign letter). */
export const isLetter = (t: string, design: Design) => t !== '' && !!strokesOf(t, design);

export type Line = [number, number][];
/** A curved stroke passes through its points (Catmull-Rom); a straight one is left as it is. */
export function points(s: Stroke): Line {
	const p: Line = [];
	for (let i = 1; i + 1 < s.length; i += 2) p.push([s[i], s[i + 1]]);
	if (!s[0] || p.length < 3) return p;
	const n = p.length, closed = Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 1e-6;
	const mirror = (a: [number, number], b: [number, number]): [number, number] => [2 * a[0] - b[0], 2 * a[1] - b[1]];
	const q = [closed ? p[n - 2] : mirror(p[0], p[1]), ...p, closed ? p[1] : mirror(p[n - 1], p[n - 2])];
	const out: Line = [];
	for (let k = 1; k + 2 < q.length; k++) {
		const [a, b, c, d] = [q[k - 1], q[k], q[k + 1], q[k + 2]];
		for (let i = 0; i < 10; i++) {
			const t = i / 10, at = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
			out.push([at(0), at(1)]);
		}
	}
	out.push(p[n - 1]);
	return out;
}
const lines = (t: string, design: Design): Line[] => (strokesOf(t, design) ?? [[0, 2, 3.4, 2.6, 4]]).map(points);

/** A word set out: every stroke where it falls, and which part it belongs to. */
export interface Setting {
	strokes: { line: Line; part: number }[];
	w: number;
	h: number;
	/** Where each part begins and ends along the way of reading (across: x; down: y). */
	spans: [number, number][];
	down: boolean;
}

// ---------------------------------------------------------------- Blocks

interface Block { top: string[]; vowel: string; bottom: string[] }
/** Cut one part into stacks. Only a root has consonants on top; a prefix has one under each consonant of its own. */
export function blocks(p: string[], k: Kind): Block[] {
	const block = (top: string[] = [], vowel = '', bottom: string[] = []): Block => ({ top, vowel, bottom });
	if (k === 'pre') {
		const out: Block[] = [];
		for (const c of p) {
			const last = out.at(-1);
			if (!isVowel(c)) out.push(block([c]));
			else if (last && !last.vowel) last.vowel = c;
			else out.push(block([''], c));
		}
		return out;
	}
	if (k !== 'root') {
		const out: Block[] = [];
		let cur = block();
		for (const c of p) {
			if (isVowel(c)) { if (cur.vowel || cur.bottom.length) { out.push(cur); cur = block(); } cur.vowel = c; }
			else cur.bottom.push(c);
		}
		return [...out, cur];
	}
	const vs = p.flatMap((c, i) => (isVowel(c) ? [i] : []));
	if (!vs.length) return [block(p)];
	const starts = [0];
	for (let i = 1; i < vs.length; i++) starts.push(vs[i] - 1 > vs[i - 1] ? vs[i] - 1 : vs[i]);
	return vs.map((v, i) => { const s = starts[i], e = starts[i + 1] ?? p.length, top = p.slice(s, v); return block(top.length ? top : [''], p[v], p.slice(v + 1, e)); });
}
const BLOCK_H = 18.6, CELL = 8;
const wide = (b: Block) => Math.max(1, b.top.length, b.bottom.length);
function drawBlock(out: Setting['strokes'], part: number, b: Block, k: Kind, x: number, y: number, first: boolean) {
	const put = (ls: Line[], ox: number, oy: number, sy: number) => ls.forEach((l) => out.push({ part, line: l.map(([a, c]) => [ox + a, oy + c * sy]) }));
	b.top.forEach((t, i) => put(lines(t, 'bloko'), x + i * CELL + 0.9, y, 1.4));
	if (b.vowel) {
		put(lines(b.vowel, 'bloko'), x + 0.9, y + 8, 1.15);
		// the vowel's line runs on under the whole syllable
		for (let i = 1; i < wide(b); i++) put([[[-2.4, 1], [5, 1]]], x + i * CELL + 0.9, y + 8, 1);
	}
	// a prefix stands on a ledge
	if (k === 'pre') put([[[first ? -0.6 : -2.4, 0], [5.2, 0]]], x + 0.9, y + 12.2, 1);
	b.bottom.forEach((t, i) => put(lines(t, 'bloko'), x + i * CELL + 0.9, y + 12.6, 1.4));
}

// ---------------------------------------------------------------- setting a word

export function set(parts: Part[], sc: Script, down = false): Setting {
	const out: Setting = { strokes: [], w: 0, h: 0, spans: [], down: down && sc.design !== 'stupoj' };
	if (sc.design === 'bloko') {
		const cut = parts.map((p) => blocks(tokens(p.m, sc), p.k));
		if (out.down) {
			const most = Math.max(1, ...cut.flat().map(wide));
			let y = 0;
			cut.forEach((bs, part) => {
				const from = y;
				bs.forEach((b, i) => { drawBlock(out.strokes, part, b, parts[part].k, ((most - wide(b)) * CELL) / 2, y, i === 0); y += BLOCK_H + 1.5; });
				out.spans.push([from, y - 1.5]);
				y += 2;
			});
			out.w = most * CELL;
			out.h = Math.max(0, y - 3.5);
		} else {
			let x = 0;
			cut.forEach((bs, part) => {
				const from = x;
				bs.forEach((b, i) => { drawBlock(out.strokes, part, b, parts[part].k, x, 0, i === 0 && part === 0); x += wide(b) * CELL; });
				out.spans.push([from, x - 1]);
			});
			out.w = Math.max(0, x - 1);
			out.h = BLOCK_H;
		}
		return out;
	}
	// one letter after another: across, or turned a quarter and read down
	let at = 0;
	parts.forEach((p, part) => {
		const from = at;
		for (const t of tokens(p.m, sc)) {
			let ls = lines(t, sc.design);
			if (out.down) ls = ls.map((l) => l.map(([a, b]): [number, number] => [4 - b, a]));
			const along = ls.flat().map((q) => q[out.down ? 1 : 0]), lo = Math.min(...along), hi = Math.max(...along);
			for (const l of ls) out.strokes.push({ part, line: l.map(([a, b]) => (out.down ? [a + 3, at + b - lo] : [at + a - lo, b + 3.2])) });
			at += hi - lo + 2;
		}
		out.spans.push([from, at - 2]);
	});
	const long = Math.max(0, at - 2) + (out.down ? 0.4 : 0.6);
	out.w = out.down ? 10.4 : long;
	out.h = out.down ? long + 0.4 : 10.6;
	return out;
}

/** One letter by itself, in a box of the same size as its fellows, so a chart or a row of choices lines up. */
export function single(t: string, design: Design): Setting {
	const [sy, top, h] = design !== 'bloko' ? [1, 3.2, 10.6] : isVowel(t) ? [1.3, 2, 6.6] : [1.4, 0.4, 6.6];
	const ls = lines(t, design), xs = ls.flat().map((q) => q[0]), lo = Math.min(...xs), hi = Math.max(...xs), w = 7;
	return { strokes: ls.map((l) => ({ part: 0, line: l.map(([a, b]): [number, number] => [a + (w - hi - lo) / 2, top + b * sy]) })), w, h, spans: [[0, w]], down: false };
}
/** A full stop, comma, question or exclamation after a word. */
export function stop(s: Setting, mark: string, design: Design): Setting {
	const base = design === 'bloko' ? 17.6 : 7.2;
	const shapes: Record<string, Line[]> = { '.': [[[1.6, base - 0.3], [2, base + 0.3]]], ',': [[[2.2, base - 0.4], [1.2, base + 1.2]]], '?': [[[1, base - 4], [2.6, base - 4], [2.6, base - 2], [1.6, base - 2], [1.6, base - 1.4]], [[1.4, base], [1.8, base + 0.4]]], '!': [[[1.8, base - 4], [1.8, base - 1.4]], [[1.6, base], [2, base + 0.4]]] };
	const l = shapes[mark];
	if (!l || s.down) return s;
	return { ...s, w: s.w + 4, strokes: [...s.strokes, ...l.map((line) => ({ part: -1, line: line.map(([a, b]): [number, number] => [s.w + 0.5 + a, b]) }))] };
}
