import { test } from 'node:test';
import assert from 'node:assert/strict';
import { set, single, tokens, isLetter, DESIGNS, type Script } from '../src/books/rosetta/harang/script.ts';
import * as L from '../src/books/rosetta/harang/learn.ts';
import { PACE } from '../src/books/rosetta/harang/page.ts';
import { PACE as LESSON } from '../src/books/rosetta/learn/run.ts';
import { Plan, type Memory } from '../src/books/rosetta/learn/plan.ts';
import { seeded } from '../src/books/rosetta/learn/task.ts';
import { ESPERANTO } from '../src/books/rosetta/eo/tongue.ts';
import { COURSE } from '../src/books/rosetta/eo/course.ts';
import { rosettaBook } from '../src/books/rosetta/page.ts';
import { Grid } from '../src/core/pterm.ts';
import { find, forget } from '../src/core/widgets.ts';
import { COUNTED, Store, memoryLocal, merge } from '../src/store/store.ts';
import type { Host } from '../src/shell/book.ts';

const plan = new Plan(ESPERANTO, COURSE);
const EVERY: Script[] = [{ design: 'bloko', pairs: false }, { design: 'bloko', pairs: true }, { design: 'vocho', pairs: false }, { design: 'stupoj', pairs: false }];
const day = '2026-01-10';
const fresh = async () => { const store = new Store(memoryLocal(), () => 1000); await store.open(['rosetta', 'lessons']); return store; };

test('harang: every design has all 28 letters, and every word of the course can be written', () => {
	for (const sc of EVERY) {
		for (const c of 'abcĉdefgĝhĥijĵklmnoprsŝtuŭvz') assert.ok(isLetter(c, sc.design), `${sc.design} ${c}`);
		for (const w of plan.words) {
			const parts = plan.lex.read(w.w).pieces;
			for (const p of parts) for (const t of tokens(p.m, sc)) if (/\p{L}/u.test(t)) assert.ok(isLetter(t, sc.design), `${sc.design} ${w.w} ${t}`);
			for (const down of [false, true]) {
				const s = set(parts.map((p) => ({ m: p.m, k: p.k, ink: 1 })), sc, down);
				assert.equal(s.spans.length, parts.length);
				for (const { line } of s.strokes) for (const [x, y] of line) assert.ok(x > -2.5 && y > -1.5 && x < s.w + 1.5 && y < s.h + 1.5, `${sc.design} ${down ? 'down' : 'across'} ${w.w}: ${x},${y} outside ${s.w}x${s.h}`);
			}
		}
		for (const t of L.order(plan, sc)) assert.ok(single(t, sc.design).strokes.length, t);
	}
});

test('harang: pairs join inside a part only, and j and ŭ only where no vowel follows', () => {
	const sc: Script = { design: 'bloko', pairs: true };
	assert.deepEqual(tokens('strat', sc), ['str', 'a', 't']);
	assert.deepEqual(tokens('blank', sc), ['bl', 'a', 'nk']);
	assert.deepEqual(tokens('kaj', sc), ['k', 'aj']);
	assert.deepEqual(tokens('kaja', sc), ['k', 'a', 'j', 'a']);
	assert.deepEqual(tokens('antaŭ', sc), ['a', 'nt', 'aŭ']);
	assert.deepEqual(tokens('blank', { design: 'vocho', pairs: true }), ['b', 'l', 'a', 'n', 'k']);
});

