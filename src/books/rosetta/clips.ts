/**
 * clips.ts - recorded speech, where a language has some: a list of where each phrase is (voice/<lang>.json) and the
 * clips end to end in files of a few hundred kilobytes (voice/<lang>-00.bin ...), each fetched the first time
 * something in it is said. All of it is made by tools/make-voice.py. A phrase without a clip, or one that cannot be
 * fetched, falls back to the device's own voice.
 */
import { outline, voiced } from './mic.ts';

interface Pack { type: string; made: string; at: Record<string, [file: number, from: number, size: number]>; files: Map<number, Promise<ArrayBuffer | null>> }
const packs = new Map<string, Pack>(), loading = new Map<string, Promise<void>>();

/** A phrase as the list has it: no capitals, no stops, single spaces. */
export const keyOf = (t: string) => t.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}' -]/gu, '').replace(/\s+/g, ' ').trim();

/** Fetch the list of a language's recordings, once. */
export function load(lang: string): Promise<void> {
	let p = loading.get(lang);
	if (!p) loading.set(lang, p = (async () => {
		try {
			if (typeof fetch === 'undefined' || typeof document === 'undefined') return;
			const list = await fetch(`voice/${lang}.json`);
			if (list.ok) packs.set(lang, { ...await list.json() as Omit<Pack, 'files'>, files: new Map() });
		} catch { /* no recordings here */ }
	})());
	return p;
}

function file(lang: string, p: Pack, n: number): Promise<ArrayBuffer | null> {
	let f = p.files.get(n);
	if (!f) {
		p.files.set(n, f = fetch(`voice/${lang}-${String(n).padStart(2, '0')}.bin?${p.made}`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
		// (one that did not come is asked for again next time)
		void f.then((b) => { if (!b) p.files.delete(n); });
	}
	return f;
}

export const hasPack = (lang: string) => packs.has(lang);
export const hasClip = (lang: string, text: string) => Object.hasOwn(packs.get(lang)?.at ?? {}, keyOf(text));
/** The recording of a phrase, if there is one and it can be had. */
export async function clip(lang: string, text: string): Promise<Blob | null> {
	const p = packs.get(lang);
	if (!p || !hasClip(lang, text)) return null;
	const [n, from, size] = p.at[keyOf(text)], body = await file(lang, p, n);
	return body && new Blob([body.slice(from, from + size)], { type: p.type });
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
	const sound = await clip(lang, text);
	if (!sound) return null;
	try {
		const b = await (ctx ??= new AudioContext()).decodeAudioData(await sound.arrayBuffer()), x = b.getChannelData(0), span = voiced(x, b.sampleRate);
		return span && { shape: outline(x.slice(span[0], span[1]), 96), secs: (span[1] - span[0]) / b.sampleRate };
	} catch { return null; }
}
