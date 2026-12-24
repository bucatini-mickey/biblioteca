/**
 * mic.ts - hears you say it: records a take, trims the silence off its ends, and plays it back beside the model.
 * A take lives in memory until the next one; nothing is saved or sent. The microphone is let go as soon as the
 * take is done. Works wherever the browser records (and in the Android app, once it has been allowed).
 */

export interface Take { secs: number; /** loudness along the take, 0 to 1 */ shape: number[]; play(): Promise<void> }
export type Trouble = 'refused' | 'none' | 'failed' | 'silent';
export class MicError extends Error {
	readonly why: Trouble;
	constructor(why: Trouble) { super(why); this.why = why; }
}
export const SAYS: Record<Trouble, string> = {
	refused: 'The microphone is not allowed. Allow it for this page in the browser (or for Library in the phone settings, under Apps), then try again.',
	none: 'No microphone was found on this device.',
	failed: 'The recording did not work. Try again.',
	silent: 'Nothing was heard. Hold it closer, or check the right microphone is chosen.'
};

export const canRecord = () => typeof MediaRecorder !== 'undefined' && !!globalThis.navigator?.mediaDevices?.getUserMedia;

/** Where the voice begins and ends in a run of samples, with a little room each side; null if there is only silence. */
export function voiced(x: Float32Array, rate: number): [number, number] | null {
	const step = Math.max(1, Math.round(rate * 0.02)), loud: number[] = [];
	for (let i = 0; i < x.length; i += step) { let s = 0; const n = Math.min(step, x.length - i); for (let j = 0; j < n; j++) s += x[i + j] ** 2; loud.push(Math.sqrt(s / n)); }
	const top = Math.max(0, ...loud);
	if (top < 0.004) return null;
	const floor = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.1)], gate = Math.max(top * 0.12, Math.min(floor * 2, top * 0.4));
	const first = loud.findIndex((v) => v > gate), last = loud.reduce((at, v, i) => (v > gate ? i : at), first);
	return [Math.max(0, (first - 5) * step), Math.min(x.length, (last + 6) * step)];
}

/** Loudness in `n` steps, the loudest 1. */
export function outline(x: Float32Array, n: number): number[] {
	const out = Array.from({ length: n }, (_, k) => { const a = Math.floor((k * x.length) / n), b = Math.max(a + 1, Math.floor(((k + 1) * x.length) / n)); let s = 0; for (let i = a; i < b; i++) s += x[i] ** 2; return Math.sqrt(s / (b - a)); });
	const top = Math.max(...out) || 1;
	return out.map((v) => v / top);
}

let ctx: AudioContext | undefined;
const audio = () => (ctx ??= new AudioContext());

/** Begin a take (call from a tap). `level` hears how loud it is as it goes. The answer's `stop` ends it. */
export async function record(level: (v: number) => void): Promise<{ stop(): Promise<Take>; drop(): void }> {
	if (!canRecord()) throw new MicError('none');
	const ac = audio();
	void ac.resume();
	let stream: MediaStream;
	try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
	catch (e) { const name = (e as DOMException)?.name; throw new MicError(name === 'NotAllowedError' || name === 'SecurityError' ? 'refused' : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'none' : 'failed'); }
	const free = () => { clearInterval(timer); from.disconnect(); for (const t of stream.getTracks()) t.stop(); };
	const from = ac.createMediaStreamSource(stream), ear = ac.createAnalyser(), buf = new Float32Array(1024);
	ear.fftSize = 1024;
	from.connect(ear);
	const timer = setInterval(() => { ear.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; level(Math.min(1, Math.sqrt(s / buf.length) * 6)); }, 90);
	const parts: Blob[] = [];
	let rec: MediaRecorder;
	try {
		rec = new MediaRecorder(stream);
		rec.ondataavailable = (ev) => { if (ev.data.size) parts.push(ev.data); };
		rec.start();
	} catch { free(); throw new MicError('failed'); }
	return {
		drop() { rec.ondataavailable = null; if (rec.state !== 'inactive') rec.stop(); free(); },
		async stop() {
			await new Promise<void>((done) => { rec.onstop = () => done(); if (rec.state === 'inactive') done(); else rec.stop(); });
			free();
			let whole: AudioBuffer;
			try { whole = await ac.decodeAudioData(await new Blob(parts, { type: rec.mimeType }).arrayBuffer()); } catch { throw new MicError('failed'); }
			const x = whole.getChannelData(0), span = voiced(x, whole.sampleRate);
			if (!span) throw new MicError('silent');
			const cut = x.slice(span[0], span[1]), take = ac.createBuffer(1, cut.length, whole.sampleRate);
			take.copyToChannel(cut, 0);
			return {
				secs: cut.length / whole.sampleRate,
				shape: outline(cut, 96),
				play: () => new Promise<void>((done) => {
					void ac.resume();
					const n = ac.createBufferSource();
					n.buffer = take;
					n.connect(ac.destination);
					n.onended = () => done();
					n.start();
				})
			};
		}
	};
}
