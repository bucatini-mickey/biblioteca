/**
 * book.ts - a course's rooms: Today (what a sitting holds, and how things stand), Path (the units), Drill (one
 * thing at a time), Words (any word taken apart, and every part learnt) and Say (lines aloud). Everything it
 * keeps goes in the Library's rosetta collection: a record to each part, one to each day, one for the settings.
 */
import type { Grid, Rect } from '../../../core/pterm.ts';
import { heading, name as label, pic, rule, wrap, CW, CH, type Dialect } from '../../../core/widgets.ts';
import type { Host } from '../../../shell/book.ts';
import { dock, gauges, kit } from '../../../shell/kit.ts';
import type { Store } from '../../../store/store.ts';
import type { Deck, Lessons } from '../cards.ts';
import { canRecord } from '../mic.ts';
import { heard, hush, say, voiceNote } from '../speak.ts';
import * as A from './anatomy.ts';
import { between, later, type Mem } from './fsrs.ts';
import { wordsOf } from './morph.ts';
import { fromCards, isAffix, NO_DAY, type Plan, state, streak, type Day, type Memory } from './plan.ts';
import { begin, quiet, runner, type Keeper, type Run } from './run.ts';
import * as T from './task.ts';
import { reader } from './reader.ts';
import { harang } from '../harang/page.ts';
import { settings as harangSettings, setSettings as setHarang } from '../harang/learn.ts';
import type { Tale } from '../eo/tales/types.ts';

const COL = 'rosetta';
export interface Settings { /** new parts in a sitting */ fresh: number; /** questions in a sitting */ size: number; sound: boolean }
const PLAIN: Settings = { fresh: 4, size: 20, sound: true };

// ---------------------------------------------------------------- what is kept

const seen = new WeakMap<object, Memory>();
/** Every part's memory, from the store's records `eo:r:hund`. (Read once for each change of the store.) */
export function memories(store: Store, lang: string): Memory {
	const raw = store.raw(COL), had = seen.get(raw);
	if (had) return had;
	const out: Memory = {}, at = `${lang}:`;
	for (const [id, r] of Object.entries(raw)) if (!r.gone && id.startsWith(at) && /^[rpset]:/.test(id.slice(at.length)) && Array.isArray(r.value)) out[id.slice(at.length)] = r.value as Mem;
	seen.set(raw, out);
	return out;
}
function days(store: Store, lang: string): Record<string, Day> {
	const at = `${lang}:day:`;
	return Object.fromEntries(Object.entries(store.all<Day>(COL)).filter(([id]) => id.startsWith(at)).map(([id, d]) => [id.slice(at.length), d]));
}

/** Due today, met, of how many: for the hall of courses and the home screen. Null until something is learnt. */
export function progress(store: Store, plan: Plan, lang: string, today: string): { wait: number; met: number; total: number } | null {
	const m = memories(store, lang), met = Object.keys(m).filter((id) => plan.home.has(id)).length;
	return met ? { wait: plan.due(m, today).length, met, total: plan.ids.length } : null;
}

export interface Frame {
	/** Draw the page under the course's head; gives the column to write in and the row under the band. */
	open(g: Grid, h: Host, most: number, tall: boolean): { x: number; w: number; y: number };
	library(h: Host): void;
	/** The course's older cards and lessons, if this device has them. */
	older?(h: Host): { label: string; tap: () => void } | null;
	today(h: Host): string;
}

type Room = 'Today' | 'Path' | 'Read' | 'Drill' | 'Words' | 'Say';
const DRILLS: { id: T.Drill; name: string; what: string }[] = [
	{ id: 'verbs', name: 'Verb endings', what: '-as -is -os -us -u -i' },
	{ id: 'nouns', name: 'Noun endings', what: '-o -a -e, plural -j, object -n' },
	{ id: 'table', name: 'Table words', what: 'who, where, when, always, never' },
	{ id: 'affixes', name: 'Word building', what: 'prefixes and suffixes' },
	{ id: 'weak', name: 'Weak spots', what: 'the parts you lose most' }
];

