/** The shape of a graded story or dialogue: the contract between the texts and the reader (../../learn/tales.ts). */

/** One line: Esperanto, English and, in a dialogue, which of `who` says it (0, 1 ...). */
export type TaleLine = readonly [eo: string, en: string, by?: number];

/** What is asked afterwards. `at` is the line the answer is in, counted from 1. */
export type Ask =
	/** A statement in Esperanto, true of the text or not. */
	| { say: string; en: string; ok: boolean; at: number }
	/** A question and its answers, the right one first (they are shuffled when asked). `en` if it is in Esperanto. */
	| { ask: string; en?: string; opts: string[]; at: number };

export interface Tale {
	id: string;
	/** The id of the unit it belongs to: it uses nothing first met later. */
	unit: string;
	title: string;
	en: string;
	/** The speakers of a dialogue; a story has none. */
	who?: string[];
	/** Names of people in it: the only words allowed that are not in the course. */
	names?: string[];
	/** Words made here from known parts that the course itself never shows, and what they mean. */
	built?: Record<string, string>;
	lines: TaleLine[];
	asks: Ask[];
}

export const yes = (say: string, en: string, at: number): Ask => ({ say, en, ok: true, at });
export const no = (say: string, en: string, at: number): Ask => ({ say, en, ok: false, at });
/** Asked in English, or (with `en`) in Esperanto. */
export const ask = (q: string, opts: string[], at: number, en?: string): Ask => ({ ask: q, opts, at, ...(en ? { en } : {}) });
