// The sprite studio: a drawing page for the Reel scene sprites, saving PNGs into art/.
//   node tools/sprites/server.mjs     then open http://localhost:8817
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const art = join(here, '../../art');

const types = { '.html': 'text/html', '.png': 'image/png', '.js': 'text/javascript', '.json': 'application/json' };
const name = (s) => /^[a-z0-9-]+$/.test(s) ? s : null;

createServer((req, res) => {
	const url = new URL(req.url, 'http://x');
	const send = (code, body, type = 'text/plain') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
	let m;
	if (req.method === 'POST' && (m = /^\/save\/([^/]+)$/.exec(url.pathname)) && name(m[1])) {
		const parts = [];
		req.on('data', (d) => parts.push(d));
		req.on('end', () => {
			const png = Buffer.concat(parts);
			if (png.subarray(1, 4).toString() !== 'PNG' || png.length > 1 << 20) return send(400, 'not a png');
			mkdirSync(art, { recursive: true });
			writeFileSync(join(art, m[1] + '.png'), png);
			send(200, 'saved');
		});
		return;
	}
	if ((m = /^\/art\/([^/]+)\.png$/.exec(url.pathname)) && name(m[1])) {
		const f = join(art, m[1] + '.png');
		return existsSync(f) ? send(200, readFileSync(f), 'image/png') : send(404, 'none yet');
	}
	const path = normalize(join(here, url.pathname === '/' ? 'index.html' : url.pathname));
	if (!path.startsWith(here) || !existsSync(path)) return send(404, 'not found');
	send(200, readFileSync(path), types[path.slice(path.lastIndexOf('.'))] ?? 'application/octet-stream');
}).listen(8817, () => console.log('sprite studio on http://localhost:8817, saving into ' + art));
