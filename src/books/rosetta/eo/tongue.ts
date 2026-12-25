/**
 * tongue.ts - Esperanto's grammar as the learning engine reads it: the endings, the 45 table words, pronouns and
 * small words, the hats and how to type them, and where a word is stressed. None of it has exceptions, which is
 * why a few tables are enough.
 */
import type { Tongue, Ending } from '../learn/tongue.ts';

const HATS: Record<string, string> = { c: 'ĉ', g: 'ĝ', h: 'ĥ', j: 'ĵ', s: 'ŝ', u: 'ŭ' };
/** The x-system: cx gx hx jx sx ux for the letters with hats (also c^). Capitals keep their size. */
export const xSystem = (t: string) => t.normalize('NFC').replace(/([cghjsu])[x^]/gi, (_, c: string) => (c === c.toLowerCase() ? HATS[c] : HATS[c.toLowerCase()].toUpperCase()));
const plain = (t: string) => t.normalize('NFD').replace(/[\u0302\u0306]/g, '').normalize('NFC');

const bent = (m: string, pos: Ending['pos']): Ending[] => [[m], [m, 'j'], [m, 'n'], [m, 'j', 'n']].map((parts) => ({ parts, pos }));

const STARTS = [['ki', 'question'], ['ti', 'that one'], ['i', 'some'], ['ĉi', 'every, all'], ['neni', 'no, none']];
const ENDS = [['u', 'person, which one'], ['o', 'thing'], ['a', 'kind'], ['es', 'whose'], ['e', 'place'], ['am', 'time'], ['al', 'reason'], ['el', 'manner'], ['om', 'amount']];
const TABLE = [
	['who, which one', 'what', 'what kind of', 'whose', 'where', 'when', 'why', 'how', 'how much'],
	['that one', 'that thing', 'that kind of', "that one's", 'there', 'then', 'for that reason', 'in that way', 'that much'],
	['someone', 'something', 'some kind of', "someone's", 'somewhere', 'sometime', 'for some reason', 'somehow', 'some amount'],
	['everyone, each', 'everything', 'every kind of', "everyone's", 'everywhere', 'always', 'for every reason', 'in every way', 'all of it'],
	['nobody', 'nothing', 'no kind of', "nobody's", 'nowhere', 'never', 'for no reason', 'in no way', 'none of it']
];

const VOWEL = /[aeiou]/;
/** Split at the vowels: each syllable has just one, and the last but one is stressed. */
function syllables(word: string): { parts: string[]; stress: number } {
	const w = word.toLowerCase(), at: number[] = [];
	for (let i = 0; i < w.length; i++) if (VOWEL.test(w[i])) at.push(i);
	if (at.length < 2) return { parts: [word], stress: 0 };
	const parts: string[] = [];
	let from = 0;
	for (let k = 0; k + 1 < at.length; k++) {
		const between = at[k + 1] - at[k] - 1, cluster = w.slice(at[k] + 1, at[k + 1]);
		// one consonant goes with the vowel after it, as do a stop or f and its l or r; otherwise the cluster is split
		const keep = between <= 1 ? between : /[pbtdkgfvĉĝcĥ][lr]$/.test(cluster) ? 2 : 1;
		const cut = at[k + 1] - keep;
		parts.push(word.slice(from, cut));
		from = cut;
	}
	parts.push(word.slice(from));
	return { parts, stress: parts.length - 2 };
}

