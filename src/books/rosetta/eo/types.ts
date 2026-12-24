/** The shape of the Esperanto course: the contract between the lesson content and the app. */

/** One morpheme of a word: prefix, root, suffix or grammatical ending. */
export interface Part { m: string; k: 'pre' | 'root' | 'suf' | 'end' }

/** A word shown with how it is built. The parts' `m` values join to give `w`. */
export interface Built { w: string; parts: Part[]; en: string }

export interface Root { r: string; en: string; note?: string }

export interface Affix { m: string; k: 'pre' | 'suf' | 'end'; means: string; note?: string }

export interface Sentence {
	eo: string;
	en: string;
	/** other accepted Esperanto answers, such as another word order */
	alt?: string[];
	/** other accepted English answers */
	altEn?: string[];
}

export interface Unit {
	id: string;
	title: string;
	/** what the learner can do afterwards, one line */
	aim: string;
	/** short plain explanation, one paragraph per entry */
	explain: string[];
	/** roots and affixes first met here */
	roots: string[];
	affixes: string[];
	words: Built[];
	sentences: Sentence[];
	/** lines to say aloud */
	speak: Sentence[];
}

export interface Course { roots: Root[]; affixes: Affix[]; units: Unit[] }
