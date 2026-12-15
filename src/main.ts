/** The published app: only books that work. */
import { start } from './shell/app.ts';
import { larder } from './books/larder/page.ts';
import { forrester } from './books/forrester/page.ts';
import { hours } from './books/hours/page.ts';
import { rosettaBook } from './books/rosetta/page.ts';
import { dispatch } from './books/dispatch/page.ts';
import { reel } from './books/reel/page.ts';
import { notes } from './books/notes/page.ts';

void start([larder(), forrester(), hours(), rosettaBook(), reel(), dispatch(), notes()]).then((app) => {
	// the screenshot script, on this machine only, asks where things are on the screen
	if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') (window as { library?: unknown }).library = app;
});
// (inside the Android app the files come with the app, so there is nothing for a service worker to keep)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !('BibliotecaAndroid' in globalThis)) {
	// a phone or laptop brings the app back from the background without loading it again, so it would go on running
	// the version it opened with: ask for a newer one whenever it comes to the front (and hourly while open), and
	// when one has taken over, load it, unless something is being typed (then the next time it comes to the front)
	const had = !!navigator.serviceWorker.controller;
	let fresh = false;
	const check = () => void navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
	const typing = () => !!document.querySelector('textarea:focus, input:focus');
	navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; fresh = true; if (!typing()) location.reload(); });
	document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; if (fresh && !typing()) location.reload(); else check(); });
	setInterval(check, 3600000);
	void navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
}
