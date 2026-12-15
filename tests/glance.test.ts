import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store, memoryLocal } from '../src/store/store.ts';
import { glances } from '../src/shell/glance.ts';

// what the home-screen widgets are told: each book's number and line, from the same records the books keep
test('the glances count what waits, what is next and what is due', async () => {
	const now = new Date(2026, 11, 15, 10, 30);
	const store = new Store(memoryLocal(), () => now.getTime());
	await store.open(['dispatch', 'dispatchout', 'calendar', 'rosetta', 'lessons', 'pantry', 'shopping', 'recipes', 'reel']);
	store.put('dispatch', 'now', {
		updated: '', usage: { five: 40, week: 12 }, results: [],
		items: [{ id: 'q1', type: 'question', project: 'biblioteca', date: '', text: 'Art tab: Atelier or art/?' }, { id: 'q2', type: 'question', project: 'x', date: '', text: 'Answered already' }],
		tasks: [{ id: 't1', title: 'Widgets', project: 'biblioteca', status: 'running' }, { id: 't2', title: 'Later', project: 'x', status: 'queued' }]
	});
	store.put('dispatchout', 'rabc', { kind: 'answer', item: 'q2', created: '', status: 'new' });
	store.put('calendar', 'week', { fetched: 0, events: [{ start: '2026-12-15T09:00', end: '2026-12-15T09:30', title: 'Gone', allDay: false }, { start: '2026-12-15T14:00', end: '2026-12-15T15:00', title: 'Walk', allDay: false }] });
	store.put('reel', 'watchlist', [{ t: 'Stalker', y: 1979 }]);
	const by = Object.fromEntries(glances(store, now).books.map((b) => [b.id, b]));
	assert.equal(by.dispatch.n, '1');
	assert.equal(by.dispatch.label, 'for you');
	assert.deepEqual(by.dispatch.list, ['Art tab: Atelier or art/?']);
	assert.match(by.dispatch.line!, /40% of the window · go · 1 running/);
	assert.equal(by.hours.n, '14:00');
	assert.equal(by.hours.line, 'Walk');
	assert.equal(by.reel.line, 'Tonight: Stalker (1979)');
	assert.ok(by.rosetta && by.larder);
});
