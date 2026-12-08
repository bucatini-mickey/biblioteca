// node tools/make-dispatch.mjs   Rosemary only: a trimmed copy of the queue's state for the Dispatch book,
// written to data/dispatch-import.json (never in git). Reads E:\Claude\Queue\runs\state.json; changes nothing there.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const st = JSON.parse(readFileSync('E:/Claude/Queue/runs/state.json', 'utf8'));
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined && o[k] !== '').map((k) => [k, o[k]]));
const snap = {
	updated: st.updated,
	usage: pick(st.usage ?? {}, ['five', 'week', 'five_reset', 'week_reset', 'why']),
	next: st.cadence?.next, cadence: st.cadence?.label,
	hold: !!st.control?.hold, away: !!st.away?.active,
	forecast: { ready: st.forecast?.ready ?? 0 },
	tasks: (st.tasks ?? []).filter((t) => t.status !== 'done').slice(0, 60).map((t) => pick(t, ['id', 'title', 'project', 'status', 'score', 'model', 'size', 'kind', 'note', 'priority'])),
	items: (st.items ?? []).slice(0, 40).map((i) => pick(i, ['id', 'type', 'project', 'date', 'text', 'detail', 'options', 'default'])),
	results: (st.results ?? []).slice(0, 20).map((r) => pick(r, ['date', 'text', 'project'])),
	projects: Object.fromEntries(Object.entries(st.project_info ?? {}).map(([k, v]) => [k, v.title ?? k])),
	weights: st.project_weights ?? {},
	rack: pick(st.rack ?? {}, ['weights', 'muted', 'pins']),
	control: pick(st.control ?? {}, ['mode', 'hold', 'tempo']),
	groups: st.groups ?? []
};
writeFileSync(join(root, 'data/dispatch-import.json'), JSON.stringify({ dispatch: { now: { at: Date.now(), value: snap } } }));
console.log(`data/dispatch-import.json: ${snap.tasks.length} tasks, ${snap.items.length} waiting, ${snap.results.length} results`);
