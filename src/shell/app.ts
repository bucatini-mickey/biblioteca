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
import { byFinger, isLocked, lock, lockByFinger, unlock, unlockByFinger, SHORTEST } from '../store/lock.ts';
import { tellHomeScreen } from './glance.ts';
import { shelf, shelfDialect, studying, studyPage, ledger, caseDialect, FLAMES, VOLUMES } from './shelf.ts';
import { chooseLook } from './looks.ts';
import { corner } from './kit.ts';
import type { Book, Host } from './book.ts';
import { patch } from '../core/sheet.ts';
import { BASE } from './leaf.ts';
import { TYPE } from './type.ts';

const OWNER = 'bucatini-mickey', REPO = 'biblioteca-data';
/** Volumes on the shelf that are apps of their own, and where they live. (`from=library` has Grimoire show its way back here.) */
const ELSEWHERE: Record<string, string> = { grimoire: 'https://bucatini-mickey.github.io/grimoire/?from=library' };

export const COLLECTIONS = ['pantry', 'shopping', 'recipes', 'fungi', 'trees', 'guide', 'chores', 'sittings', 'routine', 'rosetta', 'lessons', 'calendar', 'dispatch', 'dispatchout', 'notes', 'forage', 'reel', 'reelnotes', 'reelmine'];
const s = LAMP;

const SAYS = { off: 'this device only', waiting: 'to send', busy: 'sending', done: 'saved', offline: 'offline', key: 'key refused' };

