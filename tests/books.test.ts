import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grid } from '../src/core/pterm.ts';
import { find, forget } from '../src/core/widgets.ts';
import { Store, memoryLocal } from '../src/store/store.ts';
import * as M from '../src/books/rosetta/morse.ts';
import * as H from '../src/books/hours/model.ts';
import * as C from '../src/books/rosetta/cards.ts';
import { hours } from '../src/books/hours/page.ts';
import { forrester } from '../src/books/forrester/page.ts';
import { rosettaBook } from '../src/books/rosetta/page.ts';
import type { Host } from '../src/shell/book.ts';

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

test('the new books draw on an empty device at phone and laptop sizes', async () => {
	const store = new Store(memoryLocal());
	await store.open(['chores', 'sittings', 'routine', 'fungi', 'trees', 'guide', 'rosetta']);
	const h: Host = { store, today: () => new Date(), go() {}, redraw() {}, ask() {}, typing: () => null, finish() {} };
	for (const book of [hours(), forrester(), rosettaBook()]) {
		for (const [cols, rows] of [[36, 36], [36, 28], [45, 50], [80, 25]]) {
			const g = new Grid();
			g.resize(cols, rows);
			forget(g);
			book.draw(g, h);
			assert.ok(g.cells.some((c) => c.ch !== ' '), `${book.id} at ${cols} x ${rows}`);
			if (book.id !== 'rosetta') assert.ok(find(g, '< Library'), `${book.id} has a way back at ${cols} x ${rows}`);
		}
	}
});
