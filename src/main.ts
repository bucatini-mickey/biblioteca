/** The published app: only books that work. */
import { start } from './shell/app.ts';
import { larder } from './books/larder/page.ts';

void start([larder()]);
if ('serviceWorker' in navigator && location.protocol === 'https:') void navigator.serviceWorker.register('sw.js');
