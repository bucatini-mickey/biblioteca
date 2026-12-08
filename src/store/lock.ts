/**
 * lock.ts - a lock over the stored key: a passphrase, or the device's own fingerprint or face check. Every
 * page on one github.io address shares the browser's storage, so the device keeps only the locked form; the
 * key itself is held in memory while the app is open.
 */
const TAG = 'lock1';
const FINGER = 'bio1';
const ROUNDS = 600_000;
/** The shortest passphrase taken: the locked form can be guessed at by anyone who copies it. */
export const SHORTEST = 10;

const text = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(phrase: string, salt: Uint8Array<ArrayBuffer>, rounds: number) {
	const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(phrase.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
	return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export const byFinger = (stored: string) => stored.startsWith(`${FINGER}.`);
export const isLocked = (stored: string) => stored.startsWith(`${TAG}.`) || byFinger(stored);

export async function lock(key: string, phrase: string, rounds = ROUNDS): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await derive(phrase, salt, rounds), new TextEncoder().encode(key));
	return [TAG, rounds, text(salt), text(iv), text(new Uint8Array(sealed))].join('.');
}

/** The key, or null if the passphrase is wrong or what was stored is damaged. */
export async function unlock(stored: string, phrase: string): Promise<string | null> {
	try {
		const [tag, rounds, salt, iv, sealed] = stored.split('.');
		if (tag !== TAG) return null;
		const open = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv) }, await derive(phrase, bytes(salt), Number(rounds)), bytes(sealed));
		return new TextDecoder().decode(open);
	} catch {
		return null;
	}
}

// Fingerprint or face: a passkey on this device, which gives out one secret (WebAuthn's "prf") only after
// the device has checked its owner. The secret locks the key; neither it nor the fingerprint is ever stored.

/** The part of the browser used here (navigator.credentials), so that a test can stand in for it. */
export type Passkeys = Pick<CredentialsContainer, 'create' | 'get'>;

const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const sealing = (secret: BufferSource) => crypto.subtle.importKey('raw', secret, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function secretFrom(passkeys: Passkeys, id: Uint8Array<ArrayBuffer>, salt: Uint8Array<ArrayBuffer>) {
	const got = (await passkeys.get({
		publicKey: { challenge: random(32), allowCredentials: [{ type: 'public-key', id }], userVerification: 'required', extensions: { prf: { eval: { first: salt } } } }
	})) as PublicKeyCredential | null;
	return got?.getClientExtensionResults().prf?.results?.first ?? null;
}

/** The locked form, or null if this device cannot do it. Throws if the owner cancels. Call from a tap. */
export async function lockByFinger(key: string, passkeys: Passkeys = navigator.credentials): Promise<string | null> {
	const salt = random(32);
	const made = (await passkeys.create({
		publicKey: {
			challenge: random(32),
			rp: { name: 'Library' },
			user: { id: random(16), name: 'Library', displayName: 'Library' },
			pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
			authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', userVerification: 'required' },
			extensions: { prf: { eval: { first: salt } } }
		}
	})) as PublicKeyCredential | null;
	if (!made) return null;
	const id = new Uint8Array(made.rawId);
	const prf = made.getClientExtensionResults().prf;
	// (some devices give the secret at once, others only when the new passkey is first used)
	const secret = prf?.results?.first ?? (prf?.enabled ? await secretFrom(passkeys, id, salt) : null);
	if (!secret) return null;
	const iv = random(12);
	const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sealing(secret), new TextEncoder().encode(key));
	return [FINGER, text(id), text(salt), text(iv), text(new Uint8Array(sealed))].join('.');
}

/** The key, or null if the check was cancelled or failed. Call from a tap. */
export async function unlockByFinger(stored: string, passkeys: Passkeys = navigator.credentials): Promise<string | null> {
	try {
		const [tag, id, salt, iv, sealed] = stored.split('.');
		if (tag !== FINGER) return null;
		const secret = await secretFrom(passkeys, bytes(id), bytes(salt));
		if (!secret) return null;
		return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv) }, await sealing(secret), bytes(sealed)));
	} catch {
		return null;
	}
}
