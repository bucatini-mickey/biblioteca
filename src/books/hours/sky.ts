/**
 * sky.ts - the Horarium's scenes, printed like the Reel's (a field of brightness, dithered, a little grain).
 *   day    the whole day as one strip of sky from midnight to midnight over the roofs and bell tower of a
 *          cloister: its light is the sun's real height through the day (for the day of the year, at the
 *          latitude of Britain), dawn and dusk warm, stars where it is dark, the sun or the moon at the present
 *          hour, and a mark on the roofline for each thing in the calendar today
 *   night  for the practice: hills in ink wash, ridge behind ridge with mist between, a pine, and the moon in
 *          its real phase for the night
 */
import { shade } from '../../core/pterm.ts';
import { rng, fbm, hash, tones, type Scene } from '../scene.ts';

const LAT = 52 * (Math.PI / 180);
const COOL = tones('#000000', '#00001a', '#1a1a34', '#1a3470', '#3470b0', '#70b0d0', '#b0d0f0', '#f0f0f0');
const WARM = tones('#000000', '#1a0000', '#341a1a', '#703434', '#b05034', '#f08034', '#f0b070', '#f0f0b0');
const ROOF = [1, shade(1, 2), 13, shade(3, 2), 3, 2, 6];
// ink wash: the Sit leaf's own night greys, darkest first
const WASH = [9, shade(13, 1), 13, shade(14, 2), 14, 11, shade(10, 2), 10];

