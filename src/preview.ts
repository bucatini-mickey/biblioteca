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
import type { Book } from './shell/book.ts';
import type { Collection } from './store/store.ts';

declare const RECIPES: Collection | null;
declare const FIELD: Record<string, Collection> | null;

const books: Book[] = [
	larder(),
	hours(),
	forrester(),
	rosettaBook()
];

void start(books, (store) => {
	for (const [name, records] of Object.entries(FIELD ?? {})) void store.absorb(name, records);
	if (Object.keys(store.raw('pantry')).length) return;
	const today = new Date();
	[['Water the plants', 0], ['Descale the kettle', 1], ['Sort photo backup', 1], ['Book bike service', 2], ['Return books', 2]]
		.forEach(([what, hour], i) => addChore(store, what as string, hour as number, new Date(Date.now() - 1000 * (9 - i))));
	strike(store, chores(store, dayOf(today))[0][0], dayOf(today));
	for (const food of ['4 chickpeas', '3 rice', '5 eggs', '2 tins tomatoes', '3 onions', '2 flour', '1 cheese', '2 pasta']) addFood(store, food, today);
	set(store, 'eggs', { expires: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10) }, today);
	wantFood(store, '1 tofu');
	if (RECIPES) void store.absorb('recipes', RECIPES);
}, true).then((app) => Object.assign(window, { library: app }));
