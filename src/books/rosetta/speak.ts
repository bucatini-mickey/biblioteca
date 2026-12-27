/**
 * speak.ts - Rosetta's voices: each word read aloud by the device's own speech, in a voice of its language.
 * Where the device has none (Welsh on many phones, and nobody ships Latin, Esperanto or Nahuatl), the word is
 * respelt for a related voice that says the same sounds: Welsh and Nahuatl for a Spanish voice (Castilian has
 * Welsh's th, dd and ch), Esperanto for a Polish one (the same consonants, the same stress), Latin in its
 * classical sounds for an Italian one, with the stress marked where the rules put it. Japanese, written here
 * in romaji, is turned into kana so a Japanese voice reads it as Japanese.
 */

import * as Clips from './clips.ts';

export type Lang = 'cy' | 'es' | 'la' | 'eo' | 'ja' | 'nah' | 'ko';
interface Way { tags: string[]; spell?: (t: string) => string; as: string }
const NAMES: Record<Lang, string> = { cy: 'Welsh', es: 'Spanish', la: 'Latin', eo: 'Esperanto', ja: 'Japanese', nah: 'Nahuatl', ko: 'Korean' };

// ---------------------------------------------------------------- stress, for voices that guess it

const VOWELS = 'aeiouáéíóúâêîôûāēīōūŵŷwy';
const ACUTE: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
/** Mark the stress for a Spanish voice where its own rule (a final vowel, n or s: the last but one) would miss it. */
function penult(word: string, isVowel = (c: string) => 'aeiou'.includes(c)): string {
	const groups: [number, number][] = [];
	for (let i = 0; i < word.length; i++) if (isVowel(word[i])) { const s = i; while (i + 1 < word.length && isVowel(word[i + 1])) i++; groups.push([s, i]); }
	if (groups.length < 2 || /[aeiouns]$/.test(word)) return word;
	const [s, e] = groups[groups.length - 2];
	// in a diphthong the open vowel carries it
	let at = s;
	for (let i = s; i <= e; i++) if ('aeo'.includes(word[i])) { at = i; break; }
	return word.slice(0, at) + (ACUTE[word[at]] ?? word[at]) + word.slice(at + 1);
}
const words = (t: string, f: (w: string) => string) => t.toLowerCase().replace(/[a-zâêîôûŵŷáéíóúàèìòùāēīōūĉĝĥĵŝŭ']+/g, f);

// ---------------------------------------------------------------- Welsh, for a Castilian voice

function welsh(t: string): string {
	return words(t, (w) => {
		const syll = (w.match(/[aeiouwyâêîôûŵŷ]+/g) ?? []).length;
		let s = w
			.replace(/[âêîôûŵŷ]/g, (c) => ({ â: 'a', ê: 'e', î: 'i', ô: 'o', û: 'u', ŵ: 'w', ŷ: 'y' })[c]!)
			.replace(/'/g, '')
			.replace(/si(?=[aeiouwy])|sh/g, '§').replace(/ch/g, 'J').replace(/ll/g, 'Z').replace(/th/g, 'T').replace(/dd/g, 'D').replace(/ff/g, 'F').replace(/rh/g, 'R').replace(/ng/g, 'N')
			// w and y: vowels, or w a glide before one
			.replace(/w/g, 'W')
			.replace(/y/g, (_, i: number, all: string) => (syll <= 1 || !/[aeiouyW]/.test(all.slice(i + 1)) ? 'i' : 'e'))
			// u is an ee sound (in the south), but au, eu and ou are diphthongs with an i in them too
			.replace(/u/g, 'i').replace(/W/g, 'u')
			.replace(/c/g, 'k').replace(/g(?=[ei])/g, 'gu').replace(/f/g, 'b').replace(/h/g, 'j');
		s = s.replace(/§/g, 'ch').replace(/J/g, 'j').replace(/Z/g, 'zl').replace(/T/g, 'z').replace(/D/g, 'd').replace(/F/g, 'f').replace(/R/g, 'rr').replace(/N/g, 'ng');
		return penult(s);
	});
}

// ---------------------------------------------------------------- Nahuatl, for a (Mexican) Spanish voice

function nahuatl(t: string): string {
	return words(t, (w) => penult(w.replace(/x/g, 'sh').replace(/tz/g, 'ts').replace(/uh\b/g, 'u').replace(/ll/g, 'l').replace(/z/g, 's')));
}

// ---------------------------------------------------------------- Esperanto, for a Polish voice

/**
 * Polish has every sound Esperanto has and stresses the same syllable, but it reads i as a softener: "mia" comes
 * out as one syllable (mya), "familio" is stressed a syllable early, "si" is said shi and "ci" chi. So an i before
 * a vowel gets the glide that keeps its syllable (mija), and after s, z and c it is written y, which leaves them
 * hard. (Checked against espeak-ng's phonemes for both languages.)
 */
function esperanto(t: string): string {
	return t.toLowerCase().replace(/i(?=[aeiou])/g, 'ij').replace(/([szc])i/g, '$1y').replace(/ĉ/g, 'cz').replace(/ĝ/g, 'dż').replace(/ĥ/g, 'ch').replace(/ĵ/g, 'ż').replace(/ŝ/g, 'sz').replace(/ŭ/g, 'ł').replace(/v/g, 'w');
}
/** The same for a Croatian, Czech or Slovak voice, where there is no Polish one: the sounds are right, the stress is theirs. */
function slavic(t: string): string {
	return t.toLowerCase().replace(/i(?=[aeiou])/g, 'ij').replace(/ĉ/g, 'č').replace(/ĝ/g, 'dž').replace(/ĥ/g, 'h').replace(/ĵ/g, 'ž').replace(/ŝ/g, 'š').replace(/ŭ/g, 'u');
}

// ---------------------------------------------------------------- Latin, classical, for an Italian voice

function latin(t: string): string {
	return t.toLowerCase().replace(/[a-zāēīōūȳ]+/g, (w) => {
		// where the stress falls: two syllables, the first; else the last but one if it is heavy, else the one before
		const marked = w.replace(/ae|au|oe/g, (d) => d[0].toUpperCase() + d[1]);
		const groups: { at: number; heavy: boolean }[] = [];
		for (let i = 0; i < marked.length; i++) {
			const c = marked[i];
			if (!/[aeiouyāēīōūȳAO]/.test(c)) continue;
			if (c === 'u' && marked[i - 1] === 'q') continue;
			const diph = c === 'A' || c === 'O', next = marked.slice(i + (diph ? 2 : 1));
			const heavy = diph || /[āēīōūȳ]/.test(c) || /^[^aeiouyāēīōūȳAO]{2}/.test(next.replace(/^(qu|[ptcbdg][lr])/, 'Q'));
			groups.push({ at: i, heavy });
			if (diph) i++;
		}
		const n = groups.length, stress = n < 3 ? 0 : groups[n - 2].heavy ? n - 2 : n - 3;
		let s = marked;
		// Italian reads the last but one by itself: mark the others
		if (n >= 3 && stress === n - 3) {
			const at = groups[stress].at, plain = s[at].toLowerCase().normalize('NFD')[0];
			s = s.slice(0, at) + ({ a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù', y: 'ì' } as Record<string, string>)[plain] + s.slice(at + 1);
		}
		return s.normalize('NFD').replace(/[̄]/g, '').normalize('NFC')
			.replace(/A/g, 'a').replace(/O/g, 'o').replace(/ae/g, 'ai').replace(/oe/g, 'oi')
			.replace(/ph/g, 'p').replace(/th/g, 't').replace(/ch/g, 'c')
			.replace(/c(?=[eiyèì])/g, 'ch').replace(/g(?=[eiyèì])/g, 'gh').replace(/sc(?=h)/g, 'sc')
			.replace(/v/g, 'u').replace(/j/g, 'i').replace(/y/g, 'i');
	});
}

// ---------------------------------------------------------------- Japanese: romaji to hiragana

const KANA: Record<string, string> = {
	a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お', ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ', sa: 'さ', shi: 'し', si: 'し', su: 'す', se: 'せ', so: 'そ',
	ta: 'た', chi: 'ち', ti: 'ち', tsu: 'つ', tu: 'つ', te: 'て', to: 'と', na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の', ha: 'は', hi: 'ひ', fu: 'ふ', hu: 'ふ', he: 'へ', ho: 'ほ',
	ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も', ya: 'や', yu: 'ゆ', yo: 'よ', ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ', wa: 'わ', wo: 'を', n: 'ん',
	ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご', za: 'ざ', ji: 'じ', zi: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ', da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
	ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ', pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
	kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ', sha: 'しゃ', shu: 'しゅ', she: 'しぇ', sho: 'しょ', cha: 'ちゃ', chu: 'ちゅ', che: 'ちぇ', cho: 'ちょ', nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
	hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ', mya: 'みゃ', myu: 'みゅ', myo: 'みょ', rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ', gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
	ja: 'じゃ', ju: 'じゅ', je: 'じぇ', jo: 'じょ', bya: 'びゃ', byu: 'びゅ', byo: 'びょ', pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ'
};
export function kana(t: string): string {
	const s = t.toLowerCase().replace(/ā/g, 'aa').replace(/ī/g, 'ii').replace(/ū/g, 'uu').replace(/ē/g, 'ee').replace(/ō/g, 'ou');
	let out = '';
	for (let i = 0; i < s.length;) {
		const c = s[i];
		if (!/[a-z]/.test(c)) { out += c === ' ' ? '' : c === '?' ? '？' : c === '!' ? '！' : c === '.' ? '。' : c; i++; continue; }
		// a doubled consonant is a small tsu
		if (c === s[i + 1] && !'aeioun'.includes(c)) { out += 'っ'; i++; continue; }
		if (c === 't' && s.slice(i, i + 3) === 'tch') { out += 'っ'; i++; continue; }
		if (c === 'n' && (s[i + 1] === "'" || !s[i + 1] || !/[aeiouy]/.test(s[i + 1]))) { out += 'ん'; i += s[i + 1] === "'" ? 2 : 1; continue; }
		const hit = [3, 2, 1].map((n) => s.slice(i, i + n)).find((k) => KANA[k]);
		if (hit) { out += KANA[hit]; i += hit.length; } else { out += c; i++; }
	}
	return out;
}

// ---------------------------------------------------------------- Korean: a bare letter said in a syllable

const LEAD = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', VOW = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const syllable = (l: number, v: number) => String.fromCharCode(0xac00 + (l * 21 + v) * 28);
export function hangul(t: string): string {
	if (t.length === 1 && LEAD.includes(t)) return syllable(LEAD.indexOf(t), 0);
	if (t.length === 1 && VOW.includes(t)) return syllable(11, VOW.indexOf(t));
	return t;
}

// ---------------------------------------------------------------- the voices

const WAYS: Record<Lang, Way[]> = {
	cy: [{ tags: ['cy'], as: 'Welsh' }, { tags: ['es-ES', 'es'], spell: welsh, as: 'Spanish' }],
	es: [{ tags: ['es-ES', 'es'], as: 'Spanish' }],
	la: [{ tags: ['la'], as: 'Latin' }, { tags: ['it'], spell: latin, as: 'Italian' }, { tags: ['es'], spell: latin, as: 'Spanish' }],
	eo: [{ tags: ['eo'], as: 'Esperanto' }, { tags: ['pl'], spell: esperanto, as: 'Polish' }, { tags: ['hr', 'cs', 'sk'], spell: slavic, as: 'Slavic' }],
	ja: [{ tags: ['ja'], spell: kana, as: 'Japanese' }],
	nah: [{ tags: ['nah'], as: 'Nahuatl' }, { tags: ['es-MX', 'es-US', 'es'], spell: nahuatl, as: 'Spanish' }],
	ko: [{ tags: ['ko'], spell: hangul, as: 'Korean' }]
};

const synth = () => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis);
/** A voice of the device's: the browser's own, or (inside the Android app, whose web view has none) the phone's. */
interface Voice { name: string; lang: string; localService: boolean; own?: SpeechSynthesisVoice }
/** The Android app's speech, in MainActivity.kt. */
interface Phone { voices(): string; say(id: string, text: string, tag: string, rate: number): void; hush(): void }
const phone = (): Phone | null => { const b = (globalThis as { BibliotecaAndroid?: Partial<Phone> }).BibliotecaAndroid; return b?.say && b.voices ? (b as Phone) : null; };

/** Some engines (Samsung's) give their languages three letters. */
const SHORT: Record<string, string> = { cym: 'cy', wel: 'cy', spa: 'es', lat: 'la', epo: 'eo', jpn: 'ja', kor: 'ko', pol: 'pl', ita: 'it', hrv: 'hr', ces: 'cs', cze: 'cs', slk: 'sk', slo: 'sk' };
let phoneVoices: Voice[] = [];
/** The voices, once the device has listed them (some list them late, and say so). */
function voices(): Voice[] {
	const s = synth();
	const own = s ? s.getVoices().map((v): Voice => ({ name: v.name, lang: v.lang, localService: v.localService, own: v })) : [];
	if (own.length || !phone()) return own;
	if (!phoneVoices.length) phoneVoices = phone()!.voices().split(',').filter(Boolean).map((tag) => { const lang = tag.replace(/^[a-z]{3}(?=-|$)/, (c) => SHORT[c] ?? c); return { name: `phone ${lang}`, lang, localService: true }; });
	return phoneVoices;
}
if (synth()) synth()!.onvoiceschanged = () => { /* listed now: the next tap finds them */ };

/** The better of a language's voices: the natural and online ones read far better than the old local ones. */
function best(tags: string[]): Voice | undefined {
	const score = (v: Voice) => (/natural|neural|online/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
	// (without a connection an online voice says nothing, so one that is on the device comes first)
	const away = typeof navigator !== 'undefined' && navigator.onLine === false;
	const all = voices(), here = away ? all.filter((v) => v.localService) : all;
	for (const list of [here, all]) for (const tag of tags) {
		const found = list.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(tag.toLowerCase()));
		if (found.length) return found.sort((a, b) => score(b) - score(a))[0];
	}
	return undefined;
}

/** How a language will be heard on this device: in its own voice, through another, or not at all. */
export function heard(lang: Lang): { way: Way; voice: Voice } | null {
	for (const way of WAYS[lang]) { const voice = best(way.tags); if (voice) return { way, voice }; }
	return null;
}

/** A line for under the card: which voice reads it. */
export function voiceNote(lang: Lang): string {
	if (Clips.hasPack(lang)) return `Recorded ${NAMES[lang]} voice`;
	if (!synth() && !phone()) return 'This device cannot speak.';
	const h = heard(lang);
	if (!h) return `No ${NAMES[lang]} voice on this device yet.`;
	return h.way.as === NAMES[lang] || h.way.tags.includes(lang) ? `${NAMES[lang]} voice` : `${NAMES[lang]} by a ${h.way.as} voice (close)`;
}

let speaking: SpeechSynthesisUtterance | undefined; // (kept, or Chrome may drop it before its end is told)
let turn = 0;
const ends = new Map<string, () => void>();

/** Stop talking. */
export function hush() { turn++; Clips.stop(); synth()?.cancel(); phone()?.hush(); for (const f of ends.values()) f(); ends.clear(); }

/** Whether a language can be heard here at all: from recordings, or in some voice of the device's. */
export const canHear = (lang: Lang) => Clips.hasPack(lang) || !!heard(lang);
/** Whether this text can be heard here, recorded or read. */
export const canSay = (lang: Lang, text: string) => Clips.hasClip(lang, text) || !!heard(lang);

/** Say a word or phrase (the recording of it, if there is one). Settles when it has been said, with how long that took in seconds. */
export function say(lang: Lang, text: string, slow = false): Promise<number> {
	if (Clips.hasClip(lang, text)) {
		hush();
		const mine = turn;
		// (something else may have been asked for while it was on its way)
		return Clips.clip(lang, text).then((c) => (turn !== mine ? 0 : c ? Clips.play(c, slow ? 0.7 : 1) : read(lang, text, slow)));
	}
	return read(lang, text, slow);
}

/** The same in the device's own voice. */
function read(lang: Lang, text: string, slow: boolean): Promise<number> {
	const h = heard(lang);
	if (!h) return Promise.resolve(0);
	hush();
	const words = h.way.spell ? h.way.spell(text) : text, rate = slow ? 0.6 : 0.85;
	return new Promise((done) => {
		let from = Date.now();
		const id = `s${turn}`;
		const end = () => { clearTimeout(guard); ends.delete(id); done((Date.now() - from) / 1000); };
		// (a voice that never says it has finished must not hold up what comes next)
		const guard = setTimeout(end, 4000 + words.length * 220);
		ends.set(id, end);
		if (h.voice.own) {
			const u = (speaking = new SpeechSynthesisUtterance(words));
			u.voice = h.voice.own;
			u.lang = h.voice.lang;
			u.rate = rate;
			u.onstart = () => { from = Date.now(); };
			u.onend = u.onerror = () => { if (speaking === u) end(); };
			synth()!.speak(u);
		} else {
			(globalThis as { bibliotecaSaid?: (id: string, started: boolean) => void }).bibliotecaSaid = (which, started) => { if (started) { if (which === id) from = Date.now(); } else ends.get(which)?.(); };
			phone()!.say(id, words, h.voice.lang, rate);
		}
	});
}

/** For the tests: what each voice is handed. */
export const respell = { welsh, nahuatl, esperanto, slavic, latin, kana, hangul };
