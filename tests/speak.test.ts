import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respell } from '../src/books/rosetta/speak.ts';

test('romaji becomes kana for a Japanese voice', () => {
	assert.equal(respell.kana('ohayou'), 'おはよう');
	assert.equal(respell.kana('gakkou'), 'がっこう');
	assert.equal(respell.kana("kon'ya"), 'こんや');
	assert.equal(respell.kana('Tōkyō'), 'とうきょう');
});

test('the respellings keep the sounds', () => {
	assert.equal(respell.welsh('cwm'), 'kum');
	assert.equal(respell.welsh('diolch yn fawr'), 'diolj in baur');
	assert.equal(respell.esperanto('ĉu vi parolas'), 'czu wi parolas');
	assert.equal(respell.latin('dominus'), 'dòminus');
	assert.equal(respell.latin('puella'), 'puella');
	assert.equal(respell.latin('cēna'), 'chena');
	assert.equal(respell.nahuatl('papalotl'), 'papálotl');
	assert.equal(respell.hangul('ㄱ'), '가');
});
