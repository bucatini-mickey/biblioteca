/**
 * Taccuino (once the Commonplace): the notebook the queue's projects keep, after the commonplace books people kept for
 * centuries (a chapter to each subject, things copied in as they came). Laid paper, iron-gall ink, a red
 * margin ruled twice and faint blue lines under the writing.
 *
 * Chapters: Harang (the script of our own), one for each project the Dispatch knows, and Loose leaves.
 * A project's notes come two ways: those already in its brief on Rosemary (copied by tools/make-dispatch.mjs,
 * read here as `dispatch/now`), and those written here (the `notes` collection). Editing a note from the
 * queue keeps the edit here, in its place; "To the queue" sends a note to Rosemary through the Dispatch's
 * outbox, as the Dispatch's own Add note does.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Plate } from '../../core/tiles.ts';
import { big, name, pic, wrap, CW, CH, type Dialect } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { corner, kit } from '../../shell/kit.ts';
import type { Snapshot } from '../dispatch/page.ts';
import { frame } from '../scene.ts';
import { banner } from '../banner.ts';

export const LAID: Dialect = {
	// 0 iron-gall ink, 1 sepia, 2 faded ink, 3 pale rule, 4 laid paper, 5 fresh paper, 6 margin red, 7 old red,
	// 8 blue rule, 9 green ink, 10 indigo, 11 ochre, 12 plum, 13 teal, 14 rust, 15 bark
	// the final look (Taccuino): cream pages, warm black, a red ribbon
	palette: ['#2a2620', '#4a3626', '#5a5246', '#d6ccb4', '#f7f2e6', '#fffdf7', '#a8322a', '#7a2418', '#a9b9cf', '#5f7a3c', '#2f4a73', '#c49a3a', '#6a3d5a', '#3f7a74', '#9a5a2a', '#5a4632'],
	ground: 4, ink: 0, dim: 2, warn: 7, accent: 6, rule: 3, good: 9, wall: 4, dark: false
};
const s = LAID;

export interface Note { chapter: string; text: string; made: string; edited?: string; replaces?: string; sent?: string }
interface Leaf { key: string; chapter: string; text: string; date: string; mine: boolean; sent?: string }

const HARANG = 'harang', LOOSE = 'loose';

/** The Dispatch's Add note writes here too, so a note is kept even before Rosemary files it. */
export function keep(h: Host, chapter: string, text: string, sent?: string) {
	h.store.put('notes', `n${Date.now().toString(36)}`, { chapter, text, made: new Date().toISOString(), ...(sent ? { sent } : {}) } satisfies Note);
}

