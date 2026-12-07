/**
 * hours.ts - the Book of Hours: chores and daily practice as one book with two leaves. Work is a western
 * scribe's leaf (black ink and red rubric on vellum, painted initials, the day told by its hours); Sit is an
 * eastern one by night (a koan, a stick of incense that burns down as the practice is done). On a wide
 * screen they lie side by side; on a phone a tab turns between them.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Plate } from '../../core/tiles.ts';
import { texturaGlyph } from '../../core/textura.ts';
import { pic, blackletter, button, CW, CH, type Dialect } from '../../core/widgets.ts';

const PALETTE = ['#f1e6cb', '#17100b', '#b59a6a', '#4a3a2a', '#3e6b34', '#fbf4e2', '#e0a82c', '#24488e', '#a3201a', '#14110f', '#ede6d4', '#a29b8d', '#ff7a30', '#3d3831', '#8d877b', '#7a5434'];

export const WEST: Dialect = { palette: PALETTE, ground: 0, ink: 1, dim: 3, warn: 8, accent: 8, rule: 2, good: 1, wall: 0, dark: false };
export const EAST: Dialect = { palette: PALETTE, ground: 9, ink: 10, dim: 11, warn: 12, accent: 12, rule: 13, good: 10, wall: 9, dark: true };

const noise = (a: number, b: number) => ((Math.imul(a * 374761393 + b * 668265263 + 1013, 1274126177) >>> 0) % 1000) / 1000;

const HOURS = [
	{ name: 'Lauds', when: 'morning', tasks: [{ what: 'Water the plants', done: true }] },
	{ name: 'Sext', when: 'midday', tasks: [{ what: 'Descale the kettle', done: false }, { what: 'Sort photo backup', done: false }] },
	{ name: 'Vespers', when: 'evening', tasks: [{ what: 'Book bike service', done: false }, { what: 'Return books', done: false }] }
];
const STEPS = [
	{ name: 'Wake up', min: 4, done: true },
	{ name: 'Core', min: 6, done: true },
	{ name: 'Loosen', min: 6, done: false },
	{ name: 'Breathe', min: 4, done: false }
];

let leaf: 'work' | 'sit' = 'work';
export const turnTo = (l: 'work' | 'sit') => { leaf = l; };

/** A painted initial, 3 cells by 2: a gilt letter on a blue ground, ruled in red. */
function initial(g: Grid, x: number, y: number, letter: string) {
	g.fill({ x, y, w: 3, h: 2 }, ' ', 6, 7);
	const p = pic(g);
	const rows = texturaGlyph(letter, true)!;
	p.bitmap(x * CW + Math.floor((24 - rows[0].length * 2) / 2), y * CH + 6, rows, 2);
	p.ink(6);
	const edge = new Plate(g, CW, CH);
	const px = x * CW, py = y * CH;
	for (let i = 0; i < 24; i++) for (const j of [1, 30]) edge.set(px + i, py + j, 8);
	for (let j = 1; j <= 30; j++) for (const i of [1, 22]) edge.set(px + i, py + j, 8);
	for (const [i, j] of [[4, 4], [19, 4], [4, 27], [19, 27]]) { edge.set(px + i, py + j, 5); edge.set(px + i + (i < 12 ? 1 : -1), py + j, 5); edge.set(px + i, py + j + (j < 16 ? 1 : -1), 5); }
	edge.paint();
}

