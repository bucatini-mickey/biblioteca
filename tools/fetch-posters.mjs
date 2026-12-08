// Rosemary only: fetch the user's chosen posters for the favourites and every "top 4" list, and backdrops for the
// four favourites (banners), from Letterboxd's image host, make them 8-bit (tools/make-posters.py) and delete the
// downloads. Poster paths come from the hobby site's films/posters.json (the posters chosen on Letterboxd).
//   node tools/fetch-posters.mjs [<scratch folder>]
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, '../Hobby-Portfolio/bucatini-mickey.github.io/films/posters.json');
const P = JSON.parse(readFileSync(site, 'utf8'));
const tmp = process.argv[2] ?? join(root, 'data/poster-downloads');
mkdirSync(tmp, { recursive: true });
const have = existsSync(join(root, 'data/reel-posters.json')) ? JSON.parse(readFileSync(join(root, 'data/reel-posters.json'), 'utf8')) : {};
const key = (name) => { const m = /^(.*) \((\d{4})\)$/.exec(name); return m ? `${m[1]}|${m[2]}` : `${name}|`; };
const get = async (url, file) => { const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (!r.ok) throw new Error(`${r.status} ${url}`); writeFileSync(file, Buffer.from(await r.arrayBuffer())); };

// posters: every film in a top-4 list
const lists = Object.keys(P.l).filter((s) => /top-4/.test(s) && s !== '4-least-favourites');
const slugs = [...new Set(lists.flatMap((s) => P.l[s]))];
const args = [];
for (const slug of slugs) {
	const f = P.f[slug]; if (!f?.[1]) continue;
	const k = key(f[0]); if (have[k]) continue;
	const file = join(tmp, slug + '.jpg');
	try { await get('https://a.ltrbxd.com/resized/' + f[1].replace('~', '-0-230-0-345-crop.jpg'), file); args.push(file, k); } catch (e) { console.log('skip', slug, e.message); }
}
if (args.length) execFileSync('py', [join(root, 'tools/make-posters.py'), ...args], { stdio: 'inherit' });
// banners: the four favourites' backdrops, from each film's page
const favs = (process.env.FAVS ?? 'perfect-blue,hour-of-the-wolf,faust,the-boxers-omen').split(',');
const bargs = [];
for (const slug of favs) {
	const page = await (await fetch(`https://letterboxd.com/film/${slug}/`, { headers: { 'User-Agent': 'Mozilla/5.0' } })).text();
	const url = /data-backdrop="([^"]+)"/.exec(page)?.[1];
	const title = /<meta property="og:title" content="([^"]+)"/.exec(page)?.[1]?.replace(/&#039;/g, "'").replace(/&amp;/g, '&');
	if (!url || !title) { console.log('no backdrop for', slug); continue; }
	const file = join(tmp, slug + '-backdrop.jpg');
	await get(url, file);
	bargs.push(file, 'banner:' + key(title));
}
if (bargs.length) execFileSync('py', [join(root, 'tools/make-posters.py'), '--banner', ...bargs], { stdio: 'inherit' });
rmSync(tmp, { recursive: true, force: true });
console.log(`${args.length / 2} posters, ${bargs.length / 2} banners; downloads deleted`);
