// node tools/build.mjs            the published app into dist/app
//                                 and the owner's preview into dist/preview.html
// esbuild comes from this folder's node_modules, or (until `npm install` is run here) is borrowed from Grimoire's.
import { writeFileSync, mkdirSync, readFileSync, existsSync, cpSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { icon } from './icon.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const own = join(root, 'node_modules/esbuild/lib/main.js');
const lib = existsSync(own) ? own : join(root, '../Game Dev/Grimoire/node_modules/esbuild/lib/main.js');
const esbuild = (await import(pathToFileURL(lib).href)).default;
const options = { bundle: true, format: 'iife', target: 'es2022', minify: true, write: false, charset: 'utf8', metafile: true, absWorkingDir: root };
const script = (js) => js.replace(/<\/script/gi, '<\\/script');

// the typefaces: files beside the app; inside the preview's one page, written into it
const out = join(root, 'dist/app');
rmSync(join(out, 'type'), { recursive: true, force: true });
const app = await esbuild.build({ ...options, entryPoints: ['src/main.ts'], outdir: out, assetNames: 'type/[name]-[hash]', loader: { '.woff2': 'file' } });
const personal = Object.keys(app.metafile.inputs).filter((f) => !f.startsWith('src/') || f.startsWith('src/preview'));
if (personal.length) throw new Error(`the published app may only be built from src/: ${personal.join(', ')}`);
const js = app.outputFiles.find((f) => f.path.endsWith('.js')).text;
const faces = app.outputFiles.filter((f) => f.path.endsWith('.woff2'));
mkdirSync(join(out, 'type'), { recursive: true });
for (const f of faces) writeFileSync(join(out, 'type', basename(f.path)), f.contents);
writeFileSync(join(out, 'type/OFL.txt'), readFileSync(join(root, 'src/type/OFL.txt')));
writeFileSync(join(out, 'app.js'), js);
// Rosetta's recordings (tools/make-voice.py), fetched when a course that has them is opened
if (existsSync(join(root, 'voice'))) for (const to of [out, join(root, 'dist')]) cpSync(join(root, 'voice'), join(to, 'voice'), { recursive: true });
writeFileSync(join(out, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; connect-src 'self' https://api.github.com; media-src blob:; img-src 'self'; style-src 'unsafe-inline'; font-src 'self'; manifest-src 'self'; worker-src 'self'">
<meta name="theme-color" content="#17100a"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><title>Library</title></head>
<body style="margin:0;background:#17100a"><script src="app.js"></script></body></html>
`);
writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({
	name: 'Library', short_name: 'Library', start_url: './', scope: './', display: 'standalone', background_color: '#17100a', theme_color: '#17100a',
	icons: [192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })),
	// a long press on the home-screen icon (Android) offers these, straight into the book
	shortcuts: [['Horarium', 'hours'], ['Dispatch', 'dispatch'], ['Taccuino', 'notes'], ['Cellarium', 'larder']].map(([name, id]) => ({ name, short_name: name, url: `./#${id}`, icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] }))
}));
for (const n of [192, 512]) writeFileSync(join(out, `icon-${n}.png`), icon(n));
const version = createHash('sha256').update(js).digest('hex').slice(0, 10);
// opens without signal; takes a newer version whenever the network has one. Every request asks the server again
// (cache: no-cache), so the browser's own ten-minute copy of a page never stands in for a newer one
writeFileSync(join(out, 'sw.js'), `const C='library-${version}',F=${JSON.stringify(['./', 'app.js', 'manifest.webmanifest', 'icon-192.png', ...faces.map((f) => `type/${basename(f.path)}`)])};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('library-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
`);
console.log(`built dist/app (${(js.length / 1024).toFixed(0)} KB)`);

const mine = join(root, 'data/library-import.json');
const recipes = existsSync(mine) ? JSON.stringify(JSON.parse(readFileSync(mine, 'utf8')).recipes) : 'null';
const guide = join(root, 'data/forrester-import.json');
const practice = join(root, 'data/practice-import.json');
const lessons = join(root, 'data/lessons-import.json');
// every content file in data/ (fungi, practice, lessons, the queue's copy, the film ledger) goes into the preview
const extra = ['reel-import.json', 'dispatch-import.json', 'calendar-sample.json'].map((f) => join(root, 'data', f)).filter(existsSync);
const field = existsSync(guide) ? JSON.stringify(Object.assign({ ...JSON.parse(readFileSync(guide, 'utf8')), ...(existsSync(practice) ? JSON.parse(readFileSync(practice, 'utf8')) : {}), ...(existsSync(lessons) ? JSON.parse(readFileSync(lessons, 'utf8')) : {}) }, ...extra.map((f) => JSON.parse(readFileSync(f, 'utf8'))))) : 'null';
const preview = await esbuild.build({ ...options, entryPoints: ['src/preview.ts'], loader: { '.woff2': 'dataurl' }, define: { RECIPES: recipes, FIELD: field } });
writeFileSync(join(root, 'dist/preview.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Library design chooser</title><meta name="claude:search" content="A preview of a small library app drawn entirely on a grid of pixel cells: an oak bookcase with an oil lamp, a working larder with pantry, cooking suggestions and shopping list, a book of hours, a forest field page and a runestone language hall."></head>
<body style="margin:0;background:#17100a"><script>${script(preview.outputFiles[0].text)}</script></body></html>
`);
console.log(`built dist/preview.html (${recipes === 'null' ? 'no recipes' : 'with recipes from data/'})`);
