// Turns the Scriptorium's courses into a file the app can load ("Load a copy"), which is also the shape of
// lessons.json in the private data repository. Words, meanings and lesson text only (the audio stays in the
// Scriptorium). Japanese is given in romaji, as the app's letters have no kana yet. Writes only into data/.
//   node tools/make-lessons.mjs path/to/Languages
import { mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { encode } from '../src/store/store.ts';
import { has } from '../src/core/face.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv[2]) throw new Error('give the path to the Languages folder');
const from = resolve(process.argv[2]);
const read = (f) => readFileSync(join(from, f), 'utf8');

// the Scriptorium's own way of loading its courses (see tools/collect.js there)
const collect = read('tools/collect.js');
const pre = collect.slice(collect.indexOf('const pre = `') + 13, collect.indexOf('`;', collect.indexOf('const pre = `')));
const html = read('scriptorium.html');
const registry = html.slice(html.indexOf('const esc='), html.indexOf('</script>', html.indexOf('function LANG(d)')));
const order = [...html.matchAll(/<script src="lang\/([^"]+)"><\/script>/g)].map((m) => 'lang/' + m[1]);
const langs = vm.runInNewContext(`${pre}${registry}\n${order.map(read).join('\n')}\nLANGS`, { console, setTimeout: () => 0 });

// what the app's letters cannot draw is left out, with the brackets and gaps it leaves behind
const drawable = (s) => [...String(s)].filter((c) => c === '\n' || has(c)).join('').replace(/\(\s*[,;]?\s*\)/g, '').replace(/[ \t]{2,}/g, ' ').replace(/ +([,.;:])/g, '$1').trim();
const romaji = (reading) => String(reading).split(/\s+/).filter((p) => /^[a-zA-Z'.!?-]+$/.test(p)).join(' ');
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', rarr: '->', larr: '<-' };

function plain(markup, ja) {
	const text = String(markup ?? '')
		.replace(/\[\[([^\]]+)\]\]/g, (_, inner) => {
			const parts = inner.replace(/^[a-z]{2,3}:/, '').split('|');
			const [word, a, b] = parts;
			const meaning = parts.length === 3 ? b : a;
			const said = ja && parts.length === 3 ? romaji(a) || word : word;
			return meaning ? `${said} (${meaning})` : said;
		})
		.replace(/<\/tr>/g, '\n').replace(/<\/t[hd]>/g, '  ').replace(/<li>/g, '\n- ').replace(/<\/(p|div|h\d|ul|ol|table)>|<br\s*\/?>/g, '\n')
		.replace(/<[^>]+>/g, '')
		.replace(/&(\w+);/g, (m, n) => entities[n] ?? m);
	return text.split('\n').map(drawable).filter((l) => l && l !== '-');
}

const at = Math.round(statSync(join(from, 'scriptorium.html')).mtimeMs);
const records = {};
for (const d of langs) {
	const ja = d.id === 'ja';
	const words = d.items
		.map((it) => ({ id: it.id, t: drawable(ja ? it.ro ?? romaji(it.r) : it.t), en: drawable(it.en ?? ''), n: ja ? '' : drawable(plain(it.n, ja).join(' ')), topic: drawable(it.topic ?? '') }))
		.filter((w) => w.t && w.en);
	const lessons = (d.lessons ?? []).map((l) => ({ title: drawable(l.t), sub: drawable(l.sub ?? ''), lines: plain(l.h, ja) }));
	records[d.id] = { at, value: { name: d.name, words, lessons } };
}
mkdirSync(join(root, 'data'), { recursive: true });
const body = `{"lessons":${encode(records)}}\n`;
writeFileSync(join(root, 'data/lessons-import.json'), body);
console.log(`data/lessons-import.json: ${(body.length / 1024).toFixed(0)} KB`);
for (const [id, r] of Object.entries(records)) console.log(id, r.value.words.length, 'words', r.value.lessons.length, 'lessons');