/** A pointed window in a stone surround. Glass fills it from the sill as the hour's work is done. */
function lancet(p: Plate, x0: number, y0: number, W: number, H: number, share: number, hues: number[], sky: number) {
	const spring = W * 0.866;
	const inside = (x: number, y: number, d: number) => x >= d && x <= W - 1 - d && y <= H - 1 - d
		&& (y >= spring || (Math.hypot(W - 1 - x, spring - y) <= W - 1 - d && Math.hypot(x, spring - y) <= W - 1 - d));
	const mx = (W - 1) / 2, my = Math.round(spring * 0.92), R = Math.min(15, Math.floor(W / 4));
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
		if (!inside(x, y, 0)) continue;
		const lit = (H - y) / H <= share + 0.001;
		let ink = -1;
		const d = Math.hypot(x - mx, y - my);
		if (!inside(x, y, 2) || (inside(x, y, 4) && !inside(x, y, 6))) ink = 1;
		else if (!inside(x, y, 4)) ink = 2;
		else if (d < R + 2) {
			const dx = x - mx, dy = y - my;
			// the medallion: the sun rising, at its height, or the moon with a star
			const up = Math.hypot(dx, dy - 4), beam = Math.abs(((Math.atan2(dy - 4, dx) * 6) / Math.PI + 12) % 1 - 0.5) * up;
			const sun = sky === 0 ? (dy <= 3 && (up < 6.5 || (up > 8.5 && up < 13 && beam > 0 && Math.abs(beam - up / 2) > up / 2 - 1.2))) || (dy === 5 || dy === 6) && Math.abs(dx) < 11
				: sky === 1 ? Math.hypot(dx, dy) < 5 || (d < 11 && d > 6.5 && Math.abs((Math.atan2(dy, dx) * 8 / Math.PI + 16) % 2 - 1) < 0.35)
				: (Math.hypot(dx + 2, dy) < 9 && Math.hypot(dx - 2, dy - 2) > 8) || Math.abs(dx - 5) + Math.abs(dy + 4) < 3.5;
			ink = d >= R ? 1 : sun ? (sky === 2 ? 5 : 6) : sky === 2 ? 7 : sky === 0 ? 8 : 7;
			if (sun && sky !== 2 && !lit) ink = 6;
		} else if ((x + y) % 14 === 0 || (x - y + 1400) % 14 === 0 || (y > spring && Math.abs(x - mx) < 1)) ink = lit ? 1 : 2;
		else if (lit) {
			const a = Math.floor((x + y) / 14), b = Math.floor((x - y + 1400) / 14);
			ink = hues[Math.floor(noise(a, b) * hues.length)];
			// a bright flaw in each pane, as old glass has
			if ((x + 2 * y) % 29 < 2 && noise(a + 9, b) > 0.5) ink = 5;
		}
		if (ink >= 0) p.set(x0 + x, y0 + y, ink);
	}
	for (let x = -3; x < W + 3; x++) { p.set(x0 + x, y0 + H, 1); p.set(x0 + x, y0 + H + 1, 1); p.set(x0 + x, y0 + H + 2, 2); }
}

/** Four round lobes pierced in the stone between two window heads. */
function quatrefoil(p: Plate, cx: number, cy: number, r: number, ink: number) {
	for (let y = -2 * r - 2; y <= 2 * r + 2; y++) for (let x = -2 * r - 2; x <= 2 * r + 2; x++) {
		const d = Math.min(Math.hypot(x - r, y), Math.hypot(x + r, y), Math.hypot(x, y - r), Math.hypot(x, y + r));
		if (d <= r - 1) p.set(cx + x, cy + y, ink);
		else if (d <= r + 1) p.set(cx + x, cy + y, 1);
	}
}

/* Benedict's raven, which carried the poisoned loaf away at his bidding. */
const RAVEN = [
	'.......kkkk.............', '.....kkkkkkk............', '..kkkkkwkkkkk...........', 'gggg.kkkkkkkkk..........', 'ggggg.kkkkkkkkk.........', '.ggg..kkkkkkkkkk........',
	'.......kkkkwwwkkk.......', '........kkkkkkwwkkk.....', '.........kkkkkkkkkkk....', '..........kkkkkkkkkkkk..', '...........kkkkkk..kkkkk', '.............k..k....kkk', '............kk.kk.......'
];

/** The cloister's slender shafts down both edges of the leaf, and a frieze of small pointed arches under the head. */
function cloister(g: Grid, x: number, w: number, top: number) {
	const p = new Plate(g, CW, CH);
	const y0 = top * CH, y1 = g.rows * CH;
	for (const left of [x * CW, (x + w - 1) * CW]) {
		for (let y = y0 + 18; y < y1 - 12; y++) for (const [dx, ink] of [[0, 1], [1, 1], [3, 2], [4, 2], [6, 1], [7, 1]]) p.set(left + dx, y, ink);
		for (let j = 0; j < 18; j++) {
			// a capital of two curling leaves, and below, a moulded base
			const half = j < 4 ? 4 : j < 14 ? 4 - Math.floor((j - 4) / 4) : 4;
			for (let i = -half; i < half; i++) p.set(left + 4 + i, y0 + j, j < 3 || j > 14 ? 1 : (i + j) % 4 === 0 ? 1 : 6);
		}
		for (let j = 0; j < 12; j++) for (let i = -4; i < 4; i++) p.set(left + 4 + i, y1 - 12 + j, j % 5 < 2 ? 1 : 2);
	}
	const from = (x + 1) * CW + 2, to = (x + w - 1) * CW - 2, span = (to - from) / Math.round((to - from) / 16);
	for (let a = from; a < to - 1; a += span) for (let i = 0; i < span; i++) {
		const u = Math.min(i, span - i), rise = Math.round(Math.sqrt(Math.max(0, span * span - (span - u) ** 2)) * 0.75);
		for (let t = 0; t < 2; t++) p.set(a + i, y0 + 13 - rise + t, 1);
		if (i < 2) for (let t = 8; t < 17; t++) p.set(a + i, y0 + t, 1);
	}
	p.paint();
}

