// node tools/voice-list.mjs > list.json     every phrase the Esperanto course says of itself, for tools/make-voice.py
// [phrase, who]: 0 the course's own voice, 1 the other one (the second speaker of a dialogue, whoever answers in Talk)
import { ESPERANTO } from '../src/books/rosetta/eo/tongue.ts';
import { COURSE } from '../src/books/rosetta/eo/course.ts';
import { TALES } from '../src/books/rosetta/eo/tales/index.ts';
import { SCENES } from '../src/books/rosetta/talk/scenes.ts';
import { Plan } from '../src/books/rosetta/learn/plan.ts';
import * as T from '../src/books/rosetta/learn/task.ts';
import { keyOf } from '../src/books/rosetta/clips.ts';

const out = new Map(), add = (t, who = 0) => { const k = keyOf(t); if (k && !out.has(k)) out.set(k, [t, who]); };
for (const s of SCENES) for (const q of s.turns) {
	if ('them' in q) add(q.them[0], 1);
	else { add(q.me[0]); if (q.or) { add(q.or.me[0]); add(q.or.them[0], 1); } }
}
for (const t of TALES) { t.lines.forEach((l) => add(l[0], (l[2] ?? 0) % 2)); for (const a of t.asks) if ('say' in a) add(a.say); else if (a.en) { add(a.ask); a.opts.forEach((o) => add(o)); } }
for (const u of COURSE.units) { u.words.forEach((v) => add(v.w)); for (const l of [...u.sentences, ...u.speak]) { add(l.eo); (l.alt ?? []).forEach((a) => add(a)); } }
for (const w of Object.keys(ESPERANTO.grid.en)) add(w);
// what the sittings and drills make of these: every answer they come to, with all of the course met
const plan = new Plan(ESPERANTO, COURSE), today = '2026-01-05';
const memory = Object.fromEntries(plan.ids.map((id) => [id, [5, 5, '2025-12-01', '2026-01-04', 3, 1]]));
for (let i = 0; i < 400; i++) {
	const m = () => ({ plan, memory, today, rng: T.seeded(i), can: { voice: true, mic: true }, fresh: new Set(), used: new Map(), told: {} });
	for (const make of [(q) => T.sitting(q, { size: 32, fresh: 0 }), (q) => T.drill(q, ['verbs', 'nouns', 'table', 'affixes', 'weak'][i % 5]), (q) => T.trial(q, i % plan.stages.length, 20)]) for (const task of make(m())) add(T.answerOf(task) ?? '');
}
process.stdout.write(JSON.stringify([...out.values()]));
