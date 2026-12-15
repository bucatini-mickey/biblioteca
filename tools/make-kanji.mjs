// Glyphs as 16 x 16 bitmaps, cut from a system font by headless Chrome. Run on Windows.
//   node tools/make-kanji.mjs              the Dispatch's kanji marks, from MS Gothic's own 16 px bitmaps -> src/core/kanji.ts
//   node tools/make-kanji.mjs --hangul     Rosetta's Hangeul letters and blocks, from Malgun Gothic -> src/core/hangul.ts
//   node tools/make-kanji.mjs [font] [px] [cut] --show    try a font and print the bitmaps
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hangul = process.argv.includes('--hangul');
const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const font = pos[0] ?? (hangul ? 'Malgun Gothic' : 'MS Gothic'), px = Number(pos[1] ?? 16), cut = Number(pos[2] ?? (hangul ? 140 : 110));
const CHARS = process.env.CHARS ?? (hangul ? (await import('../src/books/rosetta/hangul.ts')).GLYPHS : '待済止走押決記週時列重庭新次答確今休進制備掃速');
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
const [file, varName] = hangul ? ['hangul.ts', 'HANGUL'] : ['kanji.ts', 'KANJI'];
writeFileSync(join(root, 'src/core', file), `// Made by tools/make-kanji.mjs from ${font} at ${px}px: 16 x 16, '#' inked.\nexport const ${varName}: Record<string, string[]> = ${JSON.stringify(marks, null, '\t')};\n`);
console.log('wrote', Object.keys(marks).length, 'marks');
