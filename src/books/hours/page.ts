/**
 * The Book of Hours: chores and daily practice as one book with two leaves. Work is a western scribe's leaf
 * (black ink and red rubric on vellum, the day told by its hours, three windows that fill as each hour's
 * work is done); Sit is an eastern one by night (a koan, incense that burns down as the practice is done,
 * and a quiet timer, with no chime). On a wide screen they lie side by side; on a phone a tab turns between.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Plate } from '../../core/tiles.ts';
import { pic, blackletter, name, wrap, CW, CH } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { kit, type Block } from '../../shell/kit.ts';
import { WEST, EAST, initial, lancet, quatrefoil, cloister, incense, RAVEN } from './art.ts';
import * as M from './model.ts';

const HOURS = [{ name: 'Lauds', when: 'morning' }, { name: 'Sext', when: 'midday' }, { name: 'Vespers', when: 'evening' }];
const KOANS = [
	{ lines: ['A monk asked Joshu to teach him.', 'Joshu asked: Have you eaten?', 'The monk said: I have.', 'Joshu said: Then wash your bowl.'], from: 'Gateless Gate, case 7' },
	{ lines: ['Two monks argued about a flag.', 'One said the flag was moving.', 'One said the wind was moving.', 'Eno said: Your minds are moving.'], from: 'Gateless Gate, case 29' },
	{ lines: ['A monk asked Tozan: What is', 'Buddha?', 'Tozan said: Three pounds of flax.'], from: 'Gateless Gate, case 18' },
	{ lines: ['A monk asked Joshu why the', 'founder came from the west.', 'Joshu said: The oak tree in', 'the garden.'], from: 'Gateless Gate, case 37' }
];

export function hours(): Book {
	const west = kit(WEST), east = kit(EAST);
	let leaf: 'work' | 'sit' = 'work';
	let picked = '';
	let adding: number | null = null;
	let section = '';
	let safety = false;
	let timer: { id: string; ends: number } | null = null;

	function tick(h: Host) {
		setTimeout(() => {
			if (!timer) return;
			h.redraw();
			if (Date.now() < timer.ends) tick(h);
		}, 1000);
	}

	function add(h: Host, hour: number) {
		adding = hour;
		picked = '';
		h.ask('', (v) => {
			adding = null;
			if (v !== null) M.addChore(h.store, v, hour, h.today());
		});
	}

	function work(g: Grid, h: Host, r: Rect) {
		const s = WEST, { x, w } = r;
		const today = M.dayOf(h.today());
		const all = M.chores(h.store, today);
		const of = (i: number) => all.filter(([, c]) => c.hour === i);

		if (adding !== null) {
			// high on the page: a phone's keyboard covers the lower half
			let y = r.y + 1;
			g.text(x, y, `New work for ${HOURS[adding].name}`, s.accent);
			y += 2;
			for (const l of wrap(`${h.typing() ?? ''}_`, w)) g.text(x, y++, l, s.ink);
			y++;
			const end = west.tap(g, h, x, y, 'Save', () => h.finish(true), true);
			west.tap(g, h, end + 1, y, 'Cancel', () => h.finish(false));
			return;
		}

		const chosen = all.find(([id]) => id === picked);
		if (chosen) {
			const [id, c] = chosen;
			let y = r.y + 1;
			for (const l of wrap(c.what, w)) g.text(x, y++, l, s.ink);
			g.text(x, y++, `${HOURS[c.hour].name}${c.daily ? ', every day' : ''}`, s.dim);
			y++;
			west.row(g, h, { x, y, w, h: 6 }, [
				{ label: c.struck ? 'Not done' : 'Done', on: true, tap: () => { M.strike(h.store, id, today); picked = ''; } },
				{ label: 'Later hour', tap: () => M.change(h.store, id, { hour: (c.hour + 1) % 3 }) },
				{ label: c.daily ? 'Just once' : 'Every day', tap: () => M.change(h.store, id, { daily: !c.daily }) },
				{ label: 'Remove', tap: () => { h.store.remove('chores', id); picked = ''; } },
				{ label: '< Back', tap: () => { picked = ''; } }
			]);
			return;
		}

		const tall = r.h >= 28;
		let y = r.y;
		const rows = tall ? 8 : 6, each = Math.floor(w / 3);
		const glass = new Plate(g, CW, CH);
		const W = Math.min(64, each * CW - 10);
		HOURS.forEach((_, i) => {
			const left = Math.round((x + (w - each * 3) / 2 + each * i) * CW + (each * CW - W) / 2);
			const mine = of(i);
			// an hour with nothing to do is a window already lit
			const share = mine.length ? mine.filter(([, c]) => c.struck).length / mine.length : 1;
			lancet(glass, left, y * CH, W, rows * CH - 4, share, [[8, 6, 8, 7], [7, 7, 6, 4], [7, 8, 7, 4]][i], i);
			if (i) quatrefoil(glass, Math.round((x + (w - each * 3) / 2 + each * i) * CW), y * CH + 13, 5, [6, 8][i - 1]);
		});
		glass.paint();
		HOURS.forEach((hour, i) => g.text(Math.round(x + (w - each * 3) / 2 + each * i + (each - hour.name.length) / 2), y + rows, hour.name, s.accent));
		y += rows + 2;

		// each hour's work, as many lines as there is room for, shared between the three
		const lines = r.y + r.h - y - 3 * (tall ? 3 : 2);
		const step = tall && all.length * 2 <= lines ? 2 : 1;
		const room = Math.max(1, Math.floor(lines / step));
		let left = room;
		HOURS.forEach((hour, i) => {
			const mine = of(i);
			const fits = Math.min(mine.length, Math.max(1, left - (2 - i)));
			left -= fits;
			if (tall) {
				initial(g, x, y, hour.name[0]);
				g.text(x + 3, y, hour.name.slice(1), s.accent);
				g.text(x + 3, y + 1, ` ${hour.when}`, s.dim);
			} else g.text(x, y, hour.name, s.accent);
			west.tap(g, h, x + w - 3, y, '+', () => add(h, i));
			name(g, x + w - 3, y, `add ${hour.name}`);
			y += tall ? 2 : 1;
			// when some will not fit, the last line says how many
			const shown = mine.length > fits ? fits - 1 : fits;
			mine.slice(0, shown).forEach(([id, c]) => {
				const box = new Plate(g, CW, CH);
				const px = (x + 1) * CW - 2, py = y * CH + 2;
				for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) if (a < 2 || b < 2 || a > 9 || b > 9) box.set(px + a, py + b, s.accent);
				// struck through with the pen when the work is done
				if (c.struck) for (let a = -2; a < 14; a++) { box.set(px + a, py + 13 - a, s.ink); box.set(px + a + 1, py + 13 - a, s.ink); }
				box.paint();
				name(g, x + 4, y, c.what);
				g.text(x + 4, y, c.what.slice(0, w - 4), c.struck ? s.dim : s.ink);
				g.hit({ x, y, w: 3, h: step }, () => { M.strike(h.store, id, today); h.redraw(); });
				g.hit({ x: x + 3, y, w: w - 3, h: step }, () => { picked = id; h.redraw(); });
				y += step;
			});
			if (mine.length > shown) { g.text(x + 4, y, `and ${mine.length - shown} more`, s.dim); y += step; }
			if (!mine.length) { g.text(x + 4, y, 'nothing yet', s.dim); y += step; }
			if (!tall || step === 1) y++;
		});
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

	function practice(g: Grid, h: Host, r: Rect) {
		const s = EAST, { x, w } = r;
		const routine = M.routine(h.store)!;
		const part = routine.sections.find((p) => p.id === section)!;
		const stage = M.stage(h.store);
		east.tap(g, h, x, r.y, '< Back', () => { section = ''; timer = null; });
		let y = r.y + 2;
		g.text(x, y++, part.name, s.accent);
		y = east.row(g, h, { x, y: y + 1, w, h: 2 }, Object.keys(routine.stages).map((k) => ({ label: k, on: k === stage, tap: () => M.setStage(h.store, k) })));
		g.text(x, y++, (routine.stages[stage] ?? '').slice(0, w), s.dim);
		y++;
		const body = { x, y, w, h: r.y + r.h - y - 3 };
		const [from, to] = east.pager(g, h, body, 'moves', part.exercises.length, Math.max(8, Math.min(12, body.h)));
		const move = part.exercises[from];
		if (!move) return;
		void to;
		let at = body.y;
		for (const l of wrap(move.name, w)) g.text(x, at++, l, s.ink);
		g.text(x, at++, move.dose?.[stage] ?? `${move.seconds} seconds`, s.accent);
		const running = timer?.id === move.id ? Math.max(0, Math.ceil((timer.ends - Date.now()) / 1000)) : null;
		at++;
		const end = east.tap(g, h, x, at, running === null ? 'Start' : 'Stop', () => {
			if (running !== null) timer = null;
			else { timer = { id: move.id, ends: Date.now() + move.seconds * 1000 }; tick(h); }
		}, running === null);
		const clock = running ?? move.seconds;
		g.text(end + 1, at, running === 0 ? 'time' : `${Math.floor(clock / 60)}:${String(clock % 60).padStart(2, '0')}`, running === null ? s.dim : s.accent);
		at += 2;
		const lines = move.cues.flatMap((c) => wrap(c, w));
		lines.slice(0, Math.max(0, body.y + body.h - at - 2)).forEach((l) => g.text(x, at++, l, s.ink));
		const today = M.dayOf(h.today());
		const done = M.sat(h.store, today).includes(part.id);
		east.tap(g, h, x, r.y + r.h - 1, done ? 'Part done' : 'Mark part done', () => M.toggleSat(h.store, today, part.id), done);
	}

	function before(g: Grid, h: Host, r: Rect) {
		const s = EAST;
		const routine = M.routine(h.store)!;
		east.tap(g, h, r.x, r.y, '< Back', () => { safety = false; });
		const blocks: Block[] = [{ text: 'Before you start', ink: s.accent }];
		for (const [title, list] of Object.entries(routine.safety)) {
			blocks.push({ text: title.replace(/_/g, ' '), ink: s.accent, gap: true });
			for (const item of list) blocks.push({ text: typeof item === 'string' ? item : item.text });
		}
		east.flow(g, h, { x: r.x, y: r.y + 2, w: r.w, h: r.h - 2 }, 'safety', blocks);
	}

	function sit(g: Grid, h: Host, r: Rect) {
		const s = EAST, { x, w } = r;
		if (section && M.routine(h.store)) return practice(g, h, r);
		if (safety && M.routine(h.store)) return before(g, h, r);
		let y = r.y;
		const today = M.dayOf(h.today());
		const koan = KOANS[Math.floor(h.today().getTime() / 86400000) % KOANS.length];
		for (const line of koan.lines) g.text(x, y++, line.slice(0, w), s.ink);
		g.text(x, y++, koan.from, s.dim);
		y++;
		const routine = M.routine(h.store);
		const steps = M.outline(routine);
		const sat = M.sat(h.store, today);
		const total = steps.reduce((a, t) => a + t.min, 0);
		const done = steps.filter((t) => sat.includes(t.id)).reduce((a, t) => a + t.min, 0);
		const height = Math.max(8, Math.min(r.y + r.h - y - 3, 13));
		incense(g, { x, y, w: 10, h: height }, 1 - done / total);
		let sy = y + Math.max(0, height - steps.length * 2 - 2);
		for (const step of steps) {
			const on = sat.includes(step.id);
			const dot = pic(g);
			for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j); if (d <= 5 && (on || d > 3.6)) dot.dot((x + 12) * CW + 4 + i, sy * CH + 8 + j); }
			dot.ink(on ? s.accent : s.ink);
			const label = step.name.slice(0, w - 19);
			name(g, x + 14, sy, label);
			g.text(x + 14, sy, label, on ? s.dim : s.ink);
			g.text(x + w - 4, sy, `${step.min} m`, s.dim);
			g.hit({ x: x + 11, y: sy, w: 3, h: 2 }, () => { M.toggleSat(h.store, today, step.id); h.redraw(); });
			g.hit({ x: x + 14, y: sy, w: w - 14, h: 2 }, () => {
				if (routine) { section = step.id; east.turn('moves'); } else M.toggleSat(h.store, today, step.id);
				h.redraw();
			});
			sy += 2;
		}
		g.text(x + 14, sy, `${done} of ${total} minutes`, s.accent);
		if (routine) east.tap(g, h, x, r.y + r.h - 1, 'Before you start', () => { safety = true; east.turn('safety'); });
	}

	function head(g: Grid, h: Host, wide: boolean, x: number, w: number) {
		const s = !wide && leaf === 'sit' ? EAST : WEST;
		const k = s === EAST ? east : west;
		k.tap(g, h, x, 0, '< Library', () => { picked = section = ''; safety = false; timer = null; h.go('shelf'); });
		blackletter(g, { x, y: 1, w }, 'Book of Hours', s.accent);
		if (wide) return;
		let tx = x;
		for (const [label, key] of [['Work', 'work'], ['Sit', 'sit']] as const) {
			const on = key === leaf;
			g.text(tx, 4, label, on ? (s.dark ? 9 : 5) : s.dim, on ? s.accent : s.ground);
			name(g, tx, 4, label);
			g.hit({ x: tx, y: 4, w: label.length + 2, h: 2 }, () => { leaf = key; h.redraw(); });
			tx += label.length + 4;
		}
	}

	return {
		id: 'hours',
		title: 'Book of Hours',
		dialect: () => (leaf === 'work' ? WEST : EAST),
		draw(g: Grid, h: Host) {
			const wide = g.cols >= 76;
			if (!wide) {
				const s = leaf === 'work' ? WEST : EAST;
				g.clear(s.ink, s.ground);
				head(g, h, false, 1, g.cols - 2);
				if (leaf === 'work') {
					cloister(g, 0, g.cols, 5);
					work(g, h, { x: 2, y: 6, w: g.cols - 4, h: g.rows - 6 });
				} else sit(g, h, { x: 1, y: 6, w: g.cols - 2, h: g.rows - 7 });
				return;
			}
			const half = Math.floor(g.cols / 2);
			g.clear(WEST.ink, WEST.ground);
			g.fill({ x: half, y: 0, w: g.cols - half, h: g.rows }, ' ', EAST.ink, EAST.ground);
			const w = Math.min(34, half - 4), x = Math.floor((half - w) / 2);
			head(g, h, true, x, w);
			cloister(g, 0, half, 4);
			work(g, h, { x, y: 5, w, h: g.rows - 5 });
			sit(g, h, { x: half + x, y: 2, w, h: g.rows - 3 });
		}
	};
}
