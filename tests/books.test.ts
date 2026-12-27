import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/pterm.ts';
import { forget } from '../src/core/widgets.ts';
import { all, pressed, words, type Node_ } from '../src/core/sheet.ts';
import { Store, memoryLocal } from '../src/store/store.ts';
import * as M from '../src/books/rosetta/morse.ts';
import * as H from '../src/books/hours/model.ts';
import * as C from '../src/books/rosetta/cards.ts';
import { hours } from '../src/books/hours/page.ts';
import { forrester } from '../src/books/forrester/page.ts';
import { rosettaBook } from '../src/books/rosetta/page.ts';
import { larder } from '../src/books/larder/page.ts';
import { dispatch, type Snapshot } from '../src/books/dispatch/page.ts';
import { notes } from '../src/books/notes/page.ts';
import type { Book, Host } from '../src/shell/book.ts';

test('morse: letters read back, and nine in ten of twenty brings another', () => {
	for (const [letter, marks] of Object.entries(M.CODE)) assert.equal(M.decode(marks), letter);
	let p = M.fresh;
	for (let i = 0; i < 19; i++) p = M.heard(p, i > 1);
	assert.equal(p.learned, 2);
	p = M.heard(p, true);
	assert.deepEqual(p, { learned: 3, last: [] });
	assert.deepEqual(M.letters(p), ['k', 'm', 'u']);
});

test('hours: done work is struck for the day, then leaves unless it is daily', async () => {
	const store = new Store(memoryLocal(), () => 1000);
	await store.open(['chores', 'sittings', 'routine']);
	H.addChore(store, '  Sweep   the step ', 0, new Date(5000));
	H.addChore(store, 'Feed the cat', 2, new Date(6000));
	const [[sweep], [cat]] = H.chores(store, '2026-01-01');
	H.change(store, cat, { daily: true });
	H.strike(store, sweep, '2026-01-01');
	H.strike(store, cat, '2026-01-01');
	assert.deepEqual(H.chores(store, '2026-01-01').map(([, c]) => [c.what, c.struck]), [['Sweep the step', true], ['Feed the cat', true]]);
	assert.deepEqual(H.chores(store, '2026-01-02').map(([, c]) => [c.what, c.struck]), [['Feed the cat', false]]);
	assert.equal(H.addChore(store, '   ', 0, new Date()), false);
});

