/**
 * tongue.ts - what the learning engine needs to know of a language whose words are built from parts. A course
 * (../eo/types.ts) brings the roots, affixes, words and sentences; a Tongue brings the alphabet and the grammar
 * that never changes. Esperanto's is ../eo/tongue.ts. Another regular language would bring its own.
 */
import type { Part } from '../eo/types.ts';
import type { Lang } from '../speak.ts';

/** An ending that finishes a word: its parts in order ("ojn" is o, j, n) and the kind of word it makes. */
export interface Ending { parts: string[]; pos: 'noun' | 'adj' | 'adv' | 'verb' }

/** A set of words made on a grid: every start with every finish (kiu, tiu; kiam, tiam). */
export interface Grid2 {
	starts: { m: string; en: string }[];
	ends: { m: string; en: string }[];
	/** What each says in English, by the whole word. */
	en: Record<string, string>;
	/** Which finishes can take the endings -j and -n, and which only -n. */
	bends: string[]; moves: string[];
}

export interface Tongue {
	lang: Lang;
	name: string;
	/** The letters a keyboard may lack, as buttons. */
	letters: string[];
	/** What was typed, in the language's own letters (cx to ĉ). */
	typed(text: string): string;
	/** Without its accents, to tell a slip of the hat from another word. */
	plain(text: string): string;
	endings: Ending[];
	/** What each ending, taken alone, says: a few words for a label, and a line for when it is mistaken. */
	says: Record<string, { short: string; line: string }>;
	/** Pairs of parts often mistaken for each other, joined by "/", in the order of the alphabet, and how to tell them apart. */
	apart: Record<string, string>;
	/** Endings against which an ending is offered, nearest first. */
	near: Record<string, string[]>;
	/** Verb endings drilled as a set, and the cue for each ("yesterday"). */
	tenses: { m: string; en: string; cue: string }[];
	people: { w: string; en: string }[];
	/** Words that take no ending, and what they mean (a course may add to them). */
	small: Record<string, string>;
	/** Pronouns, which take -n, and -a to become possessives. */
	pronouns: Record<string, string>;
	grid: Grid2;
	/** Affixes the parser knows even before the course reaches them. */
	affixes: { m: string; k: 'pre' | 'suf'; en: string }[];
	/** Words that must keep their place before the next (the, in, not): word order is otherwise free. */
	glue: string[];
	/** What holds a phrase together when phrases move about (see order.ts). */
	flow: {
		/** Words that open a clause and cannot be moved from its head (whether, because, but). */
		openers: string[];
		/** Words that join two of a kind into one phrase (and, or). */
		joins: string[];
		/** Words that belong to what stands before them and lead on to what follows (than, of). */
		links: string[];
		/** Words that follow the one they stress (self, ever). */
		after: string[];
		/** Words that may stand on either side of the one they go with (ĉi tiu, tiu ĉi). */
		floats: string[];
		/** Words before a noun that do not say what it is to the verb (the, only, also). */
		stress: string[];
		numbers: RegExp;
	};
	/** Verb roots nobody does (it rains): asked for without a person. */
	nobody: string[];
	/** Small words that are never part of a longer one (so that a word not yet taught is not cut at them). */
	alone: string[];
	/** The ending that marks what is acted on; a sentence that has it may be put in any order. */
	object: string;
	/** Where the word breaks into syllables, and which carries the stress. */
	syllables(word: string): { parts: string[]; stress: number };
	/** Links between roots in a compound (the o of "ĉefoserĉo"). */
	link: string[];
}

export type Kind = Part['k'];
