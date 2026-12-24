/**
 * tiles.ts - a canvas renderer for pterm's Grid: every cell is a tile of bitmap pixels in the cell's two
 * inks. The Grid is the whole picture; nothing is drawn that is not a cell. Letters are tiles from face.ts;
 * anything else (wood, big titles, sideways lettering) is cut into tiles by `Pic`. Pic and Plate need no
 * screen, so a page can be drawn and read back in a test.
 */
import { Grid, expand, SHADES, type Palette } from './pterm.ts';
import { face } from './face.ts';

/** Tile pixel values: 0 ground, 1 ink, 2 ink a step darker, 3 ground a step darker; 16 + n is palette ink n (drawings). */
export type Bits = Uint8Array;

export interface TileSet {
	cw: number;
	ch: number;
	palette: Palette;
}

const cut = new Map<string, Bits>();
const cutKeys = new Map<string, string>();
let next = 0xe000;
/** The character standing for these pixels (the same pixels give the same character). */
export function tileChar(bits: Bits): string {
	const key = bits.join('');
	let ch = cutKeys.get(key);
	if (!ch) {
		ch = String.fromCodePoint(next++);
		cutKeys.set(key, ch);
		cut.set(ch, bits);
	}
	return ch;
}

/** Marks to be cut into cells: collected in art pixels, then written into the Grid in one pass per ink. */
export class Pic {
	private cells = new Map<number, Bits>();
	private g: Grid;
	private cw: number;
	private ch: number;
	constructor(g: Grid, cw: number, ch: number) { this.g = g; this.cw = cw; this.ch = ch; }
	private box: [number, number, number, number] | null = null;
	/** Keep every later mark inside these cells (a drawing that would run into the words is cut at the edge). */
	clip(x: number, y: number, w: number, h: number): this {
		this.box = [x * this.cw, y * this.ch, (x + w) * this.cw, (y + h) * this.ch];
		return this;
	}
	dot(px: number, py: number) {
		const b0 = this.box;
		if (b0 && (px < b0[0] || py < b0[1] || px >= b0[2] || py >= b0[3])) return;
		const x = Math.floor(px / this.cw), y = Math.floor(py / this.ch);
		if (x < 0 || y < 0 || x >= this.g.cols || y >= this.g.rows) return;
		const i = y * this.g.cols + x;
		let b = this.cells.get(i);
		if (!b) this.cells.set(i, b = new Uint8Array(this.cw * this.ch));
		b[(py - y * this.ch) * this.cw + (px - x * this.cw)] = 1;
	}
	rect(px: number, py: number, w: number, h: number) {
		for (let y = py; y < py + h; y++) for (let x = px; x < px + w; x++) this.dot(x, y);
	}
	/** A bitmap ('#' rows or booleans), each of its pixels `s` art pixels square. */
	bitmap(px: number, py: number, rows: ArrayLike<ArrayLike<string | boolean>>, s = 1) {
		for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
			const v = rows[y][x];
			if (v === true || v === '#') this.rect(px + x * s, py + y * s, s, s);
		}
	}
	/** Write the collected marks into the Grid in one ink, over whatever the cell already shows of ground and picture. */
	ink(fg: number) {
		for (const [i, bits] of this.cells) {
			const c = this.g.cells[i];
			const under = cut.get(c.ch);
			// (marks already in the cell keep their own ink, so a title never cuts the border beside it)
			c.ch = tileChar(under ? bits.map((v, n) => (v ? 1 : under[n] === 1 ? 16 + c.fg : under[n])) : bits);
			c.fg = fg;
			c.wide = false;
		}
		this.cells.clear();
	}
}

/**
 * A picture painted pixel by pixel in any of the palette's inks, at the grid's own pixel size, then cut
 * into cells. This is how a drawing (made on an easel, or grown in code) goes onto a page.
 */
export class Plate {
	private marks = new Map<number, Map<number, number>>();
	private box: [number, number, number, number];
	private g: Grid;
	private cw: number;
	private ch: number;
	constructor(g: Grid, cw: number, ch: number, area = { x: 0, y: 0, w: g.cols, h: g.rows }) {
		this.g = g; this.cw = cw; this.ch = ch;
		this.box = [area.x * cw, area.y * ch, (area.x + area.w) * cw, (area.y + area.h) * ch];
	}
	set(px: number, py: number, ink: number) {
		px = Math.round(px);
		py = Math.round(py);
		const b = this.box;
		if (px < b[0] || py < b[1] || px >= b[2] || py >= b[3]) return;
		const x = Math.floor(px / this.cw), y = Math.floor(py / this.ch);
		const i = y * this.g.cols + x;
		let cell = this.marks.get(i);
		if (!cell) this.marks.set(i, cell = new Map());
		cell.set((py - y * this.ch) * this.cw + (px - x * this.cw), ink);
	}
	paint() {
		for (const [i, dots] of this.marks) {
			const c = this.g.cells[i];
			const under = cut.get(c.ch);
			const bits = under ? under.map((v) => (v === 1 ? 16 + c.fg : v)) : new Uint8Array(this.cw * this.ch);
			for (const [at, ink] of dots) bits[at] = 16 + ink;
			c.ch = tileChar(bits);
			c.wide = false;
		}
		this.marks.clear();
	}
}

