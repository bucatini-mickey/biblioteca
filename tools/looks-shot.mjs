// One phone shot of the tansu in each painting look: node tools/looks-shot.mjs
// Larder by real taps.   node tools/shot.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist/shots');
mkdirSync(out, { recursive: true });
const page = pathToFileURL(join(root, 'dist/preview.html')).href;
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = mkdtempSync(join(tmpdir(), 'shot-'));
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank']);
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
	else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') problems.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`);
	else if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
};
const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, (m) => done(m.result ?? m.error)); ws.send(JSON.stringify({ id, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');

const size = async (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
await size(390, 844);
for (const l of ['', 'blossom', 'kirifuri', 'springtime', 'cardplayers', 'rouen']) {
	await send('Page.navigate', { url: 'about:blank' });
	await send('Page.navigate', { url: page + (l ? `?look=${l}` : '') });
	await sleep(1200);
	writeFileSync(join(out, `look-${l || 'giverny'}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
}
console.log(problems.length ? 'PROBLEMS\n' + problems.join('\n') : 'no page errors');
ws.close(); proc.kill(); try { rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(0);
