/**
 * The Horarium (the Book of Hours): chores and daily practice as one book, in the look "Ordo": a liturgical calendar's
 * great thin letters, the hour that is now set across the page in rubric red. Work is the day's chores under its
 * three hours; Day the calendar's appointments under the canonical hours; Sit, by night, a koan, incense that burns
 * down as the practice is done, and the practice itself: each move drawn, timed, a small bell between moves and a
 * gong at the end of a part. On a wide screen Work lies beside the other two.
 */
import { choice, el, picture, press, type Kid, type Node_ } from '../../core/sheet.ts';
import type { Book, Host } from '../../shell/book.ts';
import { draft, foot, type Sheet } from '../../shell/leaf.ts';
import type { Appt } from './ics.ts';
import { WEST, EAST, incense, moveSheet } from './art.ts';
import { DRAWINGS, secondsAt } from './regimen.ts';
import { strike, wake } from './gong.ts';
import * as M from './model.ts';

/** The three hours chores are given to; `from` is when each becomes the hour that is now. */
const HOURS = [{ name: 'Lauds', when: 'Morning', from: 0, now: 'Now, until noon' }, { name: 'Sext', when: 'Midday', from: 12, now: 'Now, until three' }, { name: 'Vespers', when: 'Evening', from: 15, now: 'Now, until night' }];
const KOANS = [
	{ lines: ['A monk asked Joshu to teach him.', 'Joshu asked: Have you eaten?', 'The monk said: I have.', 'Joshu said: Then wash your bowl.'], from: 'Gateless Gate, case 7' },
	{ lines: ['Two monks argued about a flag.', 'One said the flag was moving.', 'One said the wind was moving.', 'Eno said: Your minds are moving.'], from: 'Gateless Gate, case 29' },
	{ lines: ['A monk asked Tozan: What is', 'Buddha?', 'Tozan said: Three pounds of flax.'], from: 'Gateless Gate, case 18' },
	{ lines: ['A monk asked Joshu why the', 'founder came from the west.', 'Joshu said: The oak tree in', 'the garden.'], from: 'Gateless Gate, case 37' }
];

/** The canonical hours a clock time falls in, so the day's appointments read as a horarium. */
const HORARIUM: [string, number][] = [['Vigils', 0], ['Lauds', 6], ['Terce', 9], ['Sext', 12], ['None', 15], ['Vespers', 18], ['Compline', 21]];
const hourOf = (hhmm: string) => { const h = Number(hhmm.slice(0, 2)); return [...HORARIUM].reverse().find(([, from]) => h >= from)![0]; };