const letters = new Map<string, Bits>();
const letterTile = (ch: string): Bits => letters.get(ch) ?? letters.set(ch, face(ch)).get(ch)!;

/**
 * Inks past a book's own sixteen and their shades, for pictures (the posters): a 5 x 6 x 5 colour cube (red, green,
 * blue; green gets the extra step, the eye being keenest there), its steps closer together in the dark where film
 * posters live, so a picture keeps its own colours in an 8-bit way. Ink PICTURE + n is cube colour n (n 0-149);
 * tools/make-posters.py makes pictures in these. Tile pixels are bytes: 16 + 80 + 150 stays under 256.
 */
export const PICTURE = 16 + 16 * SHADES.length;
const STEPS5 = [0, 52, 112, 176, 240], STEPS6 = [0, 26, 52, 112, 176, 240]; // every red/blue step is a green step too: greys stay grey
export const CUBE = Array.from({ length: 150 }, (_, n) => '#' + [STEPS5[Math.floor(n / 30)], STEPS6[Math.floor(n / 5) % 6], STEPS5[n % 5]].map((v) => v.toString(16).padStart(2, '0')).join(''));
const darker = (hex: string, k: number) => [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k));

/**
 * The canvas over a Grid: sizes the grid to the window, draws it, turns a tap into the cell under it, and
 * takes typing through one hidden input that the page echoes into cells (read `entry`).
 */
export class TileTerm extends Grid {
	private canvas: HTMLCanvasElement;
	private input: HTMLInputElement;
	private cell = { w: 8, h: 16 };
	private view: () => { set: TileSet; scale: number };
	private onDraw: (g: TileTerm) => void;
	private done: ((v: string | null) => void) | null = null;
	/** What is being typed; `editing` says whether anything is. */
	entry = '';
	editing = false;
	/** What is being typed must not be shown (the page draws marks in its place). */
	private secret = false;
	/** Places that are held down rather than tapped (a Morse key), set afresh at every drawing. */
	private holds: { x: number; y: number; w: number; h: number; fn: (down: boolean) => void }[] = [];
	private held: ((down: boolean) => void) | null = null;
	/** What a key does while nothing is being typed (a laptop's Enter for Next), set afresh at every drawing. */
	private keyed: ((key: string) => boolean) | null = null;

