/**
 * Taccuino (once the Commonplace): the notebook the queue's projects keep, after the commonplace books people kept for
 * centuries. One stream of everything written, newest first, with an index tab down the edge for each chapter.
 *
 * Chapters: Harang (the script of our own), one for each project the Dispatch knows, and Loose leaves.
 * A project's notes come two ways: those already in its brief on Rosemary (copied by tools/make-dispatch.mjs,
 * read here as `dispatch/now`), and those written here (the `notes` collection). Editing a note from the
 * queue keeps the edit here, in its place; "To the queue" sends a note to Rosemary through the Dispatch's
 * outbox, as the Dispatch's own Add note does.
 */
import { choice, el, press, type Kid } from '../../core/sheet.ts';
import type { Dialect } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { draft, type Sheet } from '../../shell/leaf.ts';
import type { Snapshot } from '../dispatch/page.ts';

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

const CSS = `
.notes{background:#fbfaf6;color:#22212b;--dim:#5b596b;--hd:#3b3a5a;--line:#dedbd0}
.notes h1,.notes .text,.notes textarea,.notes .write{font-family:Newsreader,Georgia,serif}
.notes .head{background:var(--hd);color:#f5f2ff;flex:none;padding-bottom:16px}
.notes .head .back{color:#d5d2ea}
.notes h1{font-size:46px;font-weight:500;line-height:1;letter-spacing:-.02em;width:100%;max-width:560px;margin:0 auto!important;padding:2px 20px 0!important}
.notes h1.long{font-size:34px}
.notes .find{width:calc(100% - 40px);max-width:520px;margin:12px auto 0!important;display:block;min-height:46px;padding:0 14px;border:0;border-radius:6px;background:#fffef9;color:#22212b;font-size:17px}
.notes .book{flex:1;min-height:0;display:flex;width:100%;max-width:560px;margin:0 auto}
.notes .in{padding:2px 20px 24px;margin:0;max-width:none}
.notes .index{flex:none;width:46px;display:flex;flex-direction:column;gap:4px;padding:0 0 4px;overflow-y:auto;scrollbar-width:none}
.notes .index button{flex:1 0 auto;min-height:44px;width:46px;padding:10px 0;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;border-radius:6px 0 0 6px;font-size:14px;font-weight:600;line-height:1}
.notes .index button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--hd)}
.notes .leaf{border-bottom:1px solid var(--line)}
.notes .leaf button{width:100%;padding:16px 0 18px}
.notes .meta{display:flex;justify-content:space-between;gap:12px;font-size:14px;font-weight:600;margin-bottom:5px}
.notes .meta span{font-weight:400;color:var(--dim);white-space:nowrap}
.notes .text{font-size:20px;line-height:1.38;text-wrap:pretty;white-space:pre-wrap}
.notes .leaf .text{display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;overflow:hidden;white-space:normal}
.notes .leaf .text.first{font-size:27px;font-weight:500;line-height:1.22}.notes .leaf .text.first.long{font-size:22px;line-height:1.3}
.notes .dim{color:var(--dim)}.notes .small{font-size:14px}
.notes .barwrap{flex:none;border-top:1px solid var(--line);background:#fbfaf6}
.notes .write{flex:1;min-height:52px;border:1.5px solid var(--hd);border-radius:6px;background:#fff;color:var(--dim);font-size:20px;padding:0 16px}
.notes .big{background:var(--hd);color:#f5f2ff;border-radius:6px}.notes .big:disabled{opacity:.45}
.notes .line,.notes .chip{border:1px solid #8f8ca3;border-radius:6px;padding:0 14px;font-weight:500;font-size:15px;text-align:center}
.notes .chip[aria-pressed=true]{background:var(--hd);border-color:var(--hd);color:#f5f2ff}
.notes textarea{height:240px;padding:14px 16px;border:1.5px solid var(--hd);border-radius:6px;background:#fff;font-size:22px;line-height:1.4;margin:16px 0 20px}
@media (min-width:800px){.notes .book{max-width:760px}.notes h1,.notes .top{max-width:760px}.notes .bar{max-width:760px}.notes .find{max-width:720px}.notes .index,.notes .index button{width:150px}.notes .index button{flex:none;writing-mode:horizontal-tb;justify-content:flex-start;padding:0 14px}.notes .in{padding-right:48px}}
`;
/** The index tabs' colours, taken in turn: a tab, and a name written on the page. */
const TABS = ['#7a2f3b', '#80520f', '#2f5d62', '#4a5a86', '#6b3f73', '#a14a22', '#4b5b2f', '#5b4a3c'];

