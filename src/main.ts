/** The published app: only books that work. */
import { start } from './shell/app.ts';
import { larder } from './books/larder/page.ts';

void start([larder()]).then((app) => {
	// the screenshot script, on this machine only, asks where things are on the screen
	if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') (window as { library?: unknown }).library = app;
});
if ('serviceWorker' in navigator && location.protocol === 'https:') void navigator.serviceWorker.register('sw.js');
