// Turns the old cookbook's recipes into a file the app can load ("Load a copy"), and later the first
// recipes.json of the private data repository. Writes only into data/, which git never sees.
//   node tools/make-data.mjs path/to/recipes.js
import { mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { encode } from '../src/store/store.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv[2]) throw new Error('give the path to the old recipes.js');
const from = resolve(process.argv[2]);
const module = { exports: {} };
const box = { module, window: {}, self: {} };
box.globalThis = box;
vm.runInNewContext(readFileSync(from, 'utf8'), box);
const seed = module.exports.recipes ? module.exports : Object.values({ ...box.window, ...box.self, ...box }).find((v) => v?.recipes);
if (!seed?.recipes?.length) throw new Error(`no recipes found in ${from}`);
// stamped with the old file's own date, so running this again never overwrites a later edit
const at = Math.round(statSync(from).mtimeMs);
const recipes = Object.fromEntries(seed.recipes.map(({ id, ...r }) => [id, { at, value: { id, ...r } }]));
mkdirSync(join(root, 'data'), { recursive: true });
writeFileSync(join(root, 'data/library-import.json'), `{"recipes":${encode(recipes)}}\n`);
console.log(`data/library-import.json: ${seed.recipes.length} recipes`);
