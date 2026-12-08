import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store, memoryLocal } from '../src/store/store.ts';
import * as M from '../src/books/larder/model.ts';
import { hear } from '../src/books/larder/say.ts';

const day = (n: number) => new Date(2026, 11, 8 + n);
const brief = (t: string) => hear(t, day(0)).map((x) => [x.verb, x.key, x.qty, x.unit, x.rough]);

test('plain words become statements', () => {
	assert.deepEqual(brief('I now have maybe half a can of coconut milk'), [['have', 'coconut-milk', 0.5, 'tins', true]]);
	assert.deepEqual(brief('out of eggs and milk'), [['out', 'eggs', null, null, false], ['out', 'milk', null, null, false]]);
	assert.deepEqual(brief('used 200g flour'), [['use', 'flour', 200, 'g', false]]);
	assert.deepEqual(brief('running low on rice'), [['low', 'rice', null, null, false]]);
	assert.deepEqual(brief('2 tins chickpeas'), [['add', 'chickpeas', 2, 'tins', false]]);
	assert.deepEqual(brief('three quarters of a bottle of soy sauce'), [['add', 'soy-sauce', 0.75, 'bottles', false]]);
	assert.deepEqual(brief("we're out of butter. bought a block of butter"), [['out', 'butter', null, null, false], ['add', 'butter', 1, 'blocks', false]]);
	assert.deepEqual(brief('some ginger')[0].slice(0, 3), ['add', 'ginger', null]);
	const bb = hear('bought 6 eggs, best before friday', day(0));
	assert.equal(bb[0].expires, '2026-12-11');
});

test('a sighting corrects the reckoning and teaches the drain', async () => {
	const s = new Store(memoryLocal(), () => 1);
	await s.open(['pantry', 'shopping', 'recipes']);
	M.tell(s, 'bought 2 cartons of milk', day(0));
	assert.equal(M.pantry(s).milk.qty, 2);
	// four days on, nothing logged, but it has gone: the drain is learned
	M.tell(s, 'out of milk', day(4));
	assert.equal(M.pantry(s).milk.qty, 0);
	assert.equal(M.pantry(s).milk.drain, 0.5);
	// bought again: the estimate now falls by itself
	M.tell(s, 'bought 2 cartons of milk', day(4));
	assert.equal(M.estimate(M.pantry(s).milk, day(6)), 1);
	assert.equal(M.lasts(M.pantry(s).milk, day(6)), 2);
});

test('logged use is not counted as drain, and undo puts things back', async () => {
	const s = new Store(memoryLocal(), () => 1);
	await s.open(['pantry', 'shopping', 'recipes']);
	M.tell(s, 'I have 6 eggs', day(0));
	M.tell(s, 'ate 2 eggs', day(1));
	M.tell(s, 'have 4 eggs', day(3));
	assert.equal(M.pantry(s).eggs.drain, 0);
	const t = M.tell(s, 'out of eggs and got 500g flour', day(3));
	assert.equal(t.heard, 2);
	assert.equal(M.pantry(s).flour.qty, 500);
	t.undo();
	assert.equal(M.pantry(s).eggs.qty, 4);
	assert.equal(M.pantry(s).flour, undefined);
});