export function notes(): Book {
	const k = kit(s);
	let chapter = '';
	let open = '';
	let typing: { label: string; send: (text: string) => void } | null = null;

	const snapOf = (h: Host) => h.store.get<Snapshot & { notes?: Record<string, { n: number; date: string; text: string }[]> }>('dispatch', 'now');
	const mine = (h: Host) => h.store.all<Note>('notes');
	const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

	function chapters(h: Host): { id: string; title: string; sub: string }[] {
		const snap = snapOf(h);
		const projects = Object.keys({ ...(snap?.projects ?? {}), ...(snap?.weights ?? {}) });
		return [
			{ id: HARANG, title: 'Harang', sub: 'a script of our own' },
			...projects.map((p) => ({ id: p, title: snap?.projects?.[p] ?? p, sub: '' })),
			{ id: LOOSE, title: 'Loose leaves', sub: 'anything else' }
		];
	}

	/** Every note in a chapter, newest first: the queue's, less those edited here, then those written here. */
	function leaves(h: Host, ch: string): Leaf[] {
		const own = Object.entries(mine(h)).filter(([, n]) => n.chapter === ch);
		const replaced = new Set(own.map(([, n]) => n.replaces).filter(Boolean));
		const theirs = (snapOf(h)?.notes?.[ch] ?? []).map((q) => ({ key: `q:${ch}:${q.n}`, chapter: ch, text: q.text, date: q.date.split(',')[0], mine: false }));
		const texts = new Set(theirs.map((t) => t.text.trim()));
		return [
			...theirs.filter((t) => !replaced.has(t.key)).reverse(),
			// a note sent to the queue and since filed there is shown once, as the queue's
			...own.filter(([, n]) => !(n.sent && texts.has(n.text.trim()))).map(([key, n]) => ({ key, chapter: ch, text: n.text, date: day(n.edited ?? n.made), mine: true, sent: n.sent }))
				.sort((a, b) => b.key.localeCompare(a.key))
		];
	}

	function ask(h: Host, label: string, initial: string, done: (text: string) => void) {
		typing = { label, send: done };
		h.ask(initial, (v) => { const t = typing; typing = null; if (v && v.trim() && t) t.send(v.trim()); });
	}

	/** Faint blue lines under each row and the red margin, ruled before the writing goes on. */
	function rules(g: Grid, r: Rect) {
		const p = new Plate(g, CW, CH, { x: r.x - 3, y: r.y, w: r.w + 3, h: r.h });
		for (let y = r.y; y < r.y + r.h; y++) for (let px = r.x * CW; px < (r.x + r.w) * CW; px += 1) if (px % 3 !== 2) p.set(px, y * CH + 15, 8);
		const mx = (r.x - 2) * CW + 2;
		for (let py = r.y * CH; py < (r.y + r.h) * CH; py++) { p.set(mx, py, 6); p.set(mx + 2, py, 6); }
		p.paint();
	}

	/** When a leaf was written, as a time (the queue's dates carry no year: the latest such date not ahead). */
	function when(h: Host, l: Leaf): number {
		const now = h.today(), d = l.date.split(',')[0].trim();
		if (!d) return 0;
		let t = Date.parse(`${d} ${now.getFullYear()}`);
		if (t > now.getTime() + 864e5) t = Date.parse(`${d} ${now.getFullYear() - 1}`);
		return Number.isNaN(t) ? 0 : t;
	}
	/** The chapter written in last: a wide screen opens on it, so its right page is never bare. */
	function latest(h: Host): string {
		let best = '', at = -1;
		for (const c of chapters(h)) for (const l of leaves(h, c.id)) { const t = when(h, l); if (t > at) { at = t; best = c.id; } }
		return best;
	}

	function contents(g: Grid, h: Host, r: Rect) {
		const list = chapters(h);
		const [from, to] = k.pager(g, h, r, 'contents', list.length, 2);
		list.slice(from, to).forEach((c, i) => {
			const y = r.y + i * 2, all = leaves(h, c.id), n = all.length, last = all[0];
			g.text(r.x, y, c.title.slice(0, r.w - 4), c.id === chapter ? s.accent : c.id === HARANG ? 10 : s.ink);
			name(g, r.x, y, c.title);
			if (n) g.text(r.x + r.w - 3, y, String(n).padStart(3), s.dim);
			// under the title, the newest note's first words and its date; else what the chapter is for
			if (last) {
				const date = last.date.split(',')[0].trim(), room = r.w - 1 - (date ? date.length + 1 : 0);
				g.text(r.x + 1, y + 1, last.text.replace(/\s+/g, ' ').slice(0, room), s.dim);
				if (date) g.text(r.x + r.w - date.length, y + 1, date, s.dim);
			} else if (c.sub) g.text(r.x + 1, y + 1, c.sub.slice(0, r.w - 1), s.dim);
			g.hit({ x: r.x, y, w: r.w, h: 2 }, () => { chapter = c.id; open = ''; k.turn('leaves'); h.redraw(); });
		});
	}

	function leavesPage(g: Grid, h: Host, r: Rect) {
		const c = chapters(h).find((x) => x.id === chapter);
		if (!c) { chapter = ''; return; }
		let y = r.y;
		g.text(r.x, y++, c.title.slice(0, r.w), c.id === HARANG ? 10 : s.accent);
		if (c.id === HARANG) for (const l of wrap('A script of our own, as Esperanto is a language: rules, sketches and trials go here.', r.w)) g.text(r.x, y++, l, s.dim);
		y++;
		k.tap(g, h, r.x, y, 'Add note', () => ask(h, `A note in ${c.title}`, '', (t) => keep(h, c.id, t)), true);
		y += 3;
		const all = leaves(h, c.id);
		if (!all.length) return void g.text(r.x, y, 'Nothing written here yet.', s.dim);
		const body = { x: r.x, y, w: r.w, h: r.y + r.h - y };
		const [from, to] = k.pager(g, h, body, 'leaves', all.length, 4);
		all.slice(from, to).forEach((l, i) => {
			const ly = y + i * 4;
			g.text(r.x, ly, `${l.date || 'undated'}${l.mine ? '' : ', from the queue'}`.slice(0, r.w), s.dim);
			wrap(l.text.replace(/\n/g, ' '), r.w).slice(0, 2).forEach((t, j) => g.text(r.x, ly + 1 + j, t, s.ink));
			g.hit({ x: r.x, y: ly, w: r.w, h: 3 }, () => { open = l.key; k.turn('leaf'); h.redraw(); });
		});
	}

	function leafPage(g: Grid, h: Host, r: Rect) {
		const l = leaves(h, chapter).find((x) => x.key === open);
		if (!l) { open = ''; return; }
		const project = chapter !== HARANG && chapter !== LOOSE;
		const own = l.mine ? mine(h)[l.key] : undefined;
		const items = [
			{ label: 'Edit', tap: () => ask(h, 'Edit the note', l.text, (t) => {
				if (own) h.store.put('notes', l.key, { ...own, text: t, edited: new Date().toISOString() });
				else h.store.put('notes', `n${Date.now().toString(36)}`, { chapter, text: t, made: new Date().toISOString(), replaces: l.key } satisfies Note);
			}) },
			...(own ? [{ label: 'Remove', tap: () => { h.store.remove('notes', l.key); open = ''; } }] : []),
			...(project && own && !own.sent ? [{ label: 'To the queue', tap: () => {
				const now = new Date().toISOString();
				h.store.put('dispatchout', `r${Date.now().toString(36)}`, { kind: 'note', project: chapter, text: own.text, created: now, status: 'new' });
				h.store.put('notes', l.key, { ...own, sent: now });
			} }] : [])
		];
		const tall = items.length > 2 && r.w < 34 ? 4 : 2;
		k.row(g, h, { x: r.x, y: r.y + r.h - tall, w: r.w, h: tall }, items);
		k.flow(g, h, { ...r, h: r.h - tall - 1 }, 'leaf', [
			{ text: `${l.date || 'undated'}${l.mine ? (own?.sent ? ', sent to the queue' : '') : ', from the queue'}`, ink: s.dim },
			...l.text.split('\n').map((text, i) => ({ text, gap: i === 0 }))
		]);
	}

	/**
	 * A silk ribbon marker hanging from the head of the page, its tail cut in a swallow's fork, and a hedera
	 * (the ivy-leaf fleuron printers set between sections) after the title.
	 */
	function ornaments(g: Grid, leafAt: number, ribbonAt: number, rows: number) {
		const p = new Plate(g, CW, CH);
		const rx = ribbonAt * CW, end = rows * CH;
		for (let py = 0; py < end; py++) for (let i = 0; i < 6; i++) {
			const fork = py > end - 7 && Math.abs(i - 2.5) < (py - (end - 7)) * 0.5;
			if (!fork) p.set(rx + i, py, i === 0 ? 7 : i === 5 ? 7 : py % 9 === 4 && i > 1 && i < 4 ? 7 : 6);
		}
		// the hedera: a heart-shaped leaf on a curled stalk
		const lx = leafAt * CW, ly = 3 * CH + 8;
		for (let j = -7; j <= 7; j++) for (let i = -8; i <= 8; i++) {
			const heart = Math.pow(i / 7, 2) + Math.pow((j + 2) / 6 - Math.sqrt(Math.abs(i / 7)) * 0.6, 2) <= 1;
			if (heart && !(i === 0 && j > -3)) p.set(lx + i, ly + j, 6);
		}
		for (let t = 0; t < 10; t++) p.set(lx - 9 - t * 0.8, ly + 6 - Math.sin(t / 3) * 3, 7);
		p.paint();
	}

	function draw(g: Grid, h: Host) {
		g.clear(s.ink, s.ground);
		const wide = g.cols >= 76;
		const w = Math.min(wide ? 92 : 52, g.cols - 6), x = Math.floor((g.cols - w) / 2) + 1;
		const back = open ? () => { open = ''; } : chapter && !wide ? () => { chapter = ''; } : null;
		corner(g, s, x, 1, () => { chapter = open = ''; h.go('shelf'); }, back ? { label: '< Back', tap: back } : undefined);
		const p = pic(g);
		big(p, x * CW, 3 * CH, 'Taccuino', 2);
		p.ink(s.ink);
		name(g, x, 3, 'Taccuino');
		frame(g, { x: x - 3, y: 0, w: w + 5, h: g.rows }, s.rule);
		// the open agenda across the head of the page, then the ribbon lying over it
		const top = banner(g, s, 'commonplace', x - 2, 6, w + 3, g.rows >= 44 ? 3 : 2) + 1;
		ornaments(g, x + 18, x + w - 2, wide ? g.rows - 3 : 0);
		const bottom = g.rows - 2;
		if (typing) {
			g.text(x, top, typing.label, s.accent);
			const lines = wrap(`${h.typing() ?? ''}_`, Math.min(w, 52));
			lines.slice(-8).forEach((l, i) => g.text(x, top + 2 + i, l, s.ink));
			const ty = top + 3 + Math.min(8, lines.length);
			const end = k.tap(g, h, x, ty, 'Keep', () => h.finish(true), true);
			k.tap(g, h, end + 1, ty, 'Cancel', () => h.finish(false));
			return;
		}
		if (wide) {
			// the contents always open on the left, the chapter or the note on the right
			const left = { x, y: top, w: 30, h: bottom - top }, right = { x: x + 36, y: top, w: w - 36, h: bottom - top };
			rules(g, { ...right, h: right.h - 1 });
			// with nothing chosen, the chapter written in last lies open
			if (!chapter) chapter = latest(h);
			contents(g, h, left);
			if (open) leafPage(g, h, right);
			else if (chapter) leavesPage(g, h, right);
			else g.text(right.x, right.y, 'Open a chapter.', s.dim);
		} else {
			const body = { x, y: top, w, h: bottom - top };
			rules(g, { ...body, h: body.h - 1 });
			if (open) leafPage(g, h, body);
			else if (chapter) leavesPage(g, h, body);
			else contents(g, h, body);
		}
	}

	return { id: 'notes', title: 'Taccuino', dialect: () => s, draw };
}
