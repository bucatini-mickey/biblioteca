import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store, memoryLocal } from '../src/store/store.ts';
import { all, pressed, words } from '../src/core/sheet.ts';
import * as M from '../src/books/larder/model.ts';
import { larder } from '../src/books/larder/page.ts';
import type { Host } from '../src/shell/book.ts';

const today = new Date(2026, 11, 7);
const recipe = (id: string, title: string, uses: Record<string, number>) => ({ title, ch: 'italy', uses, ingredients: ['one thing'], method: ['Cook it for 10 min.'] });

async function kitchen() {
	const s = new Store(memoryLocal(), () => 1);
	await s.open(['pantry', 'shopping', 'recipes']);
	s.put('recipes', 'plain-rice', recipe('plain-rice', 'Plain rice', { rice: 2 }));
	s.put('recipes', 'egg-rice', recipe('egg-rice', 'Egg rice', { rice: 1, eggs: 2 }));
	return s;
}

test('adding, stepping and buying', async () => {
	const s = await kitchen();
	assert.equal(M.addFood(s, '3 rice', today), 'rice');
	M.addFood(s, 'rice 1', today);
	assert.equal(M.pantry(s).rice.qty, 4);
	M.nudge(s, 'rice', -1, today);
	assert.equal(M.pantry(s).rice.qty, 3);
	M.set(s, 'milk', { qty: 500, unit: 'ml', exact: true }, today);
	M.nudge(s, 'milk', 1, today);
	assert.equal(M.pantry(s).milk.qty, 600);
	assert.equal(M.addFood(s, '  ', today), null);
	M.wantFood(s, '6 eggs');
	M.got(s, 'eggs', today);
	assert.equal(M.pantry(s).eggs.qty, 6);
	assert.deepEqual(M.shopping(s), {});
});

test('what can be cooked, and cooking it', async () => {
	const s = await kitchen();
	M.addFood(s, '2 rice', today);
	assert.deepEqual(M.cookable(s, today).map((c) => [c.r.id, c.need]), [['plain-rice', []], ['egg-rice', ['eggs']]]);
	const done = M.cooked(s, M.recipes(s).find((r) => r.id === 'plain-rice')!, today);
	assert.equal(M.pantry(s).rice.qty, 0);
	done.undo();
	assert.equal(M.pantry(s).rice.qty, 2);
});

test('best-before as typed', () => {
	assert.equal(M.parseWhen('5', today), '2026-12-12');
	assert.equal(M.parseWhen('12/12', today), '2026-12-12');
	assert.equal(M.parseWhen('3/1', today), '2027-01-03');
	assert.equal(M.parseWhen('', today), '');
	assert.equal(M.parseWhen('31/2', today), null);
	assert.equal(M.parseWhen('soon', today), null);
});

test('several things put away at once: read line by line first, and undone together', async () => {
	const s = await kitchen();
	M.addFood(s, '2 rice', today);
	const text = '3 rice\n6 eggs, best before Friday\n\nout of rice';
	const read = M.readLines(s, text, today);
	assert.deepEqual(read.map((r) => r.name), ['Rice', 'Eggs', 'Rice']);
	assert.match(read[1].after, /Best before Friday/);
	assert.match(read[2].after, /none left/i);
	assert.equal(M.pantry(s).rice.qty, 2); // reading changes nothing
	const told = M.tellLines(s, text, today);
	assert.equal(M.pantry(s).eggs.qty, 6);
	assert.ok(!(M.pantry(s).rice?.qty > 0));
	told.undo();
	assert.equal(M.pantry(s).rice.qty, 2);
	assert.equal(M.pantry(s).eggs, undefined);
});

test('the pages, read and pressed with no screen', async () => {
	const s = await kitchen(), book = larder();
	const host: Host = { store: s, today: () => today, go() {}, redraw() {}, ask() {}, typing: () => null, finish() {} };
	for (const wide of [false, true]) {
		const page = () => book.sheet!(host, wide).body, press = (label: string) => pressed(page(), label), says = () => words(page());
		press('Pantry');
		press('Add what came in');
		(all(page(), (n) => n.tag === 'textarea')[0].props.onInput as (ev: unknown) => void)({ target: { value: '3 rice\n1 tin beans' } });
		press('Put away 2 things');
		assert.match(says(), /Rice/);
		press('Cook');
		assert.match(says(), /Ready now 1 Plain rice/);
		press('Egg rice');
		press('Add to Shop');
		assert.ok(M.shopping(s).eggs);
		press('Shop');
		press('Got Eggs');
		assert.deepEqual(M.shopping(s), {});
		press('Pantry');
		press('Rice');
		press('Remove');
		assert.equal(M.pantry(s).rice, undefined);
		press('Undo');
		assert.ok(M.pantry(s).rice);
		s.remove('pantry', 'rice');
		s.remove('pantry', 'eggs');
	}
});
