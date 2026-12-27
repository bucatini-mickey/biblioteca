/**
 * The Dispatch: the queue on Rosemary, in the look "Sumi": washi paper, one black ink and a vermilion seal.
 *
 * Garden: what waits on the user, the week's fuel, and every project with what it wants and what it has queued; the
 *   three stones are the projects that wait most, as large as their weight, ringed in vermilion. A project opens.
 * Queue: what will run, in order; a task can be pinned first or run now.
 * Decide: what waits on the user, one question at a time.
 * Tidy: everything old on one sheet (open tasks, waiting cards, finished work), each with what to do with it,
 *   Rosemary's clean-up proposals filled in; one Send hands the lot over as Triage decisions.
 * Console: the fuel left, the mode, the pace (how often Rosemary looks), away, hold and push, and the weights.
 *
 * Reads `dispatch/now` (Rosemary's copy of the queue, tools/make-dispatch.mjs). Writes what the user asks into
 * `dispatchout` (requests, and the `rack` and `control` settings); Rosemary's bridge hands them to the planner.
 */
import { choice, el, picture, press, type Easel, type Kid, type Node_ } from '../../core/sheet.ts';
import { KANJI } from '../../core/kanji.ts';
import type { Dialect } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { draft, foot, top, type Sheet } from '../../shell/leaf.ts';
import { keep } from '../notes/page.ts';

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
/** Something that waits on the user: a question, or a check of finished work. */
export interface Item { id: string; type: string; project: string; date: string; text: string; detail?: string; options?: string[]; default?: string }
export interface Snapshot {
	handled?: string[];
	updated: string;
	usage: { five: number; week: number; five_reset?: string; week_reset?: string; why?: string };
	next?: string; cadence?: string; hold?: boolean; away?: boolean; awayUntil?: string;
	cleanup?: Clean[];
	forecast?: { ready: number };
	tasks: Task[];
	items: Item[];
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

/** Stands for work and questions of no project, where projects are chosen between. */
const NONE = '-';
type Tab = 'Garden' | 'Queue' | 'Decide' | 'Tidy' | 'Console';

const PRIORITY: [string, string][] = [['P0', 'Urgent'], ['P1', 'Soon'], ['P2', 'Normal'], ['P3', 'Someday']];
/** The planner's modes and tempos (plan.py MODES, TEMPOS), as the Console offers them. */
const MODES: [string, string][] = [['economy', 'Economy'], ['normal', 'Normal'], ['quality', 'Quality'], ['max', 'Max']];
const TEMPOS: [string, string, string][] = [['daily', 'Daily', 'once a day, 08:07'], ['checkpoints', 'Twice', 'twice a day, 08:07 and 20:07'], ['still', '3-hourly', 'every 3 hours, 08:07 to 23:07'], ['steady', 'Hourly', 'hourly while you are up'], ['brisk', 'Brisk', 'every 15 minutes, for 2 hours']];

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
function rake(p: Easel, area: { x0: number; y0: number; x1: number; y1: number }, rocks: Rock[]) {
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

/** What the Dispatch wears (the look "Sumi"): washi paper, one black ink, a vermilion seal; questions and numbers in Shippori Mincho. */
const CSS = `
.dispatch{background:#f6f3ec;color:#1f1d1a;--dim:#5a554b;--red:#b8371f;--line:#dcd5c6;--edge:#a69d8b;--fresh:#fffdf8}
.dispatch h1,.dispatch h2,.dispatch .num,.dispatch .min{font-family:'Shippori Mincho','Yu Mincho',serif;font-weight:600}
.dispatch .top{color:var(--dim)}.dispatch .top .right{color:var(--red)}
.dispatch .dim{color:var(--dim)}.dispatch .red{color:var(--red)}.dispatch .small{font-size:14px}
.dispatch h1{font-size:34px;line-height:1.2}
.dispatch h2{font-size:22px;line-height:1.25}
.dispatch .title{display:flex;align-items:center;gap:12px;margin:4px 0 16px}
.dispatch .waits{display:flex;align-items:flex-end;gap:14px;text-align:left;min-height:96px}
.dispatch .waits .num{font-size:108px;line-height:.86;letter-spacing:-.04em;color:var(--red)}
.dispatch .waits span+span{padding-bottom:6px;font-size:18px;font-weight:500;line-height:1.3}
.dispatch .raked{display:flex;justify-content:center;overflow:hidden;margin:12px -20px 0}
.dispatch .fuel{display:flex;justify-content:space-between;gap:12px;margin:14px 0 18px}
.dispatch .fuel dt,.dispatch .cols{font-size:14px;color:var(--dim)}
.dispatch .fuel dd{font-size:26px;line-height:1.15;display:flex;align-items:center;gap:8px}
.dispatch .cols,.dispatch .proj{display:grid;grid-template-columns:minmax(0,1fr) 62px 62px;align-items:center}
.dispatch .cols{padding-bottom:6px}.dispatch .cols span+span{text-align:right}
.dispatch .proj{width:100%;min-height:48px;border-top:1px solid var(--line);font-size:17px;font-weight:500}
.dispatch .proj .num{font-size:23px;text-align:right}.dispatch .proj .none{color:#8a8375}
.dispatch .chip{min-height:44px;padding:0 13px;border:1px solid var(--edge);font-weight:500;font-size:15px;text-align:center}
.dispatch .chip[aria-pressed=true]{background:#1f1d1a;border-color:#1f1d1a;color:#f6f3ec}
.dispatch .chips{margin-bottom:18px}
.dispatch .lab{font:600 15px Inter,system-ui,sans-serif;color:var(--dim);margin:22px 0 8px}
.dispatch .q{font-size:31px;line-height:1.28;text-wrap:pretty}
.dispatch .stack{display:flex;flex-direction:column;gap:18px}
.dispatch .opt{display:grid;grid-template-columns:24px minmax(0,1fr);gap:14px;align-items:center;min-height:64px;padding:12px 16px;border:1px solid var(--edge);font-size:17px;line-height:1.35;font-weight:500;margin-bottom:10px;cursor:pointer}
.dispatch .opt.on{outline:2px solid #1f1d1a;outline-offset:-2px;background:var(--fresh)}
.dispatch .opt input{width:22px;height:22px;accent-color:var(--red)}
.dispatch .opt small{display:block;font-size:14px;font-weight:400;color:var(--dim)}
.dispatch textarea{padding:12px 16px;border:1px solid var(--edge);background:transparent;font-size:17px;height:80px}
.dispatch .q.long{font-size:24px;line-height:1.35}
.dispatch .q.essay{font:500 18px/1.5 Inter,system-ui,sans-serif}
.dispatch textarea.min{height:168px;padding:16px 18px;background:var(--fresh);font-size:24px;line-height:1.45}
.dispatch .big{background:#1f1d1a;color:#f6f3ec}.dispatch .big.go{background:var(--red);color:#fff8f0}
.dispatch .big.line,.dispatch .plain{border:1px solid #1f1d1a;background:none;color:inherit;font-weight:500}
.dispatch .big.line{flex:0 1 auto;padding:0 20px}.dispatch .plain{padding:0 16px;text-align:center}
.dispatch .two{display:grid;grid-template-columns:1fr 1fr;border:1px solid #1f1d1a}
.dispatch .two .chip{border:0;font-size:17px}
.dispatch .foot,.dispatch .bar{background:#f6f3ec}.dispatch .foot,.dispatch .barwrap{border-top:1px solid var(--line)}
.dispatch .foot{color:var(--dim)}.dispatch .tab[aria-current],.dispatch .tab .n{color:var(--red)}.dispatch .tab{font-size:15px}
.dispatch .task{border-top:1px solid var(--line);padding:4px 0}
.dispatch .task>button{width:100%;padding:8px 0;display:block}
.dispatch .task b{font-weight:500;font-size:17px;line-height:1.35;display:block}
.dispatch .task .meta{font-size:14px;color:var(--dim)}
.dispatch .task .row{padding:2px 0 12px}
.dispatch .tidy{display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:12px;align-items:start}
.dispatch .tidy .chip{margin-top:10px;padding:0 6px}
.dispatch .tidy .chip.act{background:var(--red);border-color:var(--red);color:#fff8f0}.dispatch .tidy .chip.act.soft{background:#4b5b39;border-color:#4b5b39}
.dispatch .weigh{display:grid;grid-template-columns:minmax(0,1fr) 128px 32px;align-items:center;gap:12px;min-height:48px;border-top:1px solid var(--line);font-size:17px}
.dispatch .weigh.one{grid-template-columns:auto minmax(0,1fr) 32px;border:0;margin-bottom:10px}
.dispatch input[type=range]{width:100%;height:44px;accent-color:#1f1d1a;background:none}
.dispatch .weigh .num{font-size:22px;text-align:right;color:var(--red)}
.dispatch .gauge{height:8px;background:var(--line);margin:2px 0 14px}.dispatch .gauge i{display:block;height:100%;background:#1f1d1a}
.dispatch .gauge i.much{background:#8a2a19}
.dispatch .between{display:flex;justify-content:space-between;gap:12px}
.dispatch .mark{display:grid;grid-template-columns:44px 104px minmax(0,1fr);align-items:center;min-height:48px;border-top:1px solid var(--line)}
.dispatch .big:disabled{opacity:.45}
.dispatch .good{color:#4b5b39}
.dispatch .link{text-decoration:underline;text-underline-offset:3px}
@media (min-width:800px){.dispatch .raked{margin:12px 0 0;justify-content:flex-start}}
`;

export function dispatch(): Book {
	let tab: Tab = 'Garden';
	let project = '';
	let task = '';
	let keyOpen = false;
	/** the add page: what it is, whose, how soon */
	let adding: { kind: 'task' | 'note'; project: string; priority: string } | null = null;
	/** the project the Queue, the questions and the Tidy sheet are cut down to ('' for all, NONE for those of no project) */
	let only = '';
	/** the question in view: put off ones go to the back; what is chosen, and what is typed instead */
	let later: string[] = [], answer: { id: string; pick: string; own: string } = { id: '', pick: '', own: '' };
	let listed = false;
	/** the Tidy sheet: what the user chose for each row (else Rosemary's proposal), and which part is open */
	let sheet: Record<string, string> = {};
	let part: 'Tasks' | 'Waiting' | 'Finished' = 'Tasks';
	/** the Tidy row opened to read in full */
	let look = '';

	const send = (h: Host, o: Omit<Out, 'created' | 'status'>) => {
		let at = Date.now();
		while (h.store.get('dispatchout', `r${at.toString(36)}`)) at++;
		h.store.put('dispatchout', `r${at.toString(36)}`, { ...o, created: new Date().toISOString(), status: 'new' });
	};
	const outs = (h: Host) => Object.entries(h.store.all<Out>('dispatchout')).filter(([key]) => key.startsWith('r')).map(([, v]) => v);
	function rack(h: Host, snap: Snapshot): Rack {
		const mine = h.store.get<Rack>('dispatchout', 'rack');
		return { weights: { ...(snap.rack?.weights ?? {}), ...(mine?.weights ?? {}) }, muted: mine?.muted ?? snap.rack?.muted ?? [], pins: mine?.pins ?? snap.rack?.pins ?? [] };
	}
	const weight = (h: Host, snap: Snapshot, p: string) => rack(h, snap).weights[p] ?? snap.weights?.[p] ?? 5;
	const setRack = (h: Host, snap: Snapshot, change: (r: Rack) => void) => { const r = rack(h, snap); change(r); h.store.put('dispatchout', 'rack', r); };
	const control = (h: Host, snap: Snapshot): Control => ({ ...(snap.control ?? {}), ...(h.store.get<Control>('dispatchout', 'control') ?? {}) });
	const setControl = (h: Host, snap: Snapshot, change: (c: Control) => void) => { const c = control(h, snap); change(c); c.updated = new Date().toISOString(); h.store.put('dispatchout', 'control', c); };
	/** Requests not yet taken up by Rosemary (the copy lists what the bridge has handed over), oldest first. */
	const pending = (h: Host) => { const done = h.store.get<Snapshot>('dispatch', 'now')?.handled ?? []; return Object.entries(h.store.all<Out>('dispatchout')).filter(([key, o]) => key.startsWith('r') && o.status === 'new' && !done.includes(key)).sort(([a], [b]) => a.localeCompare(b)).map(([, o]) => o); };
	/** Away as the user last asked for it (still on its way), else as Rosemary reports it. */
	const away = (h: Host, snap: Snapshot) => { const asked = pending(h).filter((o) => o.kind === 'away').pop(); return asked ? { on: asked.action === 'on', until: asked.until ?? '', asked: true } : { on: !!snap.away, until: '', asked: false }; };
	const title = (snap: Snapshot, p: string) => (!p ? 'No project yet' : snap.projects?.[p] ?? p[0].toUpperCase() + p.slice(1));
	/** A project's name without what follows a comma, colon or bracket. */
	const short = (snap: Snapshot, p: string) => title(snap, p).split(/[,:(]/)[0].trim();
	/** Shorter still, for a chip: "Tachyon" for "Tachyon and Tokamak". */
	const brief = (snap: Snapshot, p: string) => short(snap, p).split(' and ')[0];
	const projectsOf = (h: Host, snap: Snapshot) => Object.keys({ ...(snap.weights ?? {}), ...(snap.projects ?? {}) }).sort((a, b) => weight(h, snap, b) - weight(h, snap, a) || a.localeCompare(b));
	const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
	const waiting = (h: Host, snap: Snapshot) => { const answered = new Set(outs(h).filter((o) => o.kind === 'answer').map((o) => o.item)); return snap.items.filter((it) => !answered.has(it.id)); };
	const mine = (p: string | undefined) => !only || (only === NONE ? !p : p === only);
	const kanji = (ch: string, k = 1.5, ink = 0) => picture(`${ch}${ink}`, 16, 16, k, s.palette, '', (p) => (KANJI[ch] ?? []).forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') p.set(x, y, ink); })));
	const go = (h: Host, change: () => void) => () => { change(); h.redraw(); };
	const to = (t: Tab) => { tab = t; project = task = look = only = ''; keyOpen = listed = false; };
	const openAdd = (h: Host, p: string, kind: 'task' | 'note' = 'task') => go(h, () => { adding = { kind, project: p, priority: 'P2' }; });
	const onTheWay = (h: Host, n: number) => (n ? el('p', { class: 'good' }, `${n} sent, for Rosemary's next look.`) : null);

	/** Project names to cut a list down by: All, then each project with something in the list. */
	function chips(h: Host, snap: Snapshot, among: (string | undefined)[]): Kid {
		const ps = [...new Set(among.map((p) => p || NONE))].sort((p, q) => (p === NONE ? 1 : q === NONE ? -1 : weight(h, snap, q) - weight(h, snap, p) || p.localeCompare(q)));
		if (only && !ps.includes(only)) only = '';
		return ps.length < 2 && !only ? null : el('div', { class: 'row chips' }, [['', 'All'], ...ps.map((p) => [p, brief(snap, p === NONE ? '' : p)])].map(([p, label]) => choice(label, only === p, go(h, () => { only = p; }))));
	}

	// ---- Garden ----------------------------------------------------------------------------------------------
	function garden(h: Host, snap: Snapshot): Kid[] {
		const all = projectsOf(h, snap), left = waiting(h, snap), held = rack(h, snap).muted;
		const waits = (p: string) => left.filter((it) => (it.project || '') === p).length, ready = (p: string) => snap.tasks.filter((t) => (t.project || '') === p && t.status === 'queued').length;
		const rows = [...(waits('') || ready('') ? [''] : []), ...all].sort((a, b) => waits(b) - waits(a) || ready(b) - ready(a));
		// three stones: the projects that wait on you most, each as large as its weight
		const three = [...all].sort((a, b) => waits(b) - waits(a) || weight(h, snap, b) - weight(h, snap, a)).slice(0, 3);
		const at = [[86, 92], [214, 122], [306, 78]];
		const rocks = three.map((p, i): Rock => { const rx = 14 + weight(h, snap, p) * 2.6; return { cx: at[i][0], cy: at[i][1], rx, ry: rx * 0.42, tall: rx * 0.62, seed: hash(p) % 7, moss: MOSS[hash(p) % MOSS.length], waits: waits(p) > 0, held: held.includes(p) }; });
		const c = control(h, snap), state = away(h, snap).on ? '休' : c.hold ? '止' : '進';
		const num = (n: number, red: boolean) => el('span', { class: n ? (red ? 'num red' : 'num') : 'num none' }, n || '·');
		return [
			press('waits', go(h, () => to('Decide')), null, el('span', { class: 'num' }, left.length), el('span', null, left.length === 1 ? 'thing needs' : 'things need', el('br', null), 'your answer')),
			el('div', { class: 'raked' }, picture(JSON.stringify(rocks), 346, 162, 1, s.palette, 'A dry garden: stones in raked gravel', (p) => rake({ set: (x, y, ink) => p.set(x - 14, y - 14, ink) }, { x0: 14, y0: 14, x1: 360, y1: 176 }, rocks))),
			el('dl', { class: 'fuel' },
				el('div', null, el('dt', null, 'Week used'), el('dd', { class: 'num' }, `${snap.usage.week}%`)),
				el('div', null, el('dt', null, 'This window'), el('dd', { class: 'num' }, `${snap.usage.five}%`)),
				el('div', null, el('dt', null, state === '休' ? 'Away' : state === '止' ? 'On hold' : 'Next run'), el('dd', { class: 'num' }, state === '止' || !snap.next ? '' : clock(snap.next), kanji(state, 1.25, 6)))),
			el('div', { class: 'cols' }, el('span', null, 'Project'), el('span', null, 'For you'), el('span', null, 'Queued')),
			el('ul', null, rows.map((p) => el('li', { key: p || NONE }, press('proj', go(h, () => { if (p) { project = p; task = ''; } else { to('Decide'); only = NONE; } }), null,
				el('span', { class: held.includes(p) ? 'dim' : undefined }, short(snap, p), held.includes(p) ? ', held' : ''), num(waits(p), true), num(ready(p), false))))),
			onTheWay(h, pending(h).length)
		];
	}

	const slider = (h: Host, snap: Snapshot, p: string) => el('input', { type: 'range', min: 0, max: 10, step: 1, value: weight(h, snap, p), 'aria-label': `Weight of ${short(snap, p)}`, onInput: (ev) => { const v = Number((ev.target as HTMLInputElement).value); setRack(h, snap, (r) => { r.weights[p] = v; }); h.redraw(); } });

	function projectPage(h: Host, snap: Snapshot): Kid[] {
		const p = project, held = rack(h, snap).muted.includes(p), n = waiting(h, snap).filter((it) => it.project === p).length;
		return [
			el('h1', { class: 'title' }, title(snap, p)),
			n ? press('plain red', go(h, () => { to('Decide'); only = p; }), { style: 'margin-bottom:10px' }, n === 1 ? '1 thing needs your answer' : `${n} things need your answer`) : null,
			el('div', { class: 'weigh one' }, 'Weight', slider(h, snap, p), el('span', { class: 'num' }, weight(h, snap, p))),
			el('div', { class: 'row', style: 'margin-bottom:20px' }, press('plain', openAdd(h, p), null, 'Add work'), press('plain', openAdd(h, p, 'note'), null, 'Add note'),
				choice(held ? 'Release' : 'Hold', held, go(h, () => setRack(h, snap, (x) => { x.muted = held ? x.muted.filter((m) => m !== p) : [...x.muted, p]; })))),
			onTheWay(h, pending(h).filter((o) => o.project === p).length),
			taskList(h, snap, snap.tasks.filter((t) => t.project === p), false)
		];
	}

	function taskList(h: Host, snap: Snapshot, list: Task[], named: boolean): Kid {
		const pins = rack(h, snap).pins;
		const order = [...list].sort((a, b) => (pins.includes(b.id) ? 1 : 0) - (pins.includes(a.id) ? 1 : 0) || (a.status === 'queued' ? 0 : 1) - (b.status === 'queued' ? 0 : 1) || (b.score ?? 0) - (a.score ?? 0));
		if (!order.length) return el('p', { class: 'dim' }, 'Nothing queued.');
		return el('ul', null, order.map((t) => {
			const pinned = pins.includes(t.id), here = task === t.id;
			return el('li', { class: 'task', key: t.id },
				press(t.status === 'queued' ? '' : 'dim', go(h, () => { task = here ? '' : t.id; }), { 'aria-expanded': here ? 'true' : 'false' }, el('b', null, t.title),
					el('span', { class: 'meta' }, [pinned ? 'pinned first' : '', named ? short(snap, t.project) : '', t.status, t.model, t.note].filter(Boolean).join(', '))),
				here ? el('div', { class: 'row' }, choice(pinned ? 'Unpin' : 'Pin first', pinned, go(h, () => setRack(h, snap, (x) => { x.pins = pinned ? x.pins.filter((q) => q !== t.id) : [t.id, ...x.pins]; }))),
					press('plain', go(h, () => { send(h, { kind: 'run', task: t.id, project: t.project }); task = ''; }), null, 'Run now')) : null);
		}));
	}

	const headed = (t: Tab, ...more: Kid[]) => el('div', { class: 'title' }, kanji(TABS.find(([x]) => x === t)![1], 2), el('h1', null, t), ...more);
	const queue = (h: Host, snap: Snapshot): Kid[] => [headed('Queue'), chips(h, snap, snap.tasks.map((t) => t.project)), taskList(h, snap, snap.tasks.filter((t) => mine(t.project)), true)];

	// ---- Tidy: everything old on one sheet, each with what to do with it, sent at once ------------------------
	interface Line { id: string; kind: Choice['kind']; project: string; title: string; meta: string; opts: string[]; proposed: string; more?: string[] }
	const WORD: Record<string, string> = { keep: 'Keep', park: 'Park', drop: 'Drop', prioritise: 'Urgent', clear: 'Clear' };
	function lines(snap: Snapshot): Record<typeof part, Line[]> {
		const clean = new Map((snap.cleanup ?? []).map((c) => [c.id, c]));
		const hint = (id: string) => { const c = clean.get(id); return c && c.proposed !== 'keep' ? c.why : ''; };
		const pick = (id: string, opts: string[]) => { const c = clean.get(id); return c && opts.includes(c.proposed) ? c.proposed : 'keep'; };
		const old = (id: string) => { const c = clean.get(id); return c?.age_days ? `${c.age_days} days old` : ''; };
		const said = (...bits: (string | undefined | false)[]) => bits.filter(Boolean).join(', ');
		return {
			Tasks: snap.tasks.filter((t) => t.status !== 'running').map((t) => ({ id: t.id, kind: 'task' as const, project: t.project, title: t.title, opts: ['keep', 'park', 'drop', 'prioritise'], proposed: pick(t.id, ['keep', 'park', 'drop']), meta: said(t.id, old(t.id), t.status, t.priority, t.kind === 'you' && 'yours', t.size, t.model, t.note, hint(t.id)) })),
			Waiting: snap.items.map((it) => ({ id: it.id, kind: 'question' as const, project: it.project || '', title: it.text, opts: ['keep', 'clear'], proposed: pick(it.id, ['keep', 'clear']), meta: said(it.date, it.type, hint(it.id)),
				more: [...(it.detail ? [it.detail] : []), ...(it.options?.length ? [`Options: ${it.options.join('; ')}`] : []), ...(it.default ? [`If left: ${it.default}`] : [])] })),
			Finished: (snap.cleanup ?? []).filter((c) => c.id.startsWith('done-')).map((c) => ({ id: c.id, kind: 'tidy' as const, project: c.project || '', title: c.title, opts: ['keep', 'clear'], proposed: c.proposed, meta: said(`${c.age_days} days old`, c.why) }))
		};
	}
	/** The Tidy sheet as it stands: every row, those already sent, each row's choice, and the rows to be sent. */
	function sheetOf(h: Host, snap: Snapshot) {
		const all = lines(snap), sent = new Set(pending(h).filter((o) => o.kind === 'tidy').flatMap((o) => (o.choices ?? []).map((c) => c.id)));
		const chosen = (l: Line) => sheet[l.id] ?? l.proposed;
		return { all, sent, chosen, changes: Object.values(all).flat().filter((l) => !sent.has(l.id) && chosen(l) !== 'keep') };
	}
	function tidy(h: Host, snap: Snapshot): Kid[] {
		const { all, sent, chosen } = sheetOf(h, snap);
		const one = Object.values(all).flat().find((l) => l.id === look);
		if (one) {
			// one row read in full: its whole text, what Rosemary says of it, and its choices as buttons
			return [el('p', { class: 'red' }, short(snap, one.project)), el('h2', { class: 'say', style: 'margin:6px 0 14px' }, one.title), (one.more ?? []).map((m) => el('p', { class: 'say', style: 'margin-bottom:12px' }, m)), el('p', { class: 'dim small', style: 'margin-bottom:20px' }, one.meta),
				sent.has(one.id) ? el('p', { class: 'good' }, "Sent, for Rosemary's next look.") : el('div', { class: 'row' }, one.opts.map((o) => choice(WORD[o], chosen(one) === o, go(h, () => { sheet[one.id] = o; look = ''; }))))];
		}
		const here = all[part], cut = chips(h, snap, here.map((l) => l.project)), shown = here.filter((l) => mine(l.project));
		return [
			headed('Tidy'),
			el('div', { class: 'row chips' }, (['Tasks', 'Waiting', 'Finished'] as const).map((pt) => choice(`${pt} ${all[pt].length}`, part === pt, go(h, () => { part = pt; only = ''; })))),
			cut,
			here.length ? [el('p', { class: 'lab', style: 'margin-top:0' }, 'All of these'), el('div', { class: 'row chips' }, here[0].opts.map((o) => press('plain', go(h, () => { for (const l of shown) if (!sent.has(l.id)) sheet[l.id] = o; }), null, WORD[o])))] : el('p', { class: 'dim' }, 'Nothing here.'),
			el('ul', null, shown.map((l) => {
				const gone = sent.has(l.id), act = chosen(l);
				return el('li', { class: 'task tidy', key: l.id },
					press(gone ? 'dim' : '', go(h, () => { look = l.id; }), null, el('b', null, l.title), el('span', { class: 'meta' }, [only ? '' : short(snap, l.project), sheet[l.id] === undefined && act !== 'keep' ? 'suggested' : '', l.meta].filter(Boolean).join(', '))),
					gone ? el('span', { class: 'good', style: 'padding-top:18px' }, 'sent') : press(`chip${act === 'keep' ? '' : act === 'drop' || act === 'prioritise' ? ' act' : ' act soft'}`, go(h, () => { sheet[l.id] = l.opts[(l.opts.indexOf(act) + 1) % l.opts.length]; }), { 'aria-label': `${WORD[act]}: change` }, WORD[act]));
			}))
		];
	}
	function tidyBar(h: Host, snap: Snapshot): Kid {
		if (look) return null;
		const { chosen, changes } = sheetOf(h, snap);
		if (!changes.length && !Object.keys(sheet).length) return null;
		return bar(
			changes.length ? press('big go', go(h, () => { send(h, { kind: 'tidy', text: `${changes.length}`, choices: changes.map((l) => ({ id: l.id, kind: l.kind, action: chosen(l), title: l.title.slice(0, 120) })) }); sheet = {}; }), null, `Send ${changes.length} change${changes.length === 1 ? '' : 's'}`) : null,
			Object.keys(sheet).length ? press('big line', go(h, () => { sheet = {}; }), null, 'Undo choices') : null);
	}
	const bar = (...kids: Kid[]) => el('div', { class: 'barwrap' }, el('div', { class: 'bar' }, ...kids));

	// ---- Decide: one question at a time ----------------------------------------------------------------------
	const inHand = (h: Host, snap: Snapshot) => waiting(h, snap).filter((it) => mine(it.project)).sort((a, b) => later.indexOf(a.id) - later.indexOf(b.id));
	const optionsOf = (it: Item) => (it.options?.length ? it.options : it.type === 'check' ? ['Looks right', 'Not right'] : ['Yes', 'No']);
	function answerButtons(h: Host, snap: Snapshot): Kid[] {
		const here = inHand(h, snap), it = here[0], said = answer.own.trim() || answer.pick;
		return [
			press('big', () => { if (!said) return; send(h, { kind: 'answer', item: it.id, project: it.project, text: said }); draft.set(`answer-${it.id}`, ''); h.redraw(); h.top?.(); }, { disabled: !said }, here.length > 1 ? 'Answer, next' : 'Answer'),
			here.length > 1 ? press('big line', () => { later = [...later.filter((x) => x !== it.id), it.id]; h.redraw(); h.top?.(); }, null, 'Later') : null
		];
	}
	function decide(h: Host, snap: Snapshot, wide = false): Kid[] {
		const all = waiting(h, snap), cut = chips(h, snap, all.map((it) => it.project)), here = all.filter((it) => mine(it.project));
		if (!all.length) return [headed('Decide'), el('p', null, 'Nothing waits on you.')];
		if (listed) return [headed('Decide'), cut, el('ul', null, here.map((it) => el('li', { class: 'task', key: it.id }, press('', go(h, () => { listed = false; later = [...later.filter((x) => x !== it.id && here.some((y) => y.id === x)), ...here.map((x) => x.id).filter((x) => x !== it.id && !later.includes(x))]; }), null, el('b', null, it.text), el('span', { class: 'meta' }, `${short(snap, it.project)}, ${it.date}`)))))];
		const it = inHand(h, snap)[0], opts = optionsOf(it);
		// what happens if it is left is chosen to begin with, when it is one of the options
		const usual = opts.find((o) => it.default && (it.default === o || it.default.startsWith(o) || o.startsWith(it.default))) ?? '';
		if (answer.id !== it.id) answer = { id: it.id, pick: usual, own: draft.get(`answer-${it.id}`) };
		return [el('div', { class: 'stack' },
			el('p', { class: 'dim' }, el('strong', { class: 'red', style: 'font-weight:600' }, short(snap, it.project)), it.date ? `, asked ${it.date}` : ''),
			el('h1', { class: `q say${it.text.length > 220 ? ' essay' : it.text.length > 110 ? ' long' : ''}` }, it.text),
			it.detail ? el('p', { class: 'dim say' }, it.detail) : null,
			el('fieldset', { key: it.id }, el('legend', { class: 'hid' }, 'Your answer'), opts.map((o) => { const on = !answer.own.trim() && answer.pick === o; return el('label', { class: on ? 'opt on' : 'opt' },
				el('input', { type: 'radio', name: 'answer', checked: on, onChange: () => { answer.pick = o; answer.own = ''; draft.set(`answer-${it.id}`, ''); h.redraw(); } }), el('span', null, o, o === usual ? el('small', null, 'What happens if you leave it') : null)); })),
			it.default && !usual ? el('p', { class: 'dim small' }, `If you leave it: ${it.default}`) : null,
			el('div', null, el('label', { for: 'own', style: 'display:block;font-size:15px;font-weight:500;margin-bottom:6px' }, 'Or in your own words'),
				el('textarea', { id: 'own', key: `own-${it.id}`, value: answer.own, onInput: (ev) => { answer.own = (ev.target as HTMLTextAreaElement).value; draft.set(`answer-${it.id}`, answer.own); h.redraw(); } })),
			wide ? el('div', { class: 'row' }, answerButtons(h, snap)) : null,
			here.length > 1 || only ? el('div', null, press('link dim', go(h, () => { listed = true; }), null, only ? `See all ${here.length} in ${short(snap, only === NONE ? '' : only)}, or another project` : `See all ${here.length}, or one project`)) : null)];
	}

	// ---- Console ---------------------------------------------------------------------------------------------
	function console_(h: Host, snap: Snapshot): Kid[] {
		const c = control(h, snap), aw = away(h, snap), pace = TEMPOS.find(([m]) => m === c.tempo);
		const gauge = (label: string, n: number) => [el('div', { class: 'between' }, label, el('strong', { style: 'font-weight:600' }, `${n}%`)), el('div', { class: 'gauge' }, el('i', { class: n > 80 ? 'much' : undefined, style: `width:${Math.min(100, n)}%` }))];
		return [
			headed('Console'),
			gauge('This window', snap.usage.five), gauge('The week', snap.usage.week),
			el('p', { class: 'lab' }, 'Mode'), el('div', { class: 'row' }, MODES.map(([m, word]) => choice(word, (c.mode ?? 'normal') === m, go(h, () => setControl(h, snap, (x) => { x.mode = m; }))))),
			el('p', { class: 'lab' }, 'Pace'), el('div', { class: 'row' }, TEMPOS.map(([m, word]) => choice(word, c.tempo === m, go(h, () => setControl(h, snap, (x) => { x.tempo = m; x.tempo_at = new Date().toISOString(); }))))),
			pace ? el('p', { class: 'dim small', style: 'margin-top:8px' }, `Rosemary looks ${pace[2]}.`) : null,
			el('p', { class: 'lab' }, 'Away'), el('div', { class: 'row' }, choice('Here', !aw.on, go(h, () => { if (aw.on) send(h, { kind: 'away', action: 'off' }); })),
				[['1d', '1 day'], ['3d', '3 days'], ['7d', '1 week']].map(([u, word]) => choice(word, aw.on && aw.until === u, go(h, () => send(h, { kind: 'away', action: 'on', until: u }))))),
			aw.on ? el('p', { class: 'dim small', style: 'margin-top:8px' }, aw.asked ? 'Asked for: spends the spare tokens while you are away.' : snap.awayUntil ? `Away until ${new Date(snap.awayUntil).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.` : 'Away.') : null,
			el('p', { class: 'lab' }, 'Queue'), el('div', { class: 'row' }, choice(c.hold ? 'Release' : 'Hold', !!c.hold, go(h, () => setControl(h, snap, (x) => { x.hold = !c.hold; }))), press('plain', go(h, () => send(h, { kind: 'push', text: '1' })), null, 'Push one')),
			el('p', { class: 'dim small', style: 'margin-top:8px' }, snap.next ? `Next look ${clock(snap.next)}.` : ''), onTheWay(h, pending(h).length),
			el('p', { class: 'lab' }, 'Weights'), el('ul', null, projectsOf(h, snap).map((p) => el('li', { class: 'weigh', key: p }, short(snap, p), slider(h, snap, p), el('span', { class: 'num' }, weight(h, snap, p))))),
			el('div', { style: 'margin-top:16px' }, press('link dim', go(h, () => { keyOpen = true; }), null, 'What the marks mean'))
		];
	}

	const key = (): Kid[] => [el('h1', { class: 'title' }, 'The marks'), el('ul', null, KEY.map(([ch, reading, meaning]) => el('li', { class: 'mark' }, kanji(ch, 1.75), el('span', { class: 'dim' }, reading), meaning)))];

	/** The add page: the words, what they are, whose and how soon, all at once. */
	function addPage(h: Host, snap: Snapshot | undefined): Node_ {
		const a = adding!;
		const done = (now = false) => () => {
			const text = draft.get('dispatch').trim();
			if (!text) return;
			if (a.kind === 'note') { send(h, { kind: 'note', project: a.project || undefined, text }); keep(h, a.project || 'loose', text, new Date().toISOString()); }
			else send(h, { kind: 'task', project: a.project || undefined, text, priority: now ? 'P0' : a.priority, ...(now ? { now: true } : {}) });
			draft.set('dispatch', '');
			adding = null;
			h.redraw();
		};
		return el('div', { class: 'sheet dispatch', key: 'add' }, el('div', { class: 'page' }, top('Back', go(h, () => { adding = null; })), el('div', { class: 'in' },
			el('div', { class: 'two' }, choice('Work to run', a.kind === 'task', go(h, () => { a.kind = 'task'; })), choice('Note to keep', a.kind === 'note', go(h, () => { a.kind = 'note'; }))),
			el('label', { class: 'hid', for: 'words' }, a.kind === 'task' ? 'What needs doing' : 'The note'),
			el('textarea', { id: 'words', class: 'min', style: 'margin-top:20px', placeholder: a.kind === 'task' ? 'What needs doing?' : 'What to remember?', value: draft.get('dispatch'), onInput: (ev) => draft.set('dispatch', (ev.target as HTMLTextAreaElement).value) }),
			snap ? [el('p', { class: 'lab' }, 'Project'), el('div', { class: 'row' }, projectsOf(h, snap).map((p) => choice(brief(snap, p), a.project === p, go(h, () => { a.project = p; }))), choice('Sort it for me', !a.project, go(h, () => { a.project = ''; })))] : null,
			a.kind === 'task' ? [el('p', { class: 'lab' }, 'How soon'), el('div', { class: 'row' }, PRIORITY.map(([pr, word]) => choice(word, a.priority === pr, go(h, () => { a.priority = pr; }))))] : null)),
			bar(press('big go', done(), null, a.kind === 'task' ? 'Queue it' : 'Keep it'), a.kind === 'task' ? press('big line', done(true), null, 'Do now') : null));
	}

	function page(h: Host, wide: boolean): Sheet {
		const snap = h.store.get<Snapshot>('dispatch', 'now');
		const made = (at: string, body: Node_): Sheet => ({ css: CSS, ground: '#f6f3ec', at, body });
		if (adding) return made('add', addPage(h, snap));
		const back = keyOpen ? go(h, () => { keyOpen = false; }) : look && tab === 'Tidy' ? go(h, () => { look = ''; }) : listed && tab === 'Decide' ? go(h, () => { listed = false; }) : project && tab === 'Garden' ? go(h, () => { project = task = ''; }) : null;
		const add = press('', openAdd(h, tab === 'Garden' ? project : ''), null, '+ Add');
		const count = snap && tab === 'Decide' && !listed ? waiting(h, snap).filter((it) => mine(it.project)).length : 0;
		const shown = (t: Tab): Kid[] => !snap ? [] : keyOpen ? key() : t === 'Garden' ? (project ? projectPage(h, snap) : garden(h, snap)) : t === 'Queue' ? queue(h, snap) : t === 'Tidy' ? tidy(h, snap) : t === 'Decide' ? decide(h, snap, wide) : console_(h, snap);
		const body = !snap ? el('div', { class: 'in' }, el('h1', { class: 'title' }, 'The Dispatch'), el('p', null, 'Nothing from Rosemary yet. The queue writes its state here once the copy is switched on.'))
			// a laptop: the garden always open on the left, what it opens on the right (the questions, until something is chosen)
			: wide ? el('div', { class: 'in wide' }, el('div', null, garden(h, snap)), el('div', { style: 'padding-top:12px' }, tab === 'Garden' && !project && !keyOpen ? decide(h, snap, true) : shown(tab)))
			: el('div', { class: 'in' }, shown(tab));
		return made([tab, project, look, keyOpen, listed].join('/'), el('div', { class: 'sheet dispatch', key: 'book' },
			el('div', { class: 'page' }, el('div', { class: wide ? 'top wide-top' : 'top' }, press('back', back ?? (() => { to('Garden'); h.go('shelf'); }), null, el('span', { class: 'chev', 'aria-hidden': 'true' }), back ? 'Back' : 'Library'), el('div', { class: 'right' }, count ? el('span', { class: 'dim', style: 'font-weight:400' }, `${count} to answer`) : null, add)), body),
			snap && tab === 'Tidy' && !keyOpen ? tidyBar(h, snap) : null,
			snap && tab === 'Decide' && !wide && !keyOpen && !listed && inHand(h, snap).length ? bar(answerButtons(h, snap)) : null,
			foot(TABS.map(([t]) => ({ label: t, on: t === tab && !keyOpen, n: t === 'Decide' && snap && tab !== 'Decide' ? waiting(h, snap).length : 0, tap: go(h, () => to(t)) })))));
	}

	return { id: 'dispatch', title: 'The Dispatch', dialect: () => s, sheet: page };
}
