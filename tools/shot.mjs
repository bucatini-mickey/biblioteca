// Screenshots of dist/preview.html at 390 x 780 and 1280 x 800 into dist/shots, and a walk through the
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

const size = async (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: w < 800 ? 3 : 1, mobile: w < 800 });
const save = async (file) => writeFileSync(join(out, file), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
const open = async (hash) => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: page + hash }); await sleep(900); };
const tap = async (label) => {
	const at = (await send('Runtime.evaluate', { expression: `window.library.where(${JSON.stringify(label)})`, returnByValue: true })).result?.value;
	if (!at) { problems.push(`no "${label}" on the screen`); return; }
	for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 });
	await sleep(350);
};

for (const [w, h] of [[390, 780], [1280, 800]]) {
	await size(w, h);
	for (const p of ['shelf', 'larder', 'hours', 'sit', 'forrester', 'rosetta', 'keys']) {
		await open(p === 'shelf' ? '' : `#${p}`);
		await save(`${p}-${w}.png`);
	}
}

await size(390, 780);
await open('');
await tap('Larder and Stove');
await tap('Add food');
await send('Input.insertText', { text: '2 tins coconut milk' });
await sleep(200);
await save('walk-typing.png');
await tap('Save');
await tap('Cook');
await save('walk-cook.png');
const ready = (await send('Runtime.evaluate', { expression: `!!window.library.where('ready')`, returnByValue: true })).result.value;
if (ready) { await tap('ready'); await save('walk-recipe.png'); await tap('Cooked it'); await save('walk-cooked.png'); await tap('< Back'); }
await tap('Shop 1');
await save('walk-shop.png');
await tap('got');
await tap('< Library');
await tap('Book of Hours');
await save('walk-hours.png');

// what was added is still there after the page is closed and opened again
await open('#larder');
if (!(await send('Runtime.evaluate', { expression: `!!window.library.where('Coconut milk')`, returnByValue: true })).result.value) problems.push('the added food was not kept after reopening');

// the published build, served over http as Pages serves it, with its content security policy in force
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
const server = createServer((req, res) => {
	const file = req.url.split(/[?#]/)[0].slice(1) || 'index.html';
	try { res.setHeader('content-type', types[file.split('.').pop()]); res.end(readFileSync(join(root, 'dist/app', file))); } catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/#larder` });
await sleep(1200);
await save('published-larder.png');

// the key and its passphrase, by real taps, with a made-up token, a stand-in clipboard and a stand-in GitHub
const token = 'github_' + 'pat_' + 'MADEUPFORTHISTEST'.repeat(2), phrase = 'four unrelated test words';
await send('Page.addScriptToEvaluateOnNewDocument', { source: `
	if (location.hostname === 'localhost') {
		window.calls = [];
		navigator.clipboard.readText = async () => '${token}';
		window.fetch = async (url, o = {}) => { window.calls.push((o.method || 'GET') + ' ' + url); return new Response('{}', { status: o.method === 'PUT' ? 201 : 404 }); };
	}` });
const value = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
const keys = async () => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: `http://localhost:${server.address().port}/#keys` }); await sleep(1200); };
const onDevice = () => value(`new Promise((ok) => { const o = indexedDB.open('biblioteca', 1); o.onsuccess = () => { const r = o.result.transaction('kv').objectStore('kv').get('key'); r.onsuccess = () => ok(r.result || ''); }; })`);
const type = async (text) => { await send('Input.insertText', { text }); await sleep(200); };
const expect = async (ok, what) => { if (!ok) problems.push(what); };
const shows = (label) => value(`!!window.library.where(${JSON.stringify(label)})`);

// a stand-in for the phone's fingerprint check (WebAuthn needs a name, not an address, hence localhost)
await send('WebAuthn.enable');
await send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, hasPrf: true, automaticPresenceSimulation: true } });

await keys();
await tap('Paste key');
await save('lock-pasted.png');
await expect((await onDevice()) === '', 'the key was kept before a choice was made');
await tap('Choose passphrase');
await type(phrase);
await save('lock-typing.png');
await tap('Save');
await type(phrase);
await tap('Save');
await sleep(1500);
await save('lock-saved.png');
const kept = await onDevice();
await expect(kept.startsWith('lock1.') && !kept.includes('MADEUP'), 'the stored key is not locked');
await expect(await shows('Sync now'), 'no sync after saving');

