import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store, memoryLocal } from '../src/store/store.ts';
import { dispatchData, rosettaData, larderData } from '../src/shell/widgetdata.ts';

// what the Claude widgets are sent: the same counts as the books, cut short for a widget's data file
test('widget data: what waits in Dispatch, cards due, the larder', async () => {
	const now = new Date(2026, 11, 15, 10, 30);
	const store = new Store(memoryLocal(), () => now.getTime());
	await store.open(['dispatch', 'dispatchout', 'rosetta', 'lessons', 'pantry', 'shopping', 'recipes']);
	assert.equal(dispatchData(store, now), null);
	store.put('dispatch', 'now', {
		updated: '', usage: { five: 40.4, week: 12 }, results: [], hold: true,
		items: [{ id: 'q1', type: 'question', project: 'biblioteca', date: '', text: 'Art tab: Atelier or art/?' }, { id: 'q2', type: 'question', project: 'x', date: '', text: 'Answered already' }],
		tasks: [{ id: 't1', title: 'Widgets', project: 'biblioteca', status: 'running' }, { id: 't2', title: 'Later', project: 'x', status: 'queued' }]
	});
	store.put('dispatchout', 'rabc', { kind: 'answer', item: 'q2', created: '', status: 'new' });
	const d = dispatchData(store, now)!;
	assert.deepEqual(d.waiting, [{ t: 'Art tab: Atelier or art/?', p: 'biblioteca', k: 'question' }]);
	assert.deepEqual([d.five, d.hold, d.away, d.running, d.ready, d.work[0].t], [40, 1, 0, 1, 1, 'Widgets']);
	const r = rosettaData(store, now);
	assert.equal(r.due, 0);
	assert.ok(r.courses.every((c) => c.due === 0 && c.met > 0)); // Morse starts with its first letters met
	const l = larderData(store, now);
	assert.deepEqual([l.soon, l.buy], [[], []]);
	assert.ok(JSON.stringify(d).length < 16000);
});
