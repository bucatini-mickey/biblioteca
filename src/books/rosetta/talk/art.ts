/**
 * art.ts - the hand the Esperanto rooms are drawn in: rounded panels, finger-tall buttons and speech bubbles
 * placed by the pixel, a small picture for each conversation, and a face for whoever is speaking.
 */
import type { Grid } from '../../../core/pterm.ts';
import { Plate } from '../../../core/tiles.ts';
import { pic, big, name, wrap, CW, CH, type Dialect } from '../../../core/widgets.ts';
import { tones } from '../../scene.ts';

/** A panel with cut corners, by pixel. */
export function panel(g: Grid, px: number, py: number, w: number, h: number, fill: number, line: number) {
	const p = new Plate(g, CW, CH);
	const cut = [3, 2, 1];
	for (let y = 0; y < h; y++) {
		const in_ = cut[Math.min(y, h - 1 - y)] ?? 0;
		for (let x = in_; x < w - in_; x++) {
			const near = cut[Math.min(y + 1, h - 2 - y)] ?? 0;
			const edge = y === 0 || y === h - 1 || x === in_ || x === w - in_ - 1 || (in_ > 0 && (x <= near + 1 || x >= w - near - 2));
			p.set(px + x, py + y, edge ? line : fill);
		}
	}
	p.paint();
}

/** Lettering placed by the pixel, findable by name. */
export function write(g: Grid, px: number, py: number, s: string, ink: number, k = 1) {
	const p = pic(g);
	big(p, px, py, s, k);
	p.ink(ink);
	name(g, Math.floor(px / CW), Math.floor((py + (CH * k) / 2) / CH), s);
}

export type Tone = 'plain' | 'lead' | 'good' | 'bad' | 'soft';
/** A button two rows tall (a finger's height), its label in the middle. */
export function slab(g: Grid, s: Dialect, x: number, y: number, w: number, label: string, tone: Tone, tap?: () => void) {
	const [fill, line, ink] = { plain: [s.ground, s.ink, s.ink], lead: [s.accent, s.accent, s.ground], good: [s.good, s.good, s.ground], bad: [s.ground, s.rule, s.dim], soft: [4, 3, s.ink] }[tone];
	panel(g, x * CW, y * CH + 1, w * CW, 28, fill, line);
	const t = label.slice(0, w - 1);
	write(g, x * CW + Math.floor((w * CW - t.length * CW) / 2), y * CH + 7, t, ink);
	if (tap) g.hit({ x, y, w, h: 2 }, tap);
}
/** Buttons sharing a row, each as wide as its share. */
export function slabs(g: Grid, s: Dialect, x: number, y: number, w: number, items: { label: string; tone?: Tone; tap: () => void; share?: number }[]) {
	const all = items.reduce((a, i) => a + (i.share ?? 1), 0), room = w - (items.length - 1);
	let at = x, used = 0;
	items.forEach((it, n) => {
		used += it.share ?? 1;
		const to = x + n + Math.round((room * used) / all);
		slab(g, s, at, y, to - at, it.label, it.tone ?? 'plain', it.tap);
		at = to + 1;
	});
}

/** A reply to choose: its words wrapped, from the left. Returns the row after it. */
export function choice(g: Grid, s: Dialect, x: number, y: number, w: number, text: string, tone: Tone, tap?: () => void): number {
	const rows = wrap(text, w - 3), h = rows.length + 1;
	const [fill, line, ink] = tone === 'good' ? [s.good, s.good, s.ground] : tone === 'bad' ? [s.ground, s.rule, s.dim] : [s.ground, s.ink, s.ink];
	panel(g, x * CW, y * CH + 1, w * CW, h * CH - 4, fill, line);
	rows.forEach((r, i) => write(g, x * CW + 10, y * CH + 7 + i * CH, r, ink));
	name(g, x + 1, y, text);
	if (tone === 'bad') { const p = pic(g); rows.forEach((r, i) => p.rect(x * CW + 10, y * CH + 7 + i * CH + 8, r.length * CW, 1)); p.ink(s.warn); }
	if (tap) g.hit({ x, y, w, h }, tap);
	return y + h;
}