export function school(s: Dialect, plan: Plan, frame: Frame, tales: Tale[] = []) {
	const lex = plan.lex, tongue = lex.t, k = kit(s), lang = tongue.lang;
	let room: Room = 'Today', unit = -1, part = '', run: Run | null = null, chart: '' | 'verbs' | 'table' | 'nouns' | 'affixes' = '', setting = false, leafOf: 'Read' | 'Parts' | 'Words' | 'Lines' = 'Read';
	let sort: 'roots' | 'affixes' | 'endings' | 'table' = 'roots', asked = '', line = -1, voice = quiet();
	let host!: Host;

	const settings = () => ({ ...PLAIN, ...host.store.get<Settings>(COL, `${lang}:set`) });
	const set = (c: Partial<Settings>) => host.store.put(COL, `${lang}:set`, { ...settings(), ...c });
	const told = (): Record<string, number> => host.store.get(COL, `${lang}:told`) ?? {};
	const keeper: Keeper = {
		memory: () => memories(host.store, lang),
		keep: (changed) => host.store.putAll(COL, Object.fromEntries(Object.entries(changed).map(([id, m]) => [`${lang}:${id}`, m]))),
		day: (change) => { const id = `${lang}:day:${keeper.today()}`; host.store.put(COL, id, change(host.store.get<Day>(COL, id) ?? NO_DAY)); },
		today: () => frame.today(host),
		sound: () => settings().sound,
		told: (id, n) => host.store.put(COL, `${lang}:told`, { ...told(), [id]: Math.max(n, told()[id] ?? 0) })
	};
	/** Harang, his own letters, beside the course (off until turned on). */
	const hg = harang(s, k, plan, keeper);
	let inHarang = false;
	const toHarang = (tab: 'Drill' | 'Word' | 'Setup', word = '') => { hg.show(tab, word); inHarang = true; room = 'Today'; setting = false; part = ''; };
	const runs = runner(s, k, plan, keeper, hg);

	const maker = (): T.Maker => ({ plan, memory: keeper.memory(), today: keeper.today(), rng: T.seeded(Date.now()), can: { voice: !!heard(lang), mic: canRecord() }, fresh: new Set(), used: new Map(), told: told() });

	/** The words of the old cards count: their roots come in as already met, due when their cards were. */
	function carry() {
		if (host.store.get(COL, `${lang}:carried`)) return;
		const old = host.store.get<Lessons>('lessons', lang), deck = host.store.get<Deck>(COL, `cards:${lang}`);
		if (!old || !deck) return;
		const have = keeper.memory(), more = Object.fromEntries(Object.entries(fromCards(plan, old.words, deck, keeper.today())).filter(([id]) => !have[id]));
		host.store.putAll(COL, { ...Object.fromEntries(Object.entries(more).map(([id, m]) => [`${lang}:${id}`, m])), [`${lang}:carried`]: true });
	}
	function start(title: string, make: (m: T.Maker) => T.Task[], trial?: number) {
		carry();
		const m = maker();
		run = begin(title, make(m), m, trial);
		runs.enter(run, host);
	}
	const sit = (n?: number) => start('Today', (m) => T.sitting(m, { size: settings().size, fresh: settings().fresh, unit: n }));
	const speak = (text: string) => void say(lang, text);
	/** The reading room: stories and dialogues, read, heard, said and asked about. */
	const books = reader(s, plan, tales, { k, keeper, runs, frame, practise: (title, make) => start(title, make) });

	// ---------------------------------------------------------------- small drawings

	function bar(g: Grid, x: number, y: number, w: number, share: number, ink: number, over = 0, overInk = ink) {
		const track = pic(g), fill = pic(g), top = pic(g), n = w * CW, a = Math.round(share * n), b = Math.round(over * n);
		for (let i = 0; i < n; i++) (i < b ? top : i < a ? fill : track).rect(x * CW + i, y * CH + 6, 1, 4);
		track.ink(s.rule);
		fill.ink(ink);
		top.ink(overInk);
	}
	/** A square for how well a part is known: hollow new, half met, full firm; red when due. */
	function pip(g: Grid, x: number, y: number, st: ReturnType<typeof state>) {
		const p = pic(g), px = x * CW + 1, py = y * CH + 5;
		p.rect(px, py, 6, 1); p.rect(px, py + 5, 6, 1); p.rect(px, py, 1, 6); p.rect(px + 5, py, 1, 6);
		if (st === 'firm' || st === 'due') p.rect(px, py, 6, 6);
		else if (st === 'young') p.rect(px, py + 3, 6, 3);
		p.ink(st === 'due' ? s.accent : st === 'new' ? s.rule : s.good);
	}
	/** A unit's title cut to fit: what stands before its colon, or its comma, if the whole is too long. */
	const short = (title: string, w: number) => [title, title.split(':')[0], title.split(',')[0]].find((q) => q.length <= w) ?? title.slice(0, w);
	/** The one large button of a page: what it does, and a line on what that means. */
	function lead(g: Grid, h: Host, x: number, y: number, w: number, title: string, sub: string, fn: () => void): number {
		g.fill({ x, y, w, h: 4 }, ' ', s.ground, s.accent);
		g.text(x + 2, y + 1, title, s.ground, s.accent);
		g.text(x + 2, y + 2, sub.slice(0, w - 4), 4, s.accent);
		label(g, x + 2, y + 1, title);
		g.hit({ x, y, w, h: 4 }, () => { fn(); h.redraw(); });
		return y + 5;
	}

	type Row = { rows: number; draw: (x: number, y: number, w: number) => void; tap?: () => void };
	/** Rows of any height, turned like pages when they will not fit. */
	function roll(g: Grid, h: Host, r: Rect, key: string, list: Row[]) {
		const sheets: Row[][] = [[]];
		const total = list.reduce((a, b) => a + b.rows, 0), most = total <= r.h ? r.h : r.h - 2;
		let used = 0;
		for (const row of list) { if (used + row.rows > most && sheets.at(-1)!.length) { sheets.push([]); used = 0; } sheets.at(-1)!.push(row); used += row.rows; }
		const [at] = k.pager(g, h, r, key, sheets.length, Math.max(1, r.h - 2));
		let y = r.y;
		for (const row of sheets[at]) { row.draw(r.x, y, r.w); if (row.tap) { const f = row.tap; g.hit({ x: r.x, y, w: r.w, h: row.rows }, () => { f(); h.redraw(); }); } y += row.rows; }
	}
	const text = (g: Grid, t: string, w: number, ink = s.ink): Row => { const ls = wrap(t, w); return { rows: ls.length, draw: (x, y) => ls.forEach((l, i) => void g.text(x, y + i, l, ink)) }; };
	/** A paragraph as rows of a line each, so that it may run over a page. */
	const para = (g: Grid, t: string, w: number, ink = s.ink): Row[] => wrap(t, w).map((l) => ({ rows: 1, draw: (x, y) => void g.text(x, y, l, ink) }));
	const space: Row = { rows: 1, draw: () => {} };
	/** A sentence in its parts' inks, with its English under it; a tap says it. */
	const lineRow = (g: Grid, l: { eo: string; en: string }, w: number): Row => { const en = wrap(l.en, w - 2); return { rows: wrap(l.eo, w).length + en.length, tap: () => speak(l.eo), draw: (x, y) => { const e = A.sentence(g, lex, x, y, w, l.eo); en.forEach((q, i) => g.text(x + 2, e + i, q, s.dim)); } }; };

	const idRow = (g: Grid, id: string, m: Memory): Row => ({
		rows: 1, tap: () => { part = id; },
		draw: (x, y, w) => { const a = lex.written(id); pip(g, x, y, state(m[id], keeper.today())); g.text(x + 2, y, a, A.inkOf(id)); label(g, x, y, a); const at = x + Math.max(12, a.length + 3); g.text(at, y, lex.says(id).slice(0, x + w - at), s.dim); }
	});
	/** A word of the course and what it means, on one line if they fit. */
	const wordRow = (g: Grid, v: { w: string; en: string }, width: number): Row => {
		const col = Math.max(Math.min(14, width - v.en.length), v.w.length + 2), tight = col + v.en.length <= width;
		return { rows: tight ? 1 : 2, tap: () => { asked = v.w; part = ''; room = 'Words'; unit = -1; }, draw: (x, y) => { A.parted(g, x, y, v.w, lex.read(v.w).pieces); g.text(tight ? x + col : x + 2, tight ? y : y + 1, v.en.slice(0, width - 2), s.dim); } };
	};

	// ---------------------------------------------------------------- Today

	function today(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		carry();
		const m = keeper.memory(), day = keeper.today(), log = days(h.store, lang), due = plan.due(m, day).length, met = Object.keys(m).filter((id) => plan.home.has(id)).length;
		const n = plan.current(m), st = plan.stages[n], left = st.ids.filter((id) => !m[id]).length, set_ = settings();
		const wide = w >= 70, lw = wide ? Math.floor(w * 0.52) : w;
		const run_ = streak(new Set(Object.entries(log).filter(([, d]) => d.n > 0).map(([d]) => d)), day);
		let ry = y;
		if (setting) { options(g, h, x, y, w); return; }
		gauges(g, s, x, y, lw, [{ n: due, label: 'due', ink: due ? s.accent : s.good }, { n: met, label: 'met', ink: 11 }, { n: run_, label: run_ === 1 ? 'day' : 'days', ink: s.ink }]);
		y += 4;
		const fresh = Math.min(T.room(due, set_), left), go = () => sit();
		const done = (log[day]?.n ?? 0) >= 10;
		y = lead(g, h, x, y, lw, met ? (done ? 'Another sitting' : 'Start') : 'Begin', [due ? `${due} due` : '', fresh ? `${fresh} new` : '', `about ${Math.max(4, Math.round(set_.size * 0.42))} minutes`].filter(Boolean).join(', '), go);
		h.keys?.((key) => { if (key !== 'Enter') return false; go(); return true; });
		// where the course has got to
		const at = plan.standing(n, m), of = `${at.met}/${at.total}`;
		g.text(x, y, `${n + 1}. ${short(st.unit.title, lw - 4)}`, s.ink);
		label(g, x, y, st.unit.title);
		g.text(x + lw - of.length, y + 1, of, s.dim);
		bar(g, x, y + 1, lw - of.length - 1, at.met / Math.max(1, at.total), 10, at.firm / Math.max(1, at.total), 11);
		g.hit({ x, y, w: lw, h: 2 }, () => { room = 'Path'; unit = n; });
		y += 2;
		for (const l of wrap(st.unit.aim, lw).slice(0, 2)) g.text(x, y++, l, s.dim);
		y++;
		y = books.nudge(g, h, x, y, lw);
		if (!met) {
			for (const l of wrap('Know some already? Open Path, pick the unit you have reached, and choose Start here.', lw)) g.text(x, y++, l, s.ink);
			y = k.tap(g, h, x, y + 1, 'Choose where to start', () => { room = 'Path'; }) && y + 4;
		}
		/** What the inks mean, on one word. */
		const legend = (at: number, from: number, width: number) => {
			let row = from;
			for (const l of wrap('Every word is shown by its parts, and each part is learnt by itself:', width)) g.text(at, row++, l, s.dim);
			row = A.grand(g, lex, at, row + 1, width, 'malsanulejo', 2) + 1;
			for (const [ink, l] of [[14, 'affixes: opposite, person, place'], [11, 'root: healthy'], [12, 'ending: a thing']] as const) g.text(at, row++, l.slice(0, width), ink);
			for (const l of wrap('A place for people who are not healthy: a hospital.', width)) g.text(at, row++, l, s.dim);
			return row + 1;
		};
		const newer = !met && lex.gloss('malsanulejo');
		const lower = y;
		if (wide) { x += lw + 4; w = w - lw - 4; y = ry; }
		// the last fortnight, a square a day
		if (met && y + 2 < bottom) {
			const back = Array.from({ length: 14 }, (_, i) => later(day, i - 13));
			g.text(x, y, 'Two weeks', s.dim);
			const full = pic(g), none = pic(g);
			back.forEach((d, i) => { const q = log[d]?.n ?? 0, px = (x + w) * CW - (14 - i) * 11, tall = Math.min(12, Math.ceil(q / 4)); if (q) full.rect(px, y * CH + 14 - tall, 8, tall); else none.rect(px, y * CH + 13, 8, 1); });
			full.ink(s.accent);
			none.ink(s.rule);
			y += 2;
		}
		// roots against endings: which of the two is being missed
		const last = Object.entries(log).filter(([d]) => between(d, day) < 14).map(([, d]) => d);
		const sum = (f: (d: Day) => [number, number]) => last.reduce((a, d) => [a[0] + f(d)[0], a[1] + f(d)[1]] as [number, number], [0, 0] as [number, number]);
		const lines: [string, [number, number], number][] = [['Roots', sum((d) => d.root), 11], ['Affixes', sum((d) => d.affix), 14], ['Endings', sum((d) => d.end), 12]];
		if (last.length && y + 4 < bottom) {
			for (const [name, [r, wr], ink] of lines) {
				g.text(x, y, name, ink);
				if (r + wr) { bar(g, x + 9, y, w - 14, r / (r + wr), ink); const pc = `${Math.round((100 * r) / (r + wr))}%`; g.text(x + w - pc.length, y, pc, s.dim); } else g.text(x + 9, y, 'not asked yet', s.dim);
				y++;
			}
			y++;
		}
		const weak = plan.weakest(m, day).filter((id) => m[id][5] > 0 || m[id][0] < 1).slice(0, 4);
		if (weak.length && y + 3 < bottom - 2) {
			g.text(x, y++, 'Watch these', s.accent);
			for (const id of weak) { if (y >= bottom - 2) break; const r = idRow(g, id, m); r.draw(x, y, w); g.hit({ x, y, w, h: 1 }, () => { part = id; room = 'Words'; }); y++; }
		}
		if (newer && wide) y = legend(x, y, w);
		const older = frame.older?.(h);
		const lettering = hg.on() ? [{ label: 'Harang', tap: () => toHarang('Drill') }] : [];
		const fy = Math.max(wide ? y + 1 : lower, Math.min(y + 1, bottom - 1));
		if (fy <= bottom) k.row(g, h, { x, y: Math.min(fy, bottom - 1), w, h: 2 }, [{ label: 'Settings', tap: () => { setting = true; } }, ...lettering, ...(older ? [older] : [])]);
	}

	function options(g: Grid, h: Host, x: number, y: number, w: number) {
		const now = settings();
		const row = (title: string, list: [string, Partial<Settings>, boolean][]) => { g.text(x, y++, title, s.ink); y = k.row(g, h, { x, y, w, h: 2 }, list.map(([l, c, on]) => ({ label: l, on, tap: () => set(c) }))) + 1; };
		row('New parts in a sitting', [2, 4, 6, 8].map((n) => [`${n}`, { fresh: n }, now.fresh === n]));
		row('Length', ([['Short', 12], ['Usual', 20], ['Long', 32]] as const).map(([l, n]) => [l, { size: n }, now.size === n]));
		row('Say answers aloud', [['Yes', { sound: true }, now.sound], ['No', { sound: false }, !now.sound]]);
		for (const l of wrap(`Voice: ${voiceNote(lang)}${/voice$/.test(voiceNote(lang)) ? '.' : ''}${!heard(lang) ? ' Add a Polish voice in the device settings: it reads Esperanto well.' : ''}`, w)) g.text(x, y++, l, s.dim);
		y++;
		const lettering = harangSettings(h.store).on;
		g.text(x, y++, 'Harang letters (experiment)', s.ink);
		y = k.row(g, h, { x, y, w, h: 2 }, [{ label: 'Off', on: !lettering, tap: () => setHarang(h.store, { on: false }) }, { label: 'On', on: lettering, tap: () => setHarang(h.store, { on: true }) }, { label: 'Set up', tap: () => toHarang('Setup') }]) + 1;
		k.tap(g, h, x, y, 'Done', () => { setting = false; }, true);
	}

	// ---------------------------------------------------------------- Path

	function units(g: Grid, h: Host, r: Rect) {
		const m = keeper.memory(), now = plan.current(m);
		const [from, to] = k.pager(g, h, r, 'units', plan.stages.length, 3);
		plan.stages.slice(from, to).forEach((st, i) => {
			const y = r.y + i * 3, n = from + i, at = plan.standing(n, m), note = at.met === at.total ? (at.firm === at.total ? 'firm' : 'met') : at.met ? `${at.met}/${at.total}` : `${at.total} parts`;
			const on = n === now;
			if (n === unit) g.fill({ x: r.x, y, w: r.w, h: 2 }, ' ', s.ink, 4);
			g.text(r.x, y, `${n + 1}`.padStart(2), on ? s.accent : s.dim);
			g.text(r.x + 3, y, short(st.unit.title, r.w - 3), on ? s.accent : s.ink);
			label(g, r.x + 3, y, st.unit.title);
			g.text(r.x + r.w - note.length, y + 1, note, at.met === at.total ? s.good : s.dim);
			bar(g, r.x + 3, y + 1, r.w - 12, at.met / Math.max(1, at.total), 10, at.firm / Math.max(1, at.total), 11);
			g.hit({ x: r.x, y, w: r.w, h: 3 }, () => { unit = n; k.turn('unit'); });
		});
	}

	function unitPage(g: Grid, h: Host, r: Rect, n: number) {
		const st = plan.stages[n], m = keeper.memory(), at = plan.standing(n, m), before = plan.stages.slice(0, n).flatMap((q) => q.ids).filter((id) => !m[id]).length;
		let y = r.y;
		g.text(r.x, y, `${n + 1}. ${st.unit.title}`.slice(0, r.w), s.accent);
		label(g, r.x, y, `unit ${n + 1}`);
		y++;
		for (const l of wrap(st.unit.aim, r.w)) g.text(r.x, y++, l, s.dim);
		y++;
		y = k.row(g, h, { x: r.x, y, w: r.w, h: 2 }, [
			{ label: at.met === at.total ? 'Practise' : at.met ? 'Go on' : 'Learn', on: true, tap: () => { if (at.met === at.total) start(st.unit.title, (q) => T.trial(q, n, settings().size)); else sit(n); } },
			...(books.of(st.unit.id) ? [{ label: 'Story', tap: () => books.take(books.of(st.unit.id)!) }] : []),
			...(at.met < at.total ? [{ label: 'Test me', tap: () => start(st.unit.title, (q) => T.trial(q, n), n) }] : []),
			...(before ? [{ label: 'Start here', tap: () => { carry(); keeper.keep(plan.take(Array.from({ length: n }, (_, i) => i), keeper.memory(), keeper.today())); room = 'Today'; unit = -1; } }] : [])
		]);
		if (before && y < r.y + r.h - 4) { for (const l of wrap(`Start here counts the ${before} earlier parts as known, and checks them a few a day.`, r.w)) g.text(r.x, y++, l, s.dim); y++; }
		y = k.row(g, h, { x: r.x, y, w: r.w, h: 2 }, (['Read', 'Parts', 'Words', 'Lines'] as const).map((q) => ({ label: q, on: q === leafOf, tap: () => { leafOf = q; k.turn('unit'); } }))) + (g.rows > 34 ? 1 : 0);
		const rows = leafOf === 'Read' ? st.unit.explain.flatMap((p) => [...para(g, p, r.w), space]) : leafOf === 'Parts' ? st.ids.map((id) => idRow(g, id, m)) : leafOf === 'Words' ? st.words.map((v) => wordRow(g, v, r.w)) : st.lines.flatMap((l) => [lineRow(g, l, r.w), space]);
		roll(g, h, { x: r.x, y, w: r.w, h: r.y + r.h - y }, 'unit', rows);
	}

	// ---------------------------------------------------------------- Drill

	function drills(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		const m = keeper.memory(), day = keeper.today();
		if (chart) { charts(g, h, x, y, w, bottom); return; }
		const kinds: Record<T.Drill, (id: string) => boolean> = { verbs: (id) => tongue.tenses.some((q) => `e:${q.m}` === id), nouns: (id) => ['e:o', 'e:a', 'e:e', 'e:j', 'e:n'].includes(id), table: (id) => id[0] === 't', affixes: isAffix, weak: () => true };
		for (const d of DRILLS) {
			const own = Object.keys(m).filter((id) => plan.home.has(id) && kinds[d.id](id)), ready = d.id === 'verbs' || d.id === 'table' || own.length > (d.id === 'weak' ? 4 : 0);
			g.text(x, y, d.name, ready ? s.ink : s.dim);
			g.text(x, y + 1, d.what.slice(0, w), s.dim);
			const lost = own.filter((id) => state(m[id], day) === 'due').length;
			if (lost) { const l = `${lost} due`; g.text(x + w - l.length, y, l, s.accent); }
			let bx = x;
			if (ready) bx = k.tap(g, h, x, y + 2, 'Drill', () => start(d.name, (q) => T.drill(q, d.id)), true) + 1;
			else g.text(x, y + 2, 'Not met yet in the lessons', s.dim);
			label(g, x, y + 2, `Drill ${d.name}`);
			if (d.id !== 'weak') { k.tap(g, h, ready ? bx : x + w - 7, y + 2, 'Chart', () => { chart = d.id as typeof chart; k.turn('chart'); }); label(g, ready ? bx : x + w - 7, y + 2, `Chart ${d.name}`); }
			y += g.rows > 34 ? 5 : 4;
			if (y + 3 > bottom + 1) break;
		}
	}

	function charts(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		k.tap(g, h, x, y, '< Drills', () => { chart = ''; });
		y += 3;
		const m = keeper.memory();
		if (chart === 'table') {
			// five starts across, nine finishes down
			const cw = Math.floor(w / 5), step = Math.min(3, Math.floor((bottom - y) / 10));
			tongue.grid.starts.forEach((q, i) => { g.text(x + i * cw, y, `${q.m}-`, 11); g.hit({ x: x + i * cw, y, w: cw, h: 1 }, () => { part = `t:${q.m}-`; room = 'Words'; }); });
			y += 1;
			tongue.grid.ends.forEach((e, j) => {
				const ry = y + j * step;
				if (step > 1) g.text(x, ry + (step > 2 ? 1 : 0), `-${e.m} ${e.en}`, s.dim);
				tongue.grid.starts.forEach((q, i) => { const word = q.m + e.m; A.parted(g, x + i * cw, ry + step - 1, word, lex.read(word).pieces); g.hit({ x: x + i * cw, y: ry, w: cw, h: step }, () => { speak(word); asked = word; }); });
			});
			if (lex.gloss(asked) && y + 9 * step + 1 <= bottom) g.text(x, y + 9 * step + 1, `${asked}: ${tongue.grid.en[asked] ?? ''}`.slice(0, w), s.ink);
			return;
		}
		if (chart === 'verbs') {
			const v = plan.words.find((q) => q.read.pieces.length === 2 && q.read.pieces[1].m === 'i' && m[q.ids[0]]) ?? plan.words.find((q) => q.read.pieces.length === 2 && q.read.pieces[1].m === 'i');
			const root = v?.read.pieces[0].m ?? 'am';
			for (const l of wrap('One verb, one set of endings: the same for every person.', w)) g.text(x, y++, l, s.dim);
			y++;
			for (const q of tongue.tenses) { const word = root + q.m; const e = A.parted(g, x, y, word, lex.read(word).pieces); const at = Math.max(e + 2, x + 11); wrap(tongue.says[q.m].line, x + w - at).slice(0, 2).forEach((l, i) => g.text(at, y + i, l, s.dim)); g.hit({ x, y, w, h: 3 }, () => speak(word)); y += 3; }
			return;
		}
		const ids = chart === 'nouns' ? ['e:o', 'e:a', 'e:e', 'e:j', 'e:n'] : lex.t.affixes.map((a) => `${a.k === 'pre' ? 'p' : 's'}:${a.m}`);
		const rows: Row[] = ids.map((id) => { if (chart === 'affixes') return idRow(g, id, m); const l = wrap(tongue.says[id.slice(2)]?.line ?? '', w - 5); return { rows: l.length + 1, tap: () => { part = id; room = 'Words'; }, draw: (px, py) => { g.text(px, py, lex.written(id), 12); l.forEach((q, i) => g.text(px + 5, py + i, q, s.ink)); } }; });
		if (chart === 'nouns') { const noun = plan.words.find((q) => q.read.pieces.length === 2 && q.read.pieces[1].m === 'o'); if (noun) for (const e of ['', 'j', 'n', 'jn']) rows.push(wordRow(g, { w: noun.w + e, en: `${noun.en}${e.includes('j') ? ', plural' : ''}${e.includes('n') ? ', object' : ''}` }, w)); }
		roll(g, h, { x, y, w, h: bottom - y + 1 }, 'chart', rows);
	}

	// ---------------------------------------------------------------- Words

	function words(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		const live = h.typing(), wide = w >= 70, m = keeper.memory();
		const look = tongue.typed(live ?? asked);
		// the search: any word or sentence, taken apart as it is typed
		const lw = wide ? Math.floor(w * 0.44) : w, p = pic(g);
		p.rect(x * CW, y * CH - 6, lw * CW, 1); p.rect(x * CW, (y + 1) * CH + 5, lw * CW, 1); p.rect(x * CW, y * CH - 6, 1, CH + 12); p.rect((x + lw) * CW - 1, y * CH - 6, 1, CH + 12);
		p.ink(live !== null ? s.accent : s.rule);
		g.text(x + 1, y, look ? look.slice(-(lw - 3)) : live !== null ? '' : 'Any Esperanto word', look ? s.ink : s.dim);
		if (live !== null) g.text(x + 1 + Math.min(look.length, lw - 3), y, '_', s.accent);
		label(g, x, y, 'Look up');
		g.hit({ x, y: y - 1, w: lw, h: 3 }, () => { part = ''; h.ask(live ?? '', (v) => { if (v !== null) asked = v.trim(); }, true); });
		if (asked && live === null) { k.tap(g, h, x + lw - 4, y, 'x', () => { asked = ''; }); }
		y += 2;
		const right: Rect = wide ? { x: x + lw + 4, y: y - 2, w: w - lw - 4, h: bottom - y + 3 } : { x, y, w, h: bottom - y + 1 };
		if (live !== null) {
			tongue.letters.forEach((c, i) => { const bx = x + i * 5; k.tap(g, h, bx, y, ` ${c}`.slice(0, 2) + ' ', () => h.retype?.(h.typing()! + c)); label(g, bx, y, c); });
			y += 2;
		}
		if (part && live === null) { onePart(g, h, right, part); if (!wide) return; }
		else if (look) {
			const r = wide ? right : { x, y, w, h: bottom - y + 1 };
			explained(g, h, r, look);
			if (!wide) return;
		} else if (wide) { for (const [i, l] of wrap('Type a word, or tap a part on the left, to see how it is built and where it is used.', right.w).entries()) g.text(right.x, right.y + i, l, s.dim); }
		// everything taught, by sort
		k.row(g, h, { x, y, w: lw, h: 2 }, (['roots', 'affixes', 'endings', 'table'] as const).map((q) => ({ label: wide ? q : q === 'endings' ? 'ends' : q, on: sort === q, tap: () => { sort = q; k.turn('parts'); } })));
		y += 2;
		const list = plan.ids.filter((id) => (sort === 'roots' ? id[0] === 'r' : sort === 'affixes' ? isAffix(id) : sort === 'endings' ? id[0] === 'e' : id[0] === 't'));
		const body = { x, y, w: lw, h: bottom - y + 1 }, [from, to] = k.pager(g, h, body, 'parts', list.length, 1);
		list.slice(from, to).forEach((id, i) => { const r = idRow(g, id, m); r.draw(x, y + i, lw); g.hit({ x, y: y + i, w: lw, h: 1 }, () => { part = id; asked = ''; }); });
	}

	/** Every word of what was typed, with its parts and its sense, and a button to hear it. */
	function explained(g: Grid, h: Host, r: Rect, look: string) {
		const ws = wordsOf(look);
		let y = r.y + 1;
		if (h.typing() === null) { const end = k.tap(g, h, r.x, y, 'Hear', () => speak(look)); if (hg.on() && ws.length === 1) k.tap(g, h, end + 1, y, 'In Harang', () => toHarang('Word', ws[0])); y += 3; }
		if (ws.length === 1) {
			const read = lex.read(ws[0]);
			y = A.grand(g, lex, r.x, y, r.w, read.w, 2) + 1;
			const en = lex.gloss(ws[0]);
			if (!en && read.guess && read.sure) { for (const l of wrap('Not a word of the course: a guess from the parts it knows.', r.w)) g.text(r.x, y++, l, s.dim); y++; }
			if (en) { for (const l of wrap(en, r.w)) g.text(r.x, y++, l, s.ink); y++; }
			for (const p of read.pieces) {
				if (y >= r.y + r.h) return;
				const a = lex.written(p.id);
				g.text(r.x, y, a, A.inkOf(p.id));
				g.text(r.x + Math.max(8, a.length + 1), y, (p.sure ? p.en : 'not in the course yet').slice(0, r.w - 8), p.sure ? s.ink : s.dim);
				g.hit({ x: r.x, y, w: r.w, h: 1 }, () => { if (plan.home.has(p.id)) { part = p.id; asked = ''; } });
				y++;
			}
			const root = read.pieces.find((p) => p.k === 'root' && p.sure), kin = root ? plan.words.filter((q) => q.ids.includes(root.id) && q.w !== read.w) : [];
			if (kin.length && y + 3 < r.y + r.h) { y++; g.text(r.x, y++, 'Of the same root', s.accent); for (const q of kin) { const row = wordRow(g, q, r.w); if (y + row.rows > r.y + r.h) break; row.draw(r.x, y, r.w); g.hit({ x: r.x, y, w: r.w, h: row.rows }, row.tap!); y += row.rows; } }
			return;
		}
		A.table(g, s, lex, r.x, y, r.w, look, r.y + r.h);
	}

	/** One root, affix or ending: what it says, how well it is known, and the words and sentences that use it. */
	function onePart(g: Grid, h: Host, r: Rect, id: string) {
		const m = keeper.memory()[id], day = keeper.today();
		let y = r.y + 1;
		k.tap(g, h, r.x, y, '< All', () => { part = ''; });
		y += 2;
		const own = plan.words.filter((v) => v.ids.includes(id)), art = lex.written(id), kk = A.size(art.length, r.w, 3);
		A.parted(g, r.x, y, art, [{ m: art, k: 'root', id, en: '', sure: true }], kk);
		g.hit({ x: r.x, y, w: r.w, h: kk }, () => speak(own[0]?.w ?? id.slice(2)));
		y += kk + (kk > 1 ? 1 : 0);
		const under = hg.part(g, r.x, y, r.w, y + 5, id, art);
		if (under > y) y = under + 1;
		for (const l of wrap(lex.says(id), r.w)) g.text(r.x, y++, l, s.ink);
		const note = lex.note(id) || (id[0] === 'e' ? tongue.says[id.slice(2)]?.line : '');
		if (note) for (const l of wrap(note, r.w).slice(0, 4)) g.text(r.x, y++, l, s.dim);
		const wait = m ? between(day, m[3]) : 0;
		const how = !m ? 'Not met yet.' : `${state(m, day) === 'due' ? 'Due now' : `Next in ${wait} day${wait === 1 ? '' : 's'}`}. ${m[4] ? `Asked ${m[4]}, lost ${m[5]}` : 'Not asked yet'}.`;
		y++;
		pip(g, r.x, y, state(m, day));
		for (const l of wrap(how, r.w - 2)) g.text(r.x + 2, y++, l, s.dim);
		y++;
		const rows: Row[] = [];
		if (own.length) rows.push(text(g, 'Words', r.w, s.accent), ...own.map((v) => wordRow(g, v, r.w)), space);
		const ls = plan.lines.filter((l) => l.ids.includes(id)).slice(0, 12);
		if (ls.length) rows.push(text(g, 'Sentences', r.w, s.accent), ...ls.map((l) => lineRow(g, l, r.w)));
		if (rows.length && y < r.y + r.h - 3) roll(g, h, { x: r.x, y, w: r.w, h: r.y + r.h - y }, `part ${id}`, rows);
	}

	// ---------------------------------------------------------------- Say

	function aloud(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		const m = keeper.memory(), all = plan.stages.flatMap((q) => q.speak), ready = all.filter((l) => plan.ready(l.ids, m)), list = ready.length ? ready : plan.stages[0].speak;
		if (!list.length) { g.text(x, y, 'Nothing to say yet.', s.dim); return; }
		if (line < 0 || line >= list.length) line = list.length - 1;
		const l = list[line], count = `${line + 1} of ${list.length}`;
		g.text(x + Math.floor((w - count.length) / 2), y, count, s.dim);
		const move = (by: number) => { hush(); voice.stop?.(); voice = quiet(); line += by; };
		if (line > 0) k.tap(g, h, x, y, ' < ', () => move(-1));
		if (line < list.length - 1) k.tap(g, h, x + w - 5, y, ' > ', () => move(1));
		h.keys?.((key) => { if (key === 'ArrowLeft' && line > 0) move(-1); else if (key === 'ArrowRight' && line < list.length - 1) move(1); else if (key === 'Enter' || key === ' ') speak(l.eo); else return false; return true; });
		runs.aloud(g, h, voice, l, x, y + 2, w, bottom - 2, () => {});
		const note = heard(lang) ? `${voiceNote(lang)}. Your takes are not kept.` : `${voiceNote(lang)} A Polish voice reads Esperanto well: add one in the device settings.`;
		const ls = wrap(note, w);
		ls.forEach((q, i) => g.text(x, bottom - ls.length + 1 + i, q, s.dim));
	}

	// ---------------------------------------------------------------- the end of a sitting

	function ended(g: Grid, x: number, y: number, w: number, bottom: number) {
		const r = run!, d = r.tally, m = keeper.memory();
		if (!d.n) {
			for (const l of wrap(r.tasks.length ? 'Stopped before the first answer.' : 'Nothing to ask yet: begin with the first unit.', w)) g.text(x, y++, l, s.ink);
			k.tap(g, host, x, y + 1, 'Back', () => { run = null; }, true);
			return;
		}
		const share = d.ok / d.n;
		g.text(x, y++, r.trial !== undefined ? 'The trial' : 'Done', s.accent);
		gauges(g, s, x, y, w, [{ n: d.ok, label: `of ${d.n}`, ink: share >= 0.8 ? s.good : s.accent }, { n: r.met.length, label: 'met' }, { n: r.lost.size, label: 'again' }]);
		y += 4;
		for (const [title, [a, b], ink] of [['Roots', d.root, 11], ['Affixes', d.affix, 14], ['Endings', d.end, 12]] as const) if (a + b) { g.text(x, y, title, ink); bar(g, x + 9, y, w - 16, a / (a + b), ink); const of = `${a}/${a + b}`; g.text(x + w - of.length, y, of, s.dim); y++; }
		y++;
		const pass = r.trial !== undefined && share >= 0.8 && r.at >= r.tasks.length;
		// (counted here and now, whichever way he leaves this page)
		if (pass && !r.counted) { r.counted = true; keeper.keep(plan.take([r.trial!], m, keeper.today())); }
		if (r.trial !== undefined) {
			for (const l of wrap(pass ? 'You know this unit. Its other parts count as met, and will be checked over the coming days.' : 'Not yet: eight in ten opens the next unit. What you got right counts.', w)) g.text(x, y++, l, s.ink);
			y++;
		}
		const show = (title: string, ids: string[]) => {
			if (!ids.length || y + 2 > bottom) return;
			g.text(x, y++, title, s.accent);
			for (const id of ids) { if (y >= bottom - 1) break; idRow(g, id, m).draw(x, y++, w); }
			y++;
		};
		show('Coming back tomorrow', [...r.lost].slice(0, 8));
		show('Met today', r.met.filter((id) => !r.lost.has(id)).slice(0, 10));
		const close = () => { run = null; unit = -1; room = 'Today'; };
		k.tap(g, host, k.tap(g, host, x, bottom, 'Done', close, true) + 1, bottom, 'Another', () => { close(); sit(); });
		host.keys?.((key) => { if (key !== 'Enter') return false; close(); return true; });
	}

	// ---------------------------------------------------------------- the page

	function draw(g: Grid, h: Host) {
		host = h;
		hg.use(h);
		if (!run && hg.drilling()) { hg.run(g, h, (grid, at) => frame.open(grid, at, 64, false)); return; }
		if (run) {
			const { x, w } = frame.open(g, h, 64, false);
			runs.draw(g, h, run, { x, y: 0, w, h: g.rows }, () => { run = null; frame.library(h); }, () => { if (run!.done || !run!.tally.n) run = null; else run!.done = true; }, ended);
			return;
		}
		if (books.open()) { books.draw(g, h); return; }
		const wide = g.cols >= 96, { x, w, y } = frame.open(g, h, wide ? 96 : 60, true), bottom = g.rows - 5;
		dock(g, s, x, w, g.rows, (['Today', 'Path', ...(tales.length ? (['Read'] as const) : []), 'Drill', 'Words', 'Say'] as const).map((r) => ({ label: r, on: r === room, lead: r === 'Today', tap: () => { hush(); voice.stop?.(); voice = quiet(); if (h.typing() !== null) h.finish(false); if (room === r) { unit = -1; part = chart = ''; } room = r; setting = inHarang = false; } })));
		if (room === 'Today' && inHarang) hg.page(g, h, x, y, w, bottom, () => { inHarang = false; });
		else if (room === 'Today') today(g, h, x, y, w, bottom);
		else if (room === 'Path') {
			if (wide) { if (unit < 0) unit = plan.current(keeper.memory()); const lw = 38; units(g, h, { x, y, w: lw, h: bottom - y + 1 }); unitPage(g, h, { x: x + lw + 4, y, w: w - lw - 4, h: bottom - y + 1 }, unit); }
			else if (unit < 0) units(g, h, { x, y, w, h: bottom - y + 1 });
			else { k.tap(g, h, x, y, '< Units', () => { unit = -1; }); unitPage(g, h, { x, y: y + 2, w, h: bottom - y - 1 }, unit); }
		} else if (room === 'Read') books.list(g, h, x, y, w, bottom);
		else if (room === 'Drill') drills(g, h, x, y, wide ? 60 : w, bottom);
		else if (room === 'Words') words(g, h, x, y, w, bottom);
		else aloud(g, h, x, y, Math.min(w, 60), bottom);
	}

	/** What is being asked, and an answer to it: for the screenshot script. */
	const asking = () => { if (hg.drilling()) return hg.asking(); if (books.open()) return books.asking(); const q = run && !run.done ? run.tasks[run.at] : null; return q && { kind: q.kind, shown: !!run!.result, ok: run!.result?.ok, task: q, answer: T.answerOf(q), at: run!.at, of: run!.tasks.length }; };

	return { draw, asking, sitting: () => !!run || books.open() || hg.drilling(), leave: () => { books.leave(); hg.leave(); hush(); voice.stop?.(); if (run?.done) run = null; } };
}
