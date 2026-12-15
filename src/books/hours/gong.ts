/**
 * gong.ts - the practice's sounds, made in the browser: a temple gong (a low strike, its partials out of tune
 * with each other and dying slowly, the higher sooner) and a small bell between moves. Scheduled on the audio
 * clock when a move starts, so they sound on time even if the screen has gone dark.
 */
let ctx: AudioContext | null = null;

/** The audio clock, woken by a tap (browsers keep sound asleep until the user does something). */
export function wake(): AudioContext | null {
	if (typeof AudioContext === 'undefined') return null;
	ctx ??= new AudioContext();
	if (ctx.state === 'suspended') void ctx.resume();
	return ctx;
}

/** Strike in `after` seconds; returns a way to call it off. */
export function strike(after: number, kind: 'gong' | 'bell' | 'tap' = 'gong'): () => void {
	const c = wake();
	if (!c) return () => {};
	const t = c.currentTime + Math.max(0, after);
	const out = c.createGain();
	out.gain.value = kind === 'tap' ? 0.18 : kind === 'bell' ? 0.25 : 0.45;
	out.connect(c.destination);
	const [base, ring, partials]: [number, number, number[][]] = kind === 'gong'
		? [98, 9, [[1, 1], [1.52, 0.7], [2.0, 0.45], [2.74, 0.4], [3.46, 0.25], [4.22, 0.18], [5.4, 0.1], [0.5, 0.35]]]
		: [kind === 'bell' ? 523 : 784, kind === 'bell' ? 3.5 : 1.5, [[1, 1], [2.76, 0.4], [5.4, 0.2], [8.9, 0.08]]];
	const nodes: OscillatorNode[] = [];
	for (const [f, a] of partials) {
		const o: OscillatorNode = c.createOscillator(), g: GainNode = c.createGain();
		o.frequency.value = base * f;
		// a gong's pitch sags a touch after the strike
		if (kind === 'gong') { o.frequency.setValueAtTime(base * f * 1.012, t); o.frequency.exponentialRampToValueAtTime(base * f, t + 1.5); }
		const life = ring / Math.sqrt(f);
		g.gain.setValueAtTime(0.0001, t);
		g.gain.exponentialRampToValueAtTime(a, t + (kind === 'gong' ? 0.03 : 0.005));
		g.gain.exponentialRampToValueAtTime(0.0001, t + life);
		o.connect(g).connect(out);
		o.start(t);
		o.stop(t + life + 0.1);
		nodes.push(o);
	}
	return () => { for (const o of nodes) try { o.stop(); } catch { /* already done */ } out.disconnect(); };
}