function work(g: Grid, s: Dialect, r: Rect, redraw: () => void) {
	const { x, w } = r;
	const tall = r.h >= 28;
	let y = r.y;
	const share = HOURS.map((h) => h.tasks.filter((t) => t.done).length / h.tasks.length);
	const rows = tall ? 8 : 6, each = Math.floor(w / 3);
	const glass = new Plate(g, CW, CH);
	const W = Math.min(64, each * CW - 10);
	HOURS.forEach((hour, i) => {
		const left = Math.round((x + (w - each * 3) / 2 + each * i) * CW + (each * CW - W) / 2);
		lancet(glass, left, y * CH, W, rows * CH - 4, share[i], [[8, 6, 8, 7], [7, 7, 6, 4], [7, 8, 7, 4]][i], i);
		if (i) quatrefoil(glass, Math.round((x + (w - each * 3) / 2 + each * i) * CW), y * CH + 13, 5, [6, 8][i - 1]);
	});
	glass.paint();
	HOURS.forEach((hour, i) => g.text(Math.round(x + (w - each * 3) / 2 + each * i + (each - hour.name.length) / 2), y + rows, hour.name, s.accent));
	y += rows + 2;
	for (const hour of HOURS) {
		// with room, a painted initial heads each hour; without, the hour is a red word beside its work
		if (tall) {
			initial(g, x, y, hour.name[0]);
			g.text(x + 3, y, hour.name.slice(1), s.accent);
			g.text(x + 3, y + 1, ` ${hour.when}`, s.dim);
			y += 2;
		} else g.text(x, y, hour.name, s.accent);
		for (const task of hour.tasks) {
			const box = new Plate(g, CW, CH);
			const tx = tall ? x : x + 4;
			const px = (tx + 4) * CW - 2, py = y * CH + 2;
			for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (i < 2 || j < 2 || i > 9 || j > 9) box.set(px + i, py + j, s.accent);
			// struck through with the pen when the work is done
			if (task.done) for (let i = -2; i < 14; i++) { box.set(px + i, py + 13 - i, s.ink); box.set(px + i + 1, py + 13 - i, s.ink); }
			box.paint();
			g.text(tx + 7, y, task.what.slice(0, x + w - tx - 7), task.done ? s.dim : s.ink);
			g.hit({ x: tx, y, w: x + w - tx, h: tall ? 2 : 1 }, () => { task.done = !task.done; redraw(); });
			y += tall ? 2 : 1;
		}
		if (!tall) y++;
	}
	// the Rule's chapter on the day's manual work opens with this line
	const foot = r.y + r.h - 3;
	if (foot >= y) {
		g.text(x, foot, 'Idleness is the enemy', s.ink);
		g.text(x, foot + 1, 'of the soul.', s.ink);
		g.text(x, foot + 2, 'Rule of Benedict, 48', s.dim);
		const bird = new Plate(g, CW, CH);
		const bx = (x + w) * CW - 50, by = (foot + 3) * CH - 30;
		RAVEN.forEach((row, j) => [...row].forEach((c, i) => {
			if (c === '.') return;
			const ink = c === 'k' ? 1 : c === 'g' ? 6 : 0;
			for (let a = 0; a < 4; a++) bird.set(bx + 2 * i + (a & 1), by + 2 * j + (a >> 1), ink);
		}));
		bird.paint();
	}
}

/** Incense in its bowl. The stick left standing is the practice left to do; its smoke climbs straight and then breaks into curls. */
function incense(g: Grid, r: Rect, left: number) {
	const p = new Plate(g, CW, CH, r);
	const cx = (r.x + r.w / 2) * CW, bottom = (r.y + r.h) * CH - 2;
	const rim = bottom - 22;
	for (let j = 0; j <= 20; j++) {
		const half = 28 - (j / 20) ** 2 * 14;
		for (let i = -half; i <= half; i++) p.set(cx + i, rim + j, i < -half + 3 ? 2 : i > half * 0.4 ? 13 : 15);
	}
	for (let i = -30; i <= 30; i++) { p.set(cx + i, rim - 1, 2); p.set(cx + i, rim, 13); }
	for (let i = -24; i <= 24; i++) for (let j = 0; j < 5 * (1 - (i / 24) ** 2); j++) p.set(cx + i, rim - 2 - j, noise(i, j) > 0.5 ? 14 : 11);
	const tall = Math.round(14 + left * 70), tip = rim - 5 - tall;
	for (let y = tip; y < rim - 4; y++) { p.set(cx, y, 2); p.set(cx + 1, y, 15); }
	if (left > 0) {
		for (let j = 0; j < 5; j++) for (let i = -2; i <= 3; i++) if (!((j === 0 || j === 4) && (i === -2 || i === 3))) p.set(cx + i, tip - 3 + j, j > 0 && j < 3 && i >= 0 && i <= 1 ? 6 : 12);
		const top = r.y * CH, run = tip - 3 - top;
		for (let s = 0; s < run; s++) {
			const t = s / run, curl = Math.max(0, t - 0.3) / 0.7;
			const sway = Math.sin(s / 13) * 15 * curl ** 1.3 + Math.sin(s / 5.2) * 5 * curl ** 2;
			const y = tip - 3 - s;
			// thinning as it rises, then parting in two
			if (t < 0.55 || noise(s, 1) > (t - 0.55) * 1.8) { p.set(cx + sway, y, t < 0.3 ? 10 : 11); p.set(cx + sway + 1, y, t < 0.5 ? 14 : 9); if (t < 0.3) p.set(cx + sway - 1, y, 14); }
			if (curl > 0.25 && noise(s, 2) > curl * 0.7) p.set(cx + sway - Math.sin(s / 8) * 13 * curl, y, 14);
		}
	}
	p.paint();
}