await keys();
await save('lock-shut.png');
await expect((await shows('Unlock')) && !(await shows('Sync now')), 'a reopened app did not stay locked');
await expect((await value('window.calls.length')) === 0, 'something was sent while locked');
await tap('Unlock');
await type('not the right words');
await tap('Save');
await sleep(1500);
await expect(!(await shows('Sync now')), 'a wrong passphrase opened the key');
await tap('Unlock');
await type(phrase);
await tap('Save');
await sleep(1500);
await save('lock-open.png');
await expect(await shows('Sync now'), 'the right passphrase did not open the key');
await expect((await value('window.calls.length')) > 0, 'nothing was synced after unlocking');

// from passphrase to fingerprint without a new token, then to no lock at all
await tap('Use fingerprint');
await sleep(800);
await expect((await onDevice()).startsWith('bio1.') && !(await onDevice()).includes('MADEUP'), 'the key was not locked by fingerprint');
await keys();
await expect((await shows('Unlock')) && !(await shows('Sync now')), 'a fingerprint lock did not stay shut on reopening');
await tap('Unlock');
await sleep(800);
await save('lock-finger.png');
await expect(await shows('Sync now'), 'the fingerprint did not open the key');
await tap('Remove lock');
await expect((await onDevice()) === token, 'the lock was not removed');
await keys();
await expect((await shows('Sync now')) && !(await shows('Unlock')), 'a linked device asked to be unlocked');
await tap('Forget key');
await expect((await onDevice()) === '', 'the key was not forgotten');

// and straight to fingerprint on pasting
await tap('Paste key');
await save('lock-pasted.png');
await tap('Fingerprint or face');
await sleep(800);
await expect((await onDevice()).startsWith('bio1.'), 'pasting then fingerprint did not lock the key');
await tap('Forget key');
server.close();

async function sheet(name, columns, cellW, items) {
	const html = join(out, `${name}.html`);
	writeFileSync(html, `<!DOCTYPE html><meta charset="utf-8"><body style="margin:0;background:#777;font:600 18px Segoe UI,sans-serif;color:#fff">
<div style="display:grid;grid-template-columns:repeat(${columns},${cellW}px);gap:14px;padding:14px;width:max-content">${items.map(([label, file]) => `<figure style="margin:0"><figcaption style="padding:0 0 6px">${label}</figcaption><img src="${file}" style="width:${cellW}px;display:block"></figure>`).join('')}</div>`);
	const rows = Math.ceil(items.length / columns);
	const imgH = items[0][1].includes('1280') ? (cellW * 800) / 1280 : (cellW * 780) / 390;
	await send('Emulation.setDeviceMetricsOverride', { width: columns * (cellW + 14) + 14, height: Math.round(rows * (imgH + 44) + 14), deviceScaleFactor: 1, mobile: false });
	await send('Page.navigate', { url: pathToFileURL(html).href });
	await sleep(900);
	await save(`${name}.png`);
	rmSync(html);
}
await sheet('sheet-lock', 4, 390, [['Key pasted', 'lock-pasted.png'], ['Typing', 'lock-typing.png'], ['Reopened', 'lock-shut.png'], ['Unlocked by finger', 'lock-finger.png']]);
await sheet('sheet-new', 3, 390, [['Oak shelf', 'shelf-390.png'], ['Hours: Work', 'hours-390.png'], ['Hours: Sit', 'sit-390.png']]);
await sheet('sheet-larder', 4, 390, [['Larder', 'larder-390.png'], ['Typing', 'walk-typing.png'], ['Cook', 'walk-cook.png'], ['A recipe', 'walk-recipe.png']]);
await sheet('sheet-others', 3, 390, [['Forrester', 'forrester-390.png'], ['Rosetta', 'rosetta-390.png'], ['Keys', 'keys-390.png']]);
await sheet('sheet-laptop', 2, 640, [['Shelf', 'shelf-1280.png'], ['Hours', 'hours-1280.png'], ['Larder', 'larder-1280.png'], ['Keys', 'keys-1280.png']]);

ws.close();
proc.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
console.log(problems.length ? 'PROBLEMS:\n' + [...new Set(problems)].join('\n') : 'no page errors');
