/**
 * reader.ts - the reading room: a shelf of graded stories and dialogues, and one of them open in four ways. Read
 * (tap a word to see it taken apart, a mark to hear its line), Listen (line by line, the text hidden until it is
 * asked for), Speak (repeat each line, or take a part) and Check (questions, and what was looked up). What it
 * keeps is one small record to a story; the schedule of parts is touched only by practising a story's sentences.
 */
import type { Grid, Rect } from '../../../core/pterm.ts';
import { button, name as label, pic, rule, wrap, CW, CH, type Dialect } from '../../../core/widgets.ts';
import type { Host } from '../../../shell/book.ts';
import { corner, dock, gauges, type kit } from '../../../shell/kit.ts';
import { canHear, hush, say, voiceNote } from '../speak.ts';
import * as A from './anatomy.ts';
import { WORD, wordsOf, type Piece } from './morph.ts';
import type { Frame } from './book.ts';
import type { Memory, Plan } from './plan.ts';
import { quiet, type Keeper, type runner } from './run.ts';
import { keptId, questions, room, scored, Shelf, TRUE, walk, type Kept, type Question, type Told, type Walk } from './tales.ts';
import * as T from './task.ts';
import type { Tale } from '../eo/tales/types.ts';

const COL = 'rosetta';
type Way = 'Read' | 'Listen' | 'Speak' | 'Check';
const WAYS: Way[] = ['Read', 'Listen', 'Speak', 'Check'];

export interface Needs {
	k: ReturnType<typeof kit>;
	keeper: Keeper;
	runs: ReturnType<typeof runner>;
	frame: Frame;
	/** Begin a sitting made of these tasks. */
	practise(title: string, make: (m: T.Maker) => T.Task[]): void;
}