/** Hours after midnight to a fraction of the day. */
const dayOfYear = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
/** The sun's height in degrees at clock hour t on day d (summer time from April to October). */
export function sunHeight(d: Date, t: number) {
	const dec = (23.44 * Math.PI / 180) * Math.sin((2 * Math.PI * (284 + dayOfYear(d))) / 365), noon = 12 + (d.getMonth() >= 3 && d.getMonth() <= 9 ? 1 : 0);
	return (Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(((t - noon) * 15 * Math.PI) / 180)) * 180) / Math.PI;
}
/** How far through its month the moon is, 0 new, 0.5 full (from a known new moon, 6 Jan 2000 18:14 UT). */
export const moonAge = (d: Date) => ((((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588) + 29.530588) % 29.530588 / 29.530588;

/** The moon at (cx, cy), radius r, lit as it is tonight; `lit` and `dark` are brightnesses. */
function moon(b: { put: (x: number, y: number, v: number, a?: number) => void }, cx: number, cy: number, r: number, age: number, lit: number, dark: number) {
	const k = Math.cos(age * 2 * Math.PI); // the terminator's x as a share of the half-width: 1 new, -1 full
	for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
		if (x * x + y * y > r * r) continue;
		const half = Math.sqrt(r * r - y * y), t = x / (half || 1);
		const on = age < 0.5 ? t > k : t < -k; // waxing lit on the right, waning on the left
		b.put(cx + x, cy + y, on ? lit - 0.06 * (x + y) / r : dark);
	}
}

export function daySky(now: Date, events: number[]): Scene {
	return {
		ramps: [COOL, WARM, ROOF],
		paint(b, seed) {
			const W = b.w, H = b.h, r = rng(seed), roof = Math.round(H * 0.72);
			const tAt = (x: number) => (x / W) * 24, hNow = now.getHours() + now.getMinutes() / 60;
			const height = Array.from({ length: W }, (_, x) => sunHeight(now, tAt(x)));
			for (let x = 0; x < W; x++) {
				const a = height[x], warm = a > -8 && a < 9;
				b.ink = warm ? 1 : 0;
				for (let y = 0; y < roof; y++) {
					const up = 1 - y / roof, glow = warm ? 0.25 * (1 - Math.abs(a) / 9) * (1 - up) : 0;
					b.put(x, y, Math.max(0.04, Math.min(0.95, 0.12 + a / 45 + 0.12 * (1 - up) + glow)));
					if (a < -12 && hash(x, y, seed) > 0.985) b.put(x, y, 0.85);
				}
			}
			// the sun, or the moon, at the present hour
			const nx = (hNow / 24) * W, ny = Math.max(4, roof - 4 - (Math.max(-5, sunHeight(now, hNow)) / 40) * roof);
			b.ink = sunHeight(now, hNow) > 0 ? 1 : 0;
			if (sunHeight(now, hNow) > 0) b.oval(nx, ny, 4, 4, 0.98);
			else moon(b, nx, Math.min(ny, roof * 0.35), 4, moonAge(now), 0.9, 0.12);
			// the cloister roofs: ridges and a bell tower, a lit window or two after dark
			b.ink = 2;
			const tower = W * 0.62;
			for (let x = 0; x < W; x++) {
				const ridge = roof - 3 * Math.abs(((x / 26) % 2) - 1) - (Math.abs(x - tower) < 7 ? (H * 0.45) * (Math.abs(x - tower) < 2 ? 1.15 : 1) : 0);
				for (let y = Math.round(ridge); y < H; y++) b.put(x, y, 0.06 + 0.04 * hash(x >> 2, y >> 2, seed));
			}
			for (let i = 0; i < W / 30; i++) { const x = r() * W; if (height[Math.floor(x)] < 0) { b.put(x, roof + 4, 0.9); b.put(x + 1, roof + 4, 0.9); } }
			// a mark on the roofline for each thing in the calendar, and the present as a thin light line
			for (const t of events) { const x = Math.round((t / 24) * W); for (let y = roof - 6; y < roof + 2; y++) { b.put(x, y, 0.95); b.put(x + 1, y, 0.7); } b.oval(x + 0.5, roof - 7, 2, 2, 0.98); }
			for (let y = 0; y < H; y++) if (y % 3 !== 2) { b.ink = 1; b.put(nx, y, 0.85, 0.6); }
		}
	};
}

export function nightHills(now: Date): Scene {
	return {
		ramps: [WASH],
		grain: 0.12,
		paint(b, seed) {
			const W = b.w, H = b.h, r = rng(seed), mx = W * 0.74, my = H * 0.32, mr = Math.max(4, H * 0.17);
			// the wash of the sky, paler round the moon and toward the horizon
			b.fill((x, y) => 0.18 + 0.28 * (y / H) + 0.3 * Math.max(0, 1 - Math.hypot(x - mx, y - my) / (H * 1.2)) ** 2);
			moon(b, mx, my, mr, moonAge(now), 0.97, 0.3);
			// ridge behind ridge, each a little darker and nearer, mist lying between them
			for (let k = 0; k < 4; k++) {
				const base = H * (0.45 + k * 0.15), tone = 0.62 - k * 0.17, rough = 0.9 + k * 0.5;
				for (let x = 0; x < W; x++) {
					const top = base - H * 0.25 * fbm(x / (90 - k * 15), k * 3.1, seed + k) * rough + H * 0.08;
					for (let y = Math.max(0, Math.round(top)); y < H; y++) b.put(x, y, tone - 0.18 * Math.min(1, (y - top) / (H * 0.12)) * (k < 3 ? 0 : 1) + (y - top < H * 0.15 ? 0.1 * (1 - (y - top) / (H * 0.15)) * (k ? 0 : 1) : 0));
				}
				for (let y = Math.round(base); y < Math.min(H, base + H * 0.12); y++) for (let x = 0; x < W; x++) b.put(x, y, tone + 0.16, 0.35 * (1 - (y - base) / (H * 0.12)));
			}
			// a pine on the near ridge, its boughs in flat layers, as brushed
			const px = W * 0.16, foot = H, tall = H * 0.8;
			b.line(px, foot, px + 2, foot - tall, 0.05, 2);
			for (let i = 0; i < 6; i++) {
				const y = foot - tall * (0.35 + i * 0.12), len = (W * 0.07) * (1 - i * 0.12), d = i % 2 ? 1 : -1;
				for (let j = 0; j < 4; j++) b.line(px + 1, y + j * 0.5, px + 1 + d * len * (1 - j * 0.15), y - 2 + j + r() * 2, 0.05, 1, 0.9);
			}
		}
	};
}
