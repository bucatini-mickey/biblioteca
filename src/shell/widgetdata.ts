/**
 * widgetdata.ts - what the Claude home-screen widgets of Dispatch, Rosetta and the Cellarium are sent: a little
 * more than a glance (glance.ts), worked out from the same records, short enough for a widget's data file.
 * tools/widget-data.mjs runs these against a copy of biblioteca-data; a daily scheduled task publishes the result.
 */
import type { Store } from '../store/store.ts';
import type { Host } from './book.ts';
import type { Snapshot } from '../books/dispatch/page.ts';
import { COURSES, standing } from '../books/rosetta/page.ts';
import * as M from '../books/larder/model.ts';

const clip = (s: unknown, n = 140) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
/** A question in a few words: without the planner's "Please check:" opening, its first sentence only. */
const gist = (s: unknown, n = 60) => {
	const t = String(s ?? '').replace(/\s+/g, ' ').trim().replace(/^please (check|decide|confirm)\b[^:]{0,40}:\s*/i, '');
	const first = t.match(/^.+?[.?!](?=\s|$)/)?.[0] ?? t;
	return clip(first.charAt(0).toUpperCase() + first.slice(1), n);
};

export interface DispatchData { at: string; five: number; week: number; hold: number; away: number; running: number; ready: number; waiting: { t: string; p: string; k: string }[]; work: { t: string; p: string }[] }
/** What waits on you (questions not yet answered, newest first as the planner lists them), and what is running. */
export function dispatchData(store: Store, now = new Date()): DispatchData | null {
	const snap = store.get<Snapshot>('dispatch', 'now');
	if (!snap) return null;
	const answered = new Set(Object.values(store.all<{ item?: string }>('dispatchout')).map((o) => o.item).filter(Boolean));
	const handled = new Set(snap.handled ?? []);
	const waiting = snap.items.filter((it) => !answered.has(it.id) && !handled.has(it.id));
	const running = snap.tasks.filter((t) => t.status === 'running'), ready = snap.tasks.filter((t) => t.status === 'queued');
	return {
		at: now.toISOString(), five: Math.round(snap.usage?.five ?? 0), week: Math.round(snap.usage?.week ?? 0),
		hold: snap.hold || snap.control?.hold ? 1 : 0, away: snap.away ? 1 : 0, running: running.length, ready: ready.length,
		waiting: waiting.slice(0, 30).map((it) => ({ t: gist(it.text), p: clip(it.project, 24), k: clip(it.type, 12) })),
		work: [...running, ...ready].slice(0, 12).map((t) => ({ t: clip(t.title, 90), p: clip(t.project, 24) }))
	};
}

export interface RosettaData { at: string; due: number; courses: { n: string; due: number; met: number; total: number }[] }
/** Each course begun: the cards due today, and how many words met of how many. */
export function rosettaData(store: Store, now = new Date()): RosettaData {
	const host = { store, today: () => now } as unknown as Host;
	const courses: RosettaData['courses'] = [];
	for (const c of COURSES) {
		const st = standing(host, c);
		if (!st || !st.met) continue;
		courses.push({ n: c.name, due: st.wait ?? 0, met: st.met, total: st.total });
	}
	courses.sort((a, b) => b.due - a.due || b.met - a.met);
	return { at: now.toISOString(), due: courses.reduce((s, c) => s + c.due, 0), courses };
}

export interface LarderData { at: string; soon: { n: string; d: number }[]; cook: { n: string; need: number; miss: string }[]; buy: string[] }
/** What to use within three days (soonest first), what can be cooked now, what is on the list to buy. */
export function larderData(store: Store, now = new Date()): LarderData {
	const soon = M.stock(store).flatMap(([, it]) => {
		if (M.estimate(it, now) <= 0) return [];
		const l = M.L.daysLeft(it, now), r = M.lasts(it, now), d = Math.min(l ?? 99, r ?? 99);
		return d <= 3 ? [{ n: clip(it.name, 40), d: Math.max(0, Math.round(d)) }] : [];
	}).sort((a, b) => a.d - b.d);
	const kept = M.pantry(store);
	const cook = M.cookable(store, now, 1).map(({ r, need }) => ({ n: clip(r.title, 48), need: need.length, miss: clip(kept[need[0]]?.name ?? (need[0] ?? '').replace(/-/g, ' '), 32) }));
	const buy = Object.values(M.shopping(store)).map((w) => clip(w.name, 40));
	return { at: now.toISOString(), soon: soon.slice(0, 30), cook: cook.slice(0, 30), buy: buy.slice(0, 30) };
}
