// The Dispatch's kanji marks as 16 x 16 bitmaps, cut from a Japanese system font by headless Chrome, written
// to src/core/kanji.ts. Run on Windows (MS Gothic):   node tools/make-kanji.mjs [font] [px] [cut]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = process.argv[2] ?? 'MS Gothic', px = Number(process.argv[3] ?? 16), cut = Number(process.argv[4] ?? 110);
const CHARS = '待済止走押決記週時列重庭新次答確今休進制備';
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'kanji-'))}`, '--no-first-run', 'about:blank']);
const endpoint = await new Promise((done) => { let t = ''; proc.stderr.on('data', (d) => { t += d; const m = /ws:\/\/([^/\s]+)\//.exec(t); if (m) done(m[1]); }); });
const target = (await (await fetch(`http://${endpoint}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const waiting = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id) waiting.get(m.id)?.(m); };
const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, (m) => done(m.result)); ws.send(JSON.stringify({ id, method, params })); });
const expression = `(async () => {
	const c = document.createElement('canvas'); c.width = 16; c.height = 16;
	const x = c.getContext('2d', { willReadFrequently: true });
	await document.fonts.load('${px}px "${font}"', '${CHARS}');
	const out = {};
	for (const ch of '${CHARS}') {
		x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 16);
		x.fillStyle = '#000'; x.font = '${px}px "${font}"'; x.textBaseline = 'middle'; x.textAlign = 'center';
		x.fillText(ch, 8, 8.5);
		const d = x.getImageData(0, 0, 16, 16).data, rows = [];
		for (let y = 0; y < 16; y++) { let r = ''; for (let i = 0; i < 16; i++) r += d[(y * 16 + i) * 4] < ${cut} ? '#' : '.'; rows.push(r); }
		out[ch] = rows;
	}
	return JSON.stringify(out);
})()`;
const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
const marks = JSON.parse(r.result.value);
proc.kill();
if (process.argv.includes('--show')) { for (const [ch, rows] of Object.entries(marks)) console.log(ch + '\n' + rows.join('\n')); process.exit(0); }
writeFileSync(join(root, 'src/core/kanji.ts'), `// Made by tools/make-kanji.mjs from ${font} at ${px}px: 16 x 16, '#' inked.\nexport const KANJI: Record<string, string[]> = ${JSON.stringify(marks, null, '\t')};\n`);
console.log('wrote', Object.keys(marks).length, 'marks');
