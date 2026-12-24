import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store, memoryLocal, merge, encode, decode } from '../src/store/store.ts';
import { github, syncOne, Syncer, Conflict, BadKey, type Remote } from '../src/store/sync.ts';

let clock = 1000;
const store = async (local = memoryLocal()) => { const s = new Store(local, () => ++clock); await s.open(['pantry']); return s; };

/** A repository that behaves as the contents API does: a write must name the version it replaces. */
function fakeRemote() {
	const files = new Map<string, { text: string; sha: string }>();
	let n = 0;
	const remote: Remote & { writes: number; files: typeof files } = {
		files, writes: 0,
		async read(p) { return files.get(p) ?? null; },
		async write(p, text, sha) {
			if ((files.get(p)?.sha ?? null) !== sha) throw new Conflict(p);
			files.set(p, { text, sha: `v${++n}` });
			remote.writes++;
		}
	};
	return remote;
}

test('the later change wins and a delete stays deleted', () => {
	const a = { x: { at: 1, value: 'old' }, y: { at: 5, gone: true } };
	const b = { x: { at: 2, value: 'new' }, y: { at: 4, value: 'back?' }, z: { at: 1, value: 3 } };
	const m = merge(a, b);
	assert.deepEqual(m, merge(b, a));
	assert.equal(m.x.value, 'new');
	assert.equal(m.y.gone, true);
	assert.equal(m.z.value, 3);
	assert.deepEqual(decode(encode(m)), m);
	assert.throws(() => decode('[1]'));
});

test('what is saved on the device is read back, unsent changes still marked', async () => {
	const local = memoryLocal();
	const a = await store(local);
	a.put('pantry', 'rice', { qty: 2 });
	a.put('pantry', 'eggs', { qty: 6 });
	a.remove('pantry', 'eggs');
	await new Promise((r) => setImmediate(r));
	const b = await store(local);
	assert.deepEqual(b.all('pantry'), { rice: { qty: 2 } });
	assert.ok(b.dirty.has('pantry'));
});

test('two devices end up the same', async () => {
	const remote = fakeRemote();
	const phone = await store(), desk = await store();
	phone.put('pantry', 'rice', { qty: 2 });
	desk.put('pantry', 'eggs', { qty: 6 });
	await syncOne(phone, remote, 'pantry');
	await syncOne(desk, remote, 'pantry');
	await syncOne(phone, remote, 'pantry');
	assert.deepEqual(phone.all('pantry'), desk.all('pantry'));
	assert.equal(phone.dirty.size + desk.dirty.size, 0);
	const writes = remote.writes;
	await syncOne(phone, remote, 'pantry');
	assert.equal(remote.writes, writes, 'nothing new, nothing written');
});

test('a write beaten by another device is read again and joined', async () => {
	const remote = fakeRemote();
	const other = await store(), me = await store();
	me.put('pantry', 'rice', { qty: 1 });
	const write = remote.write;
	let first = true;
	remote.write = async (...args) => {
		if (first) { first = false; other.put('pantry', 'oats', { qty: 1 }); await write('pantry.json', encode(other.raw('pantry')), null, ''); }
		return write(...args);
	};
	await syncOne(me, remote, 'pantry');
	assert.deepEqual(Object.keys(decode(remote.files.get('pantry.json')!.text)), ['oats', 'rice']);
});

test('a run of taps is one commit; a refused key is reported', async () => {
	const remote = fakeRemote();
	const s = await store();
	const sync = new Syncer(s, ['pantry'], 5);
	s.onChange = () => sync.touched();
	sync.connect(remote);
	for (let i = 1; i <= 8; i++) s.put('pantry', 'rice', { qty: i });
	await new Promise((r) => setTimeout(r, 40));
	assert.equal(remote.writes, 1);
	assert.equal(sync.state, 'done');
	sync.connect({ read: async () => { throw new BadKey('expired'); }, write: remote.write });
	await sync.run(true);
	assert.equal(sync.state, 'key');
});

test('the GitHub calls: base64 text, the version replaced, and what each answer means', async () => {
	const seen: { url: string; init: RequestInit }[] = [];
	let status = 200, body: unknown = {};
	const fake = (async (url: string, init: RequestInit = {}) => { seen.push({ url, init }); return new Response(JSON.stringify(body), { status }); }) as typeof fetch;
	const r = github('someone', 'data', 'KEY', fake);
	body = { encoding: 'base64', sha: 'abc', content: Buffer.from('crème 味噌').toString('base64') };
	assert.deepEqual(await r.read('pantry.json'), { text: 'crème 味噌', sha: 'abc' });
	await r.write('pantry.json', '味噌', 'abc', 'm');
	const sent = JSON.parse(seen[1].init.body as string);
	assert.equal(Buffer.from(sent.content, 'base64').toString(), '味噌');
	assert.equal(sent.sha, 'abc');
	assert.ok(seen.every((c) => c.url.startsWith('https://api.github.com/') && !c.url.includes('KEY')));
	status = 404; assert.equal(await r.read('none.json'), null);
	status = 409; await assert.rejects(r.write('p', '', null, 'm'), Conflict);
	status = 401; await assert.rejects(r.read('p'), BadKey);
});

test('a file over 1 MB: GitHub sends no content, so the file itself is asked for', async () => {
	const big = 'x'.repeat(10) + ' 味噌';
	const fake = (async (_url: string, init: RequestInit = {}) => {
		const accept = (init.headers as Record<string, string>).Accept;
		return accept === 'application/vnd.github.raw' ? new Response(big) : new Response(JSON.stringify({ encoding: 'none', content: '', sha: 'big1' }));
	}) as typeof fetch;
	assert.deepEqual(await github('someone', 'data', 'KEY', fake).read('reel.json'), { text: big, sha: 'big1' });
});

test('joining two devices: a part asked more often wins over one begun afresh, whichever is later; many are saved at once', async () => {
	const long = { at: 10, value: [80, 4, '2026-03-01', '2026-05-20', 12, 1] }, begun = { at: 99, value: [1.29, 5, '2026-05-01', '2026-05-02', 1, 0] };
	const a = { 'eo:r:hund': long, 'eo:set': { at: 1, value: { fresh: 2 } } }, b = { 'eo:r:hund': begun, 'eo:set': { at: 2, value: { fresh: 6 } } };
	const { COUNTED } = await import('../src/store/store.ts');
	const m = merge(a, b, COUNTED.rosetta);
	assert.deepEqual(m, merge(b, a, COUNTED.rosetta));
	assert.deepEqual(m['eo:r:hund'], { at: 99, value: long.value });
	assert.deepEqual(m['eo:set'], b['eo:set']);
	// a deleted record is still settled by time
	assert.equal(merge({ 'eo:r:hund': long }, { 'eo:r:hund': { at: 11, gone: true } }, COUNTED.rosetta)['eo:r:hund'].gone, true);
	const s = new Store(memoryLocal(), () => 5);
	let told = 0;
	s.onChange = () => told++;
	s.putAll('rosetta', { x: 1, y: 2, z: undefined });
	assert.deepEqual([s.all('rosetta'), told], [{ x: 1, y: 2 }, 1]);
	s.putAll('rosetta', { x: undefined });
	assert.deepEqual([s.all('rosetta'), s.raw('rosetta').x.gone], [{ y: 2 }, true]);
});
