/**
 * speak.ts - Rosetta's voices: each word read aloud by the device's own speech, in a voice of its language.
 * Where the device has none (Welsh on many phones, and nobody ships Latin, Esperanto or Nahuatl), the word is
 * respelt for a related voice that says the same sounds: Welsh and Nahuatl for a Spanish voice (Castilian has
 * Welsh's th, dd and ch), Esperanto for a Polish one (the same consonants, the same stress), Latin in its
 * classical sounds for an Italian one, with the stress marked where the rules put it. Japanese, written here
 * in romaji, is turned into kana so a Japanese voice reads it as Japanese.
 */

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

function esperanto(t: string): string {
	return t.toLowerCase().replace(/ĉ/g, 'cz').replace(/ĝ/g, 'dż').replace(/ĥ/g, 'ch').replace(/ĵ/g, 'ż').replace(/ŝ/g, 'sz').replace(/ŭ/g, 'ł').replace(/v/g, 'w');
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
	eo: [{ tags: ['eo'], as: 'Esperanto' }, { tags: ['pl'], spell: esperanto, as: 'Polish' }, { tags: ['hr', 'cs', 'sk'], spell: (t) => esperanto(t).replace(/cz/g, 'č').replace(/sz/g, 'š').replace(/dż/g, 'dž').replace(/ż/g, 'ž').replace(/ł/g, 'u').replace(/w/g, 'v'), as: 'Slavic' }],
	ja: [{ tags: ['ja'], spell: kana, as: 'Japanese' }],
	nah: [{ tags: ['nah'], as: 'Nahuatl' }, { tags: ['es-MX', 'es-US', 'es'], spell: nahuatl, as: 'Spanish' }],
	ko: [{ tags: ['ko'], spell: hangul, as: 'Korean' }]
};

const synth = () => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis);
/** The voices, once the device has listed them (some list them late, and say so). */
function voices(): SpeechSynthesisVoice[] {
	const s = synth();
	return s ? s.getVoices() : [];
}
if (synth()) synth()!.onvoiceschanged = () => { /* listed now: the next tap finds them */ };

/** The better of a language's voices: the natural and online ones read far better than the old local ones. */
function best(tags: string[]): SpeechSynthesisVoice | undefined {
	const score = (v: SpeechSynthesisVoice) => (/natural|neural|online/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
	for (const tag of tags) {
		const found = voices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(tag.toLowerCase()));
		if (found.length) return found.sort((a, b) => score(b) - score(a))[0];
	}
	return undefined;
}

/** How a language will be heard on this device: in its own voice, through another, or not at all. */
export function heard(lang: Lang): { way: Way; voice: SpeechSynthesisVoice } | null {
	for (const way of WAYS[lang]) { const voice = best(way.tags); if (voice) return { way, voice }; }
	return null;
}

/** A line for under the card: which voice reads it. */
export function voiceNote(lang: Lang): string {
	if (!synth()) return 'This device cannot speak.';
	const h = heard(lang);
	if (!h) return `No ${NAMES[lang]} voice on this device yet.`;
	return h.way.as === NAMES[lang] || h.way.tags.includes(lang) ? `${NAMES[lang]} voice` : `${NAMES[lang]} by a ${h.way.as} voice (close)`;
}

/** Say a word or phrase. */
export function say(lang: Lang, text: string, slow = false) {
	const s = synth(), h = heard(lang);
	if (!s || !h) return;
	s.cancel();
	const u = new SpeechSynthesisUtterance(h.way.spell ? h.way.spell(text) : text);
	u.voice = h.voice;
	u.lang = h.voice.lang;
	u.rate = slow ? 0.6 : 0.85;
	s.speak(u);
}

/** For the tests: what each voice is handed. */
export const respell = { welsh, nahuatl, esperanto, latin, kana, hangul };
