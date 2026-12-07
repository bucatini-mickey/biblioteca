/**
 * app.ts - the shell: opens the store, shows the shelf, hands a book the grid, and keeps the copy in step
 * with the owner's private data repository. Only this file touches the page and the network.
 */
import type { Grid } from '../core/pterm.ts';
import { TileTerm } from '../core/tiles.ts';
import { button, find, forget, heading, leaf, wrap, CW, CH, LAMP } from '../core/widgets.ts';
import { Store, encode, decode } from '../store/store.ts';
import { deviceLocal } from '../store/device.ts';
import { github, Syncer } from '../store/sync.ts';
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
	let hasKey = false;
	let message = '';

	const known = (p: string) => p === 'keys' || VOLUMES.some((v) => v.id === p);
	let page = known(location.hash.slice(1)) ? location.hash.slice(1) : 'shelf';
	const book = () => books.find((b) => b.id === page);

	let term: TileTerm | undefined;
	const redraw = () => term?.draw();
	const go = (p: string) => {
		page = known(p) ? p : 'shelf';
		message = '';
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
		hasKey = !!key;
		sync.connect(key ? github(OWNER, REPO, key) : null);
		if (key) await sync.run(true);
	}

	const say = (text: string) => { message = text; redraw(); };

	async function pasteKey() {
		let text = '';
		try { text = (await navigator.clipboard.readText()).trim(); } catch { return say('The clipboard could not be read. Allow it, then try again.'); }
		// only a fine-grained token, which can be limited to the one repository
		if (!/^github_pat_[A-Za-z0-9_]{20,}$/.test(text)) return say('That is not a fine-grained GitHub token (it begins github_pat_).');
		await local.set('key', text);
		say('Key saved on this device.');
		await connect(text);
	}

	async function forgetKey() {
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
		say_(`Copy: ${SAYS[sync.state]}.`, sync.state === 'key' || sync.state === 'offline' ? s.warn : s.good);
		if (sync.message) say_(sync.message, s.warn);
		y++;
		say_(`Your data lives in the private repository ${REPO}. The key is yours: a fine-grained token for that one repository, contents read and write.`, s.dim);
		y++;
		let bx = x;
		if (preview) { say_('This is the preview: it takes no key. The real app will.', s.warn); y++; }
		else {
			bx = tap(x, y, 'Paste key', () => void pasteKey());
			if (hasKey) tap(bx, y, 'Forget key', () => void forgetKey());
			y += 2;
		}
		if (hasKey) { tap(x, y, 'Sync now', () => void sync.run(true)); y += 2; }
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
		if (page === 'shelf') shelf(g, go, { label: 'Keys and data', note: sync.state === 'off' ? '' : SAYS[sync.state], tap: () => go('keys') });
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
	if (!preview) void connect(await local.get('key'));

	return {
		/** Where a word or button is on the screen, for the screenshot script. */
		where(label: string) {
			const at = find(term!, label);
			return at && term!.point(at.x, at.y);
		}
	};
}