const CSS = `
.hours{background:#f4f1ea;color:#14110f;--dim:#544d45;--red:#a81e17;--line:#cbc3b4;--ground:#f4f1ea;--hot:#a81e17}
.hours.night,.hours .night{background:#14110f;color:#efe8da;--dim:#a79f92;--line:#3d3831;--ground:#14110f;--hot:#ff8a4a}
.hours h1,.hours h2,.hours .num{font-family:'Bodoni Moda','Bodoni MT',Georgia,serif;font-weight:400;letter-spacing:-.035em;line-height:.95}
.hours h1{font-size:64px}.hours h1.long{font-size:46px}
.hours h2{font-size:78px}
.hours .now h2{font-size:clamp(80px,31vw,130px);margin-left:-4px}
.hours .now h2.short{font-size:clamp(96px,37vw,148px)}
.hours .now h2.long{font-size:clamp(66px,24vw,104px)}
.hours .top,.hours .dim{color:var(--dim)}.hours .small{font-size:14px}.hours .hot{color:var(--hot)}
.hours .in{padding-top:0}
.hours .hour{padding:16px 0 20px}
.hours .hour .head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
.hours .hour .head button{font-size:15px;font-weight:500}
.hours .past .head{color:#5f574d}
.hours .now{background:var(--red);color:#fff6ea;margin:0 -20px;padding:18px 20px 14px;--line:#cf6a60}
.hours .now .between{font-size:15px;font-weight:500}
.hours .between{display:flex;justify-content:space-between;align-items:center;gap:12px}
.hours .jobs{margin-top:14px}
.hours .job{display:grid;grid-template-columns:minmax(0,1fr) 56px;border-top:1px solid var(--line);min-height:52px;font-size:18px;font-weight:500;line-height:1.3}
.hours .job>button{padding:8px 0}
.hours .job.done>button:first-child{text-decoration:line-through;text-decoration-thickness:1px;font-weight:400}
.hours .tick{display:flex;align-items:center;justify-content:flex-end}
.hours .tick::after{content:'';width:22px;height:22px;border-radius:50%;border:2px solid currentColor}
.hours .job.done .tick::after{background:currentColor}
.hours .job .mins{display:block;font-size:14px;font-weight:400;color:var(--dim)}
.hours .rule{font:italic 400 17px/1.3 'Bodoni Moda',Georgia,serif;color:var(--dim);margin-top:26px}
.hours .koan{font:400 25px/1.28 'Bodoni Moda',Georgia,serif;margin:4px 0 8px}
.hours .foot,.hours .barwrap{background:var(--ground);border-top:1px solid var(--line)}
.hours .foot{color:var(--dim)}.hours .tab[aria-current]{color:var(--hot)}
.hours .big{background:var(--red);color:#fff6ea}.hours .big:disabled{opacity:.45}
.hours .line,.hours .chip{border:1px solid currentColor;padding:0 16px;font-weight:500;font-size:16px;text-align:center}
.hours .chip{border-color:var(--dim)}
.hours .chip[aria-pressed=true]{background:#14110f;color:#f4f1ea;border-color:#14110f}.hours .night .chip[aria-pressed=true],.hours.night .chip[aria-pressed=true]{background:#efe8da;color:#14110f;border-color:#efe8da}
.hours textarea{height:170px;padding:14px 16px;border:1px solid var(--dim);background:#fffdf8;font-size:20px;line-height:1.5;margin:18px 0 20px}
.hours .burn{display:flex;justify-content:space-between;align-items:flex-end;margin:8px 0 14px}
.hours .burn .num{font-size:132px;margin-left:-6px;display:block}
.hours .week{display:flex;justify-content:space-between;margin:26px 0 12px;text-align:center;font-size:14px;color:var(--dim)}
.hours .week i{display:block;width:32px;height:32px;border-radius:50%;margin:0 auto 6px;-webkit-mask:radial-gradient(circle,transparent 11px,#000 12px);mask:radial-gradient(circle,transparent 11px,#000 12px)}
.hours .week .today{color:var(--hot);font-weight:600}
.hours .appt{display:grid;grid-template-columns:76px minmax(0,1fr);gap:8px;align-items:baseline;border-top:1px solid var(--line);padding:12px 0;font-size:18px;font-weight:500}
.hours .appt .num{font-size:22px;letter-spacing:0}.hours .appt.gone{color:var(--dim);font-weight:400}
.hours .canon{font:400 32px/1 'Bodoni Moda',Georgia,serif;margin:22px 0 10px}
.hours .next{font-size:21px;font-weight:500;line-height:1.3;margin-top:10px}
.hours .drawn{display:flex;justify-content:center;align-items:center;height:160px;margin:14px 0;overflow:hidden}
.hours .breath{width:150px;height:150px;border-radius:50%;border:1px solid var(--dim);display:grid;place-items:center}
.hours .breath i{grid-area:1/1;width:148px;height:148px;border-radius:50%;background:#efe8da;transition:transform .22s linear}
.hours .breath b{grid-area:1/1;color:#a81e17;mix-blend-mode:normal;font-weight:600}
.hours .clock{display:flex;align-items:baseline;gap:14px}.hours .clock .num{font-size:92px;font-variant-numeric:tabular-nums}
.hours .gauge{height:6px;background:var(--line);margin:8px 0 18px}.hours .gauge i{display:block;height:100%;background:var(--hot)}
.hours .cues li{padding:9px 0;border-top:1px solid var(--line);font-size:17px;line-height:1.45}
.hours .step{flex:0 0 56px;padding:0;font-size:22px}.hours .step:disabled{opacity:.3}
.hours.two{flex-direction:row}.hours .half{flex:1 1 0;min-width:0;display:flex;flex-direction:column}
.hours.two .now h2,.hours.two .now h2.short{font-size:132px}.hours.two .now h2.long{font-size:104px}
`;

