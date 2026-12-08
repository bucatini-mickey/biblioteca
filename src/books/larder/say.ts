/**
 * say.ts - the larder told in plain words. "I now have maybe half a can of coconut milk", "out of eggs and
 * milk", "bought 6 eggs, best before friday", "used 200 g flour". Each sentence becomes statements about
 * foods; the model decides what they change.
 *
 * A statement is one of:
 *   have  what there is now (a sighting: it corrects the reckoning)
 *   out   there is none (a sighting of nothing)
 *   low   nearly gone (a rough sighting)
 *   add   more came in (bought, given)
 *   use   some went (eaten, cooked with, binned)
 */
import L from './logic.cjs';

export type Verb = 'have' | 'out' | 'low' | 'add' | 'use';
export interface Said {
	verb: Verb;
	key: string;
	name: string;
	/** null: an amount was not said ("some", "a bit"). */
	qty: number | null;
	unit: string | null;
	/** Hedged ("maybe", "about", "-ish") or vague. */
	rough: boolean;
	/** A best-before said with it: a day (yyyy-mm-dd), or undefined. */
	expires?: string;
}

const UNITS: [RegExp, string][] = [
	[/^(cans?|tins?)$/, 'tins'], [/^jars?$/, 'jars'], [/^bottles?$/, 'bottles'], [/^(packs?|packets?)$/, 'packs'],
	[/^bags?$/, 'bags'], [/^box(es)?$/, 'boxes'], [/^pots?$/, 'pots'], [/^tubs?$/, 'tubs'], [/^cartons?$/, 'cartons'],
	[/^bunch(es)?$/, 'bunches'], [/^heads?$/, 'heads'], [/^cloves?$/, 'cloves'], [/^(loaf|loaves)$/, 'loaves'],
	[/^slices?$/, 'slices'], [/^blocks?$/, 'blocks'], [/^pints?$/, 'pints'], [/^portions?$/, 'portions'],
	[/^(g|grams?|gr)$/, 'g'], [/^(kg|kilos?|kilograms?)$/, 'kg'], [/^(ml|millilit(re|er)s?)$/, 'ml'], [/^(l|lit(re|er)s?)$/, 'l']
];
const unitOf = (w: string) => UNITS.find(([re]) => re.test(w))?.[1] ?? null;

const NUMBERS: Record<string, number> = {
	one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
	dozen: 12, half: 0.5, halves: 0.5, quarter: 0.25, quarters: 0.25, third: 1 / 3, thirds: 1 / 3, couple: 2, pair: 2, few: 3
};
/** Words that say an amount without a number. */
const VAGUE = /^(some|bit|little|lots|plenty|load|loads|bunch-of|handful|splash|drop|smidge|tad)$/;
const HEDGE = /\b(maybe|perhaps|about|around|roughly|approx(imately)?|probably|nearly|almost|i think|i guess|or so|ish|give or take)\b|~/;
const FILLER = new Set(['i', 'we', 'ive', 'weve', 'were', 'im', 'were', 'youre', 'theyre', 'now', 'just', 'still', 'also', 'the', 'my', 'our', 'of', 'a', 'an', 'and', 'left', 'more',
	'please', 'some', 'got', 'have', 'has', 'is', 'are', 'there', 'theres', 'its', 'it', 'that', 'this', 'in', 'only', 'x', 'very', 'really',
	'fresh', 'new', 'another', 'extra', 'whole', 'full', 'open', 'opened', 'remaining', 'over', 'with', 'for', 'to', 'me', 'us', 'all']);
const PLACE = /\b(in|from) (the )?(fridge|freezer|cupboard|pantry|larder|cellar|garage|shed|cabinet)\b/g;

const VERBS: [RegExp, Verb][] = [
	[/\b(ran out of|run out of|out of|no more|none left|nothing left|used up|used the last( of)?|finished( off)?( the)?|threw (out|away)|binned)\b/, 'out'],
	[/\b(gone|all gone|finished|empty)\s*$/, 'out'],
	[/^\s*no\b/, 'out'],
	[/\b(low on|running low( on)?|nearly out( of)?|almost out( of)?|last of the|last bit of|not much)\b/, 'low'],
	[/\b(ive got|weve got|i have got|got left)\b/, 'have'],
	[/\b(used|ate|eaten|drank|drunk|cooked with|cooked|took|had)\b/, 'use'],
	[/\b(bought|got|picked up|added|got in|brought home|was given|given|another|extra|plus|more)\b/, 'add'],
	[/\b(have|has|ive got|weve got|i have got|there is|theres|there are|got left|left|still)\b/, 'have']
];

/** Days for "friday", "tomorrow", "in 3 days", "12/12". */
function when(t: string, today: Date): string | undefined {
	const at = (n: number) => L.dayStr(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n));
	if (/\btoday\b/.test(t)) return at(0);
	if (/\btomorrow\b/.test(t)) return at(1);
	let m = t.match(/\b(?:in )?(\d{1,3}) ?d(?:ays?)?\b/);
	if (m) return at(Number(m[1]));
	m = t.match(/\b(\d{1,2})[/.](\d{1,2})\b/);
	if (m) {
		const month = Number(m[2]) - 1, day = Number(m[1]);
		let year = today.getFullYear();
		if (new Date(year, month, day).getTime() < today.getTime() - 31 * 86400000) year++;
		const d = new Date(year, month, day);
		return d.getMonth() === month ? L.dayStr(d) : undefined;
	}
	const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
	const i = days.findIndex((d) => new RegExp(`\\b${d.slice(0, 3)}(${d.slice(3)})?\\b`).test(t));
	if (i >= 0) return at(((i - today.getDay() + 7) % 7) || 7);
	if (/\bnext week\b/.test(t)) return at(7);
	return undefined;
}