export function reader(s: Dialect, plan: Plan, tales: Tale[], { k, keeper, runs, frame, practise }: Needs) {
	const shelf = new Shelf(plan, tales), lex = plan.lex, lang = lex.t.lang;
	let host!: Host;
	let open: Told | null = null, way: Way = 'Read', placed = false;
	/** The line in hand, and the word tapped (with where it stands, so that only that one is marked). */
	let line = -1, look = '', spot = '';
	let english = false, whole = false, atEnd = false;
	let player: Walk | null = null, doing: 'say' | 'wait' = 'say', share = 0, over = false;
	let manner: 'lines' | 'echo' | number = 'lines', shown = false, voice = quiet();
	let asked: Question[] = [], at = 0, gave: string | null = null, right = 0, counted = false, lookedUp = new Set<string>();

	const kept = (id: string) => host.store.get<Kept>(COL, keptId(lang, id));
	const keep = (t: Told, change: Kept) => host.store.put(COL, keptId(lang, t.tale.id), { ...kept(t.tale.id), ...change });
	const speak = (text: string, slow = false) => { quieten(); void say(lang, text, slow); };

	/** Stop whatever is talking, walking or recording. */
	function quieten() { player?.stop(); player = null; hush(); voice.stop?.(); voice = quiet(); share = 0; }
	function to(w: Way) {
		quieten();
		if (way === 'Read' && w !== 'Read' && atEnd) finished(open!);
		way = w;
		atEnd = false;
		 line = w === 'Read' ? -1 : 0; look = ''; over = false; manner = 'lines'; shown = false;
		if (w === 'Check') begin();
	}
	function begin() { asked = questions(open!, T.seeded(Date.now()), canHear(lang)); at = right = 0; gave = null; counted = false; look = ''; }
	function take(t: Told) { open = t; lookedUp = new Set(); english = whole = atEnd = false; k.turn('tale'); to('Read'); }
	function close() { quieten(); open = null; }

	// ---------------------------------------------------------------- drawing words

	/** Text laid out by words, the first row starting `indent` in; every word in its parts' inks. Returns the row under it. */
	function text(g: Grid, x: number, y: number, w: number, t: string, o: { indent?: number; tap?: (word: string, where: string) => void; at?: string } = {}): number {
		for (const p of lay(t, w, o.indent ?? 0)) {
			g.text(x + p.x, y + p.y, p.t, s.ink);
			for (const m of p.t.matchAll(WORD)) {
				const wx = x + p.x + m.index, wy = y + p.y, word = m[0], where = `${o.at ?? ''}:${p.n}`;
				A.parted(g, wx, wy, word, partsOf(word));
				if (look === word && spot === where) g.tint({ x: wx, y: wy, w: word.length, h: 1 }, null, 4);
				if (o.tap) g.hit({ x: wx, y: wy, w: word.length, h: 1 }, () => o.tap!(word, where));
			}
		}
		return y + tall(t, w, o.indent ?? 0);
	}
	const partsOf = (word: string): Piece[] => shelf.sense(open!, word).pieces;
	/** A tap on a word: shown taken apart, and said; tapped again, let go. */
	const pickWord = (word: string, where: string) => {
		if (look === word && spot === where) { look = spot = ''; return; }
		look = word; spot = where;
		lookedUp.add(word.toLowerCase());
		if (way === 'Read') line = -1;
		if (keeper.sound() && !player) speak(word);
	};

	/** The tapped word: large, what it says, what it is a form of, and what each part says. */
	function anatomy(g: Grid, h: Host, r: Rect) {
		const v = shelf.sense(open!, look), big = A.size(look.length, r.w - 7, 2), end = r.y + r.h;
		A.parted(g, r.x, r.y, look, v.pieces, big);
		k.tap(g, h, r.x + r.w - 6, r.y, 'Hear', () => speak(look));
		let y = r.y + big + (big > 1 ? 0 : 1);
		if (big > 1 && r.h > 7) y++;
		const en = v.of ? `${v.of}: ${v.en}` : v.en;
		for (const l of wrap(en, r.w).slice(0, 2)) if (y < end) g.text(r.x, y++, l, s.ink);
		if (v.made && y < end) g.text(r.x, y++, 'Made from parts you know.'.slice(0, r.w), s.dim);
		if (v.pieces.length < 2 || y >= end) return;
		let px = r.x;
		v.pieces.forEach((p, i) => {
			const left = p.k === 'root' && !p.id.startsWith('t:') ? p.m : lex.written(p.id), says = left.length + p.en.length + 3 > r.w ? p.en.split(/[,;:]/)[0] : p.en, long = left.length + 1 + says.length + (i < v.pieces.length - 1 ? 2 : 0);
			if (px > r.x && px + long > r.x + r.w) { px = r.x; y++; }
			if (y >= end) return;
			g.text(px, y, left, A.inkOf(p.id));
			px = g.text(px + left.length + 1, y, says.slice(0, Math.max(0, r.x + r.w - px - left.length - 1)), s.dim);
			if (i < v.pieces.length - 1) px = g.text(px, y, ' +', s.rule) + 1;
		});
	}

	/** A sheet of paper for a story, two bubbles for a dialogue: outlined, and filled in once read. */
	function emblem(g: Grid, x: number, y: number, talk: boolean, done: boolean, ink: number) {
		const p = pic(g), px = x * CW, py = y * CH + 4;
		const box = (bx: number, by: number, w: number, h: number) => { if (done) p.rect(bx, by, w, h); else { p.rect(bx, by, w, 1); p.rect(bx, by + h - 1, w, 1); p.rect(bx, by, 1, h); p.rect(bx + w - 1, by, 1, h); } };
		if (talk) { box(px, py, 14, 9); p.rect(px + 2, py + 9, 2, 2); box(px + 6, py + 13, 14, 9); p.rect(px + 15, py + 22, 2, 2); }
		else { box(px + 2, py, 16, 21); if (!done) for (let i = 0; i < 4; i++) p.rect(px + 5, py + 4 + i * 4, i === 3 ? 6 : 10, 1); }
		p.ink(ink);
	}
	/** A square to each line: done, in hand, to come. */
	function pips(g: Grid, x: number, y: number, n: number, now: number) {
		const done = pic(g), next = pic(g);
		for (let i = 0; i < n; i++) { const px = x * CW + i * 9, py = y * CH + 5; if (i <= now) done.rect(px, py, 6, 6); else { next.rect(px, py, 6, 1); next.rect(px, py + 5, 6, 1); next.rect(px, py, 1, 6); next.rect(px + 5, py, 1, 6); } }
		done.ink(s.accent);
		next.ink(s.rule);
	}

	// ---------------------------------------------------------------- the shelf

	const state = (t: Told, m: Memory): [string, number] => {
		const q = kept(t.tale.id), far = shelf.ahead(t, m).length;
		return q?.best ? [`${q.best[0]}/${q.best[1]}`, q.best[0] === q.best[1] ? s.good : s.accent] : q?.read ? ['read', s.good] : far ? [far > 60 ? 'later' : `${far} new`, s.dim] : ['ready', s.accent];
	};

	/** Every story: the next one on top, then all of them by unit. */
	function list(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		host = h;
		const m = keeper.memory(), next = shelf.next(m, kept, plan.current(m)), done = shelf.all.filter((t) => kept(t.tale.id)?.read).length;
		if (next) {
			g.fill({ x, y, w, h: 4 }, ' ', s.ground, s.accent);
			g.text(x + 2, y + 1, next.tale.title.slice(0, w - 4), s.ground, s.accent);
			g.text(x + 2, y + 2, `${next.who.length ? 'A dialogue' : 'A story'} you are ready for`.slice(0, w - 4), 4, s.accent);
			label(g, x + 2, y + 1, 'Next story');
			g.hit({ x, y, w, h: 4 }, () => { take(next); h.redraw(); });
			h.keys?.((key) => { if (key !== 'Enter') return false; take(next); return true; });
			y += 5;
		} else {
			for (const l of wrap(done === shelf.all.length ? 'Every story read. Read one again, or say it aloud.' : 'Finish the first unit and its stories are all words you know. You can also read ahead: a tap explains any word.', w)) g.text(x, y++, l, s.ink);
			y++;
		}
		const of = `${done} of ${shelf.all.length} read`;
		g.text(x + w - of.length, y, of, s.dim);
		g.text(x, y, 'Stories', s.accent);
		y += 2;
		const across = w >= 70 ? 2 : 1, cw = Math.floor((w - (across - 1) * 4) / across), r = { x, y, w, h: bottom - y + 1 }, rows = Math.ceil(shelf.all.length / across);
		if (!placed) {
			// open at the page he has reached
			placed = true;
			const per = Math.max(1, Math.floor((r.h - 2) / 3)), i = shelf.all.findIndex((t) => t === next || (!next && !kept(t.tale.id)?.read));
			k.turn('tales', Math.floor(Math.floor(Math.max(0, i) / across) / per));
		}
		const [from, until] = k.pager(g, h, r, 'tales', rows, 3);
		shelf.all.slice(from * across, until * across).forEach((t, i) => {
			const tx = x + (i % across) * (cw + 4), ty = y + Math.floor(i / across) * 3, [note, ink] = state(t, m), q = kept(t.tale.id);
			emblem(g, tx, ty, t.who.length > 0, !!q?.read, q?.read ? s.good : note === 'ready' ? s.accent : s.rule);
			g.text(tx + 4, ty, t.tale.title.slice(0, cw - 4), note === 'ready' ? s.accent : s.ink);
			label(g, tx + 4, ty, t.tale.title);
			g.text(tx + 4, ty + 1, `${t.at + 1}. ${t.tale.en}`.slice(0, cw - 5 - note.length), s.dim);
			g.text(tx + cw - note.length, ty + 1, note, ink);
			g.hit({ x: tx, y: ty, w: cw, h: 3 }, () => { take(t); h.redraw(); });
		});
	}

	/** A line on Today: a story he is ready for. Returns the row after it. */
	function nudge(g: Grid, h: Host, x: number, y: number, w: number): number {
		host = h;
		const m = keeper.memory(), t = shelf.next(m, kept, plan.current(m));
		if (!t) return y;
		emblem(g, x, y, t.who.length > 0, false, s.accent);
		g.text(x + 4, y, t.tale.title.slice(0, w - 4), s.ink);
		g.text(x + 4, y + 1, 'to read, words you know'.slice(0, w - 4), s.dim);
		label(g, x + 4, y, 'Read a story');
		g.hit({ x, y, w, h: 2 }, () => { take(t); h.redraw(); });
		return y + 3;
	}

	// ---------------------------------------------------------------- one story

	function draw(g: Grid, h: Host) {
		host = h;
		const t = open!, { x, w } = frame.open(g, h, 78, false), bottom = g.rows - 4;
		corner(g, s, x, 1, () => { close(); frame.library(h); }, { label: '< Stories', tap: close });
		dock(g, s, x, w, g.rows, WAYS.map((v) => ({ label: v, on: v === way, lead: v === 'Read', tap: () => to(v) })));
		g.text(x, 3, t.tale.title.slice(0, w), s.accent);
		if (t.tale.title.length + t.tale.en.length + 2 <= w) g.text(x + w - t.tale.en.length, 3, t.tale.en, s.dim);
		const body = { x, y: 5, w, h: bottom - 4 };
		if (way === 'Read') read(g, h, t, body);
		else if (way === 'Listen') listen(g, h, t, body);
		else if (way === 'Speak') aloud(g, h, t, body);
		else check(g, h, t, body);
	}

	const by = (t: Told, i: number) => (t.who.length ? t.who[t.tale.lines[i][2] ?? 0] : '');
	/** The speakers told apart by ink too. */
	const voiceInk = (t: Told, i: number) => [s.dim, s.accent, s.ink][(t.tale.lines[i][2] ?? 0) % 3];
	const wide = (r: Rect) => r.w >= 66;

	function read(g: Grid, h: Host, t: Told, r: Rect) {
		const side = wide(r), foot = side ? 0 : r.h > 24 ? 9 : 7, tw = side ? Math.floor(r.w * 0.6) : r.w, box = { x: r.x, y: r.y, w: tw, h: side ? r.h : r.h - foot - 1 };
		const rows = t.lines.map((l, i) => { const who = by(t, i); return tall(l.eo, tw - 2, who ? who.length + 2 : 0) + (english ? wrap(l.en, tw - 4).length : 0); });
		const sheets = split(rows, box.h, r.h > 24);
		const [page] = k.pager(g, h, box, 'tale', sheets.length, box.h - 2), sheet = sheets[page], last = (atEnd = page === sheets.length - 1);
		const turn = (n: number) => { if (page + n < 0 || page + n >= sheets.length) return false; k.turn('tale', page + n); return true; };
		h.keys?.((key) => { if (key === 'ArrowRight' || key === ' ') return turn(1); if (key === 'ArrowLeft') return turn(-1); return false; });
		let y = box.y;
		for (const i of sheet.lines) {
			const l = t.lines[i], who = by(t, i), from = y, p = pic(g);
			// the mark: a tap says the line and gives its English
			for (let n = 0; n < 5; n++) p.rect(box.x * CW + n * 2, y * CH + 4 + n, 2, 9 - n * 2);
			p.ink(line === i ? s.accent : s.rule);
			label(g, box.x, y, `line ${i + 1}`);
			if (who) g.text(box.x + 2, y, `${who}:`, voiceInk(t, i));
			y = text(g, box.x + 2, y, tw - 2, l.eo, { indent: who ? who.length + 2 : 0, tap: pickWord, at: `${i}` });
			if (english) for (const q of wrap(l.en, tw - 4)) g.text(box.x + 4, y++, q, s.dim);
			g.hit({ x: box.x, y: from, w: 2, h: y - from }, () => { look = ''; line = line === i ? -1 : i; if (line === i) speak(l.eo); h.redraw(); });
			y += sheet.gap;
		}
		const px = side ? r.x + tw + 3 : r.x, panel = { x: px, y: side ? r.y : r.y + r.h - foot, w: side ? r.w - tw - 3 : r.w, h: side ? r.h : foot + 1 };
		if (side) { const p = pic(g); p.rect(panel.x * CW - 13, r.y * CH, 1, r.h * CH); p.ink(s.rule); } else rule(g, s, r.x, panel.y - 1, r.w);
		if (look) { anatomy(g, h, panel); return; }
		let py = panel.y;
		if (line >= 0) {
			for (const l of wrap(t.lines[line].en, panel.w).slice(0, panel.h - 4)) g.text(panel.x, py++, l, s.ink);
			k.row(g, h, { x: panel.x, y: py + 1, w: panel.w, h: 2 }, [{ label: 'Hear', on: true, tap: () => speak(t.lines[line].eo) }, { label: 'Slowly', tap: () => speak(t.lines[line].eo, true) }]);
			return;
		}
		for (const l of wrap(last ? 'Read it all? Listen to it, or go on to the questions.' : 'Tap a word to take it apart, or a mark to hear its line.', panel.w)) g.text(panel.x, py++, l, s.dim);
		k.row(g, h, { x: panel.x, y: py + 1, w: panel.w, h: 4 }, [
			...(last ? [{ label: 'Questions', on: true, tap: () => to('Check') }] : []),
			{ label: 'English', on: english, tap: () => { english = !english; k.turn('tale'); } }
		]);
	}
	const finished = (t: Told) => { if (!kept(t.tale.id)?.read) keep(t, { read: keeper.today() }); };

	// ---------------------------------------------------------------- aloud: listening and speaking

	/** Walk on from a line, saying each. `gap` is the seconds left after it; `mine` the lines left to him. */
	function go(h: Host, t: Told, from: number, gap: (i: number, secs: number) => number, mine?: (i: number) => boolean, end?: () => void) {
		quieten();
		over = false;
		shown = false;
		const me: Walk = (player = walk(t.lines.length, from, {
			say: async (i) => {
				const secs = await say(lang, t.lines[i].eo);
				// (with no voice on this device, the time it would take to read it)
				if (secs || !me.on()) return secs;
				const n = room(plan, t.lines[i].eo, 0);
				await pause(h, n, () => me.on());
				return n;
			},
			wait: (secs) => pause(h, secs, () => me.on()),
			show: (i, d) => { line = i; doing = d; share = 0; look = ''; h.redraw(); },
			end: (all) => { if (player === me) player = null; share = 0; if (all) { over = true; end?.(); } h.redraw(); }
		}, gap, mine));
	}
	/** Let time pass, the bar running down. */
	function pause(h: Host, secs: number, on: () => boolean): Promise<void> {
		const from = Date.now();
		return new Promise((done) => {
			const tick = () => { share = (Date.now() - from) / 1000 / secs; if (share >= 1 || !on()) { share = 0; done(); return; } h.redraw(); setTimeout(tick, 120); };
			tick();
		});
	}
	function timer(g: Grid, x: number, y: number, w: number) {
		const track = pic(g), fill = pic(g), n = Math.round((1 - Math.min(1, share)) * w * CW);
		for (let i = 0; i < w * CW; i++) (i < n ? fill : track).rect(x * CW + i, y * CH + 6, 1, 4);
		track.ink(s.rule);
		fill.ink(s.accent);
	}
	const step = (t: Told, n: number) => { const on = !!player?.on(); quieten(); line = Math.max(0, Math.min(t.lines.length - 1, line + n)); look = ''; over = false; shown = false; return on; };

	/** "< 3 of 12 >" with a pip for each line. Returns the row after it. */
	function counter(g: Grid, h: Host, t: Told, r: Rect, y: number, on?: () => void): number {
		const move = (n: number) => { const was = step(t, n); if (was) on?.(); };
		if (line > 0) k.tap(g, h, r.x, y, ' < ', () => move(-1));
		if (line < t.lines.length - 1) k.tap(g, h, r.x + r.w - 5, y, ' > ', () => move(1));
		const n = Math.min(t.lines.length, Math.floor(((r.w - 12) * CW) / 9));
		pips(g, r.x + Math.floor((r.w - (n * 9) / CW) / 2), y, n, line);
		label(g, r.x + 6, y, `line ${line + 1} of ${t.lines.length}`);
		return y + 2;
	}

	function listen(g: Grid, h: Host, t: Told, r: Rect) {
		if (line < 0) line = 0;
		const l = t.lines[line], who = by(t, line), on = !!player?.on(), end = r.y + r.h;
		const play = () => go(h, t, line, () => 0.7, undefined, () => keep(t, { heard: keeper.today() }));
		let y = counter(g, h, t, r, r.y, play);
		if (r.h > 22) y++;
		// what is being said: hidden at first, because hearing comes before reading
		if (who) g.text(r.x, y++, who, voiceInk(t, line));
		if (whole || shown) y = text(g, r.x, y, r.w, l.eo, { tap: pickWord, at: 'l' });
		else { const p = pic(g); let dx = r.x * CW, dy = y * CH + 10; for (const v of wordsOf(l.eo)) { const n = v.length * 6; if (dx + n > (r.x + r.w) * CW) { dx = r.x * CW; dy += CH; } p.rect(dx, dy, n, 2); dx += n + 8; } p.ink(s.dim); y = Math.floor(dy / CH) + 1; label(g, r.x, y - 1, 'hidden line'); }
		y++;
		if (english || shown) for (const q of wrap(l.en, r.w)) g.text(r.x, y++, q, s.dim);
		const low = Math.max(y + 1, Math.min(r.y + (r.h > 22 ? 13 : 9), end - 8));
		y = k.row(g, h, { x: r.x, y: low, w: r.w, h: 2 }, [{ label: on ? 'Pause' : over ? 'Play again' : 'Play on', on: true, tap: () => { if (on) quieten(); else { if (over) line = 0; play(); } } }, { label: 'This line', tap: () => speak(l.eo) }, { label: 'Slowly', tap: () => speak(l.eo, true) }]);
		y = k.row(g, h, { x: r.x, y, w: r.w, h: 2 }, [{ label: 'Show', on: shown && !whole, tap: () => { shown = !shown; } }, { label: 'Text', on: whole, tap: () => { whole = !whole; } }, { label: 'English', on: english, tap: () => { english = !english; } }]);
		h.keys?.((key) => { if (key === ' ') { if (on) quieten(); else play(); } else if (key === 'ArrowRight') { if (step(t, 1)) play(); } else if (key === 'ArrowLeft') { if (step(t, -1)) play(); } else if (key === 'Enter') speak(l.eo); else return false; return true; });
		if (look && y + 4 < end) { rule(g, s, r.x, y, r.w); anatomy(g, h, { x: r.x, y: y + 1, w: r.w, h: end - y - 1 }); return; }
		const says = over ? 'Heard to the end. Now Speak: say it after the voice.' : canHear(lang) ? 'Try it with the text hidden first. Show opens this line, Text all of them.' : `${voiceNote(lang)} A Polish voice reads Esperanto well: add one in the device settings.`;
		wrap(says, r.w).forEach((q, i) => { if (y + 1 + i < end) g.text(r.x, y + 1 + i, q, over ? s.good : s.dim); });
	}

	function aloud(g: Grid, h: Host, t: Told, r: Rect) {
		if (line < 0) line = 0;
		const l = t.lines[line], who = by(t, line), on = !!player?.on(), end = r.y + r.h, said = () => keep(t, { said: keeper.today() });
		const pickManner = (v: typeof manner) => { quieten(); manner = v; line = 0; over = false; shown = false; look = ''; };
		let y = k.row(g, h, { x: r.x, y: r.y, w: r.w, h: 2 }, [{ label: 'Line by line', on: manner === 'lines', tap: () => pickManner('lines') }, { label: 'Echo', on: manner === 'echo', tap: () => pickManner('echo') }, ...t.who.slice(0, 2).map((v, i) => ({ label: `Be ${v}`, on: manner === i, tap: () => pickManner(i) }))]);
		if (r.h > 24) y++;
		if (manner === 'lines') {
			y = counter(g, h, t, r, y);
			if (who) g.text(r.x, y, who, voiceInk(t, line));
			runs.aloud(g, h, voice, l, r.x, y, r.w, end - 1, () => {});
			h.keys?.((key) => { if (key === 'ArrowRight') step(t, 1); else if (key === 'ArrowLeft') step(t, -1); else if (key === 'Enter' || key === ' ') speak(l.eo); else return false; return true; });
			if (line === t.lines.length - 1 && voice.take && !kept(t.tale.id)?.said) said();
			return;
		}
		if (manner === 'echo') {
			// the voice, then room to say it, then the next: hands free
			const play = () => go(h, t, line, (i, secs) => room(plan, t.lines[i].eo, secs), undefined, said);
			y = counter(g, h, t, r, y, play);
			if (who) g.text(r.x, y++, who, voiceInk(t, line));
			y = text(g, r.x, y, r.w, l.eo, { tap: pickWord, at: 'e' });
			for (const q of wrap(l.en, r.w)) g.text(r.x, y++, q, s.dim);
			y++;
			if (on) { g.text(r.x, y, doing === 'say' ? 'Listen...' : 'Now you', doing === 'say' ? s.dim : s.accent); if (doing === 'wait') timer(g, r.x + 9, y, r.w - 9); }
			y += 2;
			y = k.row(g, h, { x: r.x, y, w: r.w, h: 2 }, [{ label: on ? 'Pause' : over ? 'Once more' : 'Start', on: true, tap: () => { if (on) quieten(); else { if (over) line = 0; play(); } } }]);
			h.keys?.((key) => { if (key === ' ' || key === 'Enter') { if (on) quieten(); else play(); return true; } return false; });
			const says = over ? 'Said to the end. Well done.' : 'The voice says a line and leaves you room to say it after. Nothing to tap: walk about with it.';
			if (look && y + 4 < end) { rule(g, s, r.x, y, r.w); anatomy(g, h, { x: r.x, y: y + 1, w: r.w, h: end - y - 1 }); }
			else wrap(says, r.w).forEach((q, i) => { if (y + i < end) g.text(r.x, y + i, q, over ? s.good : s.dim); });
			return;
		}
		// a part in the dialogue: the voice says the others' lines and waits at his own
		const role = manner, mine = (i: number) => (t.tale.lines[i][2] ?? 0) === role, turn = !on && !over && player !== null && mine(line);
		const play = (from: number) => go(h, t, from, () => 0.4, mine, said);
		const proceed = () => { if (line + 1 >= t.lines.length) { quieten(); over = true; said(); } else play(line + 1); };
		pips(g, r.x, y, t.lines.length, player || over ? line : -1);
		y += 2;
		if (!player && !over) {
			for (const q of wrap(`You are ${t.who[role]}. The voice says the other lines and waits at yours. You see yours in English first: say it, then look.`, r.w)) g.text(r.x, y++, q, s.ink);
			k.tap(g, h, r.x, y + 1, 'Start', () => play(0), true);
			h.keys?.((key) => { if (key !== 'Enter' && key !== ' ') return false; play(0); return true; });
			return;
		}
		if (over) {
			for (const q of wrap('The whole dialogue, and your half of it said by you.', r.w)) g.text(r.x, y++, q, s.good);
			k.row(g, h, { x: r.x, y: y + 1, w: r.w, h: 2 }, [{ label: 'Once more', on: true, tap: () => play(0) }, ...(t.who.length > 1 ? [{ label: `Be ${t.who[1 - role] ?? t.who[0]}`, tap: () => { pickManner(role ? 0 : 1); } }] : [])]);
			return;
		}
		g.text(r.x, y, turn ? `${who} (you)` : who, turn ? s.accent : s.dim);
		y++;
		if (!turn) { y = text(g, r.x, y, r.w, l.eo, { at: 'r' }); for (const q of wrap(l.en, r.w)) g.text(r.x, y++, q, s.dim); return; }
		if (!shown) {
			for (const q of wrap(l.en, r.w)) g.text(r.x, y++, q, s.ink);
			k.row(g, h, { x: r.x, y: y + 1, w: r.w, h: 2 }, [{ label: 'Said it', on: true, tap: proceed }, { label: 'Show', tap: () => { shown = true; } }]);
		} else {
			runs.aloud(g, h, voice, l, r.x, y, r.w, end - 3, () => {});
			k.tap(g, h, r.x, end - 1, 'Go on', proceed, true);
		}
		h.keys?.((key) => { if (key !== 'Enter' && key !== ' ') return false; if (key === ' ' && !shown) shown = true; else proceed(); return true; });
	}

	// ---------------------------------------------------------------- questions

	const HEAD: Record<Question['kind'], string> = { say: 'True, by the story?', ask: 'Answer', hear: 'Which line do you hear?', who: 'Who says it?' };

	function answer(o: string) {
		if (gave !== null) return;
		gave = o;
		look = '';
		const ok = o === asked[at].right;
		if (ok) right++;
		// (it counts as a question answered today; no part is marked, for none was asked for by itself)
		keeper.day((d) => ({ ...d, n: d.n + 1, ok: d.ok + (ok ? 1 : 0) }));
	}
	function onward() { quieten(); gave = null; look = ''; at++; if (asked[at]?.kind === 'hear') speak(asked[at].text); }

	function check(g: Grid, h: Host, t: Told, r: Rect) {
		const q = asked[at], end = r.y + r.h;
		if (!q) { ended(g, h, t, r); return; }
		let y = r.y;
		const count = `${at + 1}/${asked.length}`;
		g.text(r.x + r.w - count.length, y, count, s.dim);
		if (gave === null) {
			g.text(r.x, y, HEAD[q.kind], s.dim);
			y += 2;
			if (q.kind === 'hear') { k.row(g, h, { x: r.x, y, w: r.w, h: 2 }, [{ label: ' Hear ', on: true, tap: () => speak(q.text) }, { label: 'Slowly', tap: () => speak(q.text, true) }]); y += 2; }
			else if (q.eo) y = text(g, r.x, y, r.w, q.text, { tap: pickWord, at: 'q' });
			else for (const l of wrap(q.text, r.w)) g.text(r.x, y++, l, s.ink);
			y++;
			const rows = q.options.map((o) => Math.max(1, wrap(o, r.w - 5).length));
			q.options.forEach((o, i) => {
				const lines = wrap(o, r.w - 5), deep = rows[i] + 1;
				g.text(r.x, y, `${i + 1}`, s.dim);
				if (lines.length < 2) button(g, s, r.x + 2, y, o.padEnd(r.w - 4));
				else { const p = pic(g), px = (r.x + 2) * CW + 2, pw = (r.w - 2) * CW - 4; p.rect(px, y * CH - 3, pw, 1); p.rect(px, (y + lines.length) * CH + 2, pw, 1); p.ink(s.rule); lines.forEach((l, j) => g.text(r.x + 3, y + j, l, s.ink)); }
				label(g, r.x + 2, y, o);
				g.hit({ x: r.x, y, w: r.w, h: deep }, () => { answer(o); h.redraw(); });
				y += deep + (r.h > 22 ? 1 : 0);
			});
			h.keys?.((key) => { const o = q.options[Number(key) - 1]; if (o === undefined) return false; answer(o); return true; });
			if (look && y + 4 < end) { rule(g, s, r.x, y, r.w); anatomy(g, h, { x: r.x, y: y + 1, w: r.w, h: end - y - 1 }); }
			else if ((q.kind === 'say' || (q.kind === 'ask' && q.eo)) && y + 1 < end) g.text(r.x, y + 1, 'Tap a word you need help with.'.slice(0, r.w), s.dim);
			return;
		}
		const ok = gave === q.right, l = t.lines[q.at], who = by(t, q.at);
		y += 1;
		g.fill({ x: r.x - 1, y, w: r.w + 2, h: 1 }, ' ', 5, ok ? s.good : s.warn);
		g.text(r.x, y, ok ? 'Right' : 'Not quite', 5, ok ? s.good : s.warn);
		label(g, r.x, y, ok ? 'Right' : 'Not quite');
		y += 2;
		if (q.kind !== 'hear' && q.kind !== 'who') {
			if (q.eo) { y = text(g, r.x, y, r.w, q.text, { tap: pickWord, at: 'q' }); for (const v of wrap(q.en, r.w)) g.text(r.x, y++, v, s.dim); } else for (const v of wrap(q.text, r.w)) g.text(r.x, y++, v, s.ink);
			if (q.eoOptions) y = text(g, r.x, y, r.w, q.right, { at: 'a', tap: pickWord });
			else for (const v of wrap(q.kind === 'say' ? (q.right === TRUE ? 'True.' : 'Not so.') : q.right, r.w)) g.text(r.x, y++, v, s.good);
			if (!ok) for (const v of wrap(`You: ${gave}`, r.w)) g.text(r.x, y++, v, s.dim);
			y++;
		}
		// where the story says so
		g.text(r.x, y++, who ? `${who} says` : 'The story says', s.accent);
		y = text(g, r.x, y, r.w, l.eo, { tap: pickWord, at: 't' });
		for (const v of wrap(l.en, r.w)) g.text(r.x, y++, v, s.dim);
		const foot = Math.min(Math.max(y + 1, end - 9), end - 1);
		k.tap(g, h, k.tap(g, h, r.x, foot, 'Next', onward, true) + 1, foot, 'Hear', () => speak(l.eo));
		h.keys?.((key) => { if (key === 'Enter' || key === ' ') onward(); else if (key === 'h') speak(l.eo); else return false; return true; });
		if (look && foot + 3 < end) anatomy(g, h, { x: r.x, y: foot + 2, w: r.w, h: end - foot - 2 });
	}

	function ended(g: Grid, h: Host, t: Told, r: Rect) {
		if (!counted) { counted = true; host.store.put(COL, keptId(lang, t.tale.id), { ...scored(kept(t.tale.id) ?? {}, right, asked.length, keeper.today()), read: kept(t.tale.id)?.read ?? keeper.today() }); }
		const end = r.y + r.h, m = keeper.memory(), far = shelf.ahead(t, m).length, next = shelf.next(m, kept, plan.current(m)) ?? shelf.all[shelf.all.indexOf(t) + 1];
		let y = r.y;
		gauges(g, s, r.x, y, r.w, [{ n: right, label: `of ${asked.length}`, ink: right === asked.length ? s.good : s.accent }, { n: lookedUp.size, label: 'looked up', ink: s.ink }]);
		y += 4;
		const same = lines(t, m).length >= 3;
		if (same) { for (const l of wrap('Practise puts its sentences to you as questions, and counts for your schedule.', r.w)) g.text(r.x, y++, l, s.dim); y++; }
		else if (far) { for (const l of wrap(`${far} of its parts are still to be met in the lessons.`, r.w)) g.text(r.x, y++, l, s.dim); y++; }
		y = k.row(g, h, { x: r.x, y, w: r.w, h: 2 }, [
			...(same ? [{ label: 'Practise', on: true, tap: () => { const hard = (kept(t.tale.id)?.times ?? 1) > 1 ? 2 : 1; quieten(); open = null; practise(t.tale.title, (q) => drill(q, t, hard)); } }] : []),
			{ label: 'Speak', on: !same, tap: () => to('Speak') },
			...(next && next !== t ? [{ label: 'Next story', tap: () => take(next) }] : []),
			{ label: 'Again', tap: begin }
		]) + 1;
		const words = [...lookedUp];
		if (!words.length || y + 2 > end) return;
		g.text(r.x, y++, 'You looked up', s.accent);
		for (const v of words) {
			if (y >= end) break;
			const q = shelf.sense(t, v), col = Math.max(14, v.length + 2), full = q.of ? `${q.of}: ${q.en}` : q.en, en = full.length > r.w - col ? q.en : full;
			A.parted(g, r.x, y, v, q.pieces);
			g.text(r.x + col, y, en.slice(0, r.w - col), s.dim);
			y++;
		}
	}

	/** The sentences of a story that stand by themselves: no speech marks, not too long, every part met. */
	const lines = (t: Told, m: Memory) => t.lines.filter((l, i) => { const n = wordsOf(l.eo).length; return n >= 3 && n <= 10 && !/["]|\.\.\./.test(l.eo) && l.ids.every((id) => m[id]) && t.lines.findIndex((q) => q.eo === l.eo) === i; });
	function drill(q: T.Maker, t: Told, hard: number): T.Task[] {
		const due = new Set(plan.due(q.memory, q.today));
		return T.shuffle(lines(t, q.memory), q.rng).slice(0, 8).map((l) => T.lineTask(q, l, l.ids.filter((id) => due.has(id)), hard));
	}

	/** What is on the screen, for the tests and the screenshot script. */
	const asking = () => (open ? { kind: 'tale', id: open.tale.id, way, line, over, on: !!player?.on(), q: way === 'Check' ? asked[at] ?? null : null, gave } : null);

	return { list, draw, nudge, asking, open: () => !!open, leave() { close(); placed = false; }, of: (unit: string) => shelf.all.find((t) => t.tale.unit === unit && !kept(t.tale.id)?.read) ?? shelf.all.find((t) => t.tale.unit === unit), take, close, shelf };
}

// ---------------------------------------------------------------- setting text

/** Where each word of a text goes, the first row starting `indent` in. (A word longer than a row is let run over.) */
export function lay(t: string, w: number, indent: number): { t: string; x: number; y: number; n: number }[] {
	const out: { t: string; x: number; y: number; n: number }[] = [];
	let x = indent, y = 0;
	t.split(/\s+/).filter(Boolean).forEach((v, n) => {
		if (x > 0 && x + v.length > w) { x = 0; y++; }
		out.push({ t: v, x, y, n });
		x += v.length + 1;
	});
	return out;
}
const tall = (t: string, w: number, indent: number) => (lay(t, w, indent).at(-1)?.y ?? 0) + 1;

/** Lines of these heights on sheets this tall, with a blank row between them where it costs no more sheets. */
function split(rows: number[], h: number, airy: boolean): { lines: number[]; gap: number }[] {
	const make = (gap: number) => {
		const total = rows.reduce((a, b) => a + b + gap, -gap), most = total <= h ? h : h - 2, out: number[][] = [[]];
		let used = 0;
		rows.forEach((n, i) => { if (used + n > most && out.at(-1)!.length) { out.push([]); used = 0; } out.at(-1)!.push(i); used += n + gap; });
		return out;
	};
	const loose = make(1), tight = make(0), gap = airy || loose.length <= tight.length ? 1 : 0;
	return (gap ? loose : tight).map((lines) => ({ lines, gap }));
}
