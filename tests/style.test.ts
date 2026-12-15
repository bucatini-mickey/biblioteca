import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STYLE } from '../src/books/style.ts';
import { larder } from '../src/books/larder/page.ts';
import { forrester } from '../src/books/forrester/page.ts';
import { hours } from '../src/books/hours/page.ts';
import { rosettaBook } from '../src/books/rosetta/page.ts';
import { reel } from '../src/books/reel/page.ts';
import { dispatch } from '../src/books/dispatch/page.ts';
import { notes } from '../src/books/notes/page.ts';

// one definition of each book's look (tools/design/looks.json, made into src/books/style.ts): the page, its ink,
// the secondary ink and the accent each book draws in must be the look's own
test('every book draws in its final look', () => {
	const books = [larder(), forrester(), hours(), rosettaBook(), reel(), dispatch(), notes()];
	assert.deepEqual(books.map((b) => b.id).sort(), Object.keys(STYLE).sort());
	for (const b of books) {
		const d = b.dialect(), st = STYLE[b.id], at = (i: number) => d.palette[i].toLowerCase();
		assert.equal(at(d.ground), st.bg, `${b.id} page`);
		assert.equal(at(d.ink), st.ink, `${b.id} ink`);
		assert.equal(at(d.dim), st.dim, `${b.id} dim`);
		assert.equal(at(d.accent), st.accent, `${b.id} accent`);
		assert.equal(b.title.replace(/^The /, ''), st.name.replace(/^The /, ''), `${b.id} title`);
	}
});
