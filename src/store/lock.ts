/**
 * lock.ts - a passphrase over the stored key. Every page on one github.io address shares the browser's
 * storage, so the device keeps only the locked form; the key itself is held in memory while the app is open.
 */
const TAG = 'lock1';
const ROUNDS = 600_000;
/** The shortest passphrase taken: the locked form can be guessed at by anyone who copies it. */
export const SHORTEST = 10;

const text = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(phrase: string, salt: Uint8Array<ArrayBuffer>, rounds: number) {
	const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(phrase.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
	return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export const isLocked = (stored: string) => stored.startsWith(`${TAG}.`);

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
