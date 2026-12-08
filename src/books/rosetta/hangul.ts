/**
 * hangul.ts - the Korean alphabet, Hangeul: its letters (jamo), how they stack into syllable blocks, and a
 * first set of words to read. Romanisation is the Revised Romanisation used on Korean signs.
 *
 * The letters were drawn from what they stand for. A consonant is the shape of the mouth saying it (ㄱ the
 * tongue's back raised to the palate, ㄴ its tip on the ridge, ㅁ closed lips, ㅅ a tooth, ㅇ the open
 * throat); a stroke more makes it harder (ㄱ to ㅋ). A vowel is built from heaven (a dot), earth (ㅡ) and
 * man (ㅣ). A block is read top left to bottom right: first consonant, vowel, then any last consonant.
 */
import type { Word } from './cards.ts';

export interface Jamo { j: string; r: string; how: string; kind: 'consonant' | 'vowel' }

export const JAMO: Jamo[] = [
	{ j: 'ㄱ', r: 'g / k', how: 'the back of the tongue raised to the palate', kind: 'consonant' },
	{ j: 'ㄴ', r: 'n', how: 'the tongue tip on the ridge behind the teeth', kind: 'consonant' },
	{ j: 'ㅁ', r: 'm', how: 'the lips closed: a mouth', kind: 'consonant' },
	{ j: 'ㅅ', r: 's', how: 'a tooth', kind: 'consonant' },
	{ j: 'ㅇ', r: 'silent / ng', how: 'the open throat; silent at the start of a block', kind: 'consonant' },
	{ j: 'ㄷ', r: 'd / t', how: 'ㄴ with a stroke on top', kind: 'consonant' },
	{ j: 'ㅂ', r: 'b / p', how: 'ㅁ with two strokes up', kind: 'consonant' },
	{ j: 'ㅈ', r: 'j', how: 'ㅅ with a stroke on top', kind: 'consonant' },
	{ j: 'ㄹ', r: 'r / l', how: 'the tongue flicking: r between vowels, l at the end', kind: 'consonant' },
	{ j: 'ㅎ', r: 'h', how: 'ㅇ with two strokes: breath from the throat', kind: 'consonant' },
	{ j: 'ㅋ', r: 'k', how: 'ㄱ and a stroke: k with a puff of air', kind: 'consonant' },
	{ j: 'ㅌ', r: 't', how: 'ㄷ and a stroke: t with a puff of air', kind: 'consonant' },
	{ j: 'ㅍ', r: 'p', how: 'ㅂ turned and stroked: p with a puff of air', kind: 'consonant' },
	{ j: 'ㅊ', r: 'ch', how: 'ㅈ and a stroke: ch with a puff of air', kind: 'consonant' },
	{ j: 'ㄲ', r: 'kk', how: 'ㄱ doubled: tense, no air', kind: 'consonant' },
	{ j: 'ㄸ', r: 'tt', how: 'ㄷ doubled: tense, no air', kind: 'consonant' },
	{ j: 'ㅃ', r: 'pp', how: 'ㅂ doubled: tense, no air', kind: 'consonant' },
	{ j: 'ㅆ', r: 'ss', how: 'ㅅ doubled: tense', kind: 'consonant' },
	{ j: 'ㅉ', r: 'jj', how: 'ㅈ doubled: tense', kind: 'consonant' },
	{ j: 'ㅣ', r: 'i', how: 'man standing: ee', kind: 'vowel' },
	{ j: 'ㅡ', r: 'eu', how: 'the flat earth: lips spread, a tight u', kind: 'vowel' },
	{ j: 'ㅏ', r: 'a', how: 'heaven east of man: ah', kind: 'vowel' },
	{ j: 'ㅓ', r: 'eo', how: 'heaven west of man: an open aw', kind: 'vowel' },
	{ j: 'ㅗ', r: 'o', how: 'heaven above earth: oh', kind: 'vowel' },
	{ j: 'ㅜ', r: 'u', how: 'heaven below earth: oo', kind: 'vowel' },
	{ j: 'ㅑ', r: 'ya', how: 'ㅏ with a second dot: y added', kind: 'vowel' },
	{ j: 'ㅕ', r: 'yeo', how: 'ㅓ with a second dot', kind: 'vowel' },
	{ j: 'ㅛ', r: 'yo', how: 'ㅗ with a second dot', kind: 'vowel' },
	{ j: 'ㅠ', r: 'yu', how: 'ㅜ with a second dot', kind: 'vowel' },
	{ j: 'ㅐ', r: 'ae', how: 'ㅏ and ㅣ: as in bed', kind: 'vowel' },
	{ j: 'ㅔ', r: 'e', how: 'ㅓ and ㅣ: now said as ㅐ', kind: 'vowel' },
	{ j: 'ㅒ', r: 'yae', how: 'ㅑ and ㅣ', kind: 'vowel' },
	{ j: 'ㅖ', r: 'ye', how: 'ㅕ and ㅣ', kind: 'vowel' },
	{ j: 'ㅘ', r: 'wa', how: 'ㅗ then ㅏ', kind: 'vowel' },
	{ j: 'ㅙ', r: 'wae', how: 'ㅗ then ㅐ', kind: 'vowel' },
	{ j: 'ㅚ', r: 'oe', how: 'ㅗ then ㅣ: said we', kind: 'vowel' },
	{ j: 'ㅝ', r: 'wo', how: 'ㅜ then ㅓ', kind: 'vowel' },
	{ j: 'ㅞ', r: 'we', how: 'ㅜ then ㅔ', kind: 'vowel' },
	{ j: 'ㅟ', r: 'wi', how: 'ㅜ then ㅣ', kind: 'vowel' },
	{ j: 'ㅢ', r: 'ui', how: 'ㅡ then ㅣ', kind: 'vowel' }
];

