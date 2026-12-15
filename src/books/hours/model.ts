/**
 * model.ts - the Book of Hours' records. A chore belongs to one of three hours; done, it stays struck
 * through for that day, then leaves (or, if it is daily, comes back clean). A day's sitting is the list of
 * practice parts done that day.
 */
import type { Store } from '../../store/store.ts';
import { REGIMEN } from './regimen.ts';

export interface Chore { what: string; hour: number; done?: string; daily?: boolean }
export interface Exercise { id: string; name: string; seconds: number; cues: string[]; dose?: Record<string, string> }
export interface Section { id: string; name: string; exercises: Exercise[] }
export interface Routine { stages: Record<string, string>; sections: Section[]; safety: Record<string, { text: string }[] | string[]>; timing_note?: string }

export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Today's work: what is open, and what was done today. Oldest first (ids are made from the time). */
export function chores(store: Store, today: string): [string, Chore & { struck: boolean }][] {
	return Object.entries(store.all<Chore>('chores'))
		.filter(([, c]) => c.daily || !c.done || c.done === today)
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([id, c]) => [id, { ...c, struck: c.done === today }]);
}

export function addChore(store: Store, what: string, hour: number, now: Date): boolean {
	const text = what.trim().replace(/\s+/g, ' ');
	if (!text) return false;
	store.put('chores', `c${now.getTime().toString(36)}`, { what: text.slice(0, 80), hour });
	return true;
}

export function change(store: Store, id: string, with_: Partial<Chore>) {
	const c = store.get<Chore>('chores', id);
	if (c) store.put('chores', id, { ...c, ...with_ });
}

export function strike(store: Store, id: string, today: string) {
	const c = store.get<Chore>('chores', id);
	if (c) change(store, id, { done: c.done === today ? undefined : today });
}

/** The practice: the Horarium's own regimen (core, back, knees, balance and a sit). */
export const routine = (_store?: Store): Routine => REGIMEN;
export const sat = (store: Store, day: string) => store.get<string[]>('sittings', day) ?? [];

export function toggleSat(store: Store, day: string, part: string) {
	const done = sat(store, day);
	store.put('sittings', day, done.includes(part) ? done.filter((p) => p !== part) : [...done, part]);
}

export const stage = (store: Store) => { const s = store.get<string>('sittings', 'stage') ?? 'A'; return s in REGIMEN.stages ? s : 'A'; };
export const setStage = (store: Store, to: string) => store.put('sittings', 'stage', to);

/** The practice in outline: from the owner's routine if it is here, else four plain parts. */
export function outline(r: Routine | undefined): { id: string; name: string; min: number }[] {
	if (r) return r.sections.map((p) => ({ id: p.id, name: p.name, min: Math.max(1, Math.round(p.exercises.reduce((a, e) => a + e.seconds, 0) / 60)) }));
	return [{ id: 'warmup', name: 'Wake up', min: 4 }, { id: 'core', name: 'Core', min: 6 }, { id: 'flex', name: 'Loosen', min: 6 }, { id: 'breath', name: 'Breathe', min: 4 }];
}