/** `preview`: a copy for looking at, which never asks for or reads a key. */
/** `only`: a single book standing alone (the public ledger), with no shelf or keys to go to. */
export async function start(books: Book[], seed?: (store: Store) => void, preview = false, only?: string) {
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
	let held = ''; // the key itself, while the app is open
	let canFinger = false; // the device can check a fingerprint or face
	const shut = () => isLocked(stored) && !connected;

	const known = (p: string) => p === 'keys' || VOLUMES.some((v) => v.id === p);
	chooseLook(new URLSearchParams(location.search).get('look'));
	let page = only ?? (known(location.hash.slice(1)) ? location.hash.slice(1) : 'shelf');
	const book = () => books.find((b) => b.id === page);

	let term: TileTerm | undefined;
	let element: HTMLElement;
	let flame = 0;
	// a book set in real type is a page of elements over the grid, which sleeps meanwhile
	const sheet = document.createElement('div'), css = document.createElement('style');
	let at = '';
	const redraw = () => {
		if (!term) return;
		const b = book(), made = b?.sheet?.(host, innerWidth >= 800);
		term.asleep = !!made;
		element.style.display = made ? 'none' : 'block';
		sheet.hidden = !made;
		if (!made) { at = ''; term.draw(); return; }
		const text = TYPE + BASE + made.css;
		if (css.textContent !== text) css.textContent = text;
		document.body.style.background = made.ground;
		patch(sheet, [made.body]);
		const here = `${page}/${made.at}`;
		if (here !== at) { at = here; for (const p of sheet.querySelectorAll('.page')) p.scrollTop = 0; }
	};
	const go = (p: string) => {
		if (term?.editing) term.endEntry(false);
		if (only) { redraw(); return; }
		// a spine whose book is an app of its own opens that app
		if (ELSEWHERE[p]) { location.assign(ELSEWHERE[p]); return; }
		page = known(p) ? p : 'shelf';
		message = pending = '';
		history.replaceState(null, '', page === 'shelf' ? location.pathname : `#${page}`);
		redraw();
	};
	const host: Host = {
		store, go, redraw,
		top: () => { for (const p of sheet.querySelectorAll('.page')) p.scrollTop = 0; },
		today: () => new Date(),
		open: (url) => { if (/^https:\/\/(boxd\.it|letterboxd\.com)\//.test(url)) window.open(url, '_blank', 'noopener'); },
		ask: (initial, done, exact) => term!.startEntry(initial, 20000, done, false, exact),
		typing: () => (term?.editing ? term.entry : null),
		finish: (ok) => term!.endEntry(ok),
		retype: (text) => term!.retype(text),
		keys: (fn) => term?.keys(fn),
		hold: (r, fn) => term?.hold(r, fn)
	};

	async function connect(key: string | null) {
		held = key ?? '';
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

	/** Keep `value` (the key, or the key locked) on the device, and carry on with the key. */
	async function keep(value: string, key: string, said: string) {
		stored = value;
		await local.set('key', value);
		pending = '';
		say(said);
		await connect(key);
	}

	async function lockPhrase(key: string, phrase: string) {
		say('Locking...');
		await keep(await lock(key, phrase), key, 'Locked with your passphrase.');
	}

	// (the two below are called straight from a tap: a phone checks a fingerprint only on the owner's own gesture)
	async function useFinger(key: string) {
		try {
			const value = await lockByFinger(key);
			if (!value) return say('This device cannot lock a key that way.');
			await keep(value, key, 'Locked with your fingerprint or face.');
		} catch { say('Not done. Nothing was changed.'); }
	}

	async function openByFinger() {
		const key = await unlockByFinger(stored);
		if (!key) return say('Not unlocked.');
		say('');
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
			void lockPhrase(key, first);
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
		const s = studying() ? ledger() : LAMP;
		g.clear(s.ink, s.ground);
		const box = studying() ? studyPage(g) : leaf(g, s, { x: 0, y: 0, w: g.cols, h: g.rows });
		const w = Math.min(34, box.w - 2), x = Math.floor((g.cols - w) / 2);
		const tap = (bx: number, y: number, label: string, fn: () => void) => {
			const end = button(g, s, bx, y, label);
			g.hit({ x: bx, y, w: end - bx, h: 2 }, fn);
			return end + 1;
		};
		corner(g, s, x, 1, () => go('shelf'));
		let y = 3;
		const say_ = (text: string, ink = s.ink) => { for (const l of wrap(text, w)) g.text(x, y++, l, ink); };
		const group = (title: string) => { heading(g, s, x, y, w, title); y += 2; };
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
			group('A new key');
			say_('Key read. With a lock, you unlock after opening the app, when you want to sync. With no lock, this device simply stays linked.');
			y++;
			if (canFinger) { tap(x, y, 'Fingerprint or face', () => void useFinger(pending)); y += 2; }
			tap(x, y, 'Choose passphrase', () => choosePhrase(pending)); y += 2;
			tap(x, y, 'No lock, stay linked', () => void keep(pending, pending, 'This device is linked.')); y += 2;
			tap(x, y, 'Cancel', () => { pending = ''; say(''); }); y += 3;
			if (message) say_(message, s.warn);
			return;
		}
		group('Sync');
		say_(`Copy: ${shut() ? 'locked, not syncing' : SAYS[sync.state]}.`, shut() || sync.state === 'key' || sync.state === 'offline' ? s.warn : s.good);
		if (sync.message) say_(sync.message, s.warn);
		if (shut() || connected) {
			y++;
			if (shut()) tap(x, y, 'Unlock', byFinger(stored) ? () => void openByFinger() : unlockKey);
			else tap(x, y, 'Sync now', () => void sync.run(true));
			y += 2;
		}
		y++;
		group('Key on this device');
		if (stored) say_(byFinger(stored) ? 'The key kept here opens with your fingerprint or face.' : isLocked(stored) ? 'The key kept here is locked with your passphrase.' : 'This device stays linked: the key has no lock.', s.dim);
		else say_(`Your data lives in the private repository ${REPO}. The key is yours: a fine-grained token for that one repository, contents read and write.`, s.dim);
		y++;
		let bx = x;
		if (preview) { say_('This is the preview: it takes no key. The real app will.', s.warn); y++; }
		else {
			bx = tap(x, y, 'Paste key', () => void pasteKey());
			if (stored) tap(bx, y, 'Forget key', () => void forgetKey());
			y += 2;
			// with the key in hand, its lock can be changed without a new token
			if (held) {
				let lx = x;
				if (canFinger && !byFinger(stored)) lx = tap(lx, y, 'Use fingerprint', () => void useFinger(held));
				if (isLocked(stored)) tap(lx, y, 'Remove lock', () => void keep(held, held, 'Lock removed.'));
				else tap(lx, y, 'Add passphrase', () => choosePhrase(held));
				y += 2;
			}
		}
		y++;
		group('Copies');
		bx = preview ? x : tap(x, y, 'Save a copy', saveCopy);
		tap(bx, y, 'Load a copy', loadCopy);
		y += 3;
		if (message) say_(message, s.good);
		if (!kept || store.trouble) say_('This page cannot keep anything here: changes are lost when it closes.', s.warn);
	}

	function unwritten(g: Grid, id: string) {
		const s = studying() ? ledger() : LAMP;
		g.clear(s.ink, s.ground);
		const box = studying() ? studyPage(g) : leaf(g, s, { x: 0, y: 0, w: g.cols, h: g.rows });
		corner(g, s, box.x + 1, 1, () => go('shelf'));
		const title = VOLUMES.find((v) => v.id === id)!.lines.join(' ');
		g.text(Math.floor((g.cols - title.length) / 2), Math.floor(g.rows / 2) - 1, title, s.accent);
		g.text(Math.floor((g.cols - 16) / 2), Math.floor(g.rows / 2) + 1, 'Not written yet.', s.dim);
	}

	const draw = (g: Grid) => {
		forget(g);
		const b = book();
		const act = shut() ? { label: 'Unlock', tap: byFinger(stored) ? () => void openByFinger() : () => go('keys') }
			: connected ? { label: 'Sync', tap: () => void sync.run(true) } : undefined;
		const light = !connected ? 'out' : sync.state === 'offline' || sync.state === 'key' ? 'low' : 'lit';
		if (page === 'shelf') shelf(g, go, { label: 'Keys and data', note: shut() ? 'locked' : sync.state === 'off' ? '' : SAYS[sync.state], tap: () => go('keys'), act, light }, flame);
		else if (page === 'keys') keys(g);
		else if (b?.draw) b.draw(g, host);
		else unwritten(g, page);
	};

	document.head.appendChild(css);
	element = document.body.appendChild(document.createElement('div'));
	document.body.appendChild(sheet).hidden = true;
	term = new TileTerm(element, () => {
		const dpr = devicePixelRatio || 1;
		const wide = innerWidth >= 800;
		// a wide screen (a laptop) asks for at least 100 x 30 cells, so its text is smaller and more of each book shows
		// (the shelf keeps its larger size: it is a picture, drawn to fill the screen)
		const [across, down] = !wide ? [36, book()?.cells?.() ? 16 : 32] : page === 'shelf' ? [76, 23] : book()?.cells?.() ?? [100, 30];
		// (a phone's keyboard may halve the page: a book that asks for few cells keeps its letters' size, and has fewer rows)
		const scale = Math.max(1, Math.min(Math.floor((innerWidth * dpr) / (across * CW)), Math.floor((innerHeight * dpr) / (down * CH))));
		return { set: { cw: CW, ch: CH, palette: (book()?.dialect() ?? (page === 'shelf' ? shelfDialect(wide ? 76 : 0) : studying() ? caseDialect() : s)).palette }, scale };
	}, draw);
	redraw();
	addEventListener('resize', () => { if (term?.asleep) redraw(); });

	// the lamp's flame stirs now and then, unless the device asks for stillness or nobody is looking
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	const stir = () => {
		if (page === 'shelf' && !still.matches && document.visibilityState === 'visible') {
			flame = (flame + 1 + Math.floor(Math.random() * (FLAMES - 1))) % FLAMES;
			redraw();
		}
		setTimeout(stir, 130 + Math.random() * 320);
	};
	stir();

	store.onChange = () => { sync.touched(); tellHomeScreen(store); };
	sync.onState = () => { if (page === 'shelf' || page === 'keys') redraw(); tellHomeScreen(store); };
	tellHomeScreen(store);
	addEventListener('hashchange', () => go(location.hash.slice(1)));
	addEventListener('online', () => void sync.run(true));
	document.addEventListener('visibilitychange', () => void sync.run(document.visibilityState === 'visible'));
	if (!preview) {
		canFinger = typeof PublicKeyCredential !== 'undefined' && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false));
		stored = (await local.get('key')) ?? '';
		// a locked key waits for its passphrase; the books work meanwhile
		if (isLocked(stored)) redraw();
		else void connect(stored || null);
	}

	return {
		/** Where a word or button is on the screen, for the screenshot script. */
		where(label: string) {
			if (term!.asleep) {
				const all = [...sheet.querySelectorAll('button, a, label, h1, h2')], said = (e: Element) => (e.getAttribute('aria-label') ?? e.textContent ?? '').replace(/\s+/g, ' ').trim();
				const it = all.find((e) => said(e) === label) ?? all.find((e) => said(e).includes(label));
				it?.scrollIntoView({ block: 'nearest' });
				const b = it?.getBoundingClientRect();
				return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null;
			}
			const at = find(term!, label);
			return at && term!.point(at.x, at.y);
		}
	};
}