export interface Bubble { mine: boolean; text: string; under?: string; dots?: boolean; lit?: boolean }
const widest = (w: number) => w - 7;
/** The rows a bubble takes. */
export function bubbleRows(b: Bubble, w: number): number {
	return wrap(b.text, widest(w) - 2).length + (b.under ? wrap(b.under, widest(w) - 2).length : 0) + 1;
}
/** A speech bubble: theirs white on the left beside their face, yours yellow on the right. */
export function bubble(g: Grid, s: Dialect, x: number, y: number, w: number, b: Bubble, tap?: () => void) {
	const rows = wrap(b.text, widest(w) - 2), under = b.under ? wrap(b.under, widest(w) - 2) : [];
	const wide = Math.max(...[...rows, ...under].map((r) => r.length)) + 2, h = (rows.length + under.length) * CH + 7;
	const bx = b.mine ? (x + w - wide) * CW - 6 : (x + 5) * CW, by = y * CH + 2;
	const fill = b.mine ? 8 : 5, line = b.lit ? s.accent : b.mine ? 8 : s.ink;
	panel(g, bx, by, wide * CW, h, fill, line);
	// the tail, towards whoever speaks
	const p = new Plate(g, CW, CH), side = b.mine ? bx + wide * CW - 1 : bx;
	for (let i = 0; i < 6; i++) for (let j = 0; j <= i; j++) {
		const tx = b.mine ? side + 5 - i : side - 5 + i, ty = by + h - 14 + j;
		p.set(tx, ty, j === i || j === 0 ? line : fill);
	}
	for (let j = 1; j < 5; j++) p.set(side, by + h - 14 + j, fill);
	p.paint();
	rows.forEach((r, i) => write(g, bx + CW, by + 3 + i * CH, r, s.ink));
	under.forEach((r, i) => write(g, bx + CW, by + 3 + (rows.length + i) * CH, r, b.mine ? 0 : s.dim));
	name(g, Math.floor(bx / CW) + 1, y, b.text);
	if (tap) g.hit({ x: Math.floor(bx / CW), y, w: wide + 1, h: rows.length + under.length + 1 }, tap);
}

// ---------------------------------------------------------------- pictures, 16 x 16

const INK: Record<string, number> = { k: 1, d: 2, s: 3, e: 4, w: 5, o: 6, r: 7, y: 8, m: 9, g: 10, f: 11, b: 12, v: 14 };
const [BROWN, TAN, PALE, SKIN, DEEP, SKY] = tones('#7a4a2a', '#c08a58', '#f0b070', '#b07034', '#703400', '#a8cde8');
Object.assign(INK, { n: BROWN, t: TAN, p: PALE, h: SKIN, q: DEEP, c: SKY });

