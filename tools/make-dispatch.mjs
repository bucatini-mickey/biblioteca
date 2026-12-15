// node tools/make-dispatch.mjs   Rosemary only: a trimmed copy of the queue's state for the Dispatch book,
// written to data/dispatch-import.json (never in git). Reads E:\Claude\Queue\runs\state.json; changes nothing there.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const st = JSON.parse(readFileSync('E:/Claude/Queue/runs/state.json', 'utf8'));
const cfg = JSON.parse(readFileSync('E:/Claude/Queue/config.json', 'utf8'));
/** The bullets under "## Your notes" in each project's brief: what the user has said about it, oldest first. */
function notesOf(brief) {
	let text;
	try { text = readFileSync(join('E:/Claude/Queue', brief), 'utf8'); } catch { return []; }
	const at = text.indexOf('## Your notes');
	if (at < 0) return [];
	const body = text.slice(at + 13).split(/\n## /)[0].replace(/<!--[\s\S]*?-->/g, '');
	const out = [];
	for (const line of body.split(/\r?\n/)) {
		if (/^- /.test(line)) out.push(line.slice(2).trim());
		else if (/^\s+\S/.test(line) && out.length) out[out.length - 1] += '\n' + line.trim();
	}
	return out.filter(Boolean).map((t, i) => {
		const m = /^\(([^)]*)\)\s*/.exec(t);
		return { n: i, date: m ? m[1] : '', text: m ? t.slice(m[0].length) : t };
	});
}
const live = (k) => !cfg.projects?.[k]?.retired;
const liveOnly = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => live(k)));
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined && o[k] !== '').map((k) => [k, o[k]]));
const ledgerFile = join(root, 'data/bridge-ledger.json');
const ledger = existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) : {};
const snap = {
	updated: st.updated,
	usage: pick(st.usage ?? {}, ['five', 'week', 'five_reset', 'week_reset', 'why']),
	next: st.cadence?.next, cadence: st.cadence?.label,
	hold: !!st.control?.hold, away: !!st.away?.active, awayUntil: st.away?.active ? st.away.until : undefined,
	forecast: { ready: st.forecast?.ready ?? 0 },
	tasks: (st.tasks ?? []).filter((t) => t.status !== 'done').slice(0, 60).map((t) => pick(t, ['id', 'title', 'project', 'status', 'score', 'model', 'size', 'kind', 'note', 'priority'])),
	// every card that waits, so the Tidy sheet can clear the lot (the Decide tab pages through them)
	items: (st.items ?? []).slice(0, 160).map((i) => pick(i, ['id', 'type', 'project', 'date', 'text', 'detail', 'options', 'default'])),
	results: (st.results ?? []).slice(0, 20).map((r) => pick(r, ['date', 'text', 'project'])),
	projects: Object.fromEntries(Object.entries(st.project_info ?? {}).filter(([k]) => live(k)).map(([k, v]) => [k, v.title ?? k])),
	weights: liveOnly(st.project_weights),
	rack: pick(st.rack ?? {}, ['weights', 'muted', 'pins']),
	control: pick(st.control ?? {}, ['mode', 'hold', 'tempo']),
	groups: st.groups ?? [],
	// the clean-up rules' proposals (plan.py cleanup), for the Tidy sheet
	cleanup: (st.cleanup ?? []).map((r) => pick(r, ['id', 'kind', 'project', 'title', 'age_days', 'proposed', 'why', 'opts'])),
	// requests from the phone already handed to the planner (the bridge's ledger), newest 200
	handled: Object.entries(ledger.done ?? {}).sort((a, b) => b[1].localeCompare(a[1])).slice(0, 200).map(([k]) => k),
	notes: Object.fromEntries(Object.entries(cfg.projects ?? {}).map(([k, v]) => [k, v.brief ? notesOf(v.brief) : []]).filter(([k, n]) => n.length && live(k)))
};
const at = Date.now();
writeFileSync(join(root, 'data/dispatch-import.json'), JSON.stringify({ dispatch: { now: { at, value: snap } } }));
// --repo: also the data repo's copy (dispatch.json), for the phone; committing and pushing it is the cycle script's job
if (process.argv.includes('--repo')) writeFileSync('E:/Claude/Personal/Library-data/dispatch.json', `{
"now":${JSON.stringify({ at, value: snap })}
}
`);
console.log(`data/dispatch-import.json: ${snap.tasks.length} tasks, ${snap.items.length} waiting, ${snap.results.length} results, notes for ${Object.keys(snap.notes).length} projects (${Object.values(snap.notes).flat().length})`);
