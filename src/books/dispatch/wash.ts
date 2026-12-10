/**
 * wash.ts - the Dispatch's scene: mountains in ink wash, as a sumi painter builds them. Far peaks in the palest
 * wash, nearer ones darker, their feet lost in mist; the ridges brushed with texture strokes (cun) down their
 * flanks; a pine on a near rock. One black ink in four strengths on washi, printed like the Reel's scenes.
 */
import { fbm, type Scene } from '../scene.ts';

// the scroll's own ink and paper: sumi, wash, grey wash, pale wash, washi, fresh paper
const SUMI = [0, 1, 2, 3, 4, 5];

export function mountains(): Scene {
	return {
		ramps: [SUMI],
		grain: 0.1,
		paint(b, seed) {
			const W = b.w, H = b.h;
			b.fill((x, y) => 0.8 - 0.06 * (y / H));
			// three ranges, far to near; each a row of peaks with a mist band across its foot
			for (let k = 0; k < 3; k++) {
				const tone = 0.62 - k * 0.2, base = H * (0.55 + k * 0.18), peaks = 3 + k * 2, lift = H * (0.55 - k * 0.12);
				const crest = (x: number) => {
					let top = base;
					for (let i = 0; i < peaks; i++) {
						const px = ((i + 0.5) / peaks) * W + (fbm(i, k, seed) - 0.5) * (W / peaks), d = Math.abs(x - px) / (W / peaks);
						top = Math.min(top, base - lift * Math.max(0, 1 - d * (1.4 + 0.4 * fbm(i * 3, k, seed))) ** 1.3 * (0.6 + 0.5 * fbm(i, k * 7, seed)));
					}
					return top - 3 * (fbm(x / 9, k, seed) - 0.5);
				};
				for (let x = 0; x < W; x++) {
					const top = crest(x);
					for (let y = Math.max(0, Math.round(top)); y < H; y++) {
						// darkest along the ridge, the wash thinning down the flank into the mist
						const down = (y - top) / (base - top + 6);
						b.put(x, y, Math.min(0.85, tone + 0.3 * Math.max(0, down - 0.2)), y > base - 2 ? Math.max(0, 1 - (y - base + 2) / (H * 0.12)) : 1);
					}
					// texture strokes down the flank
					if (fbm(x / 3, k + 10, seed) > 0.62) for (let j = 2; j < 5 + k * 2; j++) b.put(x + j * 0.4, top + j, Math.max(0, tone - 0.2), 0.7);
				}
			}
			// a pine on a near rock, low on the right
			const px = W * 0.86, foot = H - 1, tall = H * 0.55;
			b.oval(px, foot, W * 0.05, H * 0.1, (dx) => 0.2 + 0.15 * dx);
			b.line(px, foot - 2, px - 3, foot - tall, 0.05, 2);
			for (let i = 0; i < 5; i++) {
				const y = foot - tall * (0.45 + i * 0.13), len = W * 0.035 * (1 - i * 0.12);
				for (let j = 0; j < 3; j++) b.line(px - 2 - i * 0.5, y + j, px - 2 + (i % 2 ? 1 : -1) * len, y + j - 1, 0.1, 1, 0.85);
			}
		}
	};
}