const ART: Record<string, string> = {
	renkonto: '................ ..kkkkkkk....... .kwwwwwwwk...... .kwkwkwkwk...... .kwwwwwwwk...... ..kkwkkkk....... ...kk..yyyyyyy.. ...k..yyyyyyyyy. ......yykykykyy. ......yyyyyyyyy. .......yyyyyyy.. ...........yy... ............y... ................ ................ ................',
	kafejo: '......s...s..... .....s...s...... ......s...s..... .....s...s...... ................ ..rrrrrrrrrr.... ..rnnnnnnnnrrr.. ..rrrrrrrrrr..r. ..rrwrrrrrrr..r. ..rrwrrrrrrr..r. ..rrwrrrrrrrrr.. ..rrrrrrrrrr.... ...rrrrrrrr..... .kkkkkkkkkkkk... ..kkkkkkkkkk.... ................',
	strato: '.......kk....... .......kk....... .bbbbbbbbbbbb... .bwwwwbwwwwbbb.. .bbbbbbbbbbbbbb. .bwwbwwwwbbbbb.. .bbbbbbbbbbbb... .......kk....... ...rrrrrrrrrrrr. ..rrrwwwwwrwwrr. .rrrrrrrrrrrrrr. ..rrrwwrwwwwwrr. ...rrrrrrrrrrrr. .......kk....... .......kk....... .....gggggg.....',
	bazaro: '................ .rrwwrrwwrrwwrr. .rrwwrrwwrrwwrr. .rrwwrrwwrrwwrr. .r.ww.rr.ww.rr.. .k............k. .k..f....f...k. .k.rrr..rrr..k. .krrrrrrrrrr.k.. .krwrrrrwrrrrk.. .krrrrrrrrrrrk.. tttttttttttttttt tnnnnntnnnnntnnt tttttttttttttttt .n............n. .n............n.',
	stacidomo: '................ ....rrrrrrrr.... ...rrrrrrrrrr... ..rrccccccccrr.. ..rrccccccccrr.. ..rrccccccccrr.. ..rrccccccccrr.. ..rrrrrrrrrrrr.. ..eeeeeeeeeeee.. ..eyyeeeeeeyye.. ..eyyeeeeeeyye.. ..mmmmmmmmmmmm.. ...kkkkkkkkkk... ....k......k.... ...kkkkkkkkkk... ..k..........k..',
	telefono: '................ ....kkkkkkkk.... ....kcccccck.... ....kcccccck.... ....kcwwwcck.... ....kcccccck.... ....kcywyyck.... ....kcyyyyck.... ....kcccccck.... ....kcwwcccck... ....kcccccck.... ....kkkkkkkk.... ....kkkwwkkk.... ....kkkkkkkk.... ................ ................',
	vetero: '.......y........ ..y....y....y... ...y.......y.... .....yyyyy...... ....yyyyyyy..... .yy.yyyyyyy.yy.. ....yyyyyyy..... .....yyykkkk.... ...y...kwwwwk... ..y..kkwwwwwwkk. ....kwwwwwwwwwwk ....kwwwwwwwwwwk .....kkkkkkkkkk. ................ ................ ................',
	vespermanĝo: '......s..s...... .....s..s....... ......s..s...... ................ .......kk....... ...kkkkkkkkkk... ..kbbbbbbbbbbk.. ..kkkkkkkkkkkk.. kkkbbbbbbbbbbkkk k.kbwbbbbbbbbk.k kkkbwbbbbbbbbkkk ..kbbbbbbbbbbk.. ..kbbbbbbbbbbk.. ...kkkkkkkkkk... ................ ................',
	kongreso: '..k............. ..kgggggggggggg. ..kgwwwwggggggg. ..kgwwgwggggggg. ..kgwggwggggggg. ..kgwwwwggggggg. ..kgggggggggggg. ..kgggggggggggg. ..kgggggggggggg. ..kgggggggggggg. ..k............. ..k............. ..k............. ..k............. .kkk............ ................',
	kuracisto: '................ .....kkkkkk..... .....k....k..... ..kkkkkkkkkkkk.. ..kwwwwwwwwwwk.. ..kwwwwrrwwwwk.. ..kwwwwrrwwwwk.. ..kwwrrrrrrwwk.. ..kwwrrrrrrwwk.. ..kwwwwrrwwwwk.. ..kwwwwrrwwwwk.. ..kwwwwwwwwwwk.. ..kkkkkkkkkkkk.. ................ ................ ................',
	ear: '................ .....kkkkkk..... ...kkkkkkkkkk... ..kkk......kkk.. ..kk........kk.. .kk..........kk. .kk..........kk. .kk..........kk. .rrr........rrr. .rrrr......rrrr. .rwrr......rrwr. .rwrr......rrwr. .rrrr......rrrr. .rrr........rrr. ................ ................',
	pair: '................ .kkkkkk......... kwwwwwwk........ kwrrrrwk........ kwwwwwwk........ kwrrrwwk........ kwwwwwwkkkkkkk.. .kkkkkkyyyyyyyk. ..k....yrrrrryk. .......yyyyyyyk. .......yrrryyyk. .......yyyyyyyk. ........kkkkkk.. ...........k.... ................ ................',
	ends: '................ ................ .gggggggg.bbbbb. .gggggggggbbbbb. .gwwwwgggggbbwb. .gggggggggbbbbb. .gwwwggggggbwwb. .gggggggggbbbbb. .gggggggg.bbbbb. ................ .yyyyyyyyyyyyyy. ................ ................ ................ ................ ................',
	mic: '................ ......rrrr...... .....rrrrrr..... .....rwrrrr..... .....rwrrrr..... .....rrrrrr..... .....rrrrrr..... ...k.rrrrrr.k... ...k.rrrrrr.k... ...kk.rrrr.kk... ....kk....kk.... .....kkkkkk..... .......kk....... .......kk....... .....kkkkkk..... ................',
	book: '................ ..rrrrrrrrrrrr.. ..rrrrrrrrrrrr.. ..rryyyyyyyyrr.. ..rryrrrrrryrr.. ..rryryyyyryrr.. ..rryrrrrrryrr.. ..rryyyyyyyyrr.. ..rrrrrrrrrrrr.. ..rrrrrrrrrrrr.. ..rrrrrrrrrrrr.. ..rwwwwwwwwwwr.. ..rwwwwwwwwwwr.. ..rrrrrrrrrrrr.. ................ ................',
	table: '................ .rrr.bbb.bbb.... .rrr.bbb.bbb.... .rrr.bbb.bbb.... ................ .yyy.kkk.kkk.... .yyy.kkk.kkk.... .yyy.kkk.kkk.... ................ .yyy.kkk.rrr.... .yyy.kkk.rrr.... .yyy.kkk.rrr.... ................ ................ ................ ................'
};
/** A picture, each of its pixels `k` across. */
export function picture(g: Grid, id: string, px: number, py: number, k = 2) {
	const p = new Plate(g, CW, CH);
	(ART[id] ?? '').split(' ').forEach((row, y) => [...row].forEach((c, x) => {
		const ink = INK[c];
		if (ink !== undefined) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) p.set(px + x * k + i, py + y * k + j, ink);
	}));
	p.paint();
}

