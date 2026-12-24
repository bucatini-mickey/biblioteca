/**
 * The owner's preview: the app as it stands, with made-up food to try it on,. Never published. `RECIPES` is filled by the build from data/, if there.
 */
import { start } from './shell/app.ts';
import { larder } from './books/larder/page.ts';
import { addFood, set, wantFood } from './books/larder/model.ts';
import { hours } from './books/hours/page.ts';
import { addChore, chores, dayOf, strike } from './books/hours/model.ts';
import { forrester } from './books/forrester/page.ts';
import { rosettaBook } from './books/rosetta/page.ts';
import { dispatch } from './books/dispatch/page.ts';
import { reel } from './books/reel/page.ts';
import { notes } from './books/notes/page.ts';
import type { Book } from './shell/book.ts';
import type { Collection } from './store/store.ts';

declare const RECIPES: Collection | null;
declare const FIELD: Record<string, Collection> | null;

const language = rosettaBook();
const books: Book[] = [
	larder(),
	hours(),
	forrester(),
	language,
	reel(),
	dispatch(),
	notes()
];

void start(books, (store) => {
	for (const [name, records] of Object.entries(FIELD ?? {})) void store.absorb(name, records);
	// a made-up day for the calendar leaf (the real one comes from Rosemary's copy)
	if (!store.get('calendar', 'week')) {
		const d = new Date(), at = (days: number, hm: string) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + days); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}T${hm}`; };
		store.put('calendar', 'week', { fetched: Date.now() - 2 * 3600000, events: [
			{ start: at(0, '00:00'), end: at(1, '00:00'), title: 'Bin day', allDay: true },
			{ start: at(0, '09:30'), end: at(0, '10:30'), title: 'Supervisor meeting', allDay: false },
			{ start: at(0, '13:00'), end: at(0, '14:00'), title: 'Lunch with Ana', allDay: false },
			{ start: at(0, '18:30'), end: at(0, '20:00'), title: 'Climbing', allDay: false },
			{ start: at(1, '11:00'), end: at(1, '12:00'), title: 'Dentist', allDay: false }
		] });
	}
	if (Object.keys(store.raw('pantry')).length) return;
	const today = new Date();
	[['Water the plants', 0], ['Descale the kettle', 1], ['Sort photo backup', 1], ['Book bike service', 2], ['Return books', 2]]
		.forEach(([what, hour], i) => addChore(store, what as string, hour as number, new Date(Date.now() - 1000 * (9 - i))));
	strike(store, chores(store, dayOf(today))[0][0], dayOf(today));
	for (const food of ['4 chickpeas', '3 rice', '5 eggs', '2 tins tomatoes', '3 onions', '2 flour', '1 cheese', '2 pasta']) addFood(store, food, today);
	set(store, 'eggs', { expires: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10) }, today);
	wantFood(store, '1 tofu');
	if (RECIPES) void store.absorb('recipes', RECIPES);
}, true).then((app) => Object.assign(window, { library: app, rosetta: language }));
