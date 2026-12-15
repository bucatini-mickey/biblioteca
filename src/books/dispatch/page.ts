/**
 * The Dispatch: the queue on Rosemary as a sumi scroll. Washi paper, one black ink in four strengths and a
 * vermilion seal. Every mark is a number: the enso closes as the five-hour window is used, the bamboo grows a
 * joint for each tenth of the week, each project is a stone whose size is its weight, ringed in vermilion
 * when something of it waits on the user.
 *
 * Garden: the stones; a stone opens its project (weight, hold, notes, new work, its tasks).
 * Queue: what will run, in order; a task can be pinned first or run now.
 * Decide: what waits on the user, with its options as buttons.
 * Tidy: everything old on one sheet (open tasks, waiting cards, finished work), each with what to do with it,
 *   Rosemary's clean-up proposals filled in; one Send hands the lot over as Triage decisions.
 * Console: the control room (after the old RBMK board): a rod per project, the fuel left, the mode, the pace
 *   (how often Rosemary looks), away, hold and push.
 *
 * Reads `dispatch/now` (Rosemary's copy of the queue, tools/make-dispatch.mjs). Writes what the user asks into
 * `dispatchout` (requests, and the `rack` and `control` settings); Rosemary's bridge hands them to the planner.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Plate } from '../../core/tiles.ts';
import { big, mark, name, pic, wrap, CW, CH, type Dialect } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { corner, kit } from '../../shell/kit.ts';
import { keep } from '../notes/page.ts';
import { frame } from '../scene.ts';
import { banner } from '../banner.ts';
import { gauges } from '../../shell/kit.ts';

export const SUMI: Dialect = {
	// 0 sumi, 1 wash, 2 grey wash, 3 pale wash, 4 grey washi (cooler than the Taccuino's cream), 5 fresh paper, 6 vermilion, 7 old seal, 8 ochre,
	// 9 moss, 10 indigo, 11 deep moss, 12 river, 13 night, 14 plum, 15 bark
	// the final look (Sumi, new stones): warm washi, one ink, a vermilion seal
	palette: ['#1f1d1a', '#3b362f', '#5a554b', '#d4cfc2', '#f6f3ec', '#ffffff', '#b8371f', '#8a2a19', '#c9953a', '#5d6e48', '#2f4866', '#34432a', '#6d8ea3', '#1c2634', '#6b3f55', '#5a4632'],
	ground: 4, ink: 0, dim: 2, warn: 7, accent: 6, rule: 3, good: 9, wall: 4, dark: false
};
const s = SUMI;

export interface Task { id: string; title: string; project: string; status: string; score?: number; model?: string; size?: string; kind?: string; note?: string; priority?: string }
/** A row of Rosemary's clean-up list: what it proposes for something old, and the choices it allows. */
export interface Clean { id: string; kind: string; project: string; title: string; age_days: number; proposed: string; why: string; opts: string[] }
export interface Snapshot {
	handled?: string[];
	updated: string;
	usage: { five: number; week: number; five_reset?: string; week_reset?: string; why?: string };
	next?: string; cadence?: string; hold?: boolean; away?: boolean; awayUntil?: string;
	cleanup?: Clean[];
	forecast?: { ready: number };
	tasks: Task[];
	items: { id: string; type: string; project: string; date: string; text: string; detail?: string; options?: string[]; default?: string }[];
	results: { date: string; text: string; project: string }[];
	projects?: Record<string, string>;
	weights?: Record<string, number>;
	rack?: { weights?: Record<string, number>; muted?: string[]; pins?: string[] };
	control?: { mode?: string; hold?: boolean; tempo?: string };
}
/** One choice on the Tidy sheet, in the planner's own terms: a task (keep, park, drop, prioritise), a card (keep, clear), finished work (keep, clear). */
export interface Choice { id: string; kind: 'task' | 'question' | 'tidy'; action: string; title: string }
interface Out {
	kind: 'note' | 'task' | 'answer' | 'run' | 'push' | 'away' | 'tidy';
	project?: string; task?: string; item?: string; text?: string;
	/** new work: its priority, and whether it should start on Rosemary's next look */
	priority?: string; now?: boolean;
	/** away: on (for `until`, e.g. 3d) or off */
	action?: 'on' | 'off'; until?: string;
	choices?: Choice[];
	created: string; status: 'new' | 'done';
}
interface Control { mode?: string; hold?: boolean; tempo?: string; tempo_at?: string; updated?: string }
interface Rack { weights: Record<string, number>; muted: string[]; pins: string[] }

type Tab = 'Garden' | 'Queue' | 'Decide' | 'Tidy' | 'Console';

const PRIORITY: [string, string][] = [['P0', 'Urgent'], ['P1', 'Soon'], ['P2', 'Normal'], ['P3', 'Someday']];
/** The planner's modes and tempos (plan.py MODES, TEMPOS), as the Console offers them. */
const MODES: [string, string][] = [['economy', 'Economy'], ['normal', 'Normal'], ['quality', 'Quality'], ['max', 'Max']];
const TEMPOS: [string, string, string][] = [['daily', 'Daily', 'once a day, 08:07'], ['checkpoints', 'Twice', 'twice a day, 08:07 and 20:07'], ['still', '3-hourly', 'every 3 hours, 08:07 to 23:07'], ['steady', 'Hourly', 'hourly while you are up'], ['brisk', 'Brisk', 'every 15 minutes, for 2 hours']];

/** A brush circle left open: the stroke runs clockwise from the top for `share` of the way round. */
function enso(p: Plate, cx: number, cy: number, R: number, share: number) {
	for (let t = 0; t < Math.PI * 2; t += 0.03) if (Math.round(t * 33) % 3 === 0) p.set(cx + R * Math.cos(t), cy + R * Math.sin(t), 3);
	const sweep = Math.max(0.04, Math.min(1, share)) * Math.PI * 2 * 0.94;
	for (let t = 0; t <= sweep; t += 0.008) {
		const u = t / sweep, w = 1 + 1.6 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.3)), 0.6) * (1 - 0.5 * u);
		const a = -Math.PI / 2 + t;
		for (let d = -w / 2; d <= w / 2; d += 0.5) p.set(cx + (R + d) * Math.cos(a), cy + (R + d) * Math.sin(a), u > 0.85 ? 1 : 0);
	}
}

/** A culm of ten joints: inked for each tenth of the week used, the rest a pale outline; a leaf at the top joint. */
function bamboo(p: Plate, x: number, top: number, h: number, share: number) {
	const joint = h / 10, filled = Math.round(Math.min(1, share) * 10);
	for (let j = 0; j < 10; j++) {
		const y1 = top + h - (j + 1) * joint, y2 = top + h - j * joint;
		for (let y = Math.ceil(y1) + 1; y < y2; y++) {
			if (j < filled) { p.set(x, y, 1); p.set(x + 1, y, 0); p.set(x + 2, y, 0); }
			else { p.set(x, y, 3); p.set(x + 2, y, 3); }
		}
		p.set(x - 1, Math.round(y1), j < filled ? 0 : 3); p.set(x + 3, Math.round(y1), j < filled ? 0 : 3);
	}
	const at = Math.round(top + h - filled * joint);
	for (let i = 0; i < 7; i++) p.set(x + 4 + i, at - Math.round(i * 0.4), 0);
}