test('cards: new words by the day, and a known word comes back later', () => {
	const words = Array.from({ length: 20 }, (_, i) => ({ id: `w${i}`, t: `t${i}`, en: 'e' }));
	let deck: C.Deck = {};
	assert.equal(C.waiting(words, deck, '2026-01-01').length, C.NEW_A_DAY);
	deck = C.answer(deck, 'w0', true, '2026-01-01');
	deck = C.answer(deck, 'w1', false, '2026-01-01');
	assert.deepEqual(deck.w0, [1, '2026-01-02', '2026-01-01']);
	assert.deepEqual(C.waiting(words, deck, '2026-01-01').map((w) => w.id), ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7']);
	assert.equal(C.waiting(words, deck, '2026-01-02')[0].id, 'w1');
});

/** A device with nothing on it but what is put there, and a way to read and press a book's page. */
async function device(at = new Date(2026, 11, 9, 13, 5)) {
	const store = new Store(memoryLocal());
	await store.open(['chores', 'sittings', 'routine', 'fungi', 'trees', 'guide', 'rosetta', 'forage', 'calendar', 'dispatch', 'dispatchout', 'notes', 'pantry', 'shopping', 'recipes']);
	const h: Host = { store, today: () => at, go() {}, redraw() {}, ask() {}, typing: () => null, finish() {} };
	const page = (b: Book, wide = false): Node_ => {
		const body = b.sheet!(h, wide).body;
		// every picture is drawn, as a screen would draw it
		for (const n of all(body, (x) => !!x.picture)) n.picture!.draw({ set() {} });
		return body;
	};
	const write = (b: Book, text: string, which = 0) => (all(page(b), (n) => n.tag === 'textarea')[which].props.onInput as (ev: unknown) => void)({ target: { value: text } });
	return { store, h, page, write, tap: (b: Book, label: string) => pressed(page(b), label), says: (b: Book) => words(page(b)) };
}

test('the books draw on an empty device, on a phone and a laptop', async () => {
	const d = await device();
	for (const book of [hours(), forrester(), larder(), dispatch(), notes()]) for (const wide of [false, true]) assert.match(words(d.page(book, wide)), /Library/, `${book.id} has a way back`);
	for (const [cols, rows] of [[36, 36], [36, 28], [45, 50], [80, 25]]) {
		const g = new Grid(), book = rosettaBook();
		g.resize(cols, rows);
		forget(g);
		book.draw!(g, d.h);
		assert.ok(g.cells.some((c) => c.ch !== ' '), `rosetta at ${cols} x ${rows}`);
	}
});

const snap = { weights: { alpha: 9, beta: 4 }, projects: { alpha: 'Alpha and Omega', beta: 'Beta' }, usage: { week: 40, five: 5 }, next: '2026-12-09T20:07', items: [
	{ id: 'q1', type: 'decide', project: 'alpha', date: '1 Dec', text: 'Which way?', options: ['Left', 'Right'], default: 'Right' },
	{ id: 'q2', type: 'decide', project: 'beta', date: '2 Dec', text: 'Go on?' }
], tasks: [{ id: 't1', project: 'alpha', title: 'Dig', status: 'queued', model: 'small', priority: 'P2' }] } as unknown as Snapshot;

test('the Dispatch: answers, put off, work queued and old work dropped', async () => {
	const d = await device(), b = dispatch();
	d.store.put('dispatch', 'now', snap);
	assert.match(d.says(b), /2 things need your answer/);
	d.tap(b, 'Decide');
	assert.match(d.says(b), /Which way\?/);
	// what happens if it is left is already chosen
	d.tap(b, 'Answer, next');
	assert.match(d.says(b), /Go on\?/);
	d.write(b, 'Not yet');
	d.tap(b, 'Answer');
	assert.match(d.says(b), /Nothing waits on you/);
	d.tap(b, '+ Add');
	d.write(b, 'Mend the roof');
	d.tap(b, 'Alpha');
	d.tap(b, 'Urgent');
	d.tap(b, 'Queue it');
	d.tap(b, 'Tidy');
	d.tap(b, 'Drop');
	d.tap(b, 'Send 1 change');
	const sent = Object.values(d.store.all<{ kind: string; item?: string; text?: string; project?: string; priority?: string; choices?: { id: string; action: string }[] }>('dispatchout'));
	// requests made in one millisecond must not be written over each other
	assert.equal(sent.length, 4);
	assert.deepEqual(sent.filter((o) => o.kind === 'answer').map((o) => [o.item, o.text]).sort(), [['q1', 'Right'], ['q2', 'Not yet']]);
	const task = sent.find((o) => o.kind === 'task')!;
	assert.deepEqual([task.text, task.project, task.priority], ['Mend the roof', 'alpha', 'P0']);
	assert.deepEqual(sent.find((o) => o.kind === 'tidy')!.choices!.map((c) => [c.id, c.action]), [['t1', 'drop']]);
});

test('the Horarium: several chores at once, struck, and a part of the practice', async () => {
	const d = await device(), b = hours();
	d.tap(b, 'Add to Vespers');
	d.write(b, 'Sweep\n\nWash up');
	d.tap(b, 'Add 2');
	d.tap(b, 'Done: Sweep');
	assert.deepEqual(H.chores(d.store, '2026-12-09').map(([, c]) => [c.what, c.hour, c.struck]), [['Sweep', 2, true], ['Wash up', 2, false]]);
	assert.match(d.says(b), /Now, until three/);
	d.tap(b, 'Sit');
	d.tap(b, 'Done: Core');
	assert.deepEqual(H.sat(d.store, '2026-12-09'), ['core']);
	d.tap(b, 'Core');
	assert.match(d.says(b), /1 of/);
});

test('Taccuino: a note is written, found and changed; one from the queue is changed here', async () => {
	const d = await device(), b = notes();
	d.store.put('dispatch', 'now', { ...snap, notes: { alpha: [{ n: 1, date: '3 Dec', text: 'From the queue' }] } });
	d.tap(b, 'Write a note');
	d.write(b, 'A thought');
	d.tap(b, 'Beta');
	d.tap(b, 'Keep it');
	assert.match(d.says(b), /A thought/);
	d.tap(b, 'From the queue');
	d.tap(b, 'Edit');
	d.write(b, 'Mended here');
	d.tap(b, 'Keep it');
	assert.match(d.says(b), /Mended here/);
	assert.doesNotMatch(d.says(b), /From the queue/);
});

test('Sylva: never without its warning, and look-alikes stand on the first page', async () => {
	const d = await device(), b = forrester();
	d.store.put('fungi', 'chanterelle', { group: 'table', name: 'Chanterelle', latin: 'C. cibarius', months: [12], features: { underside: { text: 'Not true gills.' } }, lookalikes: [{ name: 'Webcap', level: 'deadly', how_to_tell: 'True gills.' }] });
	d.tap(b, 'Chanterelle');
	for (const turn of ['In the woods', 'At home']) {
		assert.match(d.says(b), /Webcap Deadly True gills/);
		assert.match(d.says(b), /Eat nothing on this book's word/);
		d.tap(b, turn);
	}
	d.tap(b, 'Log a find');
	d.tap(b, 'Found today');
	assert.deepEqual(d.store.get<{ found: string[] }>('forage', 'chanterelle')!.found, ['2026-12-09']);
});
