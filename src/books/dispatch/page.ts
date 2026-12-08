/**
 * The Dispatch: the queue on Rosemary seen as a sumi scroll. Washi paper, one black ink in four strengths,
 * and a vermilion seal. Every brush mark is a number: the enso closes as the five-hour window is used, the
 * bamboo grows a node for each tenth of the week, and the seal says whether the queue may run.
 *
 * It reads `dispatch/now`, a copy of the queue's own state that Rosemary writes (tools/make-dispatch.mjs).
 * It does not answer the queue yet: answers stay in the old Dispatch until a channel back exists.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Plate } from '../../core/tiles.ts';
import { big, name, pic, rule, wrap, CW, CH, type Dialect } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { corner, dock, gauges, kit } from '../../shell/kit.ts';

export const SUMI: Dialect = {
	// 0 sumi, 1 wash, 2 grey wash, 3 pale wash, 4 washi, 5 fresh paper, 6 vermilion, 7 old seal, 8 ochre,
	// 9 moss, 10 indigo, 11 deep moss, 12 river, 13 night, 14 plum, 15 bark
	palette: ['#14110e', '#3b362f', '#7d766b', '#bdb4a3', '#ede5d3', '#f8f3e6', '#c53a22', '#8a2a19', '#c9953a', '#5d6e48', '#2f4866', '#34432a', '#6d8ea3', '#1c2634', '#6b3f55', '#5a4632'],
	ground: 4, ink: 0, dim: 2, warn: 7, accent: 6, rule: 3, good: 9, wall: 4, dark: false
};
const s = SUMI;

export interface Snapshot {
	updated: string;
	usage: { five: number; week: number; five_reset?: string; week_reset?: string; why?: string };
	next?: string; cadence?: string; hold?: boolean; away?: boolean;
	forecast?: { ready: number };
	tasks: { id: string; title: string; project: string; status: string; score?: number; model?: string; size?: string }[];
	items: { id: string; type: string; project: string; date: string; text: string; detail?: string; options?: string[]; default?: string }[];
	results: { date: string; text: string; project: string }[];
	projects?: Record<string, string>;
}

type Tab = 'Now' | 'Queue' | 'Decide' | 'Done';

/** A brush circle left open: the stroke runs clockwise from the top for `share` of the way round. */
function enso(p: Plate, cx: number, cy: number, R: number, share: number) {
	// the whole circle in the palest wash, so a short stroke still reads as part of one
	for (let t = 0; t < Math.PI * 2; t += 0.01) if (Math.round(t * 100) % 3) p.set(cx + R * Math.cos(t), cy + R * Math.sin(t), 3);
	const sweep = Math.max(0.04, Math.min(1, share)) * Math.PI * 2 * 0.94;
	for (let t = 0; t <= sweep; t += 0.004) {
		const u = t / sweep;
		// the brush presses in, then lifts and dries towards the end
		const w = 1.5 + 5 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.3)), 0.6) * (1 - 0.5 * u);
		const a = -Math.PI / 2 + t;
		for (let d = -w / 2; d <= w / 2; d += 0.5) {
			const dry = u > 0.6 && (Math.abs(d) > w / 4) && ((Math.round(t * 400) + Math.round(d * 7)) % 5 === 0);
			if (dry) continue;
			p.set(cx + (R + d) * Math.cos(a), cy + (R + d) * Math.sin(a), u > 0.85 ? 1 : 0);
		}
	}
}

/** A bamboo culm of ten joints: a joint inked for each tenth of the week used, the rest drawn in outline. */
function bamboo(p: Plate, x: number, top: number, h: number, share: number) {
	const joint = h / 10, filled = Math.round(Math.min(1, share) * 10);
	for (let j = 0; j < 10; j++) {
		const y1 = top + h - (j + 1) * joint, y2 = top + h - j * joint;
		for (let y = Math.ceil(y1) + 1; y < y2 - 1; y++) {
			if (j < filled) for (let i = 0; i < 5; i++) p.set(x + i, y, i === 0 ? 1 : 0);
			else { p.set(x, y, 3); p.set(x + 4, y, 3); }
		}
		// the node: a ring a little wider than the stem
		for (let i = -1; i < 6; i++) p.set(x + i, Math.round(y1), j < filled ? 0 : 3);
	}
	// leaves at the joint reached so far
	const at = top + h - filled * joint;
	for (let i = 0; i < 16; i++) {
		const t = i / 16, k = Math.round(2.4 * Math.sin(Math.PI * t));
		for (let w = 0; w < k; w++) { p.set(x + 6 + i, at - Math.round(i * 0.45) + w, 0); p.set(x - 2 - i, at - Math.round(i * 0.3) + 2 + w, 1); }
	}
}

