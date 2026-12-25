// Rosetta's reading room driven for real: the shelf, a story read, heard, said and asked about, at phone and laptop
// sizes, into dist/shots/tale-*.png.   CHROME=... node tools/shot-tales.mjs [390x780,1280x800]   (after npm run build)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'dist/shots');
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'shot-'));
const proc = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', ...(process.env.CHROME_ARGS?.split(' ') ?? []), 'about:blank']);
const endpoint = await new Promise((done, fail) => {
	let text = '';
	proc.stderr.on('data', (d) => { text += d; const m = /ws:\/\/([^/\s]+)\//.exec(text); if (m) done(m[1]); });
	proc.on('exit', () => fail(new Error('Chrome closed early:\n' + text)));
});
const ws = new WebSocket((await (await fetch(`http://${endpoint}/json/list`)).json()).find((t) => t.type === 'page').webSocketDebuggerUrl);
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
// a stand-in Polish voice (headless Chrome has none), which takes as long as a real one would
await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (!${!!process.env.MUTE}) { const v = { name: 'Stand-in Polish', lang: 'pl-PL', localService: true }; window.spoken = []; let on = 0; const fake = { getVoices: () => [v], cancel() { on++; }, speak(u) { const me = ++on; window.spoken.push(u.text); setTimeout(() => u.onstart?.(), 5); setTimeout(() => { if (me === on) u.onend?.(); }, 250 + u.text.length * 12); } }; Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true }); window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; }` });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
let w = 390;
const size = (width, h, dpr = width < 800 ? 3 : 1) => { w = width; return send('Emulation.setDeviceMetricsOverride', { width, height: h, deviceScaleFactor: dpr, mobile: width < 800 }); };
const save = async (name) => writeFileSync(join(out, `tale-${name}-${w}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
const click = async (at) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 }); await sleep(120); };
const tap = async (label, quiet = false) => { const at = await evaluate(`window.library.where(${JSON.stringify(label)})`); if (!at) { if (!quiet) problems.push(`${w}: no "${label}" on the screen`); return false; } await click(at); return true; };
const asking = () => evaluate('window.rosetta.asking()');

for (const [width, h] of process.argv[2] ? process.argv[2].split(',').map((s) => s.split('x').map(Number)) : [[390, 780], [1280, 800]]) {
	for (const f of readdirSync(out)) if (f.startsWith('tale-') && f.endsWith(`-${width}.png`)) rmSync(join(out, f));
	await size(width, h);
	await send('Page.navigate', { url: 'about:blank' });
	await send('Page.navigate', { url: `${pathToFileURL(join(root, 'dist/preview.html')).href}#rosetta` });
	await sleep(900);
	await evaluate(`indexedDB.deleteDatabase('biblioteca')`);
	await tap('Esperanto');
	await tap('Read');
	await save('shelf-first');
	// placed at unit 9, so that eight units of stories are ready
	await tap('Path');
	if (!(await evaluate(`window.library.where('The table, first row: asking')`))) await tap(' > ');
	await tap('The table, first row: asking');
	await tap('Start here');
	await save('today');
	await tap('Read');
	await save('shelf');
	await tap('Next story');
	await save('read-1');
	await tap('line 4');
	await save('line');
	await tap('dormas.', true);
	await tap('< Stories');
	for (const [title, name, word] of [['Malfacila libro', 'talk', 'komprenis'], ['Morgaŭ mi laboros', 'story', 'malrapide']]) {
		const there = () => evaluate(`window.library.where(${JSON.stringify(title)})`);
		for (const way of [' < ', ' > ']) for (let n = 0; n < 20 && !(await there()); n++) if (!(await tap(way, true))) break;
		await tap(title);
		await save(`${name}`);
		await tap(word);
		await save(`${name}-word`);
		await tap(word);
		await tap('English');
		await save(`${name}-english`);
		await tap('English');
		for (let n = 0; n < 5 && !(await evaluate(`window.library.where('Questions')`)); n++) await tap(' > ');
		await save(`${name}-last`);
		await tap('Listen');
		await save(`${name}-listen`);
		await tap('Play on');
		await sleep(2600);
		await save(`${name}-playing`);
		await tap('Pause');
		await tap('Show');
		await save(`${name}-shown`);
		await tap('Speak');
		await save(`${name}-speak`);
		await tap('Record yourself');
		await sleep(1200);
		await tap('Stop', true);
		await sleep(600);
		await save(`${name}-taken`);
		await tap('Echo');
		await save(`${name}-echo`);
		await tap('Start');
		await sleep(1200);
		await save(`${name}-echo-on`);
		if (name === 'talk') {
			await tap('Be Marta');
			await save('part');
			await tap('Start');
			await sleep(1500);
			await save('part-mine');
			await tap('Show');
			await save('part-shown');
			for (let n = 0; n < 120; n++) { const a = await asking(); if (a.over) break; await tap('Said it', true) || await tap('Go on', true); await sleep(300); }
			if (!(await asking()).over) problems.push(`${width}: the part never ended`);
			await save('part-done');
		}
		await tap('Check');
		const seen = new Set();
		for (let n = 0; n < 12; n++) {
			const a = await asking();
			if (!a?.q) break;
			const wrong = n === 1;
			if (!seen.has(a.q.kind)) await save(`${name}-ask-${a.q.kind}`);
			const o = wrong ? a.q.options.find((x) => x !== a.q.right) : a.q.right;
			await tap(o);
			if (wrong || !seen.has(a.q.kind)) await save(`${name}-told-${wrong ? 'wrong' : a.q.kind}`);
			seen.add(a.q.kind);
			await tap('Next');
		}
		await save(`${name}-end`);
		if (name === 'story') { await tap('Practise'); await sleep(200); const q = await asking(); if (!q || q.kind === 'tale') problems.push(`${width}: no practice`); await save('practise'); await tap('< Stop'); await tap('Read'); await save('shelf-after'); }
		else await tap('< Stories');
	}
	console.log(`${width}: done`);
}
console.log(problems.length ? `PROBLEMS:\n${[...new Set(problems)].join('\n')}` : 'no problems');
ws.close();
proc.kill();
await sleep(400);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