/** Who speaks: hair, skin and coat over one plain face. */
const HEADS_: Record<string, [hair: string, skin: string, coat: string, long: boolean]> = {
	renkonto: ['n', 'p', 'r', true], kafejo: ['k', 'h', 'k', false], strato: ['s', 'p', 'b', false], bazaro: ['k', 'q', 'g', true], stacidomo: ['n', 'h', 'b', false],
	telefono: ['k', 'h', 'o', false], vetero: ['s', 'p', 'f', true], vespermanĝo: ['k', 'p', 'v', true], kongreso: ['m', 'p', 'g', true], kuracisto: ['k', 'q', 'w', false]
};
const FACE = '.....HHHHHH..... ....HHHHHHHH.... ...HHHHHHHHHH... ...HHSSSSSSHH... ...HSSSSSSSSH... ...LSkSSSSkSL... ...LSSSSSSSSL... ...LSmSSSSmSL... ...LSSmmmmSSL... ...L.SSSSSS.L... ...L..SSSS..L... ....CCCSSCCC.... ..CCCCCCCCCCCC.. .CCCCCCCCCCCCCC. .CCCCCCCCCCCCCC. .CCCCCCCCCCCCCC.';
export function head(g: Grid, id: string, px: number, py: number, k = 2) {
	const [hair, skin, coat, long] = HEADS_[id] ?? HEADS_.renkonto;
	const p = new Plate(g, CW, CH), as: Record<string, string> = { H: hair, S: skin, C: coat, L: long ? hair : '.' };
	FACE.split(' ').forEach((row, y) => [...row].forEach((c, x) => {
		const ink = INK[as[c] ?? c];
		if (ink !== undefined) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) p.set(px + x * k + i, py + y * k + j, ink);
	}));
	p.paint();
}

/** A small star, whole or only its outline. */
const STAR = ['.....#.....', '....###....', '....###....', '###########', '.#########.', '..#######..', '..#######..', '..###.###..', '.##.....##.'];
export function stars(g: Grid, px: number, py: number, got: number, of: number, ink: number, empty: number) {
	for (let n = 0; n < of; n++) { const p = pic(g); p.bitmap(px + n * 14, py, STAR); p.ink(n < got ? ink : empty); }
}

/** Two voices one above the other: the model's shape and yours, on the same span of time. */
export function voices(g: Grid, s: Dialect, x: number, y: number, w: number, model: { shape: number[]; seconds: number } | null, mine: { shape: number[]; seconds: number } | null) {
	const span = Math.max(model?.seconds ?? 0, mine?.seconds ?? 0, 0.5), wide = w * CW;
	const draw = (v: { shape: number[]; seconds: number } | null, row: number, ink: number) => {
		const mid = (y + row) * CH + CH, p = pic(g), base = pic(g);
		for (let i = 0; i < wide; i += 4) base.rect(x * CW + i, mid, 2, 1);
		base.ink(s.rule);
		if (!v || !v.shape.length) return;
		const n = Math.max(4, Math.floor((wide * v.seconds) / span / 4));
		for (let i = 0; i < n; i++) { const a = Math.max(1, Math.round(v.shape[Math.floor((i * v.shape.length) / n)] * 13)); p.rect(x * CW + i * 4, mid - a, 3, a * 2); }
		p.ink(ink);
	};
	draw(model, 0, s.ink);
	draw(mine, 2, s.accent);
}
