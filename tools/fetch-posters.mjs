// Rosemary only: the user's chosen posters (favourites and every "top 4" list) and profile backdrop, made 8-bit.
// Letterboxd shows a member's chosen (alternative) posters and backdrop on their own pages, but its pages sit
// behind a browser check, so the list is read in the browser pane: open letterboxd.com/<user>/ there and run
// tools/harvest-posters.js in the page; save what it returns as data/reel-chosen.json (never in git). Then:
//   node tools/fetch-posters.mjs [--all]
// fetches each image from Letterboxd's image host, runs tools/make-posters.py on it and deletes the downloads.
// Posters already made are kept unless --all. Banners: the profile backdrop first, then reel-chosen.json's
// "backdrops" (["Title (Year)", image path], read from each film's page: its data-backdrop), all remade each run.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const C = JSON.parse(readFileSync(join(root, 'data/reel-chosen.json'), 'utf8'));
const tmp = join(root, 'data/poster-downloads');
mkdirSync(tmp, { recursive: true });
const out = join(root, 'data/reel-posters.json');
const all = process.argv.includes('--all');
const have = existsSync(out) && !all ? JSON.parse(readFileSync(out, 'utf8')) : {};
if (all) writeFileSync(out, '{}');
const key = (name) => { const m = /^(.*) \((\d{4})\)$/.exec(name); return m ? `${m[1]}|${m[2]}` : `${name}|`; };
const get = async (path, file) => {
	const url = 'https://a.ltrbxd.com/resized/' + path;
	const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
	if (!r.ok) throw new Error(`${r.status} ${url}`);
	writeFileSync(file, Buffer.from(await r.arrayBuffer()));
};

const args = [], seen = new Set();
for (const [list, films] of Object.entries(C)) {
	if (list === 'backdrop') continue;
	for (const [slug, name, path] of films) {
		const k = key(name);
		if (seen.has(k) || have[k]) continue;
		seen.add(k);
		const file = join(tmp, slug + '.jpg');
		// the largest size Letterboxd serves for a poster
		try { await get(path.replace(/-0-\d+-0-\d+-crop/, '-0-460-0-690-crop'), file); args.push(file, k); } catch (e) { console.log('skip', slug, e.message); }
	}
}
if (args.length) execFileSync('py', [join(root, 'tools/make-posters.py'), ...args], { stdio: 'inherit' });
// banners: the profile backdrop and any others listed (favourites, the theme films), in that order
const backs = [...(C.backdrop ? [C.backdrop] : []), ...(C.backdrops ?? [])].filter((b, i, all) => all.findIndex((o) => o[0] === b[0]) === i);
let banners = 0;
if (backs.length) {
	const now = JSON.parse(readFileSync(out, 'utf8'));
	for (const k of Object.keys(now)) if (k.startsWith('banner:')) delete now[k];
	writeFileSync(out, JSON.stringify(now));
	const bargs = [];
	for (const [name, path] of backs) { const file = join(tmp, `_backdrop${banners++}.jpg`); await get(path, file); bargs.push(file, 'banner:' + key(name)); }
	execFileSync('py', [join(root, 'tools/make-posters.py'), '--banner', ...bargs], { stdio: 'inherit' });
}
rmSync(tmp, { recursive: true, force: true });
console.log(`${args.length / 2} posters, ${banners} banners; downloads deleted`);
