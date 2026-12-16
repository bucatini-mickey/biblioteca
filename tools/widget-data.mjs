// node tools/widget-data.mjs <biblioteca-data folder> <dispatch|rosetta|larder> [out.json]
// Works out one Claude widget's data.json from a copy of the private data repo, with the books' own code. Run with
// TZ=Europe/London so "today" is the owner's day. Prints the JSON, or writes it to out.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Store, memoryLocal } from '../src/store/store.ts';
import { dispatchData, rosettaData, larderData } from '../src/shell/widgetdata.ts';

const [dir, book, out] = process.argv.slice(2);
const NEEDS = { dispatch: ['dispatch', 'dispatchout'], rosetta: ['rosetta', 'lessons'], larder: ['pantry', 'shopping', 'recipes'] };
if (!dir || !NEEDS[book]) { console.error('usage: node tools/widget-data.mjs <biblioteca-data folder> <dispatch|rosetta|larder> [out.json]'); process.exit(2); }
const seed = {};
for (const name of NEEDS[book]) { const f = join(dir, name + '.json'); if (existsSync(f)) seed[`col:${name}`] = readFileSync(f, 'utf8'); }
const store = new Store(memoryLocal(seed));
await store.open(NEEDS[book]);
const data = book === 'dispatch' ? dispatchData(store) : book === 'rosetta' ? rosettaData(store) : larderData(store);
if (!data) { console.error('no data for ' + book); process.exit(1); }
const text = JSON.stringify(data);
if (out) writeFileSync(out, text + '\n'); else console.log(text);
