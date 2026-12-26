// Rosetta's Esperanto course driven for real: every room at phone and laptop sizes, and a whole sitting answered by
// taps and typing, into dist/shots/eo-*.png.   CHROME=... node tools/shot-rosetta.mjs   (after npm run build)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'dist/shots');
mkdirSync(out, { recursive: true });
const page = pathToFileURL(join(root, 'dist/preview.html')).href;
const profile = mkdtempSync(join(tmpdir(), 'shot-'));
// a made-up microphone (Chrome's own beeping one), so that recording can be tried here
const proc = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', '--use-fake-device-for-media-stream', ...(process.env.REFUSE ? [] : ['--use-fake-ui-for-media-stream']), ...(process.env.CHROME_ARGS?.split(' ') ?? []), 'about:blank']);
const endpoint = await new Promise((done, fail) => {
	let text = '';
	proc.stderr.on('data', (d) => { text += d; const m = /ws:\/\/([^/\s]+)\//.exec(text); if (m) done(m[1]); });
	proc.on('exit', () => fail(new Error('Chrome closed early:\n' + text)));
});
const target = (await (await fetch(`http://${endpoint}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map(), problems = [];
ws.onmessage = (ev) => {
	const m = JSON.parse(ev.data);
	if (m.id) waiting.get(m.id)?.(m);
	else if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
};
const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, (m) => done(m.result ?? m.error)); ws.send(JSON.stringify({ id, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send('Runtime.enable');
await send('Page.enable');
// a stand-in Polish voice, so what needs one is shown (headless Chrome has none)
await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (!${!!process.env.MUTE}) { const v = { name: 'Stand-in Polish', lang: 'pl-PL', localService: true }; window.spoken = []; const fake = { getVoices: () => [v], cancel() {}, speak(u) { window.spoken.push(u.text); setTimeout(() => u.onstart?.(), 5); setTimeout(() => u.onend?.(), 900); } }; Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true }); window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; }` });

const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
let w = 390;
const size = (width, h, dpr = width < 800 ? 3 : 1) => { w = width; return send('Emulation.setDeviceMetricsOverride', { width, height: h, deviceScaleFactor: dpr, mobile: width < 800 }); };
const save = async (name) => writeFileSync(join(out, `eo-${name}-${w}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
const where = (label) => evaluate(`window.library.where(${JSON.stringify(label)})`);
const click = async (at) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 }); await sleep(120); };
const tap = async (label, quiet = false) => { const at = await where(label); if (!at) { if (!quiet) problems.push(`no "${label}" on the screen`); return false; } await click(at); return true; };
const type = async (text) => { await send('Input.insertText', { text }); await sleep(60); };
const asking = () => evaluate('window.rosetta.asking()');

/** Answers the question on the screen, right unless told otherwise. */
async function answer(q, wrong = false) {
	const t = q.task;
	const tiled = async (words, tiles) => { for (const v of words) await tap(tiles.find((x) => x.toLowerCase() === v.toLowerCase()) ?? v); await tap('Check'); };
	const typed = async (text) => { await type(text); await tap('Check'); };
	switch (t.kind) {
		case 'tell': case 'meet': case 'say': break;
		case 'choose': await tap(wrong ? t.options.find((o) => o !== t.right) : t.right); break;
		case 'build': {
			const cells = await evaluate(`window.rosetta.asking().task.tiles.map(x => x.t)`);
			let rest = t.word;
			const used = new Set();
			while (rest) { const i = cells.findIndex((c, n) => !used.has(n) && rest.startsWith(c) && fits(cells, used, n, rest.slice(c.length))); if (i < 0) { problems.push(`cannot build ${t.word}`); break; } used.add(i); await tap(cells[i]); rest = rest.slice(cells[i].length); }
			await tap('Check');
			break;
		}
		// (where to cut is tried in tests/learn.test.ts)
		case 'apart': await tap("Don't know"); break;
		case 'table': {
			if (t.typed) { await typed(wrong ? 'kiu' : t.word); break; }
			const start = ['neni', 'ĉi', 'ki', 'ti', 'i'].find((x) => t.word.startsWith(x));
			await tap(`${start}-`);
			await tap(`-${wrong ? 'om' : t.word.slice(start.length)}`);
			await tap('Check');
			break;
		}
		case 'gap': if (t.options) await tap(`-${wrong ? t.options.find((o) => t.stem + o !== t.word) : t.word.slice(t.stem.length)}`); else await typed(wrong ? 'i' : t.word.slice(t.stem.length)); break;
		case 'form': if (t.options) await tap(wrong ? t.options.find((o) => o !== t.word) : t.word); else await typed(wrong ? t.word.slice(0, -2) + 'us' : t.word); break;
		case 'write': if (t.tiles) await tiled(t.line.eo.replace(/[.,!?:;"]/g, '').split(' '), t.tiles); else await typed(wrong ? t.line.eo.replace(/[jn]?[.!?]$/, 'x') : t.line.eo); break;
		case 'read': if (t.tiles) await tiled(t.line.en.replace(/[.,!?;:"]/g, '').split(' '), t.tiles); else await typed(t.line.en); break;
		default: await typed(wrong ? `${q.answer}n` : q.answer);
	}
}
const fits = (cells, used, n, rest) => !rest || cells.some((c, i) => i !== n && !used.has(i) && rest.startsWith(c) && fits(cells, new Set([...used, n]), i, rest.slice(c.length)));

/** A whole sitting; keeps a picture of each kind of question and of what it says after. */
async function sitting(seen, most = 45) {
	for (let n = 0; n < most; n++) {
		const q = await asking();
		if (!q) return n;
		if (!seen.has(q.kind + (q.task.tiles && q.kind !== 'build' ? '-tiles' : q.task.options && q.kind !== 'choose' ? '-options' : ''))) { const name = q.kind + (q.task.tiles && q.kind !== 'build' ? '-tiles' : q.task.options && q.kind !== 'choose' ? '-options' : ''); seen.add(name); await save(`ask-${name}`); }
		if (q.kind === 'meet' || q.kind === 'tell') { await tap('Next'); continue; }
		if (q.kind === 'say') { await tap('Said it'); continue; }
		const wrong = n % 5 === 3;
		await answer(q, wrong);
		const after = await asking();
		if (!after?.shown) { problems.push(`${q.kind} was not marked: ${JSON.stringify(q.task).slice(0, 200)}`); await save(`stuck-${n}`); await tap("Don't know"); }
		if (!wrong && after?.shown && q.kind !== 'apart' && !after.ok) { problems.push(`${q.kind} was called wrong: ${JSON.stringify(q.task).slice(0, 220)}`); await save(`refused-${n}`); }
		const key = `told-${q.kind}${wrong ? '-wrong' : ''}`;
		if (!seen.has(key)) { seen.add(key); await save(key); }
		// (Next waits a moment, so that a double tap on Check does not skip the answer)
		await sleep(350);
		await tap('Next');
	}
	return most;
}

const sizes = process.argv[2] ? process.argv[2].split(',').map((s) => s.split('x').map(Number)) : [[390, 780], [1280, 800]];
for (const [width, h] of sizes) {
	for (const f of readdirSync(out)) if (f.startsWith('eo-') && f.endsWith(`-${width}.png`)) rmSync(join(out, f));
	await size(width, h);
	await send('Page.navigate', { url: 'about:blank' });
	await send('Page.navigate', { url: `${page}#rosetta` });
	await sleep(900);
	await evaluate(`indexedDB.deleteDatabase('biblioteca')`);
	await save('hall');
	await tap('Esperanto');
	await save('today-first');
	await tap('Path');
	await save('path');
	if (width < 800) await tap('I, you, and whose it is'); else await tap('I, you, and whose it is');
	await save('unit');
	await tap('Start here');
	await save('today-placed');
	const seen = new Set();
	await tap('Start');
	const n = await sitting(seen);
	await save('done');
	console.log(`${width}: a sitting of ${n} questions`);
	await tap('Another');
	console.log(`${width}: another of ${await sitting(seen)}`);
	await tap('Done');
	await save('today-after');
	await tap('Drill');
	await save('drill');
	await tap('Chart Table words');
	await save('chart-table');
	await tap('Drill'); 
	await tap('Chart Verb endings');
	await save('chart-verbs');
	await tap('Drill');
	for (const d of ['Verb endings', 'Table words']) { await tap(`Drill ${d}`); console.log(`${width}: ${d}, ${await sitting(seen)}`); await tap('Done'); await tap('Drill'); }
	await tap('Words');
	await save('words');
	await tap('Look up');
	await type('malsanulejo');
	await save('lookup-typing');
	await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
	await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
	await sleep(150);
	await save('lookup');
	await tap('Words');
	await tap('x', true);
	await tap('hund');
	await save('part');
	await tap('Talk');
	await tap('Say a line');
	await save('say');
	await tap('Record yourself');
	await sleep(1800);
	await save('say-recording');
	await tap('Stop', true);
	await sleep(700);
	await save('say-taken');
	await tap('Today');
	await tap('Settings');
	await save('settings');
}
console.log(problems.length ? `PROBLEMS:\n${[...new Set(problems)].join('\n')}` : 'no problems');
ws.close();
proc.kill();
await sleep(400);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