/** The seal in the corner: GO when the queue may run, HOLD when it is held, AWAY while the user is away. */
function seal(g: Grid, x: number, y: number, word: string) {
	g.fill({ x, y, w: word.length + 2, h: 2 }, ' ', 5, 6);
	const p = pic(g);
	big(p, (x + 1) * CW, y * CH + 8, word, 1);
	// the cut edge of a stone seal, uneven
	for (let i = 0; i < (word.length + 2) * CW; i += 3) if ((i * 7) % 5 < 2) p.dot(x * CW + i, y * CH);
	p.ink(5);
	name(g, x, y, word);
}

export function dispatch(): Book {
	const k = kit(s);
	let tab: Tab = 'Now';
	let open = '';

	function picture(g: Grid, snap: Snapshot, r: Rect) {
		const plate = new Plate(g, CW, CH, r);
		const R = Math.min(r.h * CH / 2 - 6, 44);
		const cx = r.x * CW + R + 10, cy = r.y * CH + r.h * CH / 2;
		enso(plate, cx, cy, R, snap.usage.five / 100);
		bamboo(plate, (r.x + r.w) * CW - 40, r.y * CH + 4, r.h * CH - 8, snap.usage.week / 100);
		plate.paint();
		const word = snap.away ? 'AWAY' : snap.hold ? 'HOLD' : 'GO';
		seal(g, r.x + Math.round((2 * R + 20) / CW) + 1, r.y + r.h - 2, word);
	}

	function now(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		let y = r.y;
		const say = (t: string, ink = s.ink, indent = 0) => { for (const l of wrap(t, r.w - indent)) if (y < r.y + r.h) g.text(r.x + indent, y++, l, ink); };
		if (snap.next) say(`Next look ${new Date(snap.next).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}`, s.accent);
		if (snap.cadence) say(snap.cadence, s.dim);
		if (snap.usage.why) say(snap.usage.why, s.dim);
		y++;
		say('Lately', s.accent);
		for (const res of snap.results.slice(0, 4)) { say(`${res.date}, ${snap.projects?.[res.project] ?? res.project}`, s.dim); say(res.text, s.ink, 1); y++; }
		void h;
	}

	function queue(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		const list = snap.tasks.filter((t) => t.status !== 'done').sort((a, b) => (a.status === 'queued' ? 0 : 1) - (b.status === 'queued' ? 0 : 1) || (b.score ?? 0) - (a.score ?? 0));
		if (!list.length) return void g.text(r.x, r.y, 'Nothing queued.', s.dim);
		const [from, to] = k.pager(g, h, r, 'queue', list.length, 2);
		list.slice(from, to).forEach((t, i) => {
			const y = r.y + i * 2;
			g.text(r.x, y, t.title.slice(0, r.w), t.status === 'queued' ? s.ink : s.dim);
			g.text(r.x + 1, y + 1, `${snap.projects?.[t.project] ?? t.project}, ${t.status}${t.model ? ', ' + t.model : ''}`.slice(0, r.w - 6), s.dim);
			if (t.score !== undefined) g.text(r.x + r.w - 4, y + 1, String(Math.round(t.score)).padStart(4), s.accent);
		});
	}

	function decide(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		const it = snap.items.find((x) => x.id === open);
		if (it) {
			k.flow(g, h, { ...r, h: r.h - 2 }, 'item', [
				{ text: `${snap.projects?.[it.project] ?? it.project}, ${it.date}`, ink: s.dim },
				{ text: it.text, gap: true },
				...(it.detail ? [{ text: it.detail, ink: s.dim, gap: true }] : []),
				...(it.options ? [{ text: it.options.join('   '), ink: s.accent, gap: true }] : []),
				...(it.default ? [{ text: `If left: ${it.default}`, ink: s.dim }] : []),
				{ text: 'Answer it in the old Dispatch for now; this page cannot reach the queue yet.', ink: s.dim, gap: true }
			]);
			return;
		}
		if (!snap.items.length) return void g.text(r.x, r.y, 'Nothing waits on you.', s.dim);
		const [from, to] = k.pager(g, h, r, 'decide', snap.items.length, 3);
		snap.items.slice(from, to).forEach((x, i) => {
			const y = r.y + i * 3;
			g.text(r.x, y, x.type === 'decide' ? 'decide' : 'check', x.type === 'decide' ? s.accent : s.good);
			g.text(r.x + 7, y, (snap.projects?.[x.project] ?? x.project).slice(0, r.w - 7), s.dim);
			wrap(x.text, r.w - 1).slice(0, 2).forEach((l, j) => g.text(r.x + 1, y + 1 + j, l, s.ink));
			g.hit({ x: r.x, y, w: r.w, h: 3 }, () => { open = x.id; k.turn('item'); h.redraw(); });
		});
	}

	function done(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		k.flow(g, h, r, 'done', snap.results.flatMap((x) => [{ text: `${x.date}, ${snap.projects?.[x.project] ?? x.project}`, ink: s.accent, gap: true }, { text: x.text, indent: 1 }]));
	}

	function draw(g: Grid, h: Host) {
		g.clear(s.ink, s.ground);
		const snap = h.store.get<Snapshot>('dispatch', 'now');
		const wide = g.cols >= 76;
		const pw = wide ? Math.min(38, Math.floor(g.cols / 2) - 2) : g.cols - 4;
		const x = wide ? Math.floor(g.cols / 2) - pw - 1 : 2, w = pw;
		corner(g, s, x, 1, () => { open = ''; h.go('shelf'); }, open ? { label: '< Back', tap: () => { open = ''; } } : undefined);
		const p = pic(g);
		big(p, x * CW, 3 * CH, 'The Dispatch', 2);
		p.ink(s.ink);
		name(g, x, 3, 'The Dispatch');
		let y = 6;
		if (!snap) {
			for (const l of wrap('Nothing from Rosemary yet. The queue writes its state here once the copy is switched on (tools/make-dispatch.mjs).', w)) g.text(x, y++, l, s.dim);
			return;
		}
		const ready = snap.forecast?.ready ?? snap.tasks.filter((t) => t.status === 'queued').length;
		const waiting = snap.items.length;
		gauges(g, s, x, y, w, [
			{ n: `${snap.usage.five}%`, label: 'window' },
			{ n: `${snap.usage.week}%`, label: 'week', ink: snap.usage.week > 80 ? s.warn : s.ink },
			{ n: waiting, label: 'for you', ink: waiting ? s.accent : s.dim, tap: () => { tab = 'Decide'; open = ''; } }
		]);
		y += 4;
		const art = { x, y, w, h: wide ? 10 : Math.min(9, Math.max(6, g.rows - 34)) };
		picture(g, snap, art);
		y += art.h;
		const age = Math.round((Date.now() - Date.parse(snap.updated)) / 60000);
		g.text(x, y, `written ${age < 90 ? age + ' min' : Math.round(age / 60) + ' h'} ago, ${ready} ready`, s.dim);
		rule(g, s, x, y + 1, w);
		y += 2;
		const pages: Record<Tab, typeof now> = { Now: now, Queue: queue, Decide: decide, Done: done };
		if (wide) {
			now(g, h, snap, { x, y, w, h: g.rows - y - 1 });
			const rx = Math.floor(g.cols / 2) + 1, rw = pw;
			const show = tab === 'Now' ? 'Decide' : tab;
			pages[show](g, h, snap, { x: rx, y: 3, w: rw, h: g.rows - 7 });
			dock(g, s, rx, rw, g.rows, (['Queue', 'Decide', 'Done'] as Tab[]).map((t) => ({ label: t === 'Decide' && waiting ? `Decide ${waiting}` : t, on: t === show, tap: () => { tab = t; open = ''; } })));
			return;
		}
		pages[tab](g, h, snap, { x, y, w, h: g.rows - y - 4 });
		dock(g, s, x, w, g.rows, (['Now', 'Queue', 'Decide', 'Done'] as Tab[]).map((t) => ({ label: t === 'Decide' && waiting ? `Decide ${waiting}` : t, on: t === tab, tap: () => { tab = t; open = ''; } })));
	}

	return { id: 'dispatch', title: 'The Dispatch', dialect: () => s, draw };
}