export const ESPERANTO: Tongue = {
	lang: 'eo',
	name: 'Esperanto',
	letters: ['ĉ', 'ĝ', 'ĥ', 'ĵ', 'ŝ', 'ŭ'],
	typed: xSystem,
	plain,
	endings: [
		...bent('o', 'noun'), ...bent('a', 'adj'),
		{ parts: ['e'], pos: 'adv' }, { parts: ['e', 'n'], pos: 'adv' },
		...['as', 'is', 'os', 'us', 'u', 'i'].map((m): Ending => ({ parts: [m], pos: 'verb' }))
	],
	says: {
		o: { short: 'thing', line: '-o names a thing.' },
		a: { short: 'describes', line: '-a describes a thing.' },
		e: { short: 'how, where', line: '-e says how, when or where.' },
		j: { short: 'plural', line: '-j is more than one.' },
		n: { short: 'object', line: '-n marks what is acted on (or where to).' },
		as: { short: 'now', line: '-as is now.' },
		is: { short: 'past', line: '-is is past.' },
		os: { short: 'future', line: '-os is still to come.' },
		us: { short: 'would', line: '-us is what would be.' },
		u: { short: 'order, wish', line: '-u is an order or a wish.' },
		i: { short: 'to do', line: '-i is the bare verb: to do.' }
	},
	apart: {
		'as/is': '-as is now, -is is past.', 'as/os': '-as is now, -os is still to come.', 'is/os': '-is is past, -os is still to come.',
		'as/us': '-as happens, -us only would.', 'is/us': '-is happened, -us only would.', 'os/us': '-os will happen, -us only would.',
		'as/i': '-as is someone doing it now; -i is the bare verb, after "want to", "can" and the like.', 'as/u': '-as says it happens; -u asks for it.', 'i/u': '-i is the bare verb; -u is an order or a wish.',
		'a/o': '-o names a thing, -a describes one.', 'a/e': '-a describes a thing, -e describes how it is done.', 'e/o': '-o names a thing, -e says how or where.', 'as/o': '-as makes a verb of it, -o a thing.', 'i/o': '-i makes a verb of it, -o a thing.',
		'e/el': '-e is where, -el is how.', 'am/om': '-am is when, -om is how much.', 'o/u': '-o is a thing, -u a person or one of several.', 'a/u': '-a asks what kind, -u which one.', 'al/am': '-al is why, -am is when.', 'al/el': '-al is why, -el is how.', 'e/es': '-e is where, -es is whose.', 'am/e': '-am is when, -e is where.',
		'ki/ti': 'ki- asks, ti- points.', 'i/ti': 'i- is some, ti- is that.', 'i/ĉi': 'i- is some, ĉi- is every.', 'ti/ĉi': 'ti- is that, ĉi- is every.', 'i/ki': 'i- is some, ki- asks.', 'ki/ĉi': 'ki- asks, ĉi- is every.', 'i/neni': 'i- is some, neni- is none.', 'neni/ĉi': 'neni- is none, ĉi- is every.',
		'ig/iĝ': '-ig- makes it so, -iĝ- becomes so.', 'eg/et': '-eg- is bigger, -et- is smaller.', 'ar/er': '-ar- is a whole group, -er- one piece of it.', 'aĵ/ec': '-aĵ- is a thing, -ec- the quality.', 'ej/uj': '-ej- is a place, -uj- a container.', 'ant/at': '-ant- does it, -at- has it done to it.', 'ist/ul': '-ist- does it for a living, -ul- is that sort of person.', 'il/ist': '-il- is the tool, -ist- the person.'
	},
	near: {
		as: ['is', 'os', 'us', 'i'], is: ['as', 'os', 'us'], os: ['as', 'is', 'us'], us: ['os', 'as', 'u'], u: ['as', 'i', 'us'], i: ['as', 'u', 'o'],
		o: ['a', 'e', 'i'], a: ['o', 'e', 'as'], e: ['a', 'o', 'en'],
		// with -j and -n, the choice is always among the four
		bend: ['', 'j', 'n', 'jn']
	},
	tenses: [
		{ m: 'as', en: 'now', cue: 'now' }, { m: 'is', en: 'past', cue: 'yesterday' }, { m: 'os', en: 'future', cue: 'tomorrow' },
		{ m: 'us', en: 'would', cue: 'if only' }, { m: 'u', en: 'order, wish', cue: 'an order' }, { m: 'i', en: 'to do', cue: 'the bare verb' }
	],
	people: [['mi', 'I'], ['vi', 'you'], ['li', 'he'], ['ŝi', 'she'], ['ĝi', 'it'], ['ni', 'we'], ['ili', 'they']].map(([w, en]) => ({ w, en })),
	small: {
		la: 'the', kaj: 'and', sed: 'but', aŭ: 'or', nek: 'nor', ne: 'no, not', jes: 'yes', ĉu: 'whether; asks yes or no', ke: 'that', se: 'if', ĉar: 'because', do: 'so', ol: 'than', tre: 'very', tro: 'too', pli: 'more', plej: 'most', plu: 'further', nur: 'only', ankaŭ: 'also', eĉ: 'even', jam: 'already', ankoraŭ: 'still, yet', baldaŭ: 'soon', nun: 'now', hodiaŭ: 'today', hieraŭ: 'yesterday', morgaŭ: 'tomorrow', tuj: 'at once', ĵus: 'just now', preskaŭ: 'almost', apenaŭ: 'hardly', almenaŭ: 'at least', ĉi: 'this, near', ajn: 'any, ever', jen: 'here is', for: 'away', kvazaŭ: 'as if', malgraŭ: 'in spite of',
		al: 'to', de: 'of, from', da: 'of (an amount)', el: 'out of', en: 'in', sur: 'on', sub: 'under', super: 'above', apud: 'beside', inter: 'between', antaŭ: 'before, in front of', post: 'after', malantaŭ: 'behind', ĉe: 'at', kun: 'with', sen: 'without', por: 'for', per: 'by means of', pri: 'about', pro: 'because of', tra: 'through', trans: 'across', ĝis: 'until', dum: 'during', ĉirkaŭ: 'around', kontraŭ: 'against', laŭ: 'according to', krom: 'besides', anstataŭ: 'instead of', po: 'at the rate of', je: 'at (a time)', ekster: 'outside', preter: 'past',
		unu: 'one', du: 'two', tri: 'three', kvar: 'four', kvin: 'five', ses: 'six', sep: 'seven', ok: 'eight', naŭ: 'nine', dek: 'ten', cent: 'hundred', mil: 'thousand', ambaŭ: 'both', nul: 'zero', ho: 'oh', ha: 'ah', ve: 'alas', adiaŭ: 'farewell', bis: 'again', des: 'the (more)', ju: 'the (more)'
	},
	pronouns: { mi: 'I', vi: 'you', li: 'he', ŝi: 'she', ĝi: 'it', ni: 'we', ili: 'they', oni: 'one, people', si: 'oneself', ci: 'thou' },
	grid: {
		starts: STARTS.map(([m, en]) => ({ m, en })),
		ends: ENDS.map(([m, en]) => ({ m, en })),
		en: Object.fromEntries(STARTS.flatMap(([s], i) => ENDS.map(([e], j) => [s + e, TABLE[i][j]]))),
		bends: ['u', 'o', 'a'], moves: ['e']
	},
	affixes: ([
		['mal', 'pre', 'the opposite'], ['re', 'pre', 'again, back'], ['ge', 'pre', 'both sexes'], ['ek', 'pre', 'start, sudden'], ['dis', 'pre', 'apart'], ['eks', 'pre', 'former'], ['pra', 'pre', 'long ago'], ['bo', 'pre', 'by marriage'], ['fi', 'pre', 'shameful'], ['mis', 'pre', 'wrongly'],
		['aĉ', 'suf', 'poor, nasty'], ['ad', 'suf', 'goes on'], ['aĵ', 'suf', 'a thing'], ['an', 'suf', 'member'], ['ar', 'suf', 'a group'], ['ĉj', 'suf', 'fond, male'], ['ebl', 'suf', 'can be'], ['ec', 'suf', 'quality'], ['eg', 'suf', 'big, strong'], ['ej', 'suf', 'place'], ['em', 'suf', 'tends to'], ['end', 'suf', 'must be'], ['er', 'suf', 'one piece'], ['estr', 'suf', 'head of'], ['et', 'suf', 'small'], ['id', 'suf', 'offspring'], ['ig', 'suf', 'make so'], ['iĝ', 'suf', 'become'], ['il', 'suf', 'tool'], ['in', 'suf', 'female'], ['ind', 'suf', 'worth it'], ['ing', 'suf', 'holder'], ['ism', 'suf', 'doctrine'], ['ist', 'suf', 'by trade'], ['nj', 'suf', 'fond, female'], ['obl', 'suf', 'times'], ['on', 'suf', 'fraction'], ['op', 'suf', 'together'], ['uj', 'suf', 'container'], ['ul', 'suf', 'person'], ['um', 'suf', 'to do with'],
		['ant', 'suf', 'doing'], ['int', 'suf', 'having done'], ['ont', 'suf', 'about to do'], ['at', 'suf', 'being done'], ['it', 'suf', 'done'], ['ot', 'suf', 'to be done']
	] as const).map(([m, k, en]) => ({ m, k, en })),
	glue: ['la', 'ne', 'tre', 'tro', 'pli', 'plej', 'nur', 'al', 'de', 'da', 'el', 'en', 'sur', 'sub', 'super', 'apud', 'inter', 'antaŭ', 'post', 'malantaŭ', 'ĉe', 'kun', 'sen', 'por', 'per', 'pri', 'pro', 'tra', 'trans', 'ĝis', 'dum', 'ĉirkaŭ', 'kontraŭ', 'laŭ', 'krom', 'anstataŭ', 'po', 'je', 'ekster', 'preter', 'malgraŭ', 'kaj', 'aŭ', 'ke', 'se', 'ĉar', 'ĉi', 'ankaŭ', 'eĉ', 'preskaŭ', 'malpli', 'malplej', 'ju', 'des', 'nek', 'mia', 'via', 'lia', 'ŝia', 'ĝia', 'nia', 'ilia', 'sia'],
	flow: {
		openers: ['ĉu', 'ke', 'se', 'ĉar', 'sed', 'kaj', 'aŭ', 'jen', 'kvankam', 'jes', 'do'], joins: ['kaj', 'aŭ'], links: ['ol', 'da', 'de'], after: ['mem', 'ajn'], floats: ['ĉi'],
		stress: ['la', 'ne', 'nur', 'ankaŭ', 'eĉ', 'preskaŭ', 'nek'], numbers: /^(unu|du|tri|kvar|kvin|ses|sep|ok|naŭ|dek|cent|mil)+$/
	},
	nobody: ['pluv', 'neĝ'],
	alone: ['la', 've', 'ho', 'ha', 'ju', 'des', 'do', 'ke', 'se', 'kaj', 'ĉu', 'ol', 'je', 'da', 'jen', 'aŭ', 'sed', 'nek', 'jes', 'po', 'mi', 'vi', 'li', 'ŝi', 'ĝi', 'ni', 'ili', 'oni', 'si', 'ci', 'ĉi', 'pa'],
	object: 'n',
	syllables,
	link: ['o']
};
