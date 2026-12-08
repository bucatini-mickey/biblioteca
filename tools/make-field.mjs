// Turns the old foraging book's content into a file the app can load ("Load a copy"), which is also the
// shape of fungi.json, trees.json and guide.json in the private data repository. Writes only into data/.
//   node tools/make-field.mjs path/to/foraging/content.js
import { mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { encode } from '../src/store/store.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv[2]) throw new Error('give the path to the old foraging content.js');
const from = resolve(process.argv[2]);
const box = { window: {} };
vm.runInNewContext(readFileSync(from, 'utf8'), box);
const F = box.window.FORAGING;
if (!F?.species?.length) throw new Error(`no field guide found in ${from}`);
// stamped with the old file's own date, so running this again never overwrites a later edit
const at = Math.round(statSync(from).mtimeMs);
const records = (pairs) => encode(Object.fromEntries(pairs.map(([id, value]) => [id, { at, value }])));
const byId = (list) => list.map(({ id, ...rest }) => [id, rest]);
const fungi = records(byId(F.species));
const trees = records(byId(F.trees));
const guide = records([
	['safety', F.safety],
	['keyLeaf', F.keyLeaf],
	['keyWinter', F.keyWinter],
	['sources', F.sources],
	['about', { rule: F.rule, checked: F.checked, rechecked: F.rechecked, missing: F.missing, protected: F.protectedMore }]
]);
mkdirSync(join(root, 'data'), { recursive: true });
writeFileSync(join(root, 'data/forrester-import.json'), `{"fungi":${fungi},"trees":${trees},"guide":${guide}}\n`);
console.log(`data/forrester-import.json: ${F.species.length} fungi, ${F.trees.length} trees`);
