/**
 * The owner's preview: the app as it stands, with made-up food to try it on, and the approved page drawings
 * for the books not built yet. Never published. `RECIPES` is filled by the build from data/, if there.
 */
import { start } from './shell/app.ts';
import { larder } from './books/larder/page.ts';
import { addFood, set, wantFood } from './books/larder/model.ts';
import { hours, dialectNow, turnTo } from './books/hours/page.ts';
import { forrester, FOREST } from './books/forrester/page.ts';
import { rosetta, course, COURSES, STONE } from './books/rosetta/page.ts';
import type { Book } from './shell/book.ts';
import type { Collection } from './store/store.ts';

declare const RECIPES: Collection | null;

const drawing = (id: string, title: string, dialect: Book['dialect'], draw: Book['draw']): Book => ({ id, title, dialect, draw });
let lesson = '';

const books: Book[] = [
	larder(),
	drawing('hours', 'Book of Hours', dialectNow, (g, h) => hours(g, h.go, h.redraw)),
	drawing('forrester', 'The Forrester', () => FOREST, (g, h) => forrester(g, FOREST, h.go, h.redraw)),
	drawing('rosetta', 'Rosetta', () => STONE, (g, h) => {
		const c = COURSES.find((x) => x.id === lesson);
		const open = (p: string) => { if (p === 'shelf') { lesson = ''; h.go('shelf'); } else lesson = p; };
		if (c) course(g, STONE, c, open);
		else rosetta(g, STONE, open);
	})
];
if (location.hash === '#sit') { turnTo('sit'); location.hash = '#hours'; }

void start(books, (store) => {
	if (Object.keys(store.raw('pantry')).length) return;
	const today = new Date();
	for (const food of ['4 chickpeas', '3 rice', '5 eggs', '2 tins tomatoes', '3 onions', '2 flour', '1 cheese', '2 pasta']) addFood(store, food, today);
	set(store, 'eggs', { expires: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10) }, today);
	wantFood(store, '1 tofu');
	if (RECIPES) void store.absorb('recipes', RECIPES);
}, true).then((app) => Object.assign(window, { library: app }));
