/**
 * theirs.ts - a visitor's own Letterboxd export, read on their device and never sent anywhere: the films they have
 * seen, so the public ledger's picks can leave them out. Takes the export as it comes (a .zip) or its watched.csv
 * or ratings.csv on its own.
 */

/** A film as both ledgers can name it. */
export const filmKey = (t: string, y: number | string) => `${t.trim().toLowerCase()}|${y}`;

/** RFC 4180 rows (quoted fields may hold commas, quotes and line breaks). */
function csv(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [], f = '', q = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
		if (c === '"') q = true;
		else if (c === ',') { row.push(f); f = ''; }
		else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
		else f += c;
	}
	if (f || row.length) { row.push(f); rows.push(row); }
	return rows;
}

/** The films named in a Letterboxd CSV (it has Name and Year columns). */
function films(text: string): string[] {
	const [head, ...rows] = csv(text);
	const n = head?.indexOf('Name') ?? -1, y = head?.indexOf('Year') ?? -1;
	if (n < 0 || y < 0) return [];
	return rows.filter((r) => r[n]).map((r) => filmKey(r[n], r[y]));
}

/** The files wanted from a zip, unpacked (stored or deflated). */
async function unzip(buf: ArrayBuffer, want: (name: string) => boolean): Promise<string[]> {
	const v = new DataView(buf), bytes = new Uint8Array(buf), text = new TextDecoder();
	let end = buf.byteLength - 22;
	while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
	if (end < 0) throw new Error('not a zip');
	const out: string[] = [];
	for (let i = 0, p = v.getUint32(end + 16, true), n = v.getUint16(end + 10, true); i < n; i++) {
		if (v.getUint32(p, true) !== 0x02014b50) break;
		const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), el = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true);
		const name = text.decode(bytes.subarray(p + 46, p + 46 + nl));
		p += 46 + nl + el + cl;
		if (!want(name)) continue;
		const data = bytes.subarray(at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true)).subarray(0, size);
		out.push(method === 0 ? text.decode(data) : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
	}
	return out;
}

/** Every film the visitor has logged, from their export or one of its CSV files. */
export async function theirFilms(file: File): Promise<Set<string>> {
	const texts = /\.zip$/i.test(file.name) ? await unzip(await file.arrayBuffer(), (n) => /^(watched|ratings|diary)\.csv$/.test(n)) : [await file.text()];
	const seen = new Set(texts.flatMap(films));
	if (!seen.size) throw new Error('no films in that file');
	return seen;
}
