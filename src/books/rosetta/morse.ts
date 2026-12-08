/**
 * morse.ts - the code, the order it is learned in, and its sound. Letters are heard at full speed from the
 * first (the shape of the sound is what is learned), two to begin with, and another joins when nine in ten
 * of the last twenty were heard right.
 */
export const CODE: Record<string, string> = {
	a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--',
	n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..',
	0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.'
};

export const ORDER = [...'kmuresnaptlwijzfoyvgqhbcdx5923847160'];

export interface Progress { learned: number; last: boolean[] }
export const fresh: Progress = { learned: 2, last: [] };

export const letters = (p: Progress) => ORDER.slice(0, p.learned);

/** The progress after one answer. */
export function heard(p: Progress, right: boolean): Progress {
	const last = [...p.last, right].slice(-20);
	if (last.length === 20 && last.filter(Boolean).length >= 18 && p.learned < ORDER.length) return { learned: p.learned + 1, last: [] };
	return { learned: p.learned, last };
}

/** The next letter to play: the newest comes up more often, and never the same one three times. */
export function pick(p: Progress, before: string[], roll: () => number = Math.random): string {
	const set = letters(p);
	const choose = () => (roll() < 0.3 ? set[set.length - 1] : set[Math.floor(roll() * set.length)]);
	let c = choose();
	for (let n = 0; n < 8 && before.length > 1 && before.slice(-2).every((b) => b === c); n++) c = choose();
	return c;
}

export const decode = (marks: string) => Object.keys(CODE).find((c) => CODE[c] === marks);

/** One dot, in seconds, at 18 words a minute. */
export const UNIT = 1.2 / 18;

let ctx: AudioContext | null = null;
let live: { gain: GainNode; osc: OscillatorNode } | null = null;

function voice() {
	if (typeof AudioContext === 'undefined') return null;
	ctx ??= new AudioContext();
	void ctx.resume();
	const osc = ctx.createOscillator(), gain = ctx.createGain();
	osc.frequency.value = 620;
	gain.gain.value = 0;
	osc.connect(gain).connect(ctx.destination);
	return { ctx, osc, gain };
}

/** Sound a letter's dots and dashes. Call from a tap, so that a phone allows sound. */
export function play(marks: string) {
	const v = voice();
	if (!v) return;
	let t = v.ctx.currentTime + 0.05;
	for (const mark of marks) {
		const long = mark === '-' ? 3 * UNIT : UNIT;
		// (eased on and off over a few thousandths, or the tone clicks)
		v.gain.gain.setValueAtTime(0, t);
		v.gain.gain.linearRampToValueAtTime(0.25, t + 0.005);
		v.gain.gain.setValueAtTime(0.25, t + long - 0.005);
		v.gain.gain.linearRampToValueAtTime(0, t + long);
		t += long + UNIT;
	}
	v.osc.start();
	v.osc.stop(t + 0.05);
}

/** The key held down: a tone until released. */
export function tone(down: boolean) {
	if (down) {
		const v = voice();
		if (!v) return;
		v.gain.gain.linearRampToValueAtTime(0.25, v.ctx.currentTime + 0.005);
		v.osc.start();
		live = v;
	} else if (live && ctx) {
		live.gain.gain.setValueAtTime(0.25, ctx.currentTime);
		live.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.008);
		live.osc.stop(ctx.currentTime + 0.02);
		live = null;
	}
}
