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

const size = async (w, h, dpr = w < 800 ? 3 : 1) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: w < 800 });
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
	for (const p of ['shelf', 'larder', 'hours', 'forrester', 'rosetta', 'keys', 'reel', 'dispatch', 'notes']) {
		await open(p === 'shelf' ? '' : `#${p}`);
		await save(`${p}-${w}.png`);
	}
}

await size(390, 780);
await open('');
await tap('Cellarium');
await tap('Tell the larder');
await send('Input.insertText', { text: 'I now have maybe half a can of coconut milk, and we are out of eggs' });
await sleep(200);
await save('walk-typing.png');
await tap('Save');
await save('walk-told.png');
await tap('Cook');
await save('walk-cook.png');
const ready = (await send('Runtime.evaluate', { expression: `!!window.library.where('ready')`, returnByValue: true })).result.value;
if (ready) { await tap('ready'); await save('walk-recipe.png'); await tap('Cooked it'); await save('walk-cooked.png'); await tap('< Back'); }
await tap('Shop 1');
await save('walk-shop.png');
await tap('got');
await tap('< Library');
await tap('Horarium');
await save('walk-hours.png');

// the Forrester: what to look for, then one of them: where, trees, look-alikes, look, record
await open('#forrester');
await save('field-quarry.png');
await tap('Chanterelle');
await save('field-find.png');
await tap('Trees');
await save('field-hosts.png');
await tap('Beware');
await save('field-beware.png');
await tap('Look');
await save('field-look.png');
await tap('Log');
await tap('Want to find');
await save('field-record.png');
await tap('< Back');
await save('field-wanted.png');
await tap('Beware');
await tap('Death cap');
await save('field-fungus.png');
await tap('gills');
await save('field-gills.png');
await tap('Facts');
await save('field-facts.png');
await tap('< Back');
await tap('Trees');
await save('field-trees.png');
await tap('Ash');
await save('field-ash.png');
await tap('< Back');
await tap('Name a tree');
await save('field-key.png');
await tap('Beware');
await tap('Rules');
await save('field-safety.png');
await tap('Dubia');
await save('field-dubia.png');
await tap('Fly agaric');
await save('field-fly.png');
await tap('Beware');
await save('field-fly-beware.png');
await tap('< Back');
await size(1280, 800);
await open('#forrester');
await tap('Chanterelle');
await save('field-wide.png');
await size(390, 780);

// the Book of Hours: add work, strike it, sit
await open('#hours');
await tap('add Sext');
await send('Input.insertText', { text: 'Post the parcel' });
await sleep(200);
await save('hours-adding.png');
await tap('Save');
await save('hours-added.png');
await tap('Post the parcel');
await save('hours-chosen.png');
await tap('Done');
await tap('Sit');
await save('sit-390.png');
await tap('Core');
await save('sit-move.png');
await tap('Start');
await sleep(2200);
await save('sit-timer.png');

// a taller, wider phone, and the Morse room
await size(412, 915, 2.625);
await open('');
await save('shelf-412.png');
await open('#hours');
await save('hours-412.png');
await size(390, 780);
await open('#rosetta');
await tap('Cymraeg');
await save('course-card.png');
await tap('Show');
await save('course-shown.png');
await tap('Lessons');
await tap('Sounds and stress');
await save('course-lesson.png');
await open('#rosetta');
await tap('Japanese');
await tap('Show');
await save('course-ja.png');
await open('#rosetta');
await tap('Morse');
await tap('Play');
await tap(' K');
await save('morse-hear.png');
await tap('Send');
await save('morse-send.png');
await tap('Table');
await save('morse-table.png');

