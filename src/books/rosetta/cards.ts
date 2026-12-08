/**
 * cards.ts - which word comes next. Each word sits in one of six boxes: knowing it moves it up a box and
 * puts it away for longer, missing it sends it back to the first. A few new words join each day.
 */
export interface Word { id: string; t: string; en: string; n?: string; topic?: string }
export interface Lessons { name: string; words: Word[]; lessons: { title: string; sub: string; lines: string[] }[] }
/** For each word met: its box, the day it is due, and the day it was first met. */
export type Deck = Record<string, [box: number, due: string, met: string]>;

const WAIT = [0, 1, 3, 7, 14, 30];
export const NEW_A_DAY = 8;

export function later(day: string, days: number): string {
	const d = new Date(`${day}T12:00:00Z`);
	d.setUTCDate(d.getUTCDate() + days);
	return d.toISOString().slice(0, 10);
}

export function answer(deck: Deck, id: string, knew: boolean, today: string): Deck {
	const [box, , met] = deck[id] ?? [0, today, today];
	const to = knew ? Math.min(box + 1, WAIT.length - 1) : 0;
	return { ...deck, [id]: [to, later(today, WAIT[to]), met] };
}

/** The words waiting today: those due (weakest first), then new ones up to the day's few, in course order. */
export function waiting(words: Word[], deck: Deck, today: string): Word[] {
	const due = words.filter((w) => deck[w.id] && deck[w.id][1] <= today).sort((a, b) => deck[a.id][0] - deck[b.id][0]);
	const met = Object.values(deck).filter((c) => c[2] === today).length;
	const fresh = words.filter((w) => !deck[w.id]).slice(0, Math.max(0, NEW_A_DAY - met));
	return [...due, ...fresh];
}
