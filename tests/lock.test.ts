import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { byFinger, isLocked, lock, lockByFinger, unlock, unlockByFinger, type Passkeys } from '../src/store/lock.ts';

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

/** A stand-in for the phone: one passkey whose secret depends on the device and the salt. */
function phone(can = true): Passkeys {
	const own = randomBytes(32), rawId = randomBytes(16);
	const answer = (prf: object) => ({ rawId: Uint8Array.from(rawId).buffer, getClientExtensionResults: () => ({ prf }) });
	return {
		create: async () => answer({ enabled: can }) as never,
		get: async (o) => answer({ results: { first: Uint8Array.from(createHmac('sha256', own).update(o!.publicKey!.extensions!.prf!.eval!.first as Uint8Array).digest()) } }) as never
	};
}

test('a fingerprint lock opens only on the device that made it', async () => {
	const mine = phone();
	const stored = (await lockByFinger(key, mine))!;
	assert.ok(byFinger(stored) && isLocked(stored));
	assert.ok(!stored.includes(key) && !stored.includes(btoa(key)));
	assert.equal(await unlockByFinger(stored, mine), key);
	assert.equal(await unlockByFinger(stored, phone()), null);
	assert.equal(await unlockByFinger(stored, { create: mine.create, get: async () => { throw new Error('cancelled'); } }), null);
});

test('a device without the feature is told so, and nothing is made', async () => {
	assert.equal(await lockByFinger(key, phone(false)), null);
});