/** One food's words: its amount, unit and name. */
function food(part: string): { qty: number | null; unit: string | null; name: string; rough: boolean } | null {
	let s = ' ' + part + ' ';
	let qty: number | null = null, unit: string | null = null, vague = false, approx = false;
	// numbers glued to units: 500g, 1.5l, 2x
	s = s.replace(/(\d+(?:\.\d+)?)\s?(g|kg|ml|l)\b/, (_, n, u) => { qty = Number(n); unit = u; return ' '; });
	if (qty === null) {
		const frac = s.match(/\b(\d+) (\d)\/(\d)\b/) ?? null;
		const simple = s.match(/\b(\d)\/(\d)\b/);
		const num = s.match(/\b(\d+(?:\.\d+)?)\b/);
		if (frac) { qty = Number(frac[1]) + Number(frac[2]) / Number(frac[3]); s = s.replace(frac[0], ' '); }
		else if (simple) { qty = Number(simple[1]) / Number(simple[2]); s = s.replace(simple[0], ' '); }
		else if (num) { qty = Number(num[1]); s = s.replace(num[0], ' '); }
	}
	const words = s.trim().split(/\s+/).filter(Boolean);
	const kept: string[] = [];
	let whole: number | null = null, part_: number | null = null;
	for (let i = 0; i < words.length; i++) {
		const w = words[i];
		if (w === 'and' && i > 0 && /^(a|an|one)$/.test(words[i + 1] ?? '') && /^(half|quarter|third)$/.test(words[i + 2] ?? '')) continue;
		if (NUMBERS[w] !== undefined && qty === null) {
			const n = NUMBERS[w];
			if (n < 1) part_ = (part_ ?? 0) + n;
			else whole = (whole ?? 0) + n;
			if (w === 'few' || w === 'couple') approx = true;
			continue;
		}
		if ((w === 'a' || w === 'an') && qty === null && whole === null && part_ === null && /^(half|quarter|third|couple|pair|few|dozen|bit|little|handful|splash)$/.test(words[i + 1] ?? '') === false) {
			whole = 1;
			continue;
		}
		if (VAGUE.test(w)) { vague = true; continue; }
		const u = unitOf(w);
		if (u && !unit) { unit = u; continue; }
		if (FILLER.has(w) || unitOf(w)) continue;
		kept.push(w);
	}
	if (qty === null && (whole !== null || part_ !== null)) qty = (whole ?? 0) + (part_ ?? 0);
	// "three quarters": the number words multiply rather than add
	if (/\bthree quarters\b/.test(s)) qty = 0.75;
	else if (/\btwo thirds\b/.test(s)) qty = 2 / 3;
	const name = kept.join(' ').replace(/-ish$/, '').trim();
	if (!name) return null;
	return { qty: vague && !approx ? null : qty, unit, name, rough: vague || approx };
}

/** Everything a sentence says, in order. */
export function hear(text: string, today: Date): Said[] {
	const out: Said[] = [];
	const clauses = text.toLowerCase().replace(/½/g, ' 1/2 ').replace(/¼/g, ' 1/4 ').replace(/[’']/g, '').replace(/-ish\b/g, ' ish')
		.split(/[.;!\n]+|,?\s+but\s+|,?\s+then\s+/).map((c) => c.trim()).filter(Boolean);
	let last: Verb | null = null;
	for (let clause of clauses) {
		// a best-before belongs to every food in its clause
		let expires: string | undefined;
		clause = clause.replace(/\b(best before|use by|bb|expires?( on)?|good (until|till)|until|till|goes off( on)?|off by)\b(.*)$/, (_, _a, _b, _c, _d, rest) => {
			expires = when(rest, today);
			return ' ';
		});
		const rough = HEDGE.test(clause);
		clause = clause.replace(HEDGE, ' ').replace(PLACE, ' ').replace(/\s+/g, ' ').trim();
		for (let piece of clause.split(/\s*,\s*|\s+and\s+(?!a (?:half|quarter|third)\b)|\s*&\s*|\s+plus\s+/)) {
			// each food may say its own verb; one that does not takes the one before
			let verb: Verb | null = null;
			for (const [re, v] of VERBS) {
				if (!re.test(piece)) continue;
				verb = v;
				piece = piece.replace(re, ' ');
				break;
			}
			verb ??= last ?? 'add';
			last = verb;
			const f = food(piece.replace(/\b(nearly|almost|ish)\b/g, ' '));
			if (!f) continue;
			const key = L.canonKey(f.name);
			if (!key) continue;
			out.push({ verb, key, name: L.displayName(key, f.name), qty: f.qty, unit: f.unit, rough: rough || f.rough, ...(expires ? { expires } : {}) });
		}
	}
	return out;
}
