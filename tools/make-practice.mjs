// Turns the old Daily Practice content into a file the app can load ("Load a copy"), which is also the shape
// of routine.json in the private data repository. Writes only into data/.
//   node tools/make-practice.mjs path/to/daily-practice/content.js
import { mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { encode } from '../src/store/store.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv[2]) throw new Error('give the path to the old daily-practice content.js');
const from = resolve(process.argv[2]);
const module = { exports: {} };
const box = { module, window: {} };
vm.runInNewContext(readFileSync(from, 'utf8'), box);
const D = box.window.DAILY_CONTENT ?? module.exports;
if (!D?.sections?.length) throw new Error(`no routine found in ${from}`);
const at = Math.round(statSync(from).mtimeMs);
const value = { stages: D.stages, sections: D.sections, safety: D.safety, timing_note: D.timing_note };
mkdirSync(join(root, 'data'), { recursive: true });
writeFileSync(join(root, 'data/practice-import.json'), `{"routine":${encode({ main: { at, value } })}}\n`);
console.log(`data/practice-import.json: ${D.sections.length} parts, ${D.sections.reduce((a, s) => a + s.exercises.length, 0)} moves`);