/** Words to read, in an order that brings in a few letters at a time. */
export const WORDS: Word[] = [
	['나무', 'namu', 'tree'], ['바다', 'bada', 'sea'], ['나비', 'nabi', 'butterfly'], ['비', 'bi', 'rain'], ['차', 'cha', 'tea'],
	['물', 'mul', 'water'], ['불', 'bul', 'fire'], ['달', 'dal', 'moon'], ['산', 'san', 'mountain'], ['눈', 'nun', 'snow; eye'],
	['새', 'sae', 'bird'], ['길', 'gil', 'path'], ['집', 'jip', 'house'], ['밥', 'bap', 'rice; a meal'], ['책', 'chaek', 'book'],
	['별', 'byeol', 'star'], ['숲', 'sup', 'forest'], ['꽃', 'kkot', 'flower'], ['바람', 'baram', 'wind'], ['하늘', 'haneul', 'sky'],
	['사랑', 'sarang', 'love'], ['마음', 'maeum', 'heart, mind'], ['오늘', 'oneul', 'today'], ['내일', 'naeil', 'tomorrow'], ['시간', 'sigan', 'time'],
	['친구', 'chingu', 'friend'], ['버섯', 'beoseot', 'mushroom'], ['고양이', 'goyangi', 'cat'], ['앵무새', 'aengmusae', 'parrot'], ['커피', 'keopi', 'coffee'],
	['김치', 'gimchi', 'kimchi'], ['영화', 'yeonghwa', 'film'], ['음악', 'eumak', 'music'], ['서울', 'seoul', 'Seoul'], ['한국', 'hanguk', 'Korea'],
	['한글', 'hangeul', 'the Korean alphabet'], ['네', 'ne', 'yes'], ['아니요', 'aniyo', 'no'], ['안녕', 'annyeong', 'hi; bye (to a friend)'], ['감사합니다', 'gamsahamnida', 'thank you']
].map(([t, r, en]) => ({ id: `ko-${r}`, t, en, n: r }));

/** The letters as cards: the letter on the front, its sound and how it was drawn on the back. */
export const LETTERS: Word[] = JAMO.map((x) => ({ id: `jamo-${x.r}`, t: x.j, en: x.r, n: x.how }));

const FIRST = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const VOWEL = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const LAST = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

/** A block taken apart: [first consonant, vowel, last consonant or ''], or null if it is not a syllable. */
export function apart(block: string): [string, string, string] | null {
	const n = block.codePointAt(0)! - 0xac00;
	if (n < 0 || n > 11171) return null;
	return [FIRST[Math.floor(n / 588)], VOWEL[Math.floor((n % 588) / 28)], LAST[n % 28]];
}

/** How a block is laid out: a tall vowel (ㅏ ㅣ) stands right of the consonant, a flat one (ㅗ ㅡ) under it. */
export function layout(vowel: string): string {
	return 'ㅗㅛㅜㅠㅡ'.includes(vowel) ? 'consonant over vowel' : 'ㅘㅙㅚㅝㅞㅟㅢ'.includes(vowel) ? 'consonant over and beside a joined vowel' : 'consonant beside vowel';
}

/** Every character the course draws, for tools/make-kanji.mjs. */
export const GLYPHS = [...new Set([...JAMO.map((x) => x.j), ...WORDS.flatMap((w) => [...w.t]), ...WORDS.flatMap((w) => [...w.t].flatMap((b) => apart(b) ?? []))].filter(Boolean))].join('');
