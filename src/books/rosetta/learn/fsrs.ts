/**
 * fsrs.ts - when to ask again. The FSRS-6 scheduler with its published default weights: each thing learnt has a
 * stability (the days until the chance of recalling it falls to nine in ten) and a difficulty (1 to 10). Days
 * are whole days on the learner's own calendar, "2026-12-24". No screen, no clock and no store here.
 * The numbers are checked in the tests against the reference implementation (py-fsrs).
 */
const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const DECAY = -W[20], FACTOR = 0.9 ** (1 / DECAY) - 1;
/** The longest wait: a year, so nothing is lost sight of. */
const LONGEST = 365;

/** How an answer went: 1 not known, 2 with help or only recognised, 3 right, 4 at once. */
export type Grade = 1 | 2 | 3 | 4;

/** What is kept for one thing: stability, difficulty, day last asked, day due, times asked, times lost after being known. */
export type Mem = [s: number, d: number, last: string, due: string, n: number, lapses: number];

const DAY = 86400000;
const at = (day: string) => Date.parse(`${day}T12:00:00Z`);
export const between = (from: string, to: string) => Math.round((at(to) - at(from)) / DAY);
export const later = (day: string, days: number) => new Date(at(day) + days * DAY).toISOString().slice(0, 10);

/** The chance, 0 to 1, that it would be recalled on this day. */
export const recall = (m: Mem, today: string) => (1 + (FACTOR * Math.max(0, between(m[2], today))) / m[0]) ** DECAY;

const clampD = (d: number) => Math.min(10, Math.max(1, d));
const firstD = (g: number) => W[4] - Math.exp(W[5] * (g - 1)) + 1;
const nextD = (d: number, g: Grade) => clampD(W[7] * firstD(4) + (1 - W[7]) * (d + ((10 - d) * -W[6] * (g - 3)) / 9));

function nextS(s: number, d: number, r: number, g: Grade): number {
	if (g === 1) return Math.min(W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * Math.exp((1 - r) * W[14]), s / Math.exp(W[17] * W[18]));
	return s * (1 + Math.exp(W[8]) * (11 - d) * s ** -W[9] * (Math.exp((1 - r) * W[10]) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
}
/** Asked again on the same day: a small step only, and never down for a right answer. */
function sameDay(s: number, g: Grade): number {
	const k = Math.exp(W[17] * (g - 3 + W[18])) * s ** -W[19];
	return s * (g >= 2 ? Math.max(1, k) : k);
}

const round = (x: number, k: number) => Math.round(x * k) / k;

/** The memory after being asked today. `salt` (its id) shifts long waits a little, so things met together do not all fall due together. */
export function review(m: Mem | undefined, g: Grade, today: string, salt = ''): Mem {
	let s: number, d: number;
	if (!m) { s = W[g - 1]; d = clampD(firstD(g)); }
	else {
		const gone = between(m[2], today);
		s = Math.max(0.001, gone < 1 ? sameDay(m[0], g) : nextS(m[0], m[1], recall(m, today), g));
		d = nextD(m[1], g);
	}
	let wait = Math.max(1, Math.min(LONGEST, Math.round(s)));
	if (wait >= 4) {
		let h = 7;
		for (const c of salt) h = (h * 31 + c.charCodeAt(0)) >>> 0;
		const most = Math.max(1, Math.round(wait * 0.08));
		wait += (h % (2 * most + 1)) - most;
	}
	return [round(s, 100) || 0.01, round(d, 100), today, later(today, wait), (m?.[4] ?? 0) + 1, (m?.[5] ?? 0) + (m && g === 1 && m[0] >= 2 ? 1 : 0)];
}

/** A memory for something known before it was ever asked here (from the old cards, or a unit tested out of). */
export const known = (days: number, today: string): Mem => [days, 5, today, later(today, Math.max(1, Math.round(days))), 0, 0];