test('harang: letters come in as the course brings them, and a drill writes nothing but its own records', async () => {
	for (const sc of EVERY) {
		const store = await fresh();
		const m: Memory = {};
		for (const id of plan.stages[0].ids) m[id] = [3, 5, '2026-01-01', '2026-01-04', 2, 0];
		store.putAll('rosetta', Object.fromEntries(Object.entries(m).map(([id, v]) => [`eo:${id}`, v])));
		store.put('rosetta', 'eo:day:2026-01-10', { n: 4, ok: 3 });
		const before = JSON.stringify(store.raw('rosetta'));
		const seen: string[] = [];
		for (let n = 0; n < 4; n++) {
			const tasks = L.sitting(store, plan, sc, m, day, seeded(n + 1));
			assert.ok(tasks.filter((t) => t.kind === 'meet').length <= 5);
			for (const t of tasks) {
				if (t.kind === 'meet') { assert.ok(L.available(plan, sc, m).includes(t.t)); seen.push(t.t); }
				else if ('options' in t) { const want = 't' in t ? t.t : t.w; assert.ok(t.options.includes(want), `${t.kind} ${want}`); assert.equal(new Set(t.options).size, t.options.length); }
				if (t.kind === 'spell') for (const c of L.lettersOf(plan, t.w, sc)) assert.ok(t.tiles.includes(c));
				const right = t.kind === 'meet' ? '' : 't' in t ? t.t : t.w;
				assert.ok(L.answer(store, plan, sc, t, right, day));
			}
		}
		assert.equal(new Set(seen).size, seen.length, 'no letter is new twice');
		const mine = Object.keys(store.raw('rosetta')).filter((id) => id.startsWith('eo:harang:'));
		assert.ok(mine.length >= seen.length && seen.length > 5);
		const rest = JSON.stringify(Object.fromEntries(Object.entries(store.raw('rosetta')).filter(([id]) => !id.startsWith('eo:harang:'))));
		assert.equal(rest, before, 'the course is as it was');
	}
});

test('harang: a wrong letter comes down, and only the letter mistaken in a typed word', async () => {
	const store = await fresh(), sc: Script = { design: 'vocho', pairs: false };
	for (const c of 'bano') L.meet(store, 'vocho', c, day);
	assert.equal(L.answer(store, plan, sc, { kind: 'type', w: 'bano', en: '' }, 'pano', day), false);
	assert.equal(L.letter(store, 'vocho', 'b')![3], 1);
	for (const c of 'ano') assert.equal(L.letter(store, 'vocho', c)![3], 0);
	assert.equal(L.letter(store, 'bloko', 'b'), undefined, 'each design keeps its own');
});

// ---------------------------------------------------------------- on the screen

async function screen(cols = 48, rows = 49) {
	const store = await fresh(), book = rosettaBook(), g = new Grid();
	let typed: string | null = null, done: ((v: string | null) => void) | null = null;
	const h: Host = { store, today: () => new Date(2026, 0, 10), go() {}, redraw() {}, ask: (v, f) => { typed = v; done = f; }, typing: () => typed, finish: (ok) => { const f = done, v = typed; typed = null; done = null; f?.(ok ? v : null); } };
	g.resize(cols, rows);
	const draw = () => { g.resize(cols, rows); forget(g); book.draw(g, h); return g; };
	const tap = (label: string) => { draw(); const at = find(g, label); assert.ok(at, `"${label}" is on the page:\n${g.toText()}`); const f = g.hitAt(at.x, at.y); assert.ok(f, `"${label}" can be tapped`); f(); draw(); };
	const has = (label: string) => !!find(draw(), label);
	const asking = () => (book as unknown as { asking(): any }).asking();
	return { store, g, h, draw, tap, has, asking, type: (v: string) => { typed = v; }, book };
}

