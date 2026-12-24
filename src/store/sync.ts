/**
 * sync.ts - keeps the device's copy and the private data repository in step, through GitHub's contents API.
 * The key is the owner's own, pasted into the app by them; it is only ever sent to api.github.com.
 */
import { COUNTED, decode, encode, merge, type Store } from './store.ts';

export interface Remote {
	read(path: string): Promise<{ text: string; sha: string } | null>;
	/** `sha` is the version being replaced (null for a new file). Throws `Conflict` if the file moved on. */
	write(path: string, text: string, sha: string | null, message: string): Promise<void>;
}

export class Conflict extends Error {}
/** The key is missing, wrong, expired or not allowed: only the owner can mend it. */
export class BadKey extends Error {}

const toBase64 = (s: string) => btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(''));
const fromBase64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

export function github(owner: string, repo: string, key: string, fetcher: typeof fetch = (...a) => fetch(...a)): Remote {
	const url = (path: string) => `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
	const headers = { Authorization: `Bearer ${key}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
	const refused = (status: number) => status === 401 || status === 403;
	return {
		async read(path) {
			const res = await fetcher(url(path), { headers, cache: 'no-store' });
			if (res.status === 404) return null;
			if (refused(res.status)) throw new BadKey(`GitHub refused the key (${res.status})`);
			if (!res.ok) throw new Error(`GitHub answered ${res.status} reading ${path}`);
			const body = (await res.json()) as { content: string; encoding: string; sha: string };
			if (body.encoding === 'base64') return { text: fromBase64(body.content), sha: body.sha };
			// over 1 MB GitHub leaves the content out of that answer (encoding "none"): ask again for the file itself
			const raw = await fetcher(url(path), { headers: { ...headers, Accept: 'application/vnd.github.raw' }, cache: 'no-store' });
			if (refused(raw.status)) throw new BadKey(`GitHub refused the key (${raw.status})`);
			if (!raw.ok) throw new Error(`GitHub answered ${raw.status} reading ${path}`);
			return { text: await raw.text(), sha: body.sha };
		},
		async write(path, text, sha, message) {
			const res = await fetcher(url(path), { method: 'PUT', headers, body: JSON.stringify({ message, content: toBase64(text), ...(sha ? { sha } : {}) }) });
			if (res.status === 409 || res.status === 422) throw new Conflict(path);
			// (a repository the key cannot see answers 404 to a write)
			if (refused(res.status) || res.status === 404) throw new BadKey(`GitHub would not save (${res.status}): check the key and what it may write`);
			if (!res.ok) throw new Error(`GitHub answered ${res.status} saving ${path}`);
		}
	};
}

/** Bring one collection into step: read, join, write back if the join says more than the file did. */
export async function syncOne(store: Store, remote: Remote, name: string, tries = 3): Promise<void> {
	const path = `${name}.json`;
	for (let n = 1; ; n++) {
		const there = await remote.read(path);
		const theirs = decode(there?.text ?? null);
		await store.absorb(name, theirs);
		const joined = merge(theirs, store.raw(name), COUNTED[name]);
		const text = encode(joined);
		if (text === encode(theirs)) break;
		try {
			await remote.write(path, text, there?.sha ?? null, `${name}: from the app`);
			// (a change made while it was being sent is still unsent)
			if (encode(store.raw(name)) !== text) return;
			break;
		} catch (e) {
			if (!(e instanceof Conflict) || n >= tries) throw e;
		}
	}
	await store.sent(name);
}

export type SyncState = 'off' | 'waiting' | 'busy' | 'done' | 'offline' | 'key';

/**
 * Sends changes after a quiet spell, so a run of taps on a stepper becomes one commit, and reads the
 * whole library when it is opened or brought back to the front.
 */
export class Syncer {
	state: SyncState = 'off';
	message = '';
	onState: () => void = () => {};
	private store: Store;
	private names: string[];
	private quiet: number;
	private remote: Remote | null = null;
	private timer: ReturnType<typeof setTimeout> | null = null;
	private running: Promise<void> = Promise.resolve();

	constructor(store: Store, names: string[], quiet = 20000) {
		this.store = store;
		this.names = names;
		this.quiet = quiet;
	}

	connect(remote: Remote | null) {
		this.remote = remote;
		this.set(remote ? 'waiting' : 'off');
	}

	/** Something changed here. */
	touched() {
		if (!this.remote) return;
		if (this.timer) clearTimeout(this.timer);
		this.set('waiting');
		this.timer = setTimeout(() => void this.run(false), this.quiet);
	}

	/** Sync now: `all` also reads collections with nothing to send. Runs one at a time. */
	run(all: boolean): Promise<void> {
		if (this.timer) clearTimeout(this.timer);
		this.timer = null;
		this.running = this.running.then(async () => {
			const remote = this.remote;
			if (!remote) return;
			this.set('busy');
			// each collection on its own, so one that fails (a file too big, a bad line) neither stops the rest
			// nor hides behind a 'saved': the message names it
			const failed: string[] = [];
			let key = false;
			for (const name of all ? this.names : [...this.store.dirty]) {
				try { await syncOne(this.store, remote, name); }
				catch (e) {
					if (e instanceof BadKey) key = true;
					failed.push(`${name}: ${e instanceof Error ? e.message : String(e)}`);
					if (key) break;
				}
			}
			if (failed.length) { this.set(key ? 'key' : 'offline'); this.message = failed.join('; '); this.onState(); }
			else this.set(this.store.dirty.size ? 'waiting' : 'done');
		});
		return this.running;
	}

	private set(state: SyncState) {
		this.state = state;
		if (state !== 'offline' && state !== 'key') this.message = '';
		this.onState();
	}
}
