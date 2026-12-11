/**
 * The public Reel Ledger: the film ledger on its own, for anyone to look through, its content baked in by
 * tools/make-public-reel.mjs (never in git). Nothing here reads a key or syncs; a visitor's own moods and their
 * Letterboxd export stay on their device.
 */
import { start } from './shell/app.ts';
import { reel } from './books/reel/page.ts';
import type { Collection } from './store/store.ts';

declare const REEL: Collection;

void start([reel({ visitor: true })], (store) => void store.absorb('reel', REEL), true, 'reel').then((app) => {
	// the screenshot script, opening the page from disk, asks where things are on the screen
	if (location.protocol === 'file:' || location.hostname === 'localhost') (window as { library?: unknown }).library = app;
});
