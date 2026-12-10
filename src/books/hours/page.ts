/**
 * The Horarium (the Book of Hours): chores and daily practice as one book with two leaves. Work is a western scribe's leaf
 * (black ink and red rubric on vellum, the day told by its hours, three windows that fill as each hour's
 * work is done); Sit is an eastern one by night (a koan, incense that burns down as the practice is done,
 * and a quiet timer, with no chime). On a wide screen they lie side by side; on a phone a tab turns between.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Plate } from '../../core/tiles.ts';
import { pic, blackletter, name, wrap, CW, CH } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { corner, dock, gauges, kit, type Block } from '../../shell/kit.ts';
import type { Appt } from './ics.ts';
import { WEST, EAST, initial, lancet, quatrefoil, cloister, incense, RAVEN } from './art.ts';
import * as M from './model.ts';
import { band, frame } from '../scene.ts';
import { daySky, nightHills } from './sky.ts';

const HOURS = [{ name: 'Lauds', when: 'morning' }, { name: 'Sext', when: 'midday' }, { name: 'Vespers', when: 'evening' }];
const KOANS = [
	{ lines: ['A monk asked Joshu to teach him.', 'Joshu asked: Have you eaten?', 'The monk said: I have.', 'Joshu said: Then wash your bowl.'], from: 'Gateless Gate, case 7' },
	{ lines: ['Two monks argued about a flag.', 'One said the flag was moving.', 'One said the wind was moving.', 'Eno said: Your minds are moving.'], from: 'Gateless Gate, case 29' },
	{ lines: ['A monk asked Tozan: What is', 'Buddha?', 'Tozan said: Three pounds of flax.'], from: 'Gateless Gate, case 18' },
	{ lines: ['A monk asked Joshu why the', 'founder came from the west.', 'Joshu said: The oak tree in', 'the garden.'], from: 'Gateless Gate, case 37' }
];

/** The canonical hours a clock time falls in, so the day's appointments read as a horarium. */
const HORARIUM: [string, number][] = [['Vigils', 0], ['Lauds', 6], ['Terce', 9], ['Sext', 12], ['None', 15], ['Vespers', 18], ['Compline', 21]];
/** Days into the moon's month, for keeping the night scene a night. */
const moonDays = (d: Date) => Math.floor(d.getTime() / 864e5);
const hourOf = (hhmm: string) => { const h = Number(hhmm.slice(0, 2)); return [...HORARIUM].reverse().find(([, from]) => h >= from)![0]; };