// the new books: the day's calendar, the film ledger and the queue's scroll
await open('#hours');
await tap('Day');
await save('hours-day.png');
await open('#reel');
await tap('Diary');
await save('reel-diary.png');
await tap('Lists');
await save('reel-tree.png');
await tap('Rankings');
await tap('Directors');
await save('reel-branch.png');
await tap('Ranking: Béla Tarr');
await save('reel-list.png');
await tap('Lists');
await tap('Browse');
await tap('Particular moods');
await save('reel-tags.png');
await tap('Pick');
await save('reel-moods.png');
await tap('Botanical & honey');
await save('reel-picks.png');
await tap('Pick one for me');
await save('reel-card.png');
await open('#dispatch');
await tap('Tachyon');
await save('dispatch-stone.png');
await tap('< Back');
await tap('Queue');
await save('dispatch-queue.png');
await tap('Decide');
await save('dispatch-decide.png');
await tap('Console');
await save('dispatch-done.png');
await tap('Key');
await save('dispatch-key.png');
await open('#notes');
await tap('Harang');
await save('notes-harang.png');
await open('#notes');
await tap('Grimoire');
await save('notes-chapter.png');
await open('#rosetta');
await tap('Hangeul');
await save('hangul-letter.png');
await tap('Show');
await save('hangul-shown.png');
await tap('Words');
await tap('Show');
await save('hangul-word.png');
await tap('Blocks');
await save('hangul-blocks.png');
await tap('Table');
await save('hangul-table.png');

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
await tap('< Library');
await save('shelf-synced.png');
await expect(await shows('Sync'), 'no sync button on the shelf');
await tap('Keys and data');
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
await sheet('sheet-field', 4, 390, [['Quarry', 'field-quarry.png'], ['Find', 'field-find.png'], ['Its trees', 'field-hosts.png'], ['Look-alikes', 'field-beware.png'], ['Look', 'field-look.png'], ['Log', 'field-record.png'], ['Wanted', 'field-wanted.png'], ['Harmful', 'field-fungus.png'], ['Gills', 'field-gills.png'], ['Trees', 'field-trees.png'], ['Name a tree', 'field-key.png'], ['Rules', 'field-safety.png'], ['Dubia', 'field-dubia.png'], ['Fly agaric', 'field-fly.png'], ['Its look-alikes', 'field-fly-beware.png']]);
await sheet('sheet-morse', 5, 390, [['Tall phone shelf', 'shelf-412.png'], ['Tall phone hours', 'hours-412.png'], ['Morse: hear', 'morse-hear.png'], ['Morse: send', 'morse-send.png'], ['Morse: table', 'morse-table.png']]);
await sheet('sheet-course', 4, 390, [['Welsh card', 'course-card.png'], ['Shown', 'course-shown.png'], ['A lesson', 'course-lesson.png'], ['Japanese', 'course-ja.png']]);
await sheet('sheet-new', 4, 390, [['Oak shelf', 'shelf-390.png'], ['Hours: Work', 'hours-added.png'], ['Hours: Sit', 'sit-390.png'], ['Practice', 'sit-timer.png']]);
await sheet('sheet-larder', 4, 390, [['Larder', 'larder-390.png'], ['Typing', 'walk-typing.png'], ['Cook', 'walk-cook.png'], ['A recipe', 'walk-recipe.png']]);
await sheet('sheet-others', 4, 390, [['Sylva', 'forrester-390.png'], ['Rosetta', 'rosetta-390.png'], ['Keys', 'keys-390.png'], ['Shelf, linked', 'shelf-synced.png']]);
await sheet('sheet-books', 4, 390, [['Told the larder', 'walk-told.png'], ['Hours: Day', 'hours-day.png'], ['Reel Ledger', 'reel-390.png'], ['Diary', 'reel-diary.png'], ['Lists', 'reel-tree.png'], ['rank > director', 'reel-branch.png'], ['A list', 'reel-list.png'], ['Film tags', 'reel-tags.png'], ['Moods', 'reel-moods.png'], ['Picks', 'reel-picks.png'], ['Picked', 'reel-card.png'], ['The Dispatch', 'dispatch-390.png'], ['Queue', 'dispatch-queue.png'], ['Decide', 'dispatch-decide.png'], ['Console', 'dispatch-done.png'], ['A stone', 'dispatch-stone.png'], ['Key', 'dispatch-key.png']]);
await sheet('sheet-notes', 4, 390, [['Commonplace', 'notes-390.png'], ['Harang', 'notes-harang.png'], ['A chapter', 'notes-chapter.png'], ['Shelf', 'shelf-390.png'], ['Hangeul letter', 'hangul-letter.png'], ['Shown', 'hangul-shown.png'], ['A word', 'hangul-word.png'], ['Blocks', 'hangul-blocks.png'], ['Table', 'hangul-table.png']]);
await sheet('sheet-wide', 2, 640, [['Reel Ledger', 'reel-1280.png'], ['The Dispatch', 'dispatch-1280.png'], ['Larder', 'larder-1280.png'], ['Hours', 'hours-1280.png']]);
await sheet('sheet-laptop', 2, 640, [['Shelf', 'shelf-1280.png'], ['Hours', 'hours-1280.png'], ['Larder', 'larder-1280.png'], ['Keys', 'keys-1280.png']]);

ws.close();
proc.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
console.log(problems.length ? 'PROBLEMS:\n' + [...new Set(problems)].join('\n') : 'no page errors');