/** A stone in the raked garden. */
interface Rock { cx: number; cy: number; rx: number; ry: number; tall: number; seed: number; moss: number; waits: boolean; held: boolean }

const MOSS = [9, 10, 8, 14, 12, 15, 11, 13];
/** A fixed speckle in [0, 1) for a pixel: the same every draw, so the moss does not shimmer. */
const grain = (x: number, y: number, seed: number) => { const v = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453; return v - Math.floor(v); };
const hash = (t: string) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * Raked gravel over the whole area: straight furrows every eight pixels, which part round each stone into three
 * ripples (the nearest vermilion when the project waits on you). Each stone is lit from the upper left, with a
 * patch of moss in its project's own colour on the shaded side; a held project is only an outline.
 */
function rake(p: Plate, area: { x0: number; y0: number; x1: number; y1: number }, rocks: Rock[]) {
	const lobe = (r: Rock, a: number) => 1 + 0.09 * Math.sin(2 * a + r.seed) + 0.05 * Math.sin(3 * a + r.seed * 1.7);
	const inside = (r: Rock, px: number, py: number, cy: number) => { const dx = (px - r.cx) / r.rx, dy = (py - cy) / r.ry; return Math.hypot(dx, dy) / lobe(r, Math.atan2(dy, dx)); };
	for (let py = area.y0; py < area.y1; py++) for (let px = area.x0; px < area.x1; px++) {
		let near = Infinity, at: Rock | null = null;
		for (const r of rocks) {
			const d = (inside(r, px, py, r.cy) - 1) * (r.rx + r.ry) / 2;
			if (d < near) { near = d; at = r; }
		}
		// the stone stands: its top face, then its side down to the gravel, swept from the top to the foot
		const stood = rocks.find((r) => inside(r, px, py, Math.max(r.cy - r.tall, Math.min(r.cy, py))) <= 1);
		if (stood) {
			const r = stood, nx = (px - r.cx) / r.rx, top = inside(r, px, py, r.cy - r.tall), ny = (py - (r.cy - r.tall)) / r.ry;
			if (r.held) { if (top > 0.8 || inside(r, px, py, Math.max(r.cy - r.tall, Math.min(r.cy, py))) > 0.8 || py > r.cy + r.ry * 0.7) p.set(px, py, 2); continue; }
			if (top <= 1) p.set(px, py, top > 0.86 && ny > 0 ? 0 : nx + ny < -0.7 && top < 0.65 ? 3 : nx + ny < -0.2 ? 2 : 1);
			else {
				// the side in shade, then the moss: grown up from the foot in a ragged edge and speckled through the
				// stone's own ink, thicker low down, so it reads as growth on the rock rather than a painted patch
				const stone = nx > 0.55 ? 0 : nx < -0.6 ? 2 : 1;
				const up = (py - (r.cy - r.tall * 0.55)) / (r.tall * 0.55 + r.ry) + 0.18 * Math.sin(px / 3.1 + r.seed) + 0.1 * Math.sin(px / 1.7 + r.seed * 2.3);
				const grow = up - Math.abs(nx + 0.15) * 0.55, speck = grain(px, py, r.seed);
				p.set(px, py, grow > 0.25 && speck < Math.min(0.85, (grow - 0.25) * 1.6) ? (speck < 0.12 && stone > 0 ? 0 : r.moss) : stone);
			}
		} else if (at && near < 10 && near >= 0) {
			const ring = Math.round(near);
			if (ring % 3 === 2) p.set(px, py, ring === 2 && at.waits ? 6 : 3);
		} else if (near >= 11.5 && ((py - area.y0 + Math.round(2 * Math.sin(px / 37))) % 8 + 8) % 8 === 4 && (px >> 1) % 7) p.set(px, py, 3);
	}
	// the kerb: a border of dark river pebbles laid round the gravel
	const W = area.x1 - area.x0, H = area.y1 - area.y0;
	const pebble = (cx: number, cy: number, n: number) => {
		const rx = 3 + (n % 3), ry = 2 + (n % 2), ink = [1, 2, 0, 2][n % 4];
		for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) p.set(cx + i, cy + j, j < -ry / 2 && i < 0 ? 3 : ink);
	};
	let n = 0;
	for (let x = area.x0 + 4; x < area.x1 - 3; x += 7 + (n % 3)) { pebble(x, area.y0 + 3, n++); pebble(x + 2, area.y1 - 4, n++); }
	for (let y = area.y0 + 10; y < area.y1 - 8; y += 6 + (n % 3)) { pebble(area.x0 + 3, y, n++); pebble(area.x1 - 4, y + 2, n++); }
	void W; void H;
}

/** A pine bough in sumi reaching in from a corner: its branch, then fans of needles. */
function bough(p: Plate, x0: number, y0: number, len: number, dir: 1 | -1) {
	let x = x0, y = y0;
	const fan = (fx: number, fy: number, size: number) => {
		// a cloud of needles: strokes fanned up and out from a point, darkest at the heart
		for (let a = -1.35; a <= 1.35; a += 0.12) for (let r2 = 2; r2 < size; r2++) if ((r2 + Math.round(a * 10)) % 3) p.set(fx + Math.round(Math.sin(a) * r2 * 1.3), fy - Math.round(Math.cos(a) * r2 * 0.55), r2 > size - 3 ? 2 : r2 > size / 2 ? 1 : 0);
	};
	for (let t = 0; t < len; t++) {
		x += dir; y -= 0.18 + Math.sin(t / 13) * 0.35;
		const w = Math.max(1, Math.round(5 * (1 - t / len)));
		for (let i = 0; i < w; i++) p.set(x, y + i, i === 0 ? 1 : 0);
		if (t % 23 === 7) { const twig = t % 2 ? -1 : 1; for (let u = 0; u < 9; u++) p.set(x + dir * u, y + twig * u * 0.7, 0); fan(x + dir * 9, y + twig * 6, 12); }
	}
	fan(x, y, 14);
}

/** The queue's state as a vermilion seal: 進 go, 止 hold, 休 away. */
function seal(g: Grid, x: number, y: number, ch: string, word: string) {
	g.fill({ x, y, w: 4, h: 1 }, ' ', 5, 6);
	mark(g, x + 1, y, ch, 5);
	name(g, x, y, word);
}