export function notes(): Book {
	let chapter = '';
	let open = '';
	/** writing: a new note, or the leaf being changed; and for which chapter */
	let writing: { leaf: Leaf | null; chapter: string } | null = null;
	let seek: string | null = null;

	const snapOf = (h: Host) => h.store.get<Snapshot & { notes?: Record<string, { n: number; date: string; text: string }[]> }>('dispatch', 'now');
	const mine = (h: Host) => h.store.all<Note>('notes');
	const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
	const go = (h: Host, change: () => void) => () => { change(); h.redraw(); };

	interface Chapter { id: string; title: string; tab: string; color: string }
	function chapters(h: Host): Chapter[] {
		const snap = snapOf(h), projects = Object.keys({ ...(snap?.projects ?? {}), ...(snap?.weights ?? {}) });
		const all = [...projects.map((p) => ({ id: p, title: (snap?.projects?.[p] ?? p[0].toUpperCase() + p.slice(1)).split(/[,:(]/)[0].trim() })), { id: HARANG, title: 'Harang' }, { id: LOOSE, title: 'Loose leaves' }];
		return all.map((c, i) => ({ ...c, tab: c.id === LOOSE ? 'Loose' : c.title.split(' and ')[0], color: TABS[i % TABS.length] }));
	}

	/** Every note in a chapter, newest first: the queue's, less those edited here, and those written here. */
	function leaves(h: Host, ch: string): Leaf[] {
		const own = Object.entries(mine(h)).filter(([, n]) => n.chapter === ch);
		const replaced = new Set(own.map(([, n]) => n.replaces).filter(Boolean));
		const theirs = (snapOf(h)?.notes?.[ch] ?? []).map((q) => ({ key: `q:${ch}:${q.n}`, chapter: ch, text: q.text, date: q.date.split(',')[0], mine: false }));
		const texts = new Set(theirs.map((t) => t.text.trim()));
		const list: Leaf[] = [
			// a note sent to the queue and since filed there is shown once, as the queue's
			...own.filter(([, n]) => !(n.sent && texts.has(n.text.trim()))).map(([key, n]) => ({ key, chapter: ch, text: n.text, date: day(n.edited ?? n.made), mine: true, sent: n.sent })).sort((a, b) => b.key.localeCompare(a.key)),
			...theirs.filter((t) => !replaced.has(t.key)).reverse()
		];
		return list.sort((a, b) => when(h, b) - when(h, a));
	}

	/** When a leaf was written, as a time (the queue's dates carry no year: the latest such date not ahead). */
	function when(h: Host, l: Leaf): number {
		const now = h.today(), d = l.date.trim();
		if (!d) return 0;
		let t = Date.parse(`${d} ${now.getFullYear()}`);
		if (t > now.getTime() + 864e5) t = Date.parse(`${d} ${now.getFullYear() - 1}`);
		return Number.isNaN(t) ? 0 : t;
	}

	function stream(h: Host, list: Leaf[], all: Chapter[]): Kid {
		const found = seek?.trim().toLowerCase(), shown = found ? list.filter((l) => l.text.toLowerCase().includes(found)) : list;
		if (!shown.length) return el('p', { class: 'dim', style: 'padding:20px 0' }, found ? 'No note says that.' : chapter === HARANG ? 'A script of our own, as Esperanto is a language: rules, sketches and trials go here.' : 'Nothing written here yet.');
		return el('ol', null, shown.map((l, i) => {
			const c = all.find((x) => x.id === l.chapter)!;
			return el('li', { class: 'leaf', key: l.key }, press('', go(h, () => { open = l.key; seek = null; chapter = chapter && l.chapter; }), null,
				el('div', { class: 'meta', style: `color:${c.color}` }, c.title, el('span', null, l.date || 'No date')),
				el('div', { class: i || found ? 'text' : l.text.length > 120 ? 'text first long' : 'text first' }, l.text)));
		}));
	}

	function leaf(h: Host, l: Leaf, c: Chapter): Kid[] {
		const own = l.mine ? mine(h)[l.key] : undefined;
		return [
			el('div', { class: 'meta', style: `color:${c.color};padding-top:18px` }, c.title, el('span', null, `${l.date || 'No date'}${l.mine ? (own?.sent ? ', sent to the queue' : '') : ', from the queue'}`)),
			el('p', { class: 'text' }, l.text),
			el('div', { class: 'row', style: 'margin-top:24px' },
				press('line', go(h, () => { writing = { leaf: l, chapter: l.chapter }; draft.set(`note-${l.key}`, draft.get(`note-${l.key}`) || l.text); }), null, 'Edit'),
				l.chapter !== HARANG && l.chapter !== LOOSE && own && !own.sent ? press('line', go(h, () => {
					const now = new Date().toISOString();
					h.store.put('dispatchout', `r${Date.now().toString(36)}`, { kind: 'note', project: l.chapter, text: own.text, created: now, status: 'new' });
					h.store.put('notes', l.key, { ...own, sent: now });
				}), null, 'To the queue') : null,
				own ? press('line', go(h, () => { h.store.remove('notes', l.key); open = ''; }), null, 'Remove') : null)
		];
	}

	function write(h: Host, all: Chapter[]): Sheet {
		const w = writing!, id = w.leaf ? `note-${w.leaf.key}` : 'note', text = draft.get(id);
		const done = () => {
			const said = draft.get(id).trim(), l = w.leaf, own = l?.mine ? mine(h)[l.key] : undefined;
			if (!said) return;
			if (own) h.store.put('notes', l!.key, { ...own, text: said, edited: new Date().toISOString() });
			else if (l) { h.store.put('notes', `n${Date.now().toString(36)}`, { chapter: l.chapter, text: said, made: new Date().toISOString(), replaces: l.key } satisfies Note); open = ''; }
			else keep(h, w.chapter || LOOSE, said);
			draft.set(id, '');
			writing = null;
			h.redraw();
		};
		return { css: CSS, ground: '#3b3a5a', at: 'write', body: el('div', { class: 'sheet notes', key: 'write' },
			el('div', { class: 'head' }, el('header', { class: 'top' }, press('back', go(h, () => { if (w.leaf) draft.set(id, ''); writing = null; }), null, el('span', { class: 'chev' }), w.leaf ? 'Cancel' : 'Back')), el('h1', { class: 'long' }, w.leaf ? 'Edit the note' : 'Write a note')),
			el('div', { class: 'page' }, el('div', { class: 'in', style: 'max-width:560px;margin:0 auto' }, el('textarea', { 'aria-label': 'The note', value: text, onInput: (ev) => { const was = !!draft.get(id).trim(), now = (ev.target as HTMLTextAreaElement).value; draft.set(id, now); if (was !== !!now.trim()) h.redraw(); } }),
				w.leaf ? null : el('div', { class: 'row' }, all.map((c) => choice(c.id === LOOSE ? 'Loose leaf' : c.tab, (w.chapter || LOOSE) === c.id, go(h, () => { w.chapter = c.id; })))))),
			el('div', { class: 'barwrap' }, el('div', { class: 'bar' }, press('big', done, { disabled: !text.trim() }, 'Keep it')))) };
	}

	function page(h: Host, wide: boolean): Sheet {
		const all = chapters(h);
		if (writing) return write(h, all);
		const every = all.flatMap((c) => leaves(h, c.id)).sort((a, b) => when(h, b) - when(h, a));
		const here = all.find((c) => c.id === chapter), list = here ? every.filter((l) => l.chapter === chapter) : every, one = every.find((l) => l.key === open);
		const back = one ? go(h, () => { open = ''; }) : null, has = new Set(every.map((l) => l.chapter));
		const tab = (label: string, on: boolean, color: string, ink: string, tap: () => void) => press('', tap, { 'aria-pressed': on ? 'true' : 'false', style: `background:${color};color:${ink}` }, label);
		return { css: CSS, ground: '#3b3a5a', at: [chapter, open].join('/'), body: el('div', { class: 'sheet notes', key: 'notes' },
			el('div', { class: 'head' },
				el('header', { class: 'top' }, press('back', back ?? (() => { chapter = open = ''; seek = null; h.go('shelf'); }), null, el('span', { class: 'chev', 'aria-hidden': 'true' }), back ? 'Back' : 'Library'),
					one ? null : el('div', { class: 'right' }, press('', go(h, () => { seek = seek === null ? '' : null; }), null, seek === null ? 'Search' : 'Done'))),
				el('h1', { class: here && here.title.length > 12 ? 'long' : undefined }, here ? here.title : 'Taccuino'),
				seek !== null && !one ? el('input', { type: 'text', class: 'find', 'aria-label': 'Search the notes', placeholder: 'Words in a note', value: seek, onInput: (ev) => { seek = (ev.target as HTMLInputElement).value; h.redraw(); } }) : null),
			el('div', { class: 'book' },
				el('div', { class: 'page' }, el('div', { class: 'in' }, one ? leaf(h, one, all.find((c) => c.id === one.chapter)!) : stream(h, list, all))),
				el('nav', { class: 'index', 'aria-label': 'Chapters' }, tab('All', !chapter, '#e4e1ee', '#22212b', go(h, () => { chapter = open = ''; })),
					// on a phone only chapters with something in them; a laptop has room for all
					all.filter((c) => wide || has.has(c.id) || c.id === HARANG || c.id === chapter).map((c) => tab(wide ? c.title : c.tab, chapter === c.id, c.color, '#fffaf5', go(h, () => { chapter = c.id; open = ''; }))))),
			one ? null : el('div', { class: 'barwrap' }, el('div', { class: 'bar' }, press('write', go(h, () => { writing = { leaf: null, chapter }; }), null, draft.get('note') ? `${draft.get('note').slice(0, 30)}…` : 'Write a note')))) };
	}

	return { id: 'notes', title: 'Taccuino', dialect: () => s, sheet: page };
}
