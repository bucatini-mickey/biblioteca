// What the Dispatch asked, handed to the planner on Rosemary.
//
// The Dispatch book writes intents into its `dispatchout` collection (synced to the data repo as
// dispatchout.json): requests r… {kind: note|task|answer|run|push, project, task, item, text, created, status},
// and the settings docs `rack` {weights, muted, pins} and `control` {hold}.
//
// This prints the planner commands each one maps to. It is a DRY RUN unless given --apply, and --apply is not
// to be used until the user says yes (it changes the queue). Nothing here edits the queue's files directly.
//
//   node tools/dispatch-bridge.mjs [path/to/dispatchout.json] [--apply]
import { readFileSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const QUEUE = 'E:/Claude/Queue';
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const file = args.find((a) => !a.startsWith('--')) ?? 'E:/Claude/Personal/Library-data/dispatchout.json';
if (!existsSync(file)) { console.log(`nothing to hand over: ${file} not found`); process.exit(0); }

const data = JSON.parse(readFileSync(file, 'utf-8'));
const value = (r) => (r && typeof r === 'object' && 'value' in r ? r.value : r);
const plan = [];
const tmp = mkdtempSync(join(tmpdir(), 'bridge-'));

for (const [key, rec] of Object.entries(data).sort(([a], [b]) => a.localeCompare(b))) {
	const v = value(rec);
	if (!v) continue;
	if (key === 'rack' || key === 'control') {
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
		plan.push({ key, why: `settings: ${key}`, cmd: ['sync', key, out] });
		continue;
	}
	if (!key.startsWith('r') || v.status !== 'new') continue;
	const p = v.project ? ['--project', v.project] : [];
	if (v.kind === 'note') plan.push({ key, why: 'a note', cmd: ['add', ...p, '--kind', 'note', '--from', 'phone', v.text] });
	else if (v.kind === 'task') plan.push({ key, why: 'new work', cmd: ['add', ...p, '--kind', 'task', '--from', 'phone', v.text] });
	else if (v.kind === 'push') plan.push({ key, why: 'push', cmd: ['push', v.text || '1'] });
	else if (v.kind === 'run') plan.push({ key, why: `run ${v.task} now (pinned first, then one push)`, cmd: ['push', '1'] });
	// an answer goes in as a note on its project, quoting the item, for the next look to act on
	else if (v.kind === 'answer') plan.push({ key, why: `answer to ${v.item}`, cmd: ['add', ...p, '--kind', 'note', '--from', 'phone', `Answer to ${v.item}: ${v.text}`] });
}

if (!plan.length) { console.log('nothing new'); process.exit(0); }
for (const step of plan) {
	console.log(`${apply ? 'run ' : 'would run'}  py tools/plan.py ${step.cmd.map((c) => (/\s/.test(c) ? JSON.stringify(c) : c)).join(' ')}    # ${step.why}`);
	if (apply) execFileSync('py', ['tools/plan.py', ...step.cmd], { cwd: QUEUE, stdio: 'inherit' });
}
if (!apply) console.log('\n(dry run: nothing changed. Marking these done in the data repo comes with --apply, after the yes.)');
