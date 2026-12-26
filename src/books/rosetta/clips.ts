/**
 * clips.ts - recorded speech, where a language has some: one file of clips end to end (voice/<lang>.bin) and a list
 * of where each phrase begins (voice/<lang>.json), made by tools/make-voice.py. A phrase without a clip, or a device
 * that has not got them, falls back to the device's own voice.
 */
import { outline, voiced } from './mic.ts';

interface Pack { type: string; at: Record<string, [from: number, size: number]>; body: ArrayBuffer }
const packs = new Map<string, Pack>(), loading = new Map<string, Promise<void>>();

/** A phrase as the list has it: no capitals, no stops, single spaces. */
export const keyOf = (t: string) => t.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}' -]/gu, '').replace(/\s+/g, ' ').trim();

/** Fetch a language's recordings, once. */
export function load(lang: string): Promise<void> {
	let p = loading.get(lang);
	if (!p) loading.set(lang, p = (async () => {
		try {
			if (typeof fetch === 'undefined' || typeof document === 'undefined') return;
			const list = await fetch(`voice/${lang}.json`);
			if (!list.ok) return;
			const head = await list.json() as Omit<Pack, 'body'> & { made: string };
			const body = await fetch(`voice/${lang}.bin?${head.made}`);
			if (body.ok) packs.set(lang, { ...head, body: await body.arrayBuffer() });
		} catch { /* no recordings here */ }
	})());
	return p;
}

export const hasPack = (lang: string) => packs.has(lang);
/** The recording of a phrase, if there is one. */
export function clip(lang: string, text: string): Blob | null {
	const p = packs.get(lang), at = p?.at[keyOf(text)];
	return p && at ? new Blob([p.body.slice(at[0], at[0] + at[1])], { type: p.type }) : null;
}

let playing: { audio: HTMLAudioElement; end: () => void } | undefined;
export function stop() { const was = playing; playing = undefined; was?.audio.pause(); was?.end(); }

/** Play a clip to its end, or until another begins. Slower keeps its pitch. Settles with how long it is, in seconds. */
export function play(sound: Blob, rate = 1): Promise<number> {
	stop();
	return new Promise((done) => {
		const url = URL.createObjectURL(sound), audio = new Audio(url);
		let over = false;
		const end = () => { if (over) return; over = true; URL.revokeObjectURL(url); done(Number.isFinite(audio.duration) ? audio.duration / rate : 0); };
		playing = { audio, end };
		audio.preservesPitch = true;
		audio.playbackRate = rate;
		audio.onended = audio.onerror = end;
		audio.play().catch(end);
	});
}

let ctx: AudioContext | undefined;
/** The loudness and length of a phrase's clip, for laying beside the learner's own. */
export async function shapeOf(lang: string, text: string): Promise<{ shape: number[]; secs: number } | null> {
	const sound = clip(lang, text);
	if (!sound) return null;
	try {
		const b = await (ctx ??= new AudioContext()).decodeAudioData(await sound.arrayBuffer()), x = b.getChannelData(0), span = voiced(x, b.sampleRate);
		return span && { shape: outline(x.slice(span[0], span[1]), 96), secs: (span[1] - span[0]) / b.sampleRate };
	} catch { return null; }
}