	constructor(host: HTMLElement, view: () => { set: TileSet; scale: number }, onDraw: (g: TileTerm) => void) {
		super();
		this.view = view;
		this.onDraw = onDraw;
		const doc = host.ownerDocument;
		this.canvas = doc.createElement('canvas');
		this.canvas.style.cssText = 'display:block;image-rendering:pixelated;touch-action:manipulation;cursor:default;';
		host.style.cssText = 'position:fixed;inset:0;overflow:hidden;';
		host.appendChild(this.canvas);
		this.input = doc.createElement('input');
		this.input.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;';
		this.input.autocomplete = 'off';
		this.input.setAttribute('autocapitalize', 'off');
		this.input.setAttribute('aria-label', 'text entry');
		host.appendChild(this.input);
		this.input.addEventListener('input', () => { this.entry = this.input.value; this.draw(); });
		this.input.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') this.endEntry(true);
			else if (ev.key === 'Escape') this.endEntry(false);
		});
		// (pressing must not take the keyboard away; the act itself waits for the click, which a phone
		// counts as the owner's own gesture, so it will raise the keyboard or read the clipboard)
		this.canvas.addEventListener('pointerdown', (ev) => {
			ev.preventDefault();
			const at = this.cellAt(ev.clientX, ev.clientY);
			const key = this.holds.find((r) => at.x >= r.x && at.x < r.x + r.w && at.y >= r.y && at.y < r.y + r.h);
			if (key && !this.held) { this.held = key.fn; key.fn(true); }
		});
		const release = () => { const fn = this.held; this.held = null; fn?.(false); };
		addEventListener('pointerup', release);
		addEventListener('pointercancel', release);
		this.canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
		// on a keyboard the space bar is the same key
		addEventListener('keydown', (ev) => {
			if (ev.key !== ' ' || this.editing || !this.holds.length) return;
			ev.preventDefault();
			if (!ev.repeat && !this.held) { this.held = this.holds[0].fn; this.held(true); }
		});
		addEventListener('keyup', (ev) => { if (ev.key === ' ') release(); });
		this.canvas.addEventListener('mousedown', (ev) => ev.preventDefault());
		this.canvas.addEventListener('click', (ev) => {
			const at = this.cellAt(ev.clientX, ev.clientY);
			const fn = this.hitAt(at.x, at.y);
			if (fn) { fn(); this.draw(); }
		});
		addEventListener('resize', () => this.draw());
		// a phone's keyboard covers the page without resizing it: draw again so what matters stays in sight
		visualViewport?.addEventListener('resize', () => { if (this.editing) this.draw(); });
		// (the Enter that ends typing comes from the input, and is not also the page's)
		addEventListener('keydown', (ev) => {
			if (this.editing || ev.target === this.input || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || !this.keyed) return;
			if (this.keyed(ev.key)) { ev.preventDefault(); this.draw(); }
		});
		this.draw();
	}

	/** Take keys pressed while nothing is being typed. `fn` says whether it had a use for the key. */
	keys(fn: (key: string) => boolean) { this.keyed = fn; }

	/** Change what is being typed (a button for a letter the keyboard lacks). */
	retype(text: string) {
		if (!this.editing) return;
		this.entry = this.input.value = text;
		this.input.focus();
		this.draw();
	}

	/** How many rows are in sight: all of them, or those above a phone's keyboard. */
	seen(): number {
		const v = visualViewport;
		if (!v || !this.editing) return this.rows;
		return Math.max(8, Math.min(this.rows, Math.floor((v.height + v.offsetTop) / this.cell.h)));
	}

	private cellAt(px: number, py: number) {
		const b = this.canvas.getBoundingClientRect();
		return { x: Math.floor((px - b.left) / this.cell.w), y: Math.floor((py - b.top) / this.cell.h) };
	}

	/** The middle of a cell in the window's own pixels (for the screenshot script). */
	point(x: number, y: number) {
		const b = this.canvas.getBoundingClientRect();
		return { x: b.left + (x + 0.5) * this.cell.w, y: b.top + (y + 0.5) * this.cell.h };
	}

	/** Make these cells a key that reports being pressed and let go. */
	hold(r: { x: number; y: number; w: number; h: number }, fn: (down: boolean) => void) {
		this.holds.push({ ...r, fn });
	}

	/** Open typing (call from a tap, so a phone raises its keyboard). `done(null)` means given up. */
	startEntry(initial: string, maxLen: number, done: (v: string | null) => void, secret = false) {
		this.secret = secret;
		this.input.type = secret ? 'password' : 'text';
		this.entry = this.input.value = initial;
		this.input.maxLength = maxLen;
		this.editing = true;
		this.done = done;
		this.input.focus();
		this.draw();
	}

	endEntry(ok: boolean) {
		if (!this.editing) return;
		const done = this.done, value = this.entry;
		this.editing = false;
		this.done = null;
		this.input.blur();
		// (a passphrase does not stay behind in the page)
		if (this.secret) this.entry = this.input.value = '';
		done?.(ok ? value : null);
		this.draw();
	}

	draw() {
		const { set, scale } = this.view();
		const dpr = devicePixelRatio || 1;
		const W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
		// (whole cells only; what is left over at the edges is the ground colour of the first cell)
		this.resize(Math.max(20, Math.floor(W / (set.cw * scale))), Math.max(10, Math.floor(H / (set.ch * scale))));
		this.holds = [];
		this.keyed = null;
		this.onDraw(this);
		const w = this.cols * set.cw, h = this.rows * set.ch;
		this.canvas.width = w;
		this.canvas.height = h;
		this.canvas.style.width = `${(w * scale) / dpr}px`;
		this.canvas.style.height = `${(h * scale) / dpr}px`;
		const left = (innerWidth - (w * scale) / dpr) / 2;
		this.canvas.style.marginLeft = `${Math.round(left * dpr) / dpr}px`;
		this.cell = { w: (set.cw * scale) / dpr, h: (set.ch * scale) / dpr };
		const pal = expand(set.palette);
		document.body.style.background = pal[this.cells[0]?.bg ?? 0];
		const ctx = this.canvas.getContext('2d')!;
		const img = ctx.createImageData(w, h);
		const inks = new Map<number, number[]>();
		const rgb = (i: number, k = 1) => {
			const key = i * 100 + k * 99;
			let v = inks.get(key);
			if (!v) inks.set(key, v = darker(i < PICTURE ? pal[i] : CUBE[i - PICTURE] ?? pal[0], k));
			return v;
		};
		const blank = new Uint8Array(set.cw * set.ch);
		for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
			const c = this.cells[y * this.cols + x];
			const bits = c.ch === ' ' || c.ch === '' ? blank : cut.get(c.ch) ?? letterTile(c.ch);
			const colours = [rgb(c.bg), rgb(c.fg), rgb(c.fg, 0.72), rgb(c.bg, 0.86)];
			for (let j = 0; j < set.ch; j++) for (let i = 0; i < set.cw; i++) {
				const v = bits[j * set.cw + i], col = v < 4 ? colours[v] : rgb(v - 16), o = ((y * set.ch + j) * w + x * set.cw + i) * 4;
				img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
			}
		}
		ctx.putImageData(img, 0, 0);
	}
}
