// What the Dispatch asked, handed to the planner on Rosemary.
//
// The Dispatch book writes intents into its `dispatchout` collection (synced to the data repo as
// dispatchout.json): requests r… {kind: note|task|answer|run|push, project, task, item, text, created, status},
// and the settings docs `rack` {weights, muted, pins} and `control` {hold}.
//
// This prints the planner commands each one maps to. It is a DRY RUN unless given --apply, and --apply is not
// to be used until the user says yes (it changes the queue). Nothing here edits the queue's files directly.
//
// Each request is applied once: data/bridge-ledger.json (never in git) keeps the ids handed over and when the
// settings were last synced; make-dispatch puts the handled ids in the book's copy so the phone shows them done.
// A file data/bridge.off stops it. At most --max requests (default 20) a run.
//
//   node tools/dispatch-bridge.mjs [path/to/dispatchout.json] [--apply] [--max n]
import { readFileSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const QUEUE = 'E:/Claude/Queue';
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const max = Number(args[args.indexOf('--max') + 1]) || 20;
const LEDGER = new URL('../data/bridge-ledger.json', import.meta.url);
const ledger = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, 'utf-8')) : { done: {}, synced: {} };
if (existsSync(new URL('../data/bridge.off', import.meta.url))) { console.log('bridge is off (data/bridge.off)'); process.exit(0); }
const file = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--max') ?? 'E:/Claude/Personal/Library-data/dispatchout.json';
if (!existsSync(file)) { console.log(`nothing to hand over: ${file} not found`); process.exit(0); }

const data = JSON.parse(readFileSync(file, 'utf-8'));
const value = (r) => (r && typeof r === 'object' && 'value' in r ? r.value : r);
const plan = [];
let waiting = 0;
const tmp = mkdtempSync(join(tmpdir(), 'bridge-'));

for (const [key, rec] of Object.entries(data).sort(([a], [b]) => a.localeCompare(b))) {
	const v = value(rec), at = rec?.at ?? 0;
	if (!v) continue;
	if (key === 'rack' || key === 'control') {
		if (at <= (ledger.synced[key] ?? 0)) continue; // nothing changed on the phone since the last sync
		// control from the book holds only `hold`; the planner's own control doc keeps its other fields
		let doc = v;
		if (key === 'control') {
			const path = join(QUEUE, 'control.json');
			const old = existsSync(path) ? JSON.parse(readFileSync(path, 'utf-8')) : {};
			doc = { ...old, ...v };
			delete doc._synced;
		}
		const out = join(tmp, `${key}.json`);
		writeFileSync(out, JSON.stringify(doc, null, 1));
		plan.push({ key, at, why: `settings: ${key}`, cmd: ['sync', key, out] });
		continue;
	}
	if (!key.startsWith('r') || v.status !== 'new' || ledger.done[key]) continue;
	if (plan.filter((x) => x.why !== `settings: ${x.key}`).length >= max) { waiting++; continue; }
	const p = v.project ? ['--project', v.project] : [];
	if (v.kind === 'note') plan.push({ key, why: 'a note', cmd: ['add', ...p, '--kind', 'note', '--from', 'phone', v.text] });
	else if (v.kind === 'task') plan.push({ key, why: 'new work', cmd: ['add', ...p, '--kind', 'task', '--from', 'phone', v.text] });
	else if (v.kind === 'push') plan.push({ key, why: 'push', cmd: ['push', v.text || '1'] });
	else if (v.kind === 'run') plan.push({ key, why: `run ${v.task} now (pinned first, then one push)`, cmd: ['push', '1'] });
	// an answer goes in as a note on its project, quoting the item, for the next look to act on
	else if (v.kind === 'answer') plan.push({ key, why: `answer to ${v.item}`, cmd: ['add', ...p, '--kind', 'note', '--from', 'phone', `Answer to ${v.item}: ${v.text}`] });
}

if (waiting) console.log(`${waiting} more wait for the next run (at most ${max} a run)`);
if (!plan.length) { console.log('nothing new'); process.exit(0); }
for (const step of plan) {
	console.log(`${apply ? 'run ' : 'would run'}  py tools/plan.py ${step.cmd.map((c) => (/\s/.test(c) ? JSON.stringify(c) : c)).join(' ')}    # ${step.why}`);
	if (!apply) continue;
	execFileSync('py', ['tools/plan.py', ...step.cmd], { cwd: QUEUE, stdio: 'inherit' });
	// recorded one by one, so a failure part way leaves the rest to be tried again
	if (step.key === 'rack' || step.key === 'control') ledger.synced[step.key] = step.at;
	else ledger.done[step.key] = new Date().toISOString();
	writeFileSync(LEDGER, JSON.stringify(ledger, null, 1));
}
if (!apply) console.log('\n(dry run: nothing changed. With --apply each is recorded in data/bridge-ledger.json and shows as done on the phone after the next copy.)');
