/**
 * talk.ts - conversations with someone who answers. Each is played three ways: choose the reply, build it from its
 * words, then say it from the English alone; one slip is forgiven, and a star is kept for each way done. What it
 * keeps is the stars (eo:talk:<id>) and the day's count; the schedule of parts is not touched.
 */
import type { Grid } from '../../../core/pterm.ts';
import { pic, big, name, wrap, CW, CH, type Dialect } from '../../../core/widgets.ts';
import type { Host } from '../../../shell/book.ts';
import { corner, type kit } from '../../../shell/kit.ts';
import { keyOf, shapeOf } from '../clips.ts';
import type { Frame } from '../learn/book.ts';
import type { Keeper } from '../learn/run.ts';
import { canRecord, MicError, record, SAYS, type Take } from '../mic.ts';
import { canSay, hush, say } from '../speak.ts';
import { lines, SCENES, type Line, type Me, type Scene } from './scenes.ts';
import { bubble, bubbleRows, choice, head, picture, slab, slabs, stars, voices, write, type Bubble } from './art.ts';

type Level = 0 | 1 | 2;
const COL = 'rosetta', LEVELS = ['Choose', 'Build', 'Speak'] as const;
const shuffled = <T,>(a: readonly T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export interface Needs { k: ReturnType<typeof kit>; keeper: Keeper; frame: Frame; /** The lines of the course, to say one at a time. */ sayLines(): void }

export function talker(s: Dialect, { k, keeper, frame, sayLines }: Needs) {
	let room: '' | 'scene' | 'chat' = '';
	let scene: Scene = SCENES[0], level: Level = 0, turn = 0, slips = 0, clean = true;
	let said: { mine: boolean; line: Line }[] = [];
	let theirs: Line | null = null; // what they say next instead, after the other good reply
	let gone: string[] = [], why = '', options: string[] = [];
	let tiles: { t: string; used: boolean }[] = [], built: number[] = [];
	let english = true, peek = -1, speaking = -1, over = false, shown = false;
	let ticket = 0;
	let take: Take | null = null, listening: (() => void) | null = null, model: { shape: number[]; secs: number } | null = null, micSays = '';

	const kept = (h: Host, id: string) => h.store.get<number>(COL, `eo:talk:${id}`) ?? 0;
	const speak = (text: string) => say('eo', text);
	const auto = (text: string) => { if (keeper.sound()) void speak(text); };
	/** Drop whatever is being said or recorded. */
	function quiet() { ticket++; speaking = -1; hush(); listening?.(); listening = null; }
	function go(to: typeof room) { quiet(); room = to; shown = false; take = null; model = null; micSays = ''; }

	const centre = (g: Grid, x: number, w: number, y: number, text: string, ink: number) => { g.text(x + Math.max(0, Math.floor((w - text.length) / 2)), y, text.slice(0, w), ink); };
	const para = (g: Grid, x: number, y: number, w: number, text: string, ink: number, most = 9) => { for (const l of wrap(text, w).slice(0, most)) g.text(x, y++, l, ink); return y; };
	/** The head of a page: the way back, its name, and how far through. */
	function top(g: Grid, h: Host, x: number, w: number, back: string, out: () => void, title: string, right = '') {
		corner(g, s, x, 1, () => { go(''); frame.library(h); }, { label: `< ${back}`, tap: () => { out(); h.redraw(); } });
		g.text(x, 3, title, s.accent);
		if (right) g.text(x + w - right.length, 3, right, s.dim);
		const p = pic(g); p.rect(x * CW, 4 * CH + 4, w * CW, 1); p.ink(s.rule);
		return 5;
	}

	/** A phrase as large as it will go, in the middle; returns the row after it. */
	function large(g: Grid, x: number, y: number, w: number, text: string, ink = s.ink): number {
		const two = wrap(text, Math.floor(w / 2));
		const kk = two.length <= 2 && two.every((l) => !text.split(' ').some((q) => q.length > w / 2)) ? 2 : 1;
		const rows = kk === 2 ? two : wrap(text, w);
		const p = pic(g);
		rows.forEach((r, i) => big(p, x * CW + Math.floor((w * CW - r.length * CW * kk) / 2), (y + i * kk) * CH, r, kk));
		p.ink(ink);
		name(g, x, y, text);
		return y + rows.length * kk;
	}

	/** A row that opens something: a picture, a name, a line under it, and an arrow. */
	function entry(g: Grid, h: Host, x: number, y: number, w: number, art: string, title: string, under: string, tap: () => void, tail?: (tx: number, y: number) => void) {
		picture(g, art, x * CW, y * CH);
		g.text(x + 5, y, title.slice(0, w - 7), s.ink);
		name(g, x + 5, y, title);
		g.text(x + 5, y + 1, under.slice(0, w - 7), s.dim);
		if (tail) tail(x + w, y); else g.text(x + w - 1, y, '>', s.accent);
		g.hit({ x, y, w, h: 3 }, () => { tap(); h.redraw(); });
	}

	// ---------------------------------------------------------------- the list

	function list(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		const all = [null, ...SCENES], wide = w >= 70, cols = wide ? 2 : 1, cw = wide ? Math.floor((w - 4) / 2) : w;
		const [from, to] = k.pager(g, h, { x, y, w, h: bottom - y + 1 }, 'talk', Math.ceil(all.length / cols), 3);
		all.slice(from * cols, to * cols).forEach((sc, i) => {
			const cx = x + (i % cols) * (cw + 4), cy = y + Math.floor(i / cols) * 3;
			if (!sc) entry(g, h, cx, cy, cw, 'mic', 'Say a line', 'record it, and hear both', sayLines);
			else entry(g, h, cx, cy, cw, sc.id, sc.title, sc.en, () => open(h, sc), (tx, ty) => stars(g, tx * CW - 42, ty * CH + 4, kept(h, sc.id), 3, s.good, s.rule));
		});
	}
	function open(h: Host, sc: Scene) { scene = sc; level = Math.min(2, kept(h, sc.id)) as Level; go('scene'); }
	/** The conversation to have next: the first with a star still to win. Drawn as a row of Today's; the row after it. */
	function nudge(g: Grid, h: Host, x: number, y: number, w: number): number {
		const least = Math.min(...SCENES.map((q) => kept(h, q.id))), sc = SCENES.find((q) => kept(h, q.id) === least)!;
		picture(g, sc.id, x * CW - 4, y * CH);
		g.text(x + 4, y, sc.title.slice(0, w - 4), s.ink);
		g.text(x + 4, y + 1, `to talk through: ${sc.en.toLowerCase()}`.slice(0, w - 4), s.dim);
		name(g, x + 4, y, 'Have a conversation');
		g.hit({ x, y, w, h: 2 }, () => { open(h, sc); h.redraw(); });
		return y + 3;
	}

	// ---------------------------------------------------------------- one conversation

	function scenePage(g: Grid, h: Host, x: number, w: number) {
		const got = kept(h, scene.id), foot = g.rows - 3;
		let y = top(g, h, x, w, 'Talk', () => go(''), scene.en);
		stars(g, (x + w) * CW - 42, 3 * CH + 4, got, 3, s.good, s.rule);
		const k3 = g.rows >= 36 ? 4 : 3;
		picture(g, scene.id, x * CW + Math.floor((w * CW - 16 * k3) / 2), y * CH + 4, k3);
		y += k3 === 4 ? 5 : 4;
		y = large(g, x, y, w, scene.title);
		for (const l of wrap(scene.set, w)) centre(g, x, w, y++, l, s.dim);
		y++;
		const useful = lines(scene).filter((q) => q.mine).map((q) => q.line), room_ = foot - 6 - y;
		if (room_ >= 4) {
			g.text(x, y++, 'You will say', s.accent);
			for (const [eo, en] of useful.slice(0, Math.floor((room_ - 1) / 2))) {
				g.text(x, y, eo.slice(0, w), s.ink); g.text(x, y + 1, en.slice(0, w), s.dim);
				name(g, x, y, eo);
				g.hit({ x, y, w, h: 2 }, () => void speak(eo));
				y += 2;
			}
		}
		slabs(g, s, x, foot - 5, w, LEVELS.map((label, i) => ({ label, tone: level === i ? 'soft' as const : 'plain' as const, tap: () => { level = i as Level; h.redraw(); } })));
		centre(g, x, w, foot - 3, ['Pick the reply that is right', 'Put the reply together', 'Say the reply aloud'][level], s.dim);
		slabs(g, s, x, foot - 1, w, [{ label: 'Listen', tap: () => { listen(h); } }, { label: 'Begin', tone: 'lead', share: 2, tap: () => begin(h) }]);
	}

	/** Hear the whole conversation, line by line. */
	function listen(h: Host) {
		go('chat');
		said = lines(scene).map((q) => q); over = true; turn = scene.turns.length; english = false; peek = -1; slips = -1;
		const mine = ++ticket;
		void (async () => {
			for (let i = 0; i < said.length; i++) {
				if (ticket !== mine) return;
				speaking = i; h.redraw();
				await speak(said[i].line[0]);
				await new Promise((r) => setTimeout(r, canSay('eo', said[i].line[0]) ? 350 : 1400));
			}
			if (ticket === mine) { speaking = -1; h.redraw(); }
		})();
		h.redraw();
	}

	function begin(h: Host) {
		go('chat');
		said = []; turn = 0; slips = 0; over = false; theirs = null; english = level === 0; peek = -1;
		advance(h);
		h.redraw();
	}

	/** They speak (if it is their turn), and yours is made ready. */
	function advance(h: Host) {
		gone = []; why = ''; built = []; clean = true; take = null; model = null; shown = false; micSays = '';
		const q = scene.turns[turn];
		if (q && 'them' in q) {
			const line = theirs ?? q.them; theirs = null;
			said.push({ mine: false, line }); turn++;
			auto(line[0]);
		}
		const me = scene.turns[turn];
		if (!me) { finish(h); return; }
		if ('them' in me) { advance(h); return; }
		options = shuffled([me.me[0], ...(me.or ? [me.or.me[0]] : []), ...me.no.map((n) => n[0])]);
		const words = me.me[0].split(' '), have = new Set(words.map(keyOf));
		// two words that belong to the wrong replies, to be left lying
		const spare = [...new Set(me.no.flatMap((n) => n[0].split(' ')))].filter((t) => !have.has(keyOf(t))).slice(0, 2);
		tiles = shuffled([...words, ...spare]).map((t) => ({ t, used: false }));
	}

	function finish(h: Host) {
		over = true;
		if (slips <= 1 && kept(h, scene.id) < level + 1) h.store.put(COL, `eo:talk:${scene.id}`, level + 1);
	}

	/** Your reply is given: it goes up as a bubble, is said, and they answer. */
	function reply(h: Host, line: Line, spoken = false) {
		said.push({ mine: true, line }); turn++;
		keeper.day((d) => ({ ...d, n: d.n + 1, ok: d.ok + (clean ? 1 : 0) }));
		const mine = ++ticket, wasSpoken = spoken || !keeper.sound();
		gone = []; why = ''; options = []; tiles = []; built = [];
		void (async () => {
			if (!wasSpoken) await speak(line[0]);
			await new Promise((r) => setTimeout(r, 350));
			if (ticket !== mine || room !== 'chat') return;
			advance(h); h.redraw();
		})();
	}

	function chat(g: Grid, h: Host, x: number, w: number) {
		const mine = said.filter((q) => q.mine).length, all = scene.turns.filter((q) => 'ask' in q).length, foot = g.rows - 1;
		const y0 = top(g, h, x, w, 'Back', () => go('scene'), scene.title, slips < 0 ? '' : `${mine} of ${all}`);
		// the English can be had for every line, or by tapping one
		k.tap(g, h, x + w - 9, 1, 'English', () => { english = !english; }, english);
		const me = scene.turns[turn] as Me | undefined;
		// how much the answer needs, then the conversation has the rest
		let need = 4;
		if (!over && me && 'ask' in me && options.length) {
			const askRows = wrap(me.ask, w).length;
			if (level === 0) need = askRows + 1 + options.reduce((a, t) => a + wrap(t, w - 3).length + 1, 0) + (why ? wrap(why, w).length : 0);
			else if (level === 1) need = askRows + 1 + 3 + tileRows(w) * 2 + 1 + 2 + (why ? wrap(why, w).length : 0);
			else need = askRows + 1 + (shown ? 2 : 0) + (take ? 5 : 0) + 6 + (micSays ? 3 : 0);
		}
		const floor = foot - need;
		bubbles(g, h, x, y0, w, floor);
		let y = floor;
		if (over) {
			const p = pic(g); p.rect(x * CW, y * CH + 4, w * CW, 1); p.ink(s.rule);
			if (slips < 0) { slabs(g, s, x, y + 1, w, [{ label: 'Replay', tap: () => listen(h) }, { label: 'Begin', tone: 'lead', share: 2, tap: () => begin(h) }]); return; }
			const ok = slips <= 1;
			if (ok) stars(g, x * CW, y * CH + 9, level + 1, 3, s.good, s.rule);
			write(g, (x + (ok ? 6 : 0)) * CW, y * CH + 6, (slips === 0 ? 'Perfekte! Not one slip.' : ok ? 'Bone! One slip.' : `${slips} slips. Once more?`).slice(0, w - 6), ok ? s.good : s.warn);
			slabs(g, s, x, y + 2, w, [{ label: 'Hear it all', tap: () => listen(h) }, ok && level < 2 ? { label: `Next: ${LEVELS[level + 1]}`, tone: 'lead' as const, tap: () => { level = (level + 1) as Level; begin(h); } } : ok ? { label: 'Another', tone: 'lead' as const, tap: () => { go(''); h.redraw(); } } : { label: 'Again', tone: 'lead' as const, tap: () => begin(h) }]);
			return;
		}
		if (!me || !options.length) return;
		const line = pic(g); line.rect(x * CW, y * CH + 1, w * CW, 1); line.ink(s.rule);
		for (const l of wrap(me.ask, w)) write(g, x * CW, y++ * CH + 6, l, s.accent);
		if (level === 0) {
			y = floor + wrap(me.ask, w).length + 1;
			if (why) y = para(g, x, y - 0, w, why, s.warn);
			for (const t of options) {
				const wrong = me.no.find((n) => n[0] === t), struck = gone.includes(t);
				y = choice(g, s, x, y, w, t, struck ? 'bad' : 'plain', struck ? undefined : () => {
					if (wrong) { gone.push(t); why = wrong[1]; miss(); }
					else { const or = me.or && me.or.me[0] === t ? me.or : null; theirs = or ? or.them : null; reply(h, or ? or.me : me.me); }
					h.redraw();
				});
			}
		} else if (level === 1) build(g, h, me, x, floor + wrap(me.ask, w).length + 1, w);
		else aloud(g, h, me, x, floor + wrap(me.ask, w).length + 1, w);
	}

	/** The conversation so far, the newest at the foot, as much as there is room for. */
	function bubbles(g: Grid, h: Host, x: number, top_: number, w: number, floor: number) {
		const list = said.map((q, i): Bubble => ({ mine: q.mine, text: q.line[0], under: english || peek === i ? q.line[1] : undefined, lit: speaking === i }));
		// while it is being heard through, the line being said stays in view
		if (!list.length) {
			// you speak first: the scene is set where the talk will be
			const mid = Math.max(top_, Math.floor((top_ + floor - 6) / 2));
			if (floor - top_ < 6) return;
			picture(g, scene.id, x * CW + Math.floor((w * CW - 48) / 2), mid * CH, 3);
			wrap(scene.set, w - 4).forEach((l, i) => centre(g, x, w, mid + 4 + i, l, s.dim));
			return;
		}
		let last = speaking >= 0 ? speaking : list.length - 1, first_ = last, used = 0;
		for (let i = last; i >= 0; i--) { const r = bubbleRows(list[i], w); if (used + r > floor - top_) break; used += r; first_ = i; }
		while (last + 1 < list.length && used + bubbleRows(list[last + 1], w) <= floor - top_) used += bubbleRows(list[++last], w);
		let y = said.length && first_ === 0 && used < floor - top_ - 1 ? top_ : floor - used;
		for (let i = first_; i <= last && list.length; i++) {
			const b = list[i], r = bubbleRows(b, w);
			bubble(g, s, x, y, w, b, () => { if (slips < 0) { ticket++; speaking = -1; } peek = peek === i ? -1 : i; void speak(b.text); h.redraw(); });
			if (!b.mine && r >= 2) head(g, scene.id, x * CW - 2, (y + r) * CH - 40);
			y += r;
		}
	}

	const tileRows = (w: number) => { let n = 1, cx = 0; for (const t of tiles) { const l = t.t.length + 3; if (cx + l > w + 1) { n++; cx = 0; } cx += l; } return n; };
	function build(g: Grid, h: Host, me: Me, x: number, y: number, w: number) {
		if (why) y = para(g, x, y, w, why, s.warn);
		const line = built.map((i) => tiles[i].t).join(' '), p = pic(g);
		wrap(line, w).slice(0, 2).forEach((l, i) => write(g, x * CW, (y + i) * CH, l, s.ink));
		p.rect(x * CW, (y + 2) * CH + 2, w * CW, 2); p.ink(s.ink);
		y += 3;
		let cx = 0;
		tiles.forEach((t, i) => {
			const l = t.t.length + 2;
			if (cx + l > w) { cx = 0; y += 2; }
			slab(g, s, x + cx, y, l, t.used ? '' : t.t, t.used ? 'bad' : 'soft', t.used ? undefined : () => { t.used = true; built.push(i); why = ''; h.redraw(); });
			cx += l + 1;
		});
		y += 2;
		slabs(g, s, x, g.rows - 3, w, [{ label: 'Take back', tap: () => { const i = built.pop(); if (i !== undefined) tiles[i].used = false; h.redraw(); } }, { label: 'Say it', tone: built.length ? 'lead' : 'plain', tap: () => {
			if (!built.length) return;
			const a = keyOf(line), b = keyOf(me.me[0]);
			if (a === b) { reply(h, me.me); h.redraw(); return; }
			miss();
			const known = me.no.find((n) => keyOf(n[0]) === a);
			why = known ? known[1] : a.split(' ').sort().join(' ') === b.split(' ').sort().join(' ') ? 'The right words. The usual order is another one.'
				: a.split(' ').length < b.split(' ').length ? 'Something is missing.' : 'One of these does not belong.';
			for (const i of built) tiles[i].used = false;
			built = [];
			h.redraw();
		} }]);
	}
	const miss = () => { slips++; clean = false; };

	// ---------------------------------------------------------------- saying the reply

	function mic(h: Host, text: string, tone: 'lead' | 'plain') {
		return { label: listening ? 'Stop' : take ? 'Record again' : 'Record', tone: listening ? 'lead' as const : tone, share: 2, tap: () => {
			if (listening) { listening(); return; }
			if (!canRecord()) { micSays = 'No microphone here. Say it aloud, then listen.'; h.redraw(); return; }
			hush(); take = null; micSays = '';
			const mine = ++ticket, trouble = (e: unknown) => { listening = null; if (ticket === mine) micSays = e instanceof MicError ? SAYS[e.why] : SAYS.failed; h.redraw(); };
			void record(() => {}).then((r) => {
				// (left the page while the phone was asking)
				if (ticket !== mine) { r.drop(); return; }
				let ended = false;
				const end = () => {
					if (ended) return;
					ended = true; clearTimeout(most); listening = null;
					if (ticket !== mine) { r.drop(); return; }
					r.stop().then(async (t) => { const m = await shapeOf('eo', text); if (ticket !== mine) return; take = t; model = m; h.redraw(); }).catch(trouble);
				};
				const most = setTimeout(end, 12000);
				listening = end;
				h.redraw();
			}).catch(trouble);
		} };
	}
	/** Your voice under the recorded one, on one span of time. Five rows. */
	function compare(g: Grid, x: number, y: number, w: number) {
		if (!take) return;
		voices(g, s, x, y, w - 5, model && { shape: model.shape, seconds: model.secs }, { shape: take.shape, seconds: take.secs });
		if (model) g.text(x + w - 4, y, `${model.secs.toFixed(1)}s`, s.dim);
		g.text(x + w - 4, y + 2, `${take.secs.toFixed(1)}s`, s.accent);
		g.text(x, y + 4, model ? 'Above, the voice. Below, you.' : 'You. Tap Hear to compare.', s.dim);
	}
	function aloud(g: Grid, h: Host, me: Me, x: number, y: number, w: number) {
		const foot = g.rows - 3;
		if (micSays) y = para(g, x, y, w, micSays, s.warn, 3);
		if (shown) { for (const l of wrap(me.me[0], w).slice(0, 2)) write(g, x * CW, y++ * CH, l, s.ink); }
		if (take) compare(g, x, foot - 8, w);
		slabs(g, s, x, foot - 3, w, [mic(h, me.me[0], shown || take ? 'plain' : 'lead'), ...(take ? [{ label: 'Mine', tap: () => void take!.play() }] : []), ...(shown ? [{ label: 'Hear', tap: () => void speak(me.me[0]) }] : [])]);
		if (!shown) slab(g, s, x, foot, w, 'Show the answer', take ? 'lead' : 'plain', () => { shown = true; void speak(me.me[0]); h.redraw(); });
		else slabs(g, s, x, foot, w, [{ label: 'Not quite', tap: () => { miss(); reply(h, me.me, true); h.redraw(); } }, { label: 'I said it', tone: 'lead', share: 2, tap: () => { reply(h, me.me, true); h.redraw(); } }]);
	}

	function draw(g: Grid, h: Host) {
		const { x, w } = frame.open(g, h, 60, false);
		if (room === 'chat') chat(g, h, x, w); else scenePage(g, h, x, w);
	}
	return { list, nudge, draw, open: () => !!room, leave: () => go('') };
}
