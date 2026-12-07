// The home screen icon, painted in code: three books on an oak shelf. Returns a PNG.
import { deflateSync, crc32 } from 'node:zlib';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function icon(size) {
	const art = 48;
	const px = Array.from({ length: art * art }, () => rgb('#17100a'));
	const box = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px[j * art + i] = rgb(c); };
	for (const [x, y, w, c] of [[10, 12, 8, '#34512a'], [19, 9, 9, '#7c2a1c'], [29, 14, 8, '#243a5e']]) {
		box(x, y, w, 36 - y, c);
		for (const at of [y + 2, y + 5, 31]) box(x, at, w, 1, '#f4b942');
		box(x + 2, y + 9, w - 4, 8, '#17100a');
	}
	box(7, 36, 34, 2, '#f4b942');
	box(7, 38, 34, 3, '#6e4626');
	const raw = Buffer.alloc((size * 3 + 1) * size);
	for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) raw.set(px[Math.floor((y * art) / size) * art + Math.floor((x * art) / size)], y * (size * 3 + 1) + 1 + x * 3);
	const chunk = (type, data) => {
		const body = Buffer.concat([Buffer.from(type), data]);
		const out = Buffer.alloc(body.length + 8);
		out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
		return out;
	};
	const head = Buffer.alloc(13);
	head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head.set([8, 2, 0, 0, 0], 8);
	return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
