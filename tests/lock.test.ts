import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isLocked, lock, unlock } from '../src/store/lock.ts';

const key = 'made-up-key-for-this-test';
const quick = 1000;

test('a locked key opens only with its passphrase', async () => {
	const stored = await lock(key, 'four unrelated plain words', quick);
	assert.ok(isLocked(stored));
	assert.ok(!stored.includes(key) && !stored.includes(btoa(key)));
	assert.equal(await unlock(stored, 'four unrelated plain words'), key);
	assert.equal(await unlock(stored, 'four unrelated plain word'), null);
});

test('the same key and passphrase are never stored the same way twice', async () => {
	assert.notEqual(await lock(key, 'a long enough phrase', quick), await lock(key, 'a long enough phrase', quick));
});

test('a damaged or unlocked value does not open', async () => {
	const stored = await lock(key, 'a long enough phrase', quick);
	const parts = stored.split('.');
	parts[4] = (parts[4][0] === 'A' ? 'B' : 'A') + parts[4].slice(1);
	assert.equal(await unlock(parts.join('.'), 'a long enough phrase'), null);
	assert.equal(await unlock(key, 'a long enough phrase'), null);
	assert.ok(!isLocked(key));
});
