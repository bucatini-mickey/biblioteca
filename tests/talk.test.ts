import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Grid } from '../src/core/pterm.ts';
import { find, forget } from '../src/core/widgets.ts';
import { Store, memoryLocal } from '../src/store/store.ts';
import { rosettaBook } from '../src/books/rosetta/page.ts';
import { SCENES, lines } from '../src/books/rosetta/talk/scenes.ts';
import { keyOf } from '../src/books/rosetta/clips.ts';
import type { Host } from '../src/shell/book.ts';

const isMe = (q: (typeof SCENES)[number]['turns'][number]) => 'me' in q;

test('scenes: every wrong reply is wrong, has its reason, and differs from the right ones', () => {
	assert.equal(SCENES.length, 10);
	assert.equal(new Set(SCENES.map((s) => s.id)).size, 10);
	for (const s of SCENES) {
		assert.ok(lines(s).filter((l) => l.mine).length >= 4, s.id);
		for (const q of s.turns) {
			if (!('me' in q)) continue;
			assert.ok(q.no.length >= 2, q.me[0]);
			const good = [q.me[0], ...(q.or ? [q.or.me[0]] : [])].map(keyOf), bad = q.no.map((n) => keyOf(n[0]));
			assert.equal(new Set([...good, ...bad]).size, good.length + bad.length, q.me[0]);
			for (const [eo, why] of q.no) assert.ok(eo && why.length > 8, eo);
		}
	}
});

async function open(cols: number, rows: number) {
	const store = new Store(memoryLocal());
	await store.open(['rosetta', 'lessons']);
	const book = rosettaBook(), g = new Grid();
	let typing: string | null = null;
	const draw = () => { g.resize(cols, rows); forget(g); book.draw(g, h); };
	const h: Host = { store, today: () => new Date(2026, 0, 5, 9), go() {}, redraw: () => draw(), ask(v) { typing = v; }, typing: () => typing, finish() { typing = null; }, retype() {}, keys() {}, hold() {} };
	draw();
	const tap = (label: string) => { const at = find(g, label); assert.ok(at, `no "${label}" at ${cols} x ${rows}:\n${g.toText()}`); g.hitAt(at.x, at.y)?.(); draw(); };
	return { store, g, draw, tap };
}
const settle = () => new Promise((r) => setTimeout(r, 420));

test('a conversation chosen with one slip earns its star, and the next way of playing it opens', async () => {
	const { store, tap, draw } = await open(36, 36), scene = SCENES[0];
	tap('Esperanto'); tap('Talk'); tap(scene.title); tap('Begin');
	let first = true;
	for (const q of scene.turns) {
		if (!('me' in q)) continue;
		if (first) { tap(q.no[0][0]); first = false; }
		tap(q.me[0]); await settle(); draw();
	}
	assert.equal(store.get('rosetta', `eo:talk:${scene.id}`), 1);
	const n = scene.turns.filter(isMe).length, day = store.get('rosetta', 'eo:day:2026-01-05') as { n: number; ok: number };
	assert.deepEqual([day.n, day.ok], [n, n - 1]);
	tap('Next: Build');
	const q = scene.turns.find(isMe)!;
	if ('me' in q) for (const w of q.me[0].split(' ')) tap(w);
	tap('Say it');
	await settle();
});

for (const [cols, rows] of [[36, 36], [36, 28], [45, 50], [100, 31]]) test(`talk draws whatever is tapped, at ${cols} x ${rows}`, async () => {
	let n = 11;
	const random = () => (n = (n * 16807) % 2147483647) / 2147483647, { g, tap, draw } = await open(cols, rows);
	tap('Esperanto'); tap('Talk');
	for (let i = 0; i < 300; i++) {
		const r = g.hits[Math.floor(random() * g.hits.length)]?.r;
		if (r) g.hitAt(r.x, r.y)?.();
		draw();
		if (find(g, 'Hangeul')) tap('Esperanto');
		if (find(g, 'Path') && random() < 0.5) tap('Talk');
		if (i % 60 === 59) await settle();
	}
});

test('recordings: the list, when it is there, has every line of Talk and the files hold what it says', { skip: !existsSync('voice/eo.json') }, () => {
	const list = JSON.parse(readFileSync('voice/eo.json', 'utf8')) as { at: Record<string, [number, number, number]> };
	for (const s of SCENES) for (const q of s.turns) for (const [eo] of 'them' in q ? [q.them] : [q.me, ...(q.or ? [q.or.me, q.or.them] : [])]) assert.ok(list.at[keyOf(eo)], eo);
	const files = new Map<number, Buffer>();
	for (const [text, [n, from, size]] of Object.entries(list.at)) {
		if (!files.has(n)) files.set(n, readFileSync(`voice/eo-${String(n).padStart(2, '0')}.bin`));
		assert.equal(files.get(n)!.toString('latin1', from, from + 4), 'OggS', text);
		assert.ok(size > 300 && from + size <= files.get(n)!.length, text);
	}
});