export function hours(): Book {
	const west = kit(WEST), east = kit(EAST);
	let leaf: 'work' | 'day' | 'sit' = 'work';
	/** On a wide screen the right-hand leaf: the day's appointments or the practice. */
	let right: 'day' | 'sit' = 'sit';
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
				{ label: 'Remove', tap: () => { h.store.remove('chores', id); picked = ''; } }
			]);
			return;
		}

		const tall = r.h >= 26;
		let y = r.y;
		// the windows take what room the day's work leaves
		const needed = 3 * (tall ? 3 : 2) + Math.max(3, all.length) * (tall ? 2 : 1) + 5;
		const rows = Math.max(6, Math.min(18, r.h - needed - 2)), each = Math.floor(w / 3);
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
				g.text(x + 4, y, hour.name, s.accent);
				g.text(x + 4, y + 1, hour.when, s.dim);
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
			const bx = (x + w) * CW - RAVEN[0].length - 2, by = (foot + 3) * CH - RAVEN.length - 2;
			RAVEN.forEach((row, j) => [...row].forEach((c, i) => {
				if (c !== '.') bird.set(bx + i, by + j, c === 'k' ? 1 : c === 'g' ? 6 : 13); // sheen in soot grey, not paper
			}));
			bird.paint();
		}
	}

	function practice(g: Grid, h: Host, r: Rect) {
		const s = EAST, { x, w } = r;
		const routine = M.routine(h.store)!;
		const part = routine.sections.find((p) => p.id === section)!;
		const stage = M.stage(h.store);
		let y = r.y;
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
		const blocks: Block[] = [{ text: 'Before you start', ink: s.accent }];
		for (const [title, list] of Object.entries(routine.safety)) {
			blocks.push({ text: title.replace(/_/g, ' '), ink: s.accent, gap: true });
			for (const item of list) blocks.push({ text: typeof item === 'string' ? item : item.text });
		}
		east.flow(g, h, r, 'safety', blocks);
	}

	function sit(g: Grid, h: Host, r: Rect) {
		const s = EAST, { x, w } = r;
		if (section && M.routine(h.store)) return practice(g, h, r);
		if (safety && M.routine(h.store)) return before(g, h, r);
		let y = r.y;
		if (r.h >= 30) y += band(g, h, `night-${Math.round(moonDays(h.today()))}`, nightHills(h.today()), (x - 1) * CW, y, (w + 2) * CW, 5);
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
		// the week behind: a ring for each of the last seven days, closed as far as the practice went that day
		const wy = Math.max(sy + 2, y + height + 1);
		if (wy + 3 <= r.y + r.h - 2) {
			const ring = new Plate(g, CW, CH), step = Math.min(6, Math.floor(w / 7));
			for (let d = 6; d >= 0; d--) {
				const day = new Date(h.today().getFullYear(), h.today().getMonth(), h.today().getDate() - d), said = M.sat(h.store, M.dayOf(day));
				const share = steps.filter((t) => said.includes(t.id)).reduce((a, t) => a + t.min, 0) / total;
				const cx = (x + (6 - d) * step + 1) * CW + 4, cy = wy * CH + 12;
				for (let a = 0; a < 64; a++) {
					const t = a / 64, ang = -Math.PI / 2 + t * 2 * Math.PI, on = t < share;
					for (const rr of on ? [7, 8] : [8]) ring.set(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, on ? (d ? s.ink : s.accent) : s.rule);
				}
				g.text(x + (6 - d) * step + 1, wy + 2, 'SMTWTFS'[day.getDay()], d ? s.dim : s.accent);
			}
			ring.paint();
		}
		if (routine) east.tap(g, h, x, r.y + r.h - 1, 'Before you start', () => { safety = true; east.turn('safety'); });
	}

	/** The day as a horarium: appointments under the hour they fall in, titles only, then tomorrow in brief. */
	function day(g: Grid, h: Host, r: Rect) {
		const s = WEST, { x, w } = r;
		const cal = h.store.get<{ fetched: number; events: Appt[] }>('calendar', 'week');
		const today = M.dayOf(h.today()), now = h.today();
		const tomorrow = M.dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
		let y = r.y;
		if (!cal) {
			const lines = [
				'No calendar yet.',
				'',
				'In Google Calendar on a computer: Settings, your calendar, "Secret address in iCal format". Copy it into the file calendar-url.txt in the Library data folder on Rosemary.',
				'',
				'Rosemary then copies the next two weeks here: times and titles only, nothing else.'
			];
			for (const l of lines.flatMap((t) => (t ? wrap(t, w) : ['']))) g.text(x, y++, l, l === 'No calendar yet.' ? s.accent : s.ink);
			return;
		}
		const timed = (d: string) => cal.events.filter((e) => !e.allDay && e.start.slice(0, 10) === d).map((e) => Number(e.start.slice(11, 13)) + Number(e.start.slice(14, 16)) / 60);
		if (r.h >= 22) {
			const evs = timed(today);
			y += band(g, h, `day-${now.getHours()}-${evs.join(',')}`, daySky(now, evs), (x - 1) * CW, y, (w + 2) * CW, r.h >= 30 ? 5 : 3) - 1;
			// under the sky, each canonical hour's letter at the hour it begins; the present one in red
			const cur = hourOf(`${String(now.getHours()).padStart(2, '0')}:00`);
			for (const [hname, from] of HORARIUM) g.text(x + Math.round((from / 24) * (w + 1)), y, hname[0], hname === cur ? s.accent : s.dim);
			y += 2;
		}
		const on = (d: string) => cal.events.filter((e) => e.start.slice(0, 10) <= d && e.end.slice(0, 10) >= d && !(e.end.slice(0, 10) === d && e.end.slice(11) === '00:00' && e.start.slice(0, 10) < d));
		const mine = on(today), next = mine.find((e) => !e.allDay && e.end.slice(11) > `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` && e.start.slice(0, 10) === today);
		gauges(g, s, x, y, w, [
			{ n: mine.length, label: 'today' },
			{ n: next ? next.start.slice(11) : '-', label: next ? 'next' : 'nothing left', ink: next ? s.accent : s.dim }
		]);
		y += 4;
		const end = r.y + r.h - 4;
		const room = Math.max(1, end - y);
		const lines: [string, string, number][] = [];
		for (const e of mine.filter((e) => e.allDay)) lines.push(['all day', e.title, s.ink]);
		let hourShown = '';
		for (const e of mine.filter((e) => !e.allDay)) {
			const name_ = hourOf(e.start.slice(0, 10) < today ? '00:00' : e.start.slice(11));
			if (name_ !== hourShown) { lines.push([name_, '', s.accent]); hourShown = name_; }
			lines.push([e.start.slice(0, 10) < today ? '...' : e.start.slice(11), e.title, s.ink]);
		}
		if (!lines.length) lines.push(['', 'Nothing in the calendar today.', s.dim]);
		const shown = lines.length > room ? lines.slice(0, room - 1) : lines;
		for (const [left, text, ink] of shown) {
			if (!text) { g.text(x, y++, left, ink); continue; }
			g.text(x + 1, y, left, s.dim);
			g.text(x + 9, y++, text.slice(0, w - 9), ink);
		}
		if (lines.length > shown.length) g.text(x + 9, y++, `and ${lines.length - shown.length} more`, s.dim);
		const tom = on(tomorrow);
		const foot = r.y + r.h - 3;
		g.text(x, foot, `Tomorrow: ${tom.length ? tom.length + ' in the calendar' : 'clear'}`, s.accent);
		if (tom[0]) g.text(x, foot + 1, `${tom[0].allDay ? 'all day' : tom[0].start.slice(11)} ${tom[0].title}`.slice(0, w), s.dim);
		const age = Math.round((Date.now() - cal.fetched) / 3600000);
		g.text(x, foot + 2, age < 1 ? 'copied within the hour' : `copied ${age} h ago`, s.dim);
	}

	function head(g: Grid, h: Host, wide: boolean, x: number, w: number) {
		const s = !wide && leaf === 'sit' ? EAST : WEST;
		// one step back at a time, from whatever the page in view has open
		const inWork = (wide || leaf === 'work') && picked;
		const inSit = (wide || leaf === 'sit') && (section || safety);
		const back = inWork ? { label: '< Back', tap: () => { picked = ''; } } : inSit ? { label: '< Back', tap: () => { section = ''; safety = false; timer = null; } } : undefined;
		corner(g, s, x, 1, () => { picked = section = ''; safety = false; timer = null; h.go('shelf'); }, back);
		blackletter(g, { x, y: 2, w }, 'Horarium', s.accent);
		if (wide) return;
		dock(g, s, x, w, g.rows, ([['Work', 'work'], ['Day', 'day'], ['Sit', 'sit']] as const).map(([label, key]) => ({ label, on: key === leaf, tap: () => { leaf = key; } })));
	}

	return {
		id: 'hours',
		title: 'Horarium',
		dialect: () => (leaf === 'sit' ? EAST : WEST),
		draw(g: Grid, h: Host) {
			const wide = g.cols >= 76;
			if (!wide) {
				const s = leaf === 'sit' ? EAST : WEST;
				g.clear(s.ink, s.ground);
				head(g, h, false, 1, g.cols - 2);
				frame(g, { x: 0, y: 0, w: g.cols, h: g.rows }, s.rule);
				if (leaf === 'work') {
					cloister(g, 0, g.cols, 5, false);
					work(g, h, { x: 2, y: 6, w: g.cols - 4, h: g.rows - 9 });
				} else if (leaf === 'day') day(g, h, { x: 2, y: 5, w: g.cols - 4, h: g.rows - 8 });
				else sit(g, h, { x: 2, y: 5, w: g.cols - 4, h: g.rows - 9 });
				return;
			}
			const half = Math.floor(g.cols / 2);
			g.clear(WEST.ink, WEST.ground);
			const rs = right === 'sit' ? EAST : WEST;
			g.fill({ x: half, y: 0, w: g.cols - half, h: g.rows }, ' ', rs.ink, rs.ground);
			const w = Math.min(34, half - 4), x = Math.floor((half - w) / 2);
			frame(g, { x: 0, y: 0, w: half, h: g.rows }, WEST.rule);
			frame(g, { x: half, y: 0, w: g.cols - half, h: g.rows }, rs.rule);
			head(g, h, true, x, w);
			cloister(g, 0, half, 4, false);
			work(g, h, { x, y: 5, w, h: g.rows - 5 });
			if (right === 'sit') sit(g, h, { x: half + x, y: 2, w, h: g.rows - 6 });
			else day(g, h, { x: half + x, y: 2, w, h: g.rows - 6 });
			dock(g, rs, half + x, w, g.rows, ([['Day', 'day'], ['Sit', 'sit']] as const).map(([label, key]) => ({ label, on: key === right, tap: () => { right = key; } })));
		}
	};
}