test('harang: off until turned on, and then a whole drill can be done at phone and laptop sizes', async () => {
	PACE.settle = 0;
	for (const [cols, rows] of [[45, 49], [36, 36], [120, 40], [80, 25], [64, 24], [36, 28]]) for (const sc of EVERY) {
		const t = await screen(cols, rows);
		// (with the first unit met: on the shortest pages a new device has no room for Settings at all, Harang or not)
		t.store.putAll('rosetta', Object.fromEntries(plan.stages[0].ids.map((id) => [`eo:${id}`, [3, 5, '2026-01-09', '2026-01-20', 2, 0]])));
		t.tap('Esperanto');
		assert.equal(t.has('Harang'), false, 'no sign of it while off');
		// (the shortest pages have no room for Settings, Harang or not: switched on in the store there)
		if (t.has('Settings')) {
			t.tap('Settings');
			t.tap('Harang letters');
			t.tap('On');
			t.tap(DESIGNS.find((d) => d.id === sc.design)!.name);
			if (sc.design === 'bloko') t.tap(sc.pairs ? 'Joined' : 'Apart');
		} else {
			L.setSettings(t.store, { on: true, ...sc });
			t.tap('Harang');
		}
		t.tap('Learn');
		t.tap('< Today');
		t.tap('Harang');
		t.tap('Meet the first letters');
		let n = 0;
		for (; n < 80; n++) {
			const q = t.asking();
			if (!q) break;
			const task = q.task as L.Task;
			// every answer that can be given is on the page, clear of the buttons at its foot
			const wanted = 'options' in task ? task.options.map((o) => `option:${o}`) : task.kind === 'spell' ? L.lettersOf(plan, task.w, sc).map((c) => `tile:${c}`) : [];
			for (const label of wanted) {
				const at = find(t.draw(), label);
				assert.ok(at && at.y + 1 < (task.kind === 'pick' || task.kind === 'name' ? rows - 1 : rows - 3) && t.g.hitAt(at.x, at.y + 1), `${sc.design} ${cols}x${rows} ${task.kind}: ${label} at ${at?.y}\n${t.g.toText()}`);
			}
			if (task.kind === 'meet') { t.tap('Next'); continue; }
			if (task.kind === 'type') { t.type(task.w); t.tap('Check'); }
			else if (task.kind === 'spell') { for (const c of L.lettersOf(plan, task.w, sc)) t.tap(`tile:${c}`); t.tap('Check'); }
			else t.tap(`option:${'t' in task ? task.t : task.w}`);
			assert.equal(t.asking().ok, true, `${task.kind} ${JSON.stringify(task)}`);
			t.tap('Next');
		}
		assert.ok(n > 10 && n < 80, `${n} questions`);
		t.tap('Done');
		for (const tab of ['Letters', 'Explore', 'Compare', 'Setup', 'Learn']) { t.tap(tab); assert.ok(t.g.cells.some((c) => c.ch !== ' ')); }
	}
});

test('harang: a lesson word asked in Harang alone and lost costs nothing until its Latin was seen', async () => {
	LESSON.settle = 0;
	const t = await screen();
	L.setSettings(t.store, { on: true, first: true });
	for (const c of 'abcĉdefgĝhĥijĵklmnoprsŝtuŭvz') L.meet(t.store, 'bloko', c, day);
	t.tap('Esperanto');
	t.tap('Begin');
	let asked = 0;
	// (which questions a sitting holds is drawn by lot, so sit until a word to be understood comes up)
	for (let n = 0; n < 300 && !asked; n++) {
		const q = t.asking();
		if (!q) { t.tap('Done'); t.tap(t.has('Another sitting') ? 'Another sitting' : 'Start'); continue; }
		if (q.kind === 'meet' || q.kind === 'tell') { t.tap('Next'); continue; }
		if (q.kind === 'choose' && q.task.to === 'en') {
			assert.ok(t.has('Show Latin'));
			const memories = () => JSON.stringify(Object.entries(t.store.raw('rosetta')).filter(([id]) => /^eo:[rpset]:/.test(id)));
			const before = memories();
			t.tap(q.task.options.find((o: string) => o !== q.task.right));
			assert.equal(t.asking().ok, false);
			assert.equal(memories(), before);
			asked++;
			continue;
		}
		if (q.kind === 'say') { t.tap('Said it'); continue; }
		t.tap("Don't know");
		t.tap('Next');
	}
	assert.equal(asked, 1, 'a word to be understood came up');
});

test('harang: a letter at the top comes round again, and a new device does not wipe a letter\'s history', async () => {
	const store = await fresh();
	let today = day;
	for (let n = 0; n < 9; n++) { L.mark(store, 'vocho', 'a', true, today); today = L.letter(store, 'vocho', 'a')![1]; }
	assert.equal(L.letter(store, 'vocho', 'a')![0], 5);
	L.mark(store, 'vocho', 'a', true, today);
	assert.ok(L.letter(store, 'vocho', 'a')![1] > today, 'still moves on');
	const long = { at: 1, value: [5, '2026-02-20', 40, 3] }, begun = { at: 9, value: [0, day, 0, 0] };
	assert.deepEqual(merge({ 'eo:harang:l:vocho:a': long }, { 'eo:harang:l:vocho:a': begun }, COUNTED.rosetta)['eo:harang:l:vocho:a'].value, long.value);
});
