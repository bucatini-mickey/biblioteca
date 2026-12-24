import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respell } from '../src/books/rosetta/speak.ts';
import { outline, voiced } from '../src/books/rosetta/mic.ts';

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
	// i keeps its syllable before a vowel, and does not soften s, z or c
	assert.equal(respell.esperanto('mia familio'), 'mija familijo');
	assert.equal(respell.esperanto('neniu scias'), 'neniju scyjas');
	assert.equal(respell.esperanto('ĉi tiu vizito'), 'czi tiju wizyto');
	assert.equal(respell.slavic('ĝojo, ĉiuj ŝatas ĵaŭdon'), 'džojo, čijuj šatas žaudon');
	assert.equal(respell.latin('dominus'), 'dòminus');
	assert.equal(respell.latin('puella'), 'puella');
	assert.equal(respell.latin('cēna'), 'chena');
	assert.equal(respell.nahuatl('papalotl'), 'papálotl');
	assert.equal(respell.hangul('ㄱ'), '가');
});

test('a take: the silence is trimmed off its ends, and its outline follows the voice', () => {
	const rate = 8000, x = new Float32Array(rate * 2);
	for (let i = 0; i < x.length; i++) x[i] = i > rate * 0.5 && i < rate * 1.5 ? 0.3 * Math.sin(i / 3) : 0.001 * Math.sin(i / 5);
	const [a, b] = voiced(x, rate)!;
	assert.ok(a > rate * 0.35 && a <= rate * 0.5 && b >= rate * 1.5 && b < rate * 1.7, `${a} to ${b}`);
	assert.equal(voiced(new Float32Array(rate), rate), null);
	const o = outline(x, 8);
	assert.ok(o[0] < 0.05 && o[3] > 0.9 && o[7] < 0.05);
});