export function hours(): Book {
	let leaf: 'work' | 'day' | 'sit' = 'work';
	/** On a wide screen the right-hand leaf: the day's appointments or the practice. */
	let right: 'day' | 'sit' = 'sit';
	let picked = '';
	let adding: number | null = null;
	/** past hours whose finished work is opened to look at */
	let shown: number[] = [];
	let section = '';
	let safety = false;
	/** The move in view, and the running clock: a few seconds to get ready, then the move; its bell is already
	 * set on the audio clock. When a move ends the next begins by itself; the last ends the part with the gong. */
	let at = 0;
	let timer: { i: number; begins: number; ends: number; off: () => void } | null = null;
	let rung = '';
	const halt = () => { timer?.off(); timer = null; };

	function begin(h: Host, i: number, lead: number) {
		const part = M.routine().sections.find((p) => p.id === section)!, move = part.exercises[i], stage = M.stage(h.store);
		const secs = secondsAt(move.id, move.seconds, stage), last = i === part.exercises.length - 1, sitting = move.id === 'meditate';
		wake();
		const offs = [strike(lead, sitting ? 'gong' : 'tap'), strike(lead + secs, last || sitting ? 'gong' : 'bell')];
		const now = Date.now();
		timer = { i, begins: now + lead * 1000, ends: now + (lead + secs) * 1000, off: () => offs.forEach((f) => f()) };
		rung = '';
		tick(h);
	}

	function tick(h: Host) {
		const breath = timer && M.routine().sections.find((p) => p.id === section)?.exercises[timer.i]?.id === 'breath';
		setTimeout(() => {
			if (!timer) return;
			if (Date.now() >= timer.ends) {
				const part = M.routine().sections.find((p) => p.id === section);
				const i = timer.i;
				timer = null;
				if (part && i + 1 < part.exercises.length) { at = i + 1; begin(h, at, 5); }
				else if (part) {
					const today = M.dayOf(h.today());
					if (!M.sat(h.store, today).includes(part.id)) M.toggleSat(h.store, today, part.id);
					rung = part.id;
				}
			} else tick(h);
			h.redraw();
		}, breath ? 200 : 1000);
	}

	const go = (h: Host, change: () => void) => () => { change(); h.redraw(); };
	const nowHour = (h: Host) => { const t = h.today().getHours(); return t >= 15 ? 2 : t >= 12 ? 1 : 0; };

	function work(h: Host): Kid[] {
		const today = M.dayOf(h.today()), all = M.chores(h.store, today), now = nowHour(h);
		const one = all.find(([id]) => id === picked);
		if (one) {
			const [id, c] = one;
			return [
				el('h1', { class: 'long', style: 'line-height:1.05;letter-spacing:-.02em;padding-bottom:4px' }, c.what), el('p', { class: 'dim', style: 'margin:10px 0 24px' }, c.struck ? 'Done today' : 'To do'),
				press('big', go(h, () => { M.strike(h.store, id, today); picked = ''; }), { style: 'width:100%' }, c.struck ? 'Not done after all' : 'Done'),
				el('p', { class: 'dim', style: 'margin:26px 0 8px' }, 'Hour'), el('div', { class: 'row' }, HOURS.map((x, i) => choice(x.name, c.hour === i, go(h, () => M.change(h.store, id, { hour: i }))))),
				el('p', { class: 'dim', style: 'margin:22px 0 8px' }, 'How often'), el('div', { class: 'row' }, choice('Once', !c.daily, go(h, () => M.change(h.store, id, { daily: false }))), choice('Every day', !!c.daily, go(h, () => M.change(h.store, id, { daily: true })))),
				press('hot', go(h, () => { h.store.remove('chores', id); picked = ''; }), { style: 'margin-top:28px;text-decoration:underline;text-underline-offset:3px' }, 'Remove')
			];
		}
		return [
			HOURS.map((hour, i) => {
				const mine = all.filter(([, c]) => c.hour === i), left = mine.filter(([, c]) => !c.struck).length, is = i === now, past = i < now;
				const add = press('', go(h, () => { adding = i; }), { 'aria-label': `Add to ${hour.name}` }, '+ Add');
				// an hour gone by with all its work done is only its name, until it is pressed
				const folded = past && !left && mine.length > 0 && !shown.includes(i);
				return el('section', { class: is ? 'hour now' : past ? 'hour past' : 'hour', key: hour.name },
					is ? el('div', { class: 'between' }, hour.now, el('span', null, left ? `${left} to do` : mine.length ? 'All done' : 'Nothing to do')) : null,
					el('div', { class: 'head' }, el('h2', { class: hour.name.length > 6 ? 'long' : hour.name.length < 5 ? 'short' : undefined }, hour.name), is ? null : folded ? press('', go(h, () => { shown = [...shown, i]; }), null, `${mine.length} of ${mine.length} done`) : add),
					mine.length && !folded ? el('ul', { class: 'jobs' }, mine.map(([id, c]) => el('li', { class: c.struck ? 'job done' : 'job', key: id },
						press('', go(h, () => { picked = id; }), null, c.what), press('tick', go(h, () => M.strike(h.store, id, today)), { 'aria-label': `${c.struck ? 'Not done' : 'Done'}: ${c.what}` })))) : null,
					is ? el('div', { style: 'border-top:1px solid var(--line);margin-top:14px;font-weight:500' }, add) : !mine.length ? el('p', { class: 'dim' }, hour.when) : null);
			}),
			// the Rule's chapter on the day's manual work opens with this line
			el('p', { class: 'rule' }, 'Idleness is the enemy of the soul.', el('br', null), 'Rule of Benedict, 48')
		];
	}

	function addPage(h: Host): Node_ {
		const hour = adding!, text = draft.get('chores'), lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
		return half([
			el('h1', { class: 'long' }, 'What needs doing?'), el('p', { class: 'dim', style: 'margin-top:8px' }, 'One thing to a line.'),
			el('textarea', { 'aria-label': 'What needs doing', value: text, onInput: (ev) => { draft.set('chores', (ev.target as HTMLTextAreaElement).value); h.redraw(); } }),
			el('div', { class: 'row' }, HOURS.map((x, i) => choice(x.name, hour === i, go(h, () => { adding = i; }))))
		], { back: go(h, () => { adding = null; }), bar: press('big', go(h, () => {
			if (!lines.length) return;
			lines.forEach((l, i) => M.addChore(h.store, l, hour, new Date(Date.now() + i)));
			draft.set('chores', ''); adding = null;
		}), { disabled: !lines.length }, lines.length > 1 ? `Add ${lines.length}` : 'Add') });
	}

	function practice(h: Host): Kid[] {
		const routine = M.routine(), part = routine.sections.find((p) => p.id === section)!, stage = M.stage(h.store), n = part.exercises.length;
		at = Math.max(0, Math.min(at, n - 1));
		const move = part.exercises[at], running = timer?.i === at ? timer : null, now = Date.now(), secs = secondsAt(move.id, move.seconds, stage);
		const ready = running && now < running.begins ? Math.ceil((running.begins - now) / 1000) : 0;
		const left = running ? Math.max(0, Math.ceil((running.ends - Math.max(now, running.begins)) / 1000)) : secs;
		const d = DRAWINGS[move.id] ?? DRAWINGS[move.id === 'breath' || move.id === 'meditate' ? 'sit' : ''];
		// the drawing, or for the breath a circle that swells for four and ebbs for six
		let drawn: Kid = d ? picture(`${move.id}`, 344, 160, 1, EAST.palette, `How to do it: ${move.name}`, (p) => moveSheet(p, 344, 160, d, { near: 10, far: 11, floor: 13, prop: 11 })) : null;
		if (move.id === 'breath' && running && !ready) {
			const t = ((now - running.begins) / 1000) % 10, inward = t < 4, f = inward ? t / 4 : 1 - (t - 4) / 6;
			drawn = el('div', { class: 'breath' }, el('i', { style: `transform:scale(${(0.3 + 0.7 * (0.5 - 0.5 * Math.cos(Math.PI * f))).toFixed(3)})` }), el('b', null, inward ? 'in' : 'out'));
		}
		const today = M.dayOf(h.today()), done = M.sat(h.store, today).includes(part.id);
		return [
			el('div', { class: 'between dim' }, part.name, el('span', null, `${at + 1} of ${n}`)),
			el('h1', { class: 'long', style: 'margin:10px 0 8px;line-height:1' }, move.name), el('p', { class: 'hot', style: 'font-weight:500' }, move.dose?.[stage] ?? `${move.seconds} seconds`),
			el('div', { class: 'drawn' }, drawn),
			el('div', { class: 'clock', role: 'timer' }, el('span', { class: 'num' }, ready ? ready : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`), el('span', { class: 'dim' }, ready ? 'get ready' : rung === part.id && !running ? 'Part done. The gong.' : '')),
			el('div', { class: 'gauge' }, el('i', { style: `width:${running && !ready ? Math.round((1 - left / secs) * 100) : 0}%` })),
			el('ul', { class: 'cues' }, move.cues.map((c) => el('li', null, c))),
			el('p', { class: 'dim', style: 'margin:22px 0 8px' }, 'Stage'), el('div', { class: 'row' }, Object.keys(routine.stages).map((k) => choice(k, k === stage, go(h, () => { halt(); M.setStage(h.store, k); })))), el('p', { class: 'dim small', style: 'margin-top:8px' }, routine.stages[stage] ?? ''),
			el('div', { style: 'margin-top:20px' }, choice(done ? 'Part done' : 'Mark part done', done, go(h, () => M.toggleSat(h.store, today, part.id))))
		];
	}
	function practiceBar(h: Host): Kid {
		const n = M.routine().sections.find((p) => p.id === section)!.exercises.length, running = timer?.i === at;
		return [
			press('line step', go(h, () => { halt(); at--; }), { 'aria-label': 'The move before', disabled: at === 0 }, '‹'),
			press('big', go(h, () => { if (running) halt(); else { halt(); begin(h, at, 3); } }), null, running ? 'Stop' : rung === section && at === n - 1 ? 'Again' : 'Start'),
			press('line step', go(h, () => { halt(); at++; }), { 'aria-label': 'The next move', disabled: at >= n - 1 }, '›')
		];
	}

	function sit(h: Host): Kid[] {
		if (section) return practice(h);
		const routine = M.routine(h.store);
		if (safety) return [el('h1', { class: 'long' }, 'Before you start'), Object.entries(routine.safety).map(([title, list]) => [el('p', { class: 'hot', style: 'font-weight:600;margin:24px 0 8px' }, title[0].toUpperCase() + title.slice(1).replace(/_/g, ' ')), el('ul', { class: 'cues' }, list.map((item) => el('li', null, typeof item === 'string' ? item : item.text)))])];
		const now = h.today(), today = M.dayOf(now), koan = KOANS[Math.floor(now.getTime() / 86400000) % KOANS.length];
		const steps = M.outline(routine), sat = M.sat(h.store, today), total = steps.reduce((a, t) => a + t.min, 0), mins = (said: string[]) => steps.filter((t) => said.includes(t.id)).reduce((a, t) => a + t.min, 0), done = mins(sat);
		return [
			el('p', { class: 'koan' }, koan.lines.join(' ')), el('p', { class: 'dim small' }, koan.from),
			el('div', { class: 'burn' }, el('p', null, el('span', { class: 'num' }, total - done), done >= total ? 'minutes left: all done' : done ? `minutes left of ${total}` : 'minutes in all'),
				picture(`incense-${done}-${total}`, 90, 170, 1, EAST.palette, 'Incense in its bowl', (p) => incense(p, 90, 170, 1 - done / total))),
			el('ul', null, steps.map((step) => el('li', { class: sat.includes(step.id) ? 'job done' : 'job', key: step.id },
				press('', go(h, () => { section = step.id; at = 0; rung = ''; }), null, step.name, el('span', { class: 'mins' }, `${step.min} minutes`)),
				press('tick', go(h, () => M.toggleSat(h.store, today, step.id)), { 'aria-label': `${sat.includes(step.id) ? 'Not done' : 'Done'}: ${step.name}` })))),
			// the week behind: a ring for each of the last seven days, closed as far as the practice went that day
			el('div', { class: 'week' }, [6, 5, 4, 3, 2, 1, 0].map((back) => {
				const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back), share = Math.round((mins(M.sat(h.store, M.dayOf(day))) / total) * 100);
				return el('div', { class: back ? undefined : 'today' }, el('i', { style: `background:conic-gradient(${back ? '#efe8da' : '#ff8a4a'} ${share}%,#3d3831 0)` }), el('span', { 'aria-label': `${day.toLocaleDateString('en-GB', { weekday: 'long' })}: ${share}%` }, 'SMTWTFS'[day.getDay()]));
			})),
			press('dim', go(h, () => { safety = true; }), { style: 'text-decoration:underline;text-underline-offset:3px' }, 'Before you start')
		];
	}

	/** The day as a horarium: what comes next large, the rest under the hours they fall in, titles only, then tomorrow. */
	function day(h: Host): Kid[] {
		const cal = h.store.get<{ fetched: number; events: Appt[] }>('calendar', 'week'), now = h.today(), today = M.dayOf(now);
		if (!cal) return [
			el('h1', null, 'Day'), el('p', { style: 'margin:16px 0' }, 'No calendar yet. In Google Calendar on a computer: Settings, your calendar, "Secret address in iCal format". Copy it into the file calendar-url.txt in the Library data folder on Rosemary.'),
			el('p', { class: 'dim' }, 'Rosemary then copies the next two weeks here: times and titles only, nothing else.')
		];
		const tomorrow = M.dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)), clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
		const on = (d: string) => cal.events.filter((e) => e.start.slice(0, 10) <= d && e.end.slice(0, 10) >= d && !(e.end.slice(0, 10) === d && e.end.slice(11) === '00:00' && e.start.slice(0, 10) < d));
		const mine = on(today), timed = mine.filter((e) => !e.allDay), over = (e: Appt) => e.end.slice(0, 10) === today && e.end.slice(11) <= clock;
		const next = timed.find((e) => !over(e) && e.start.slice(0, 10) === today), from = (e: Appt) => (e.start.slice(0, 10) < today ? '00:00' : e.start.slice(11));
		const row = (left: string, e: Appt, gone = false) => el('li', { class: gone ? 'appt gone' : 'appt' }, el('span', { class: 'num' }, left), e.title);
		const age = Math.round((Date.now() - cal.fetched) / 3600000), tom = on(tomorrow);
		return [
			el('section', { class: 'hour now' }, el('div', { class: 'between' }, next ? (next.start.slice(11) <= clock ? 'Now' : 'Next') : 'Today', el('span', null, mine.length ? `${mine.length} today` : '')),
				el('h2', { class: 'short' }, next ? next.start.slice(11) : 'Clear'), el('p', { class: 'next' }, next ? next.title : timed.length ? 'Nothing left today.' : 'Nothing at a set time today.')),
			mine.some((e) => e.allDay) ? el('ul', { style: 'margin-top:14px' }, mine.filter((e) => e.allDay).map((e) => row('all day', e))) : null,
			HORARIUM.map(([name, at]) => [name, timed.filter((e) => hourOf(from(e)) === name)] as const).filter(([, list]) => list.length).map(([name, list]) => [el('p', { class: 'canon' }, name), el('ul', null, list.map((e) => row(e.start.slice(0, 10) < today ? 'since' : from(e), e, over(e))))]),
			el('p', { class: 'canon' }, 'Tomorrow'), tom.length ? el('ul', null, tom.map((e) => row(e.allDay ? 'all day' : e.start.slice(0, 10) < tomorrow ? 'since' : e.start.slice(11), e))) : el('p', { class: 'dim' }, 'Clear.'),
			el('p', { class: 'dim small', style: 'margin-top:20px' }, age < 1 ? 'Copied from the calendar within the hour.' : `Copied from the calendar ${age} h ago.`)
		];
	}

	/** One leaf: its way out, what is on it, and what is along its foot. */
	function half(kids: Kid[], o: { back?: () => void; out?: () => void; right?: Kid; bar?: Kid; foot?: Kid; night?: boolean; key?: string }): Node_ {
		return el('div', { class: o.night ? 'half night' : 'half', key: o.key, style: 'min-height:0' },
			el('div', { class: 'page' }, el('header', { class: 'top' }, o.back || o.out ? press('back', (o.back ?? o.out)!, null, el('span', { class: 'chev', 'aria-hidden': 'true' }), o.back ? 'Back' : 'Library') : el('span', null), el('div', { class: 'right' }, o.right)), el('div', { class: 'in' }, kids)),
			o.bar ? el('div', { class: 'barwrap' }, el('div', { class: 'bar' }, o.bar)) : null, o.foot);
	}

	function page(h: Host, wide: boolean): Sheet {
		const date = el('span', { style: 'font-weight:500' }, h.today().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long' }));
		const out = () => { picked = section = ''; safety = false; halt(); h.go('shelf'); };
		const leave = section || safety ? go(h, () => { section = ''; safety = false; halt(); }) : undefined;
		const made = (at_: string, night: boolean, kids: Kid): Sheet => ({ css: CSS, ground: night ? '#14110f' : '#f4f1ea', at: at_, body: el('div', { class: `sheet hours${night ? ' night' : ''}${wide ? ' two' : ''}`, key: 'hours' }, kids) });
		const left = () => (adding !== null ? addPage(h) : half(work(h), { key: 'work', out, back: picked ? go(h, () => { picked = ''; }) : undefined, right: date, foot: wide ? null : tabs }));
		const tabs = foot((wide ? (['day', 'sit'] as const) : (['work', 'day', 'sit'] as const)).map((key) => ({ label: key[0].toUpperCase() + key.slice(1), on: key === (wide ? right : leaf), tap: go(h, () => { if (wide) right = key as 'day' | 'sit'; else leaf = key; }) })));
		const side = (which: 'day' | 'sit') => (which === 'day' ? half(day(h), { key: 'day', out: wide ? undefined : out, right: wide ? null : date, foot: tabs }) : half(sit(h), { key: 'sit', out: wide ? undefined : out, back: leave, right: wide || leave ? null : date, night: true, bar: section ? practiceBar(h) : null, foot: section && !wide ? null : tabs }));
		const at_ = [wide ? right : leaf, picked, adding === null, section, section ? at : '', safety].join('/');
		return wide ? made(at_, false, [left(), side(right)]) : leaf === 'work' ? made(at_, false, left()) : made(at_, leaf === 'sit', side(leaf));
	}

	return { id: 'hours', title: 'Horarium', dialect: () => (leaf === 'sit' ? EAST : WEST), sheet: page };
}