/** The marks the Dispatch uses, with a reading and what each stands for here: the key, and twenty-odd kanji to learn. */
const KEY: [string, string, string][] = [
	['進', 'susumu', 'go: may run'], ['止', 'tomaru', 'held'], ['休', 'yasumu', 'away'],
	['待', 'matsu', 'waits on you'], ['備', 'sonaeru', 'ready to run'], ['済', 'sumu', 'done'],
	['時', 'toki', '5-hour window'], ['週', 'shuu', 'week'], ['次', 'tsugi', 'next look'],
	['庭', 'niwa', 'garden'], ['列', 'retsu', 'queue'], ['決', 'kimeru', 'decide'], ['制', 'sei', 'console'],
	['確', 'tashika', 'a check'], ['答', 'kotae', 'answer'], ['重', 'omoi', 'weight'],
	['記', 'shirusu', 'note'], ['新', 'atarashii', 'new work'], ['走', 'hashiru', 'run now'],
	['押', 'osu', 'push'], ['今', 'ima', 'now'], ['掃', 'haku', 'tidy: sweep away'], ['速', 'hayasa', 'pace']
];
const TABS: [Tab, string][] = [['Garden', '庭'], ['Queue', '列'], ['Decide', '決'], ['Tidy', '掃'], ['Console', '制']];

/** A mark and a number after it, e.g. 待 8. Returns the cell after. */
function counted(g: Grid, x: number, y: number, ch: string, n: string, ink: number): number {
	mark(g, x, y, ch, ink);
	g.text(x + 2, y, n, ink);
	return x + 2 + n.length;
}

