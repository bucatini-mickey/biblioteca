/**
 * app.ts - the shell: opens the store, shows the shelf, hands a book the grid, and keeps the copy in step
 * with the owner's private data repository. Only this file touches the page and the network.
 */
import type { Grid } from '../core/pterm.ts';
import { TileTerm } from '../core/tiles.ts';
import { button, find, forget, heading, leaf, rule, wrap, CW, CH, LAMP } from '../core/widgets.ts';
import { Store, encode, decode } from '../store/store.ts';
import { deviceLocal } from '../store/device.ts';
import { github, Syncer } from '../store/sync.ts';
import { isLocked, lock, unlock, SHORTEST } from '../store/lock.ts';
import { shelf, VOLUMES } from './shelf.ts';
import type { Book, Host } from './book.ts';

const OWNER = 'bucatini-mickey', REPO = 'biblioteca-data';
export const COLLECTIONS = ['pantry', 'shopping', 'recipes'];
const s = LAMP;

const SAYS = { off: 'this device only', waiting: 'to send', busy: 'sending', done: 'saved', offline: 'offline', key: 'key refused' };

/** `preview`: a copy for looking at, which never asks for or reads a key. */
export async function start(books: Book[], seed?: (store: Store) => void, preview = false) {
	const { local, kept } = await deviceLocal();
	const store = new Store(local);
	await store.open(COLLECTIONS);
	seed?.(store);
	const sync = new Syncer(store, COLLECTIONS);
	let connected = false;
	let message = '';
	let stored = ''; // what the device keeps: nothing, the key, or the key locked
	let pending = ''; // a key just pasted and not yet saved
	let asking = ''; // the heading over what is being typed on the keys page
	const shut = () => isLocked(stored) && !connected;

	const known = (p: string) => p === 'keys' || VOLUMES.some((v) => v.id === p);
	let page = known(location.hash.slice(1)) ? location.hash.slice(1) : 'shelf';
	const book = () => books.find((b) => b.id === page);

	let term: TileTerm | undefined;
	const redraw = () => term?.draw();
	const go = (p: string) => {
		if (term?.editing) term.endEntry(false);
		page = known(p) ? p : 'shelf';
		message = pending = '';
		history.replaceState(null, '', page === 'shelf' ? location.pathname : `#${page}`);
		redraw();
	};
	const host: Host = {
		store, go, redraw,
		today: () => new Date(),
		ask: (initial, done) => term!.startEntry(initial, 200, done),
		typing: () => (term?.editing ? term.entry : null),
		finish: (ok) => term!.endEntry(ok)
	};

	async function connect(key: string | null) {
		connected = !!key;
		sync.connect(key ? github(OWNER, REPO, key) : null);
		if (key) await sync.run(true);
	}

	const say = (text: string) => { message = text; redraw(); };

	async function pasteKey() {
		let text = '';
		try { text = (await navigator.clipboard.readText()).trim(); } catch { return say('The clipboard could not be read. Allow it, then try again.'); }
		// only a fine-grained token, which can be limited to the one repository
		if (!/^github_pat_[A-Za-z0-9_]{20,}$/.test(text)) return say('That is not a fine-grained GitHub token (it begins github_pat_).');
		pending = text; // nothing is kept until it is known how
		say('');
	}

	async function saveKey(key: string, phrase: string) {
		say(phrase ? 'Locking...' : '');
		stored = phrase ? await lock(key, phrase) : key;
		await local.set('key', stored);
		pending = '';
		say(phrase ? 'Key saved and locked.' : 'Key saved without a passphrase.');
		await connect(key);
	}

	/** Type something unseen. (Called straight from a tap or Enter, so that a phone raises its keyboard.) */
	function secret(title: string, done: (v: string) => void) {
		asking = title;
		message = '';
		term!.startEntry('', 200, (v) => { if (v !== null) done(v); }, true);
	}

	/** A new passphrase for this key, typed twice. */
	const choosePhrase = (key: string) => secret('Choose a passphrase', (first) => {
		if (first.length < SHORTEST) return say(`Too short: ${SHORTEST} characters at least.`);
		secret('Type it again', (again) => {
			if (again !== first) return say('The two did not match.');
			void saveKey(key, first);
		});
	});

	const unlockKey = () => secret('Passphrase', async (phrase) => {
		say('Opening...');
		const key = await unlock(stored, phrase);
		if (!key) return say('That passphrase does not open the key.');
		say('');
		await connect(key);
	});

	async function forgetKey() {
		stored = '';
		await local.set('key', '');
		await connect(null);
		say('Key forgotten on this device.');
	}

	function saveCopy() {
		const body = `{${COLLECTIONS.map((n) => `${JSON.stringify(n)}:${encode(store.raw(n))}`).join(',')}}`;
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
		a.download = `library-${new Date().toISOString().slice(0, 10)}.json`;
		a.click();
		URL.revokeObjectURL(a.href);
	}

	function loadCopy() {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = '.json,application/json';
		input.onchange = async () => {
			try {
				const data = JSON.parse(await input.files![0].text()) as Record<string, unknown>;
				const found = COLLECTIONS.filter((n) => data[n]).map((n) => [n, decode(JSON.stringify(data[n]))] as const);
				if (!found.length) return say('Nothing for the Library in that file.');
				for (const [n, c] of found) { store.dirty.add(n); await store.absorb(n, c); }
				sync.touched();
				say(`Loaded ${found.map(([n, c]) => `${Object.keys(c).length} ${n}`).join(', ')}.`);
			} catch { say('That file could not be read.'); }
		};
		input.click();
	}

	function keys(g: Grid) {
		g.clear(s.ink, s.ground);
		const box = leaf(g, s, { x: 0, y: 0, w: g.cols, h: g.rows });
		const w = Math.min(34, box.w - 2), x = Math.floor((g.cols - w) / 2);
		const tap = (bx: number, y: number, label: string, fn: () => void) => {
			const end = button(g, s, bx, y, label);
			g.hit({ x: bx, y, w: end - bx, h: 2 }, fn);
			return end + 1;
		};
		tap(x, 0, '< Library', () => go('shelf'));
		let y = 2;
		const say_ = (text: string, ink = s.ink) => { for (const l of wrap(text, w)) g.text(x, y++, l, ink); };
		heading(g, s, x, y, w, 'Keys and data'); y += 2;
		if (term?.editing) {
			// kept high on the page: a phone's keyboard covers the lower half
			say_(asking, s.accent); y++;
			g.text(x, y++, `${'*'.repeat(Math.min(term.entry.length, w - 1))}_`, s.ink);
			rule(g, s, x, y, w); y += 2;
			const bx = tap(x, y, 'Save', () => term!.endEntry(true));
			tap(bx, y, 'Cancel', () => term!.endEntry(false));
			y += 3;
			if (asking !== 'Passphrase') say_(`${SHORTEST} characters or more; a few unrelated words are good. It cannot be recovered: if it is lost, forget the key and make a new token.`, s.dim);
			return;
		}
		if (pending) {
			say_('Key read. A passphrase locks the copy kept on this device, so it cannot simply be read off it. You type it after opening the app, when you want to sync.');
			y++;
			tap(x, y, 'Choose passphrase', () => choosePhrase(pending)); y += 2;
			tap(x, y, 'Save without one', () => void saveKey(pending, '')); y += 2;
			tap(x, y, 'Cancel', () => { pending = ''; say(''); }); y += 3;
			if (message) say_(message, s.warn);
			return;
		}
		say_(`Copy: ${shut() ? 'locked, not syncing' : SAYS[sync.state]}.`, shut() || sync.state === 'key' || sync.state === 'offline' ? s.warn : s.good);
		if (sync.message) say_(sync.message, s.warn);
		y++;
		if (stored) say_(isLocked(stored) ? 'The key kept here is locked with your passphrase.' : 'The key kept here has no passphrase.', s.dim);
		else say_(`Your data lives in the private repository ${REPO}. The key is yours: a fine-grained token for that one repository, contents read and write.`, s.dim);
		y++;
		let bx = x;
		if (preview) { say_('This is the preview: it takes no key. The real app will.', s.warn); y++; }
		else {
			if (shut()) { tap(x, y, 'Unlock', unlockKey); y += 2; }
			bx = tap(x, y, 'Paste key', () => void pasteKey());
			if (stored) tap(bx, y, 'Forget key', () => void forgetKey());
			y += 2;
			if (stored && !isLocked(stored)) { tap(x, y, 'Lock it', () => choosePhrase(stored)); y += 2; }
		}
		if (connected) { tap(x, y, 'Sync now', () => void sync.run(true)); y += 2; }
		bx = preview ? x : tap(x, y, 'Save a copy', saveCopy);
		tap(bx, y, 'Load a copy', loadCopy);
		y += 3;
		if (message) say_(message, s.good);
		if (!kept || store.trouble) say_('This page cannot keep anything here: changes are lost when it closes.', s.warn);
	}

	function unwritten(g: Grid, id: string) {
		g.clear(s.ink, s.ground);
		const box = leaf(g, s, { x: 0, y: 0, w: g.cols, h: g.rows });
		const end = button(g, s, box.x + 1, 0, '< Library');
		g.hit({ x: box.x + 1, y: 0, w: end - box.x - 1, h: 2 }, () => go('shelf'));
		const title = VOLUMES.find((v) => v.id === id)!.lines.join(' ');
		g.text(Math.floor((g.cols - title.length) / 2), Math.floor(g.rows / 2) - 1, title, s.accent);
		g.text(Math.floor((g.cols - 16) / 2), Math.floor(g.rows / 2) + 1, 'Not written yet.', s.dim);
	}

	const draw = (g: Grid) => {
		forget(g);
		const b = book();
		if (page === 'shelf') shelf(g, go, { label: 'Keys and data', note: shut() ? 'locked' : sync.state === 'off' ? '' : SAYS[sync.state], tap: () => go('keys') });
		else if (page === 'keys') keys(g);
		else if (b) b.draw(g, host);
		else unwritten(g, page);
	};

	const element = document.body.appendChild(document.createElement('div'));
	term = new TileTerm(element, () => {
		const dpr = devicePixelRatio || 1;
		const wide = innerWidth >= 800;
		const scale = Math.max(1, Math.min(Math.floor((innerWidth * dpr) / ((wide ? 76 : 36) * CW)), Math.floor((innerHeight * dpr) / ((wide ? 23 : 32) * CH))));
		return { set: { cw: CW, ch: CH, palette: (book()?.dialect() ?? s).palette }, scale };
	}, draw);
	term.draw();

	store.onChange = () => sync.touched();
	sync.onState = () => { if (page === 'shelf' || page === 'keys') redraw(); };
	addEventListener('hashchange', () => go(location.hash.slice(1)));
	addEventListener('online', () => void sync.run(true));
	document.addEventListener('visibilitychange', () => void sync.run(document.visibilityState === 'visible'));
	if (!preview) {
		stored = (await local.get('key')) ?? '';
		// a locked key waits for its passphrase; the books work meanwhile
		if (isLocked(stored)) redraw();
		else void connect(stored || null);
	}

	return {
		/** Where a word or button is on the screen, for the screenshot script. */
		where(label: string) {
			const at = find(term!, label);
			return at && term!.point(at.x, at.y);
		}
	};
}
