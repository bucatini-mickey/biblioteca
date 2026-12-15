/**
 * glance.ts - what each book would say on a phone's home screen: a number or two and a line, worked out from the
 * same records the books keep. The Android app (android/) reads these for its widgets; in a browser nobody asks and
 * nothing happens. No drawing here, and nothing leaves the device but through the Android app's own bridge.
 */
import type { Store } from '../store/store.ts';
import type { Host } from './book.ts';
import type { Snapshot } from '../books/dispatch/page.ts';
import type { Appt } from '../books/hours/ics.ts';
import { COURSES, standing } from '../books/rosetta/page.ts';
import * as M from '../books/larder/model.ts';
import { STYLE } from '../books/style.ts';

/** One book's glance: its id (the page a tap opens), a big number and what it counts, a line under it, and
 * sometimes a short list. */
export interface Glance { id: string; title: string; n: string; label: string; line?: string; list?: string[]; hot?: boolean; ink?: string; cloth?: string }
export interface Glances { at: string; books: Glance[] }

const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const HOURS: [string, number][] = [['Vigils', 0], ['Lauds', 6], ['Terce', 9], ['Sext', 12], ['None', 15], ['Vespers', 18], ['Compline', 21]];

/** The Dispatch: what waits on you (the questions not yet answered), else what is ready to run; the window's use. */
function dispatch(store: Store): Glance | null {
	const snap = store.get<Snapshot>('dispatch', 'now');
	if (!snap) return null;
	const outs = Object.entries(store.all<{ item?: string }>('dispatchout')).filter(([k]) => k.startsWith('r')).map(([, o]) => o);
	const waiting = snap.items.filter((it) => !outs.some((o) => o.item === it.id));
	const running = snap.tasks.filter((t) => t.status === 'running').length, ready = snap.tasks.filter((t) => t.status === 'queued').length;
	const mode = snap.away ? 'away' : snap.hold || snap.control?.hold ? 'on hold' : 'go';
	const line = `${snap.usage.five}% of the window · ${mode}${running ? ` · ${running} running` : ''}`;
	if (waiting.length) return { id: 'dispatch', title: 'Dispatch', n: String(waiting.length), label: 'for you', line, list: waiting.slice(0, 3).map((it) => it.text), hot: true };
	return { id: 'dispatch', title: 'Dispatch', n: String(ready), label: 'ready', line, list: snap.tasks.filter((t) => t.status === 'running').slice(0, 3).map((t) => t.title) };
}

/** Horarium: the canonical hour now, and what is next today from the calendar Rosemary copies over. */
function hours(store: Store, now: Date): Glance {
	const hour = [...HOURS].reverse().find(([, from]) => now.getHours() >= from)![0];
	const cal = store.get<{ events: Appt[] }>('calendar', 'week');
	const today = day(now), t = hm(now);
	const mine = (cal?.events ?? []).filter((e) => e.start.slice(0, 10) <= today && e.end.slice(0, 10) >= today);
	const next = mine.find((e) => !e.allDay && e.start.slice(0, 10) === today && e.end.slice(11) > t);
	return next
		? { id: 'hours', title: 'Horarium', n: next.start.slice(11, 16), label: 'next', line: next.title, list: [`${hour} · ${mine.length} today`] }
		: { id: 'hours', title: 'Horarium', n: hour, label: 'now', line: mine.length ? `${mine.length} today, nothing left` : 'Nothing in the calendar today' };
}

/** Rosetta: the cards waiting today across the courses, and the course with most of them. */
function rosetta(store: Store, now: Date): Glance {
	const host = { store, today: () => now } as unknown as Host;
	let wait = 0, most = { name: '', n: 0 };
	for (const c of COURSES) {
		const st = standing(host, c);
		if (!st?.wait || !st.met) continue; // a course not begun is not waiting on anyone
		wait += st.wait;
		if (st.wait > most.n) most = { name: c.name, n: st.wait };
	}
	return { id: 'rosetta', title: 'Rosetta', n: String(wait), label: wait === 1 ? 'card due' : 'cards due', line: most.n ? `Most in ${most.name} (${most.n})` : 'All caught up', hot: wait > 0 };
}

/** Cellarium: what to use soon, what can be cooked now, what is on the list to buy. */
function larder(store: Store, now: Date): Glance {
	const soonOnes = M.stock(store).filter(([, it]) => {
		if (M.estimate(it, now) <= 0) return false;
		const l = M.L.daysLeft(it, now), r = M.lasts(it, now);
		return (l !== null && l <= 3) || (r !== null && r <= 3);
	});
	const ready = M.cookable(store, now, 0).length, buy = Object.keys(M.shopping(store)).length;
	return { id: 'larder', title: 'Cellarium', n: String(soonOnes.length), label: 'use soon', line: `${ready} to cook now · ${buy} to buy`, list: soonOnes.slice(0, 3).map(([, it]) => it.name), hot: soonOnes.length > 0 };
}

/** The Reel Ledger: one film from the watchlist for tonight, the same all day. */
function reel(store: Store, now: Date): Glance | null {
	const list = store.get<{ t: string; y?: number }[]>('reel', 'watchlist') ?? [];
	if (!list.length) return null;
	const f = list[Math.floor(now.getTime() / 864e5) % list.length];
	return { id: 'reel', title: 'Reel Ledger', n: String(list.length), label: 'to watch', line: `Tonight: ${f.t}${f.y ? ` (${f.y})` : ''}` };
}

export function glances(store: Store, now = new Date()): Glances {
	const books = [dispatch(store), hours(store, now), rosetta(store, now), larder(store, now), reel(store, now)].filter((g): g is Glance => !!g)
		// each in its own book's colours, so a widget reads as that book
		.map((g) => ({ ...g, ink: STYLE[g.id]?.accent, cloth: STYLE[g.id]?.cloth }));
	return { at: now.toISOString(), books };
}

/** The Android app's bridge, when the Library is running inside it. */
interface Bridge { glances(json: string): void }
let waiting: ReturnType<typeof setTimeout> | undefined;
/** Tell the home screen, a moment after things settle (a sync can change many records at once). */
export function tellHomeScreen(store: Store) {
	const bridge = (globalThis as { BibliotecaAndroid?: Bridge }).BibliotecaAndroid;
	if (!bridge) return;
	clearTimeout(waiting);
	waiting = setTimeout(() => { try { bridge.glances(JSON.stringify(glances(store))); } catch { /* a widget is not worth an error */ } }, 800);
}