export function dispatch(): Book {
	const k = kit(s);
	let tab: Tab = 'Garden';
	let project = '';
	let open = '';
	let task = '';
	let keyOpen = false;
	/** the add page, open while typing: what it is, whose, how soon; `now` when Do now was pressed */
	let adding: { kind: 'task' | 'note'; project: string; priority: string; now?: boolean } | null = null;
	/** the project the Queue and the Tidy sheet are cut down to ('' for all) */
	let only = '';
	/** the Tidy sheet: what the user chose for each row (else Rosemary's proposal), and which part is open */
	let sheet: Record<string, string> = {};
	let part: 'Tasks' | 'Waiting' | 'Finished' = 'Tasks';
	/** the Tidy row opened to read in full */
	let look = '';
	let typing: { label: string; send: (text: string) => void } | null = null;

	const outs = (h: Host) => Object.entries(h.store.all<Out>('dispatchout')).filter(([key]) => key.startsWith('r')).map(([, v]) => v);
	const send = (h: Host, o: Omit<Out, 'created' | 'status'>) => h.store.put('dispatchout', `r${Date.now().toString(36)}`, { ...o, created: new Date().toISOString(), status: 'new' });
	function rack(h: Host, snap: Snapshot): Rack {
		const mine = h.store.get<Rack>('dispatchout', 'rack');
		return { weights: { ...(snap.rack?.weights ?? {}), ...(mine?.weights ?? {}) }, muted: mine?.muted ?? snap.rack?.muted ?? [], pins: mine?.pins ?? snap.rack?.pins ?? [] };
	}
	const weight = (h: Host, snap: Snapshot, p: string) => rack(h, snap).weights[p] ?? snap.weights?.[p] ?? 5;
	const setRack = (h: Host, snap: Snapshot, change: (r: Rack) => void) => { const r = rack(h, snap); change(r); h.store.put('dispatchout', 'rack', r); };
	const control = (h: Host, snap: Snapshot): Control => ({ ...(snap.control ?? {}), ...(h.store.get<Control>('dispatchout', 'control') ?? {}) });
	const setControl = (h: Host, snap: Snapshot, change: (c: Control) => void) => { const c = control(h, snap); change(c); c.updated = new Date().toISOString(); h.store.put('dispatchout', 'control', c); };
	/** Requests not yet taken up by Rosemary, with their keys. */
	const pending = (h: Host) => { const done = h.store.get<Snapshot>('dispatch', 'now')?.handled ?? []; return Object.entries(h.store.all<Out>('dispatchout')).filter(([key, o]) => key.startsWith('r') && o.status === 'new' && !done.includes(key)).sort(([a], [b]) => a.localeCompare(b)).map(([, o]) => o); };
	/** Away as the user last asked for it (still on its way), else as Rosemary reports it. */
	const away = (h: Host, snap: Snapshot) => { const asked = pending(h).filter((o) => o.kind === 'away').pop(); return asked ? { on: asked.action === 'on', until: asked.until ?? '', asked: true } : { on: !!snap.away, until: '', asked: false }; };
	const title = (snap: Snapshot, p: string) => snap.projects?.[p] ?? (p ? p[0].toUpperCase() + p.slice(1) : p);
	const short = (snap: Snapshot, p: string) => (p ? title(snap, p) : 'Loose').split(/[ ,:(]/)[0];
	const projectsOf = (snap: Snapshot) => Object.keys({ ...(snap.weights ?? {}), ...(snap.projects ?? {}) });
	/** Sent and not yet taken up by Rosemary (the copy lists what the bridge has handed over). */
	const sent = (h: Host, p?: string) => Object.entries(h.store.all<Out>('dispatchout')).filter(([key, o]) => key.startsWith('r') && o.status === 'new' && !(h.store.get<Snapshot>('dispatch', 'now')?.handled ?? []).includes(key) && (!p || o.project === p)).length;

	function ask(h: Host, label: string, done: (text: string) => void) {
		typing = { label, send: done };
		h.ask('', (v) => { const t = typing; typing = null; if (v && v.trim() && t) t.send(v.trim()); });
	}

	function submit(h: Host, a: NonNullable<typeof adding>, text: string) {
		if (a.kind === 'note') {
			send(h, { kind: 'note', project: a.project || undefined, text });
			keep(h, a.project || 'loose', text, new Date().toISOString());
		} else send(h, { kind: 'task', project: a.project || undefined, text, priority: a.now ? 'P0' : a.priority, ...(a.now ? { now: true } : {}) });
	}

	/** A line of project names to cut a list down by: All, then each project with something in the list. Returns the row after. */
	function chips(g: Grid, h: Host, snap: Snapshot, r: Rect, among: string[], key: string): number {
		const ps = [...new Set(among)].sort((p, q) => weight(h, snap, q) - weight(h, snap, p) || p.localeCompare(q));
		if (only && !ps.includes(only)) only = '';
		let x = r.x, y = r.y;
		for (const [p, label] of [['', 'All'], ...ps.map((p) => [p, short(snap, p)])] as [string, string][]) {
			if (x + label.length > r.x + r.w) { x = r.x; y++; }
			const on = only === p;
			if (on) g.fill({ x: x - 1, y, w: label.length + 2, h: 1 }, ' ', 5, s.accent);
			g.text(x, y, label, on ? 5 : s.dim, on ? s.accent : undefined);
			g.hit({ x: x - 1, y, w: label.length + 2, h: 1 }, () => { only = p; k.turn(key); h.redraw(); });
			x += label.length + 2;
		}
		return y + 2;
	}

	// ---- Garden ----------------------------------------------------------------------------------------------
	function garden(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		const all = projectsOf(snap).sort((a, b) => weight(h, snap, b) - weight(h, snap, a) || a.localeCompare(b));
		const per = r.w >= 34 ? 4 : 3, each = Math.floor(r.w / per);
		const held = rack(h, snap).muted;
		// the stones take the room there is: taller rows (and bigger stones) when the screen has space for them
		const need = Math.ceil(all.length / per), tall = Math.max(4, Math.min(9, Math.floor((r.h - 2) / Math.max(1, need))));
		const rows = Math.floor((r.h - 1) / tall);
		const shown = all.slice(0, rows * per);
		const at = (i: number) => ({ x: r.x + (i % per) * each, y: r.y + 1 + Math.floor(i / per) * tall });
		const big = Math.min(tall / 4, (each * CW) / 2 / 13), used = Math.ceil(shown.length / per) * tall + 2;
		// the gravel first, then the words over it, so each label sits on a clean patch
		const plate = new Plate(g, CW, CH, r);
		// the gravel runs to the foot of the page; a pine reaches over what the stones leave clear
		const area = { x0: r.x * CW, y0: r.y * CH, x1: (r.x + r.w) * CW, y1: (r.y + r.h - 1) * CH };
		rake(plate, area, shown.map((p, i) => {
			const { x, y } = at(i), w = weight(h, snap, p);
			return { cx: (x + each / 2) * CW, cy: (y + tall - 2) * CH - 6, rx: (3.5 + w * 0.85) * big, ry: (2 + w * 0.35) * big, tall: (3 + w * 0.8) * big, seed: hash(p) % 7, moss: MOSS[hash(p) % MOSS.length], waits: snap.items.some((it) => it.project === p), held: held.includes(p) };
		}));
		// a pine bough reaching over the gravel below the stones, where there is room
		if (r.h - used >= 6) bough(plate, area.x1 - 6, area.y1 - 14, Math.min(200, (r.w * CW) * 0.6), -1);
		plate.paint();
		shown.forEach((p, i) => {
			const { x, y } = at(i);
			const waits = snap.items.filter((it) => it.project === p).length, ready = snap.tasks.filter((t) => t.project === p && t.status === 'queued').length;
			const label = short(snap, p).slice(0, each - 1);
			g.text(x + Math.floor((each - label.length) / 2), y + tall - 2, label, held.includes(p) ? s.dim : s.ink);
			name(g, x + Math.floor((each - label.length) / 2), y + tall - 2, label);
			const [ch, n, ink] = held.includes(p) ? ['止', '', s.dim] : waits ? ['待', String(waits), s.accent] : ready ? ['備', String(ready), s.dim] : ['', '', 0];
			if (ch) counted(g, x + Math.floor((each - 2 - n.length) / 2), y + tall - 1, ch, n, ink);
			g.hit({ x, y, w: each, h: tall }, () => { project = p; task = ''; k.turn('ptasks'); h.redraw(); });
		});
	}

	function weigh(g: Grid, h: Host, snap: Snapshot, x: number, y: number, w: number, p: string) {
		const v = weight(h, snap, p);
		const rods = pic(g);
		for (let i = 0; i < 10; i++) rods.rect((x + i) * CW + 2, y * CH + (i < v ? 3 : 11), 4, i < v ? 10 : 2);
		rods.ink(s.ink);
		g.text(x + 11, y, `${v}`, s.accent);
		k.tap(g, h, x + w - 8, y, ' - ', () => setRack(h, snap, (r) => { r.weights[p] = Math.max(0, v - 1); }));
		k.tap(g, h, x + w - 4, y, ' + ', () => setRack(h, snap, (r) => { r.weights[p] = Math.min(10, v + 1); }));
	}

	function projectPage(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		const p = project, held = rack(h, snap).muted.includes(p);
		let y = r.y;
		for (const l of wrap(title(snap, p), r.w).slice(0, 2)) g.text(r.x, y++, l, s.accent);
		y++;
		weigh(g, h, snap, r.x, y, r.w, p);
		y += 2;
		y = k.row(g, h, { x: r.x, y, w: r.w, h: 4 }, [
			{ label: 'Add note', tap: () => ask(h, `A note for ${short(snap, p)}`, (t) => { send(h, { kind: 'note', project: p, text: t }); keep(h, p, t, new Date().toISOString()); }) },
			{ label: 'Add work', tap: () => ask(h, `New work for ${short(snap, p)}`, (t) => send(h, { kind: 'task', project: p, text: t })) },
			{ label: held ? 'Release' : 'Hold', on: held, tap: () => setRack(h, snap, (x) => { x.muted = held ? x.muted.filter((m) => m !== p) : [...x.muted, p]; }) }
		]);
		const n = sent(h, p);
		if (n) g.text(r.x, y, `${n} sent, for Rosemary's next look`, s.good);
		y += 2;
		taskList(g, h, snap, { x: r.x, y, w: r.w, h: r.y + r.h - y }, snap.tasks.filter((t) => t.project === p), 'ptasks');
	}

	function taskList(g: Grid, h: Host, snap: Snapshot, r: Rect, list: Task[], key: string) {
		const pins = rack(h, snap).pins;
		const order = [...list].sort((a, b) => (pins.includes(b.id) ? 1 : 0) - (pins.includes(a.id) ? 1 : 0) || (a.status === 'queued' ? 0 : 1) - (b.status === 'queued' ? 0 : 1) || (b.score ?? 0) - (a.score ?? 0));
		if (!order.length) return void g.text(r.x, r.y, 'Nothing queued.', s.dim);
		// each task its title in full over two lines (cut only past that), then whose it is and how it stands
		const [from, to] = k.pager(g, h, r, key, order.length, 4);
		order.slice(from, to).forEach((t, i) => {
			const y = r.y + i * 4, pinned = pins.includes(t.id), lines = wrap(t.title, r.w - 7);
			if (lines.length > 2) lines[1] = (lines[1] + ' ' + lines.slice(2).join(' ')).slice(0, r.w - 8) + '~';
			g.text(r.x, y, pinned ? '*' : '.', pinned ? s.accent : s.rule);
			lines.slice(0, 2).forEach((l, j) => g.text(r.x + 2, y + j, l, t.status === 'queued' ? s.ink : s.dim));
			if (t.score !== undefined) g.text(r.x + r.w - 4, y, String(Math.round(t.score)).padStart(4), s.dim);
			const meta = y + Math.min(2, lines.length);
			if (task === t.id) {
				const end = k.tap(g, h, r.x + 2, meta, pinned ? 'Unpin' : 'Pin first', () => setRack(h, snap, (x) => { x.pins = pinned ? x.pins.filter((q) => q !== t.id) : [t.id, ...x.pins]; }));
				k.tap(g, h, end + 1, meta, 'Run now', () => { send(h, { kind: 'run', task: t.id, project: t.project }); task = ''; });
			} else {
				g.text(r.x + 2, meta, `${key === 'queue' ? short(snap, t.project) + ' . ' : ''}${t.status}${t.model ? ' . ' + t.model : ''}${t.note ? ' . ' + t.note : ''}`.slice(0, r.w - 2), s.dim);
				g.hit({ x: r.x, y, w: r.w, h: 3 }, () => { task = t.id; h.redraw(); });
			}
		});
	}

	function queue(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		const y = chips(g, h, snap, r, snap.tasks.map((t) => t.project), 'queue');
		taskList(g, h, snap, { x: r.x, y, w: r.w, h: r.y + r.h - y }, snap.tasks.filter((t) => !only || t.project === only), 'queue');
	}

	// ---- Tidy: everything old on one sheet, each with what to do with it, sent at once ------------------------
	interface Line { id: string; kind: Choice['kind']; project: string; title: string; meta: string; opts: string[]; proposed: string; more?: string[] }
	const WORD: Record<string, string> = { keep: 'Keep', park: 'Park', drop: 'Drop', prioritise: 'Urgent', clear: 'Clear' };
	const TONE: Record<string, number> = { keep: s.dim, park: 8, drop: s.accent, prioritise: s.accent, clear: 9 };
	function lines(snap: Snapshot): Record<typeof part, Line[]> {
		const clean = new Map((snap.cleanup ?? []).map((c) => [c.id, c]));
		const hint = (id: string) => { const c = clean.get(id); return c && c.proposed !== 'keep' ? ` . ${c.why}` : ''; };
		const pick = (id: string, opts: string[]) => { const c = clean.get(id); return c && opts.includes(c.proposed) ? c.proposed : 'keep'; };
		const old = (id: string) => { const c = clean.get(id); return c?.age_days ? `${c.age_days}d . ` : ''; };
		return {
			Tasks: snap.tasks.filter((t) => t.status !== 'running').map((t) => ({ id: t.id, kind: 'task' as const, project: t.project, title: t.title, opts: ['keep', 'park', 'drop', 'prioritise'], proposed: pick(t.id, ['keep', 'park', 'drop']), meta: `${t.id} . ${old(t.id)}${t.status}${t.priority ? ' . ' + t.priority : ''}${t.kind === 'you' ? ' . yours' : ''}${t.size ? ' . ' + t.size : ''}${t.model ? ' ' + t.model : ''}${t.note ? ' . ' + t.note : ''}${hint(t.id)}` })),
			Waiting: snap.items.map((it) => ({ id: it.id, kind: 'question' as const, project: it.project || 'loose', title: it.text, opts: ['keep', 'clear'], proposed: pick(it.id, ['keep', 'clear']), meta: `${it.date} . ${it.type}${hint(it.id)}`,
				more: [...(it.detail ? [it.detail] : []), ...(it.options?.length ? [`Options: ${it.options.join('; ')}`] : []), ...(it.default ? [`If left: ${it.default}`] : [])] })),
			Finished: (snap.cleanup ?? []).filter((c) => c.id.startsWith('done-')).map((c) => ({ id: c.id, kind: 'tidy' as const, project: c.project || 'loose', title: c.title, opts: ['keep', 'clear'], proposed: c.proposed, meta: `${c.age_days}d . ${c.why}` }))
		};
	}
	function tidy(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		const all = lines(snap);
		const sentIds = new Set(pending(h).filter((o) => o.kind === 'tidy').flatMap((o) => (o.choices ?? []).map((c) => c.id)));
		const chosen = (l: Line) => sheet[l.id] ?? l.proposed;
		const changes = (Object.values(all).flat()).filter((l) => !sentIds.has(l.id) && chosen(l) !== 'keep');
		const open_ = Object.values(all).flat().find((l) => l.id === look);
		if (open_) {
			// one row read in full: its whole text, what Rosemary says of it, and its choices as buttons
			const act = chosen(open_), gone = sentIds.has(open_.id);
			const tall = 2 * Math.ceil(open_.opts.length / 4) + 1;
			if (!gone) k.row(g, h, { x: r.x, y: r.y + r.h - tall, w: r.w, h: tall }, open_.opts.map((o) => ({ label: WORD[o], on: act === o, tap: () => { sheet[open_.id] = o; look = ''; } })));
			k.flow(g, h, { ...r, h: r.h - tall - 1 }, 'look', [
				{ text: `${title(snap, open_.project)}${gone ? ' . sent' : act !== 'keep' ? ' . ' + WORD[act] : ''}`, ink: s.accent },
				{ text: open_.title, gap: true },
				...(open_.more ?? []).map((m) => ({ text: m, ink: s.dim, gap: true })),
				{ text: open_.meta, ink: s.dim, gap: true }
			]);
			return;
		}
		let y = r.y;
		// the parts, each with how many it holds
		let x = r.x;
		for (const pt of ['Tasks', 'Waiting', 'Finished'] as const) {
			const label = `${pt} ${all[pt].length}`, on = part === pt;
			if (on) g.fill({ x: x - 1, y, w: label.length + 2, h: 1 }, ' ', 5, s.accent);
			g.text(x, y, label, on ? 5 : s.ink, on ? s.accent : undefined);
			g.hit({ x: x - 1, y, w: label.length + 2, h: 1 }, () => { part = pt; k.turn('tidy'); h.redraw(); });
			x += label.length + 3;
		}
		y += 2;
		const here = all[part];
		y = chips(g, h, snap, { ...r, y }, here.map((l) => l.project), 'tidy');
		const shown = here.filter((l) => !only || l.project === only);
		// what to do with every row shown, in one tap
		g.text(r.x, y, 'All shown', s.dim);
		let bx = r.x + 10;
		for (const o of here[0]?.opts ?? []) bx = k.tap(g, h, bx, y, WORD[o], () => { for (const l of shown) if (!sentIds.has(l.id)) sheet[l.id] = o; }) + 1;
		y += 2;
		// the foot: how many changes, and the one button that sends them all
		const foot = r.y + r.h - 2;
		const send_ = () => {
			const choices: Choice[] = changes.map((l) => ({ id: l.id, kind: l.kind, action: chosen(l), title: l.title.slice(0, 120) }));
			if (choices.length) send(h, { kind: 'tidy', choices, text: `${choices.length}` });
			sheet = {};
		};
		const end = changes.length ? k.tap(g, h, r.x, foot, `Send ${changes.length}`, send_, true) : r.x;
		if (Object.keys(sheet).length) k.tap(g, h, end + 1, foot, 'Undo choices', () => { sheet = {}; });
		else if (!changes.length) g.text(r.x, foot, sentIds.size ? `${sentIds.size} sent, for Rosemary's next look` : 'Tap a row to change what happens to it.', sentIds.size ? s.good : s.dim);
		const list = { x: r.x, y, w: r.w, h: foot - y - 1 };
		if (!shown.length) return void g.text(r.x, y, 'Nothing here.', s.dim);
		// each row: the whole title over up to three lines, then what it is and what is suggested; the choice at the
		// right is tapped round its options, the text opens the row to read in full
		const tall = 4, [from, to] = k.pager(g, h, list, 'tidy', shown.length, tall);
		shown.slice(from, to).forEach((l, i) => {
			const yy = list.y + i * tall, gone = sentIds.has(l.id), act = chosen(l), word = gone ? 'sent' : WORD[act];
			const text = wrap(`${only ? '' : short(snap, l.project) + ': '}${l.title}`, r.w - 9);
			if (text.length > 2) text[1] = text[1].slice(0, r.w - 11) + '~';
			text.slice(0, 2).forEach((t, j) => g.text(r.x, yy + j, t, gone ? s.dim : s.ink));
			if (act !== 'keep' && !gone) g.fill({ x: r.x + r.w - 8, y: yy, w: 8, h: 1 }, ' ', 5, TONE[act]);
			else if (!gone) g.text(r.x + r.w - 8, yy, '[', s.rule), g.text(r.x + r.w - 1, yy, ']', s.rule);
			g.text(r.x + r.w - 7, yy, word, act !== 'keep' && !gone ? 5 : s.dim, act !== 'keep' && !gone ? TONE[act] : undefined);
			const meta = yy + Math.min(2, text.length);
			g.text(r.x + 1, meta, `${sheet[l.id] === undefined && act !== 'keep' ? 'suggested . ' : ''}${l.meta}`.slice(0, r.w - 1), s.dim);
			g.hit({ x: r.x, y: yy, w: r.w - 9, h: tall - 1 }, () => { look = l.id; k.turn('look'); h.redraw(); });
			if (!gone) g.hit({ x: r.x + r.w - 9, y: yy, w: 9, h: 2 }, () => { sheet[l.id] = l.opts[(l.opts.indexOf(act) + 1) % l.opts.length]; h.redraw(); });
		});
	}

	// ---- Decide ----------------------------------------------------------------------------------------------
	function decide(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		const answered = new Set(outs(h).filter((o) => o.kind === 'answer').map((o) => o.item));
		const it = snap.items.find((x) => x.id === open);
		if (it) {
			const choices = it.options?.length ? it.options : it.type === 'check' ? ['Looks right', 'Not right'] : ['Yes', 'No'];
			const items = [
				...choices.map((c) => ({ label: c.slice(0, r.w - 2), tap: () => { send(h, { kind: 'answer', item: it.id, project: it.project, text: c }); open = ''; } })),
				{ label: 'Say more', tap: () => ask(h, 'Your answer', (t) => { send(h, { kind: 'answer', item: it.id, project: it.project, text: t }); open = ''; }) }
			];
			const tall = Math.min(8, 2 * items.length);
			k.row(g, h, { x: r.x, y: r.y + r.h - tall, w: r.w, h: tall }, items);
			k.flow(g, h, { ...r, h: r.h - tall - 1 }, 'item', [
				{ text: `${title(snap, it.project)}, ${it.date}`, ink: s.dim },
				{ text: it.text, gap: true },
				...(it.detail ? [{ text: it.detail, ink: s.dim, gap: true }] : []),
				...(it.default ? [{ text: `If left: ${it.default}`, ink: s.dim, gap: true }] : [])
			]);
			return;
		}
		const left = snap.items.filter((x) => !answered.has(x.id));
		if (!left.length) return void g.text(r.x, r.y, 'Nothing waits on you.', s.dim);
		const [from, to] = k.pager(g, h, r, 'decide', left.length, 4);
		left.slice(from, to).forEach((x, i) => {
			const y = r.y + i * 4;
			mark(g, r.x, y, x.type === 'decide' ? '決' : x.type === 'check' ? '確' : '答', x.type === 'decide' ? s.accent : s.good);
			g.text(r.x + 3, y, short(snap, x.project), x.type === 'decide' ? s.accent : s.good);
			g.text(r.x + r.w - x.date.length, y, x.date, s.dim);
			wrap(x.text, r.w - 2).slice(0, 2).forEach((l, j) => g.text(r.x + 2, y + 1 + j, l, s.ink));
			g.hit({ x: r.x, y, w: r.w, h: 3 }, () => { open = x.id; k.turn('item'); h.redraw(); });
		});
	}

	// ---- Console ---------------------------------------------------------------------------------------------
	function console_(g: Grid, h: Host, snap: Snapshot, r: Rect) {
		let y = r.y;
		// fuel: the window and the week as two scales with their ticks
		const scale = (ch: string, share: number, at: number) => {
			mark(g, r.x, at, ch, s.dim);
			const p = pic(g), x0 = (r.x + 4) * CW, w = (r.w - 9) * CW;
			for (let i = 0; i <= 10; i++) p.rect(x0 + Math.round((i * (w - 1)) / 10), at * CH + (i % 5 ? 11 : 9), 1, i % 5 ? 2 : 4);
			p.rect(x0, at * CH + 13, w, 1);
			p.rect(x0, at * CH + 5, Math.max(1, Math.round(w * Math.min(1, share))), 3);
			p.ink(share > 0.8 ? s.warn : s.ink);
			g.text(r.x + r.w - 4, at, `${Math.round(share * 100)}%`.padStart(4), s.accent);
		};
		scale('時', snap.usage.five / 100, y++);
		scale('週', snap.usage.week / 100, y++);
		y++;
		// the rods: one per project, lowered into the core by its weight; a tap picks it
		const all = projectsOf(snap);
		const colW = Math.max(2, Math.floor(r.w / all.length)), tall = 5;
		const x0 = r.x + Math.floor((r.w - colW * all.length) / 2);
		const rods = new Plate(g, CW, CH, { x: r.x, y, w: r.w, h: tall + 1 });
		const held = rack(h, snap).muted;
		// the core: a pale band the rods drop into
		for (let px = x0 * CW; px < (x0 + colW * all.length) * CW; px += 2) { rods.set(px, (y + tall) * CH - 3, 3); }
		all.forEach((p, i) => {
			const x = x0 + i * colW, w = weight(h, snap, p), cx = x * CW + Math.floor((colW * CW) / 2) - 2;
			for (let j = 0; j < tall * CH - 4; j += 2) { rods.set(cx - 1, y * CH + j, 3); rods.set(cx + 4, y * CH + j, 3); }
			const depth = Math.round(((tall * CH - 6) * w) / 10);
			for (let j = 0; j < depth; j++) for (let q = 0; q < 4; q++) rods.set(cx + q, y * CH + j, held.includes(p) ? 2 : p === project ? 6 : 0);
			const tag = short(snap, p).slice(0, Math.max(1, Math.min(3, colW - 1))).toUpperCase();
			g.text(x + Math.floor((colW - tag.length) / 2), y + tall, tag, p === project ? s.accent : s.dim);
			g.hit({ x, y, w: colW, h: tall + 1 }, () => { project = project === p ? '' : p; h.redraw(); });
		});
		rods.paint();
		y += tall + 2;
		if (project) {
			g.text(r.x, y, short(snap, project).slice(0, r.w), s.accent);
			weigh(g, h, snap, r.x, y + 1, r.w, project);
		} else g.text(r.x, y, 'Tap a rod to set its weight.', s.dim);
		y += 3;
		const c = control(h, snap), lead = 7, aw = away(h, snap);
		// how the planner spends: its mode, how often it looks (the pace), away, and the queue held or pushed
		g.text(r.x, y, 'Mode', s.dim);
		y = k.row(g, h, { x: r.x + lead, y, w: r.w - lead, h: 4 }, MODES.map(([m, word]) => ({ label: word, on: (c.mode ?? 'normal') === m, tap: () => setControl(h, snap, (x) => { x.mode = m; }) })));
		g.text(r.x, y, 'Pace', s.dim);
		y = k.row(g, h, { x: r.x + lead, y, w: r.w - lead, h: 4 }, TEMPOS.map(([m, word]) => ({ label: word, on: c.tempo === m, tap: () => setControl(h, snap, (x) => { x.tempo = m; x.tempo_at = new Date().toISOString(); }) })));
		const pace = TEMPOS.find(([m]) => m === c.tempo);
		if (pace) { g.text(r.x + lead, y, pace[2].slice(0, r.w - lead), s.dim); y += 2; }
		g.text(r.x, y, 'Away', s.dim);
		const spells: [string, string][] = [['1d', '1 day'], ['3d', '3 days'], ['7d', '1 week']];
		y = k.row(g, h, { x: r.x + lead, y, w: r.w - lead, h: 4 }, [
			{ label: 'Here', on: !aw.on, tap: () => { if (aw.on) send(h, { kind: 'away', action: 'off' }); } },
			...spells.map(([u, word]) => ({ label: word, on: aw.on && aw.until === u, tap: () => send(h, { kind: 'away', action: 'on', until: u }) }))
		]);
		if (aw.on) g.text(r.x + lead, y++, (aw.asked ? 'asked: spends the spare tokens while you are away' : snap.awayUntil ? `away until ${new Date(snap.awayUntil).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : 'away').slice(0, r.w - lead), s.dim);
		g.text(r.x, y, 'Queue', s.dim);
		y = k.row(g, h, { x: r.x + lead, y, w: r.w - lead, h: 4 }, [
			{ label: c.hold ? 'Release' : 'Hold', on: !!c.hold, tap: () => setControl(h, snap, (x) => { x.hold = !c.hold; }) },
			{ label: 'Push one', tap: () => send(h, { kind: 'push', text: '1' }) }
		]);
		if (snap.next) g.text(r.x, y++, `next look ${new Date(snap.next).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`, s.dim);
		const n = sent(h);
		if (n) g.text(r.x, y++, `${n} sent, for Rosemary's next look`, s.good);
	}

	// ---- the scroll head: enso, seal, bamboo ------------------------------------------------------------------
	function head(g: Grid, h: Host, snap: Snapshot, x: number, y: number, w: number) {
		const area = { x, y, w, h: 3 };
		const plate = new Plate(g, CW, CH, area);
		enso(plate, x * CW + 20, y * CH + 24, 18, snap.usage.five / 100);
		bamboo(plate, (x + w) * CW - 20, y * CH + 2, 3 * CH - 4, snap.usage.week / 100);
		plate.paint();
		g.hit({ x, y, w: 6, h: 3 }, () => { tab = 'Console'; project = ''; });
		g.hit({ x: x + w - 4, y, w: 4, h: 3 }, () => { tab = 'Console'; project = ''; });
		// the numbers that matter, large, each named in words under it: the window (the enso), the week (the
		// bamboo), and what waits on the user, or else what is ready to run
		const waiting = snap.items.filter((it) => !outs(h).some((o) => o.item === it.id)).length;
		// (in a narrow head the week is left to the bamboo, so the numbers keep their room)
		gauges(g, s, x + 6, y, w - 11, [
			{ n: `${snap.usage.five}%`, label: 'window', ink: s.ink, tap: () => { tab = 'Console'; project = ''; } },
			...(w - 11 >= 27 ? [{ n: `${snap.usage.week}%`, label: 'week', ink: s.ink, tap: () => { tab = 'Console'; project = ''; } }] : []),
			waiting ? { n: waiting, label: 'for you', ink: s.accent, tap: () => { tab = 'Decide'; open = ''; project = ''; keyOpen = false; } } : { n: snap.tasks.filter((t) => t.status === 'queued').length, label: 'ready', ink: s.dim }
		]);
	}

	/** The seal by the title (GO, HOLD or AWAY) and, under it, when Rosemary looks next. */
	function status(g: Grid, h: Host, snap: Snapshot, x: number, y: number) {
		const c = control(h, snap);
		if (away(h, snap).on) seal(g, x, y, '休', 'AWAY'); else if (c.hold) seal(g, x, y, '止', 'HOLD'); else seal(g, x, y, '進', 'GO');
		if (snap.next) g.text(x - 2, y + 1, `next ${new Date(snap.next).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`, s.dim);
	}

	function draw(g: Grid, h: Host) {
		g.clear(s.ink, s.ground);
		const snap = h.store.get<Snapshot>('dispatch', 'now');
		const wide = g.cols >= 76;
		const w = Math.min(wide ? 96 : 56, g.cols - 4), x = Math.floor((g.cols - w) / 2);
		const inner = keyOpen ? () => { keyOpen = false; } : look && tab === 'Tidy' ? () => { look = ''; } : project && tab === 'Garden' ? () => { project = ''; task = ''; } : open ? () => { open = ''; } : task ? () => { task = ''; } : null;
		corner(g, s, x, 1, () => { project = open = task = ''; h.go('shelf'); }, inner ? { label: '< Back', tap: inner } : undefined);
		const p = pic(g);
		big(p, x * CW, 3 * CH, 'Dispatch', 2);
		p.ink(s.ink);
		name(g, x, 3, 'Dispatch');
		if (!typing) {
			// the key: what each mark means, folded away until asked for
			g.text(x + w - 3, 1, 'Key', keyOpen ? s.accent : s.dim);
			name(g, x + w - 3, 1, 'Key');
			g.hit({ x: x + w - 5, y: 0, w: 5, h: 2 }, () => { keyOpen = !keyOpen; k.turn('key'); h.redraw(); });
			// quick add: type first, then say what it is and whose
			k.tap(g, h, x + w - 3, 3, '+', () => {
				adding = { kind: 'task', project: project || '', priority: 'P2' };
				typing = { label: 'Add to the queue', send: () => {} };
				h.ask('', (v) => { const a = adding; typing = null; adding = null; if (v && v.trim() && a) submit(h, a, v.trim()); });
			}, true);
		}
		frame(g, { x: x - 2, y: 0, w: w + 4, h: g.rows }, s.rule);
		let y = 6;
		if (typing) {
			g.text(x, y, typing.label, s.accent);
			const lines = wrap(`${h.typing() ?? ''}_`, Math.min(w, 56)).slice(-4);
			lines.forEach((l, i) => g.text(x, y + 2 + i, l, s.ink));
			y += 3 + Math.max(2, lines.length);
			if (adding && snap) {
				// the add page: what it is, how soon and whose, chosen while typing, all on the one page
				const a = adding, lead = 9;
				g.text(x, y, 'As', s.dim);
				y = k.row(g, h, { x: x + lead, y, w: w - lead, h: 2 }, (['task', 'note'] as const).map((kd) => ({ label: kd === 'task' ? 'Work' : 'Note', on: a.kind === kd, tap: () => { a.kind = kd; } })));
				if (a.kind === 'task') {
					g.text(x, y, 'Priority', s.dim);
					y = k.row(g, h, { x: x + lead, y, w: w - lead, h: 4 }, PRIORITY.map(([pr, word]) => ({ label: word, on: a.priority === pr, tap: () => { a.priority = pr; } })));
				}
				g.text(x, y, 'Project', s.dim);
				y = k.row(g, h, { x: x + lead, y, w: w - lead, h: 12 }, [{ label: 'Sort it', on: a.project === '', tap: () => { a.project = ''; } },
					...projectsOf(snap).sort((p, q) => weight(h, snap, q) - weight(h, snap, p)).map((p) => ({ label: short(snap, p), on: a.project === p, tap: () => { a.project = p; } }))]) + 1;
				let end = k.tap(g, h, x, y, 'Send', () => h.finish(true), true);
				if (a.kind === 'task') end = k.tap(g, h, end + 1, y, 'Do now', () => { a.now = true; h.finish(true); });
				k.tap(g, h, end + 1, y, 'Cancel', () => h.finish(false));
				if (a.kind === 'task') wrap('Do now makes it urgent and pushes one run, so it starts at Rosemary\'s next look.', w).forEach((l, i) => g.text(x, y + 3 + i, l, s.dim));
				return;
			}
			const end = k.tap(g, h, x, y, 'Send', () => h.finish(true), true);
			k.tap(g, h, end + 1, y, 'Cancel', () => h.finish(false));
			return;
		}
		// the stones under the title, where the page is tall enough
		if (g.rows >= 34 && !(tab === 'Tidy' && !wide) && !keyOpen) y = banner(g, s, 'dispatch', x - 1, y, w + 2, g.rows >= 44 ? 3 : 2) + 1;
		if (!snap) {
			for (const l of wrap('Nothing from Rosemary yet. The queue writes its state here once the copy is switched on.', w)) g.text(x, y++, l, s.dim);
			return;
		}
		const bottom = g.rows - 3;
		status(g, h, snap, x + w - 9, 3);
		if (wide) {
			// the garden always open on the left; the scroll head and the tab on the right
			const half = Math.floor((w - 4) / 2);
			head(g, h, snap, x + half + 4, y, half);
			const left = { x, y, w: half, h: bottom - y - 1 }, right = { x: x + half + 4, y: y + 4, w: half, h: bottom - y - 5 };
			for (let yy = y; yy < bottom - 1; yy += 2) g.text(x + half + 1, yy, ':', s.rule);
			garden(g, h, snap, left);
			if (keyOpen) key(g, h, right);
			else if (tab === 'Garden') project ? projectPage(g, h, snap, right) : g.text(right.x, right.y, 'Tap a stone to open its project.', s.dim);
			else if (tab === 'Queue') queue(g, h, snap, right);
			else if (tab === 'Tidy') tidy(g, h, snap, right);
			else if (tab === 'Decide') decide(g, h, snap, right);
			else console_(g, h, snap, right);
		} else {
			head(g, h, snap, x, y, w);
			y += 4;
			const body = { x, y, w, h: bottom - y - 1 };
			if (keyOpen) key(g, h, body);
			else if (tab === 'Garden') (project ? projectPage : garden)(g, h, snap, body);
			else if (tab === 'Queue') queue(g, h, snap, body);
			else if (tab === 'Tidy') tidy(g, h, snap, body);
			else if (tab === 'Decide') decide(g, h, snap, body);
			else console_(g, h, snap, body);
		}
		marks(g, h, x, w);
	}

	/** The dock in marks: each tab its kanji, the open one with its word beside it. */
	function marks(g: Grid, h: Host, x: number, w: number) {
		const end = g.rows, y = end - 2;
		// every tab its mark and its word, when there is room for all of them; else the open one only
		const all = TABS.reduce((a, [t]) => a + 5 + t.length, 0) <= w;
		const size = TABS.map(([t]) => (all || (t === tab && !keyOpen) ? 5 + t.length : 4));
		// what room is left is shared evenly, as in the other books' docks
		const spare = Math.max(0, w - size.reduce((a, b) => a + b, 0)) / TABS.length;
		for (let i = 0; i < w; i += 2) g.text(x + i, end - 3, '.', s.rule);
		let across = x;
		TABS.forEach(([t, ch], i) => {
			const on = t === tab && !keyOpen, n = size[i], from = Math.round(across), at = Math.round(across + spare / 2);
			across += n + spare;
			const to = i === TABS.length - 1 ? x + w : Math.round(across);
			if (on) {
				g.fill({ x: at, y, w: n, h: 1 }, ' ', 5, s.accent);
				mark(g, at + 1, y, ch, 5);
				g.text(at + 4, y, t, 5, s.accent);
			} else {
				// Decide is the Dispatch's main way in: its mark keeps the seal's colour
				mark(g, at + 1, y, ch, t === 'Decide' ? s.accent : s.ink);
				if (all) g.text(at + 4, y, t, t === 'Decide' ? s.accent : s.ink);
			}
			name(g, at + 1, y, t);
			g.hit({ x: from, y: end - 3, w: to - from, h: 3 }, () => { tab = t; project = open = task = look = ''; keyOpen = false; h.redraw(); });
		});
	}

	function key(g: Grid, h: Host, r: Rect) {
		g.text(r.x, r.y, 'The marks', s.accent);
		const body = { x: r.x, y: r.y + 2, w: r.w, h: r.h - 2 };
		const tall = body.h >= KEY.length * 2 + 2 ? 2 : 1, [from, to] = k.pager(g, h, body, 'key', KEY.length, tall);
		KEY.slice(from, to).forEach(([ch, reading, meaning], i) => {
			const y = body.y + i * tall;
			mark(g, body.x, y, ch, s.ink);
			g.text(body.x + 3, y, reading, s.dim);
			g.text(body.x + 14, y, meaning.slice(0, r.w - 14), s.ink);
		});
	}

	return { id: 'dispatch', title: 'The Dispatch', dialect: () => s, draw };
}