function sit(g: Grid, s: Dialect, r: Rect, redraw: () => void) {
	const { x, w } = r;
	let y = r.y;
	// the case of Joshu's bowl (Gateless Gate, 7), retold
	for (const line of ['A monk asked Joshu to teach him.', 'Joshu asked: Have you eaten?', 'The monk said: I have.', 'Joshu said: Then wash your bowl.']) g.text(x, y++, line, s.ink);
	g.text(x, y++, 'Gateless Gate, case 7', s.dim);
	y++;
	const done = STEPS.filter((t) => t.done).reduce((a, t) => a + t.min, 0);
	const height = Math.min(r.y + r.h - y, 13);
	incense(g, { x, y, w: 10, h: height }, 1 - done / 20);
	let sy = y + Math.max(0, height - 10);
	for (const step of STEPS) {
		const dot = pic(g);
		for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j); if (d <= 5 && (step.done || d > 3.6)) dot.dot((x + 12) * CW + 4 + i, sy * CH + 8 + j); }
		dot.ink(step.done ? s.accent : s.ink);
		g.text(x + 14, sy, step.name, step.done ? s.dim : s.ink);
		g.text(x + w - 4, sy, `${step.min} m`, s.dim);
		g.hit({ x: x + 12, y: sy, w: w - 12, h: 2 }, () => { step.done = !step.done; redraw(); });
		sy += 2;
	}
	g.text(x + 14, sy, `${done} of 20 minutes`, s.accent);
}

function head(g: Grid, s: Dialect, x: number, w: number, open: (page: string) => void, redraw: () => void, tabs: boolean) {
	button(g, s, x, 0, '< Library');
	g.hit({ x, y: 0, w: 11, h: 2 }, () => open('shelf'));
	blackletter(g, { x, y: 1, w }, 'Book of Hours', s.accent);
	if (!tabs) return;
	let tx = x;
	for (const [name, key] of [['Work', 'work'], ['Sit', 'sit'], ['Budget', '']] as const) {
		const on = key === leaf;
		g.text(tx, 4, name, on ? (s.dark ? 9 : 5) : s.dim, on ? s.accent : s.ground);
		if (key) g.hit({ x: tx, y: 4, w: name.length + 2, h: 2 }, () => { leaf = key; redraw(); });
		tx += name.length + 4;
	}
}

export const dialectNow = () => (leaf === 'work' ? WEST : EAST);
export function hours(g: Grid, open: (page: string) => void, redraw: () => void) {
	const wide = g.cols >= 76;
	if (!wide) {
		const s = leaf === 'work' ? WEST : EAST;
		g.clear(s.ink, s.ground);
		const x = 1, w = g.cols - 2;
		head(g, s, x, w, open, redraw, true);
		if (leaf === 'work') {
			cloister(g, 0, g.cols, 5);
			work(g, s, { x: 2, y: 6, w: g.cols - 4, h: g.rows - 6 }, redraw);
		} else sit(g, s, { x, y: 6, w, h: g.rows - 7 }, redraw);
		return;
	}
	const half = Math.floor(g.cols / 2);
	g.clear(WEST.ink, WEST.ground);
	g.fill({ x: half, y: 0, w: g.cols - half, h: g.rows }, ' ', EAST.ink, EAST.ground);
	const w = Math.min(34, half - 4), x = Math.floor((half - w) / 2);
	head(g, WEST, x, w, open, redraw, false);
	cloister(g, 0, half, 4);
	work(g, WEST, { x, y: 5, w, h: g.rows - 5 }, redraw);
	sit(g, EAST, { x: half + x, y: 1, w, h: g.rows - 2 }, redraw);
}
