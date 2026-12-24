/** A small course for testing the learning engine without the real one. */
import type { Built, Course, Part } from '../../src/books/rosetta/eo/types.ts';

const K = { '<': 'pre', '>': 'suf', '.': 'end' } as const;
/** "mal< san >ul .o" */
export const built = (parts: string, en: string): Built => {
	const ps = parts.split(' ').map((p): Part => (p.endsWith('<') ? { m: p.slice(0, -1), k: 'pre' } : p[0] === '>' || p[0] === '.' ? { m: p.slice(1), k: K[p[0] as '>'] } : { m: p, k: 'root' }));
	return { w: ps.map((p) => p.m).join(''), parts: ps, en };
};
export const FIXTURE: Course = {
	roots: [['hund', 'dog'], ['kat', 'cat'], ['dom', 'house'], ['vid', 'see'], ['est', 'be'], ['bon', 'good'], ['grand', 'big'], ['san', 'healthy'], ['lern', 'learn'], ['labor', 'work'], ['koleg', 'colleague'], ['parol', 'speak, talk'], ['urb', 'city'], ['ŝat', 'like'], ['hom', 'person'], ['ferm', 'close'], ['tag', 'day']].map(([r, en]) => ({ r, en })),
	affixes: [
		{ m: '-o', k: 'end', means: 'thing' }, { m: '-a', k: 'end', means: 'describes' }, { m: '-j', k: 'end', means: 'plural' }, { m: '-n', k: 'end', means: 'object' }, { m: '-as', k: 'end', means: 'now' }, { m: '-is', k: 'end', means: 'past' }, { m: '-i', k: 'end', means: 'to do' },
		{ m: 'mal', k: 'pre', means: 'the opposite' }, { m: 'ej', k: 'suf', means: 'place' }, { m: 'ul', k: 'suf', means: 'person' }, { m: 'ant', k: 'suf', means: 'doing' }
	],
	units: [
		{
			id: 'u1', title: 'Things', aim: 'Name things and say what they are.', explain: ['Every noun ends in -o.', 'Every adjective ends in -a.'], roots: ['hund', 'kat', 'dom', 'est', 'bon', 'grand', 'la'], affixes: ['-o', '-a', '-as'],
			words: [built('hund .o', 'dog'), built('kat .o', 'cat'), built('dom .o', 'house'), built('est .as', 'is'), built('bon .a', 'good'), built('grand .a', 'big')],
			sentences: [{ eo: 'La hundo estas granda.', en: 'The dog is big.' }, { eo: 'La domo estas bona.', en: 'The house is good.' }], speak: [{ eo: 'La hundo estas granda.', en: 'The dog is big.' }]
		},
		{
			id: 'u2', title: 'Seeing', aim: 'Say what you see.', explain: ['-n marks what is acted on.'], roots: ['mi', 'vi', 'vid', 'ŝat'], affixes: ['-j', '-n', '-i'],
			words: [built('vid .i', 'to see'), built('ŝat .i', 'to like'), built('hund .o .j', 'dogs')],
			sentences: [{ eo: 'Mi vidas la hundojn.', en: 'I see the dogs.', altEn: ['I am seeing the dogs.'] }, { eo: 'Mi ŝatas grandajn domojn.', en: 'I like big houses.' }], speak: [{ eo: 'Mi vidas la hundojn.', en: 'I see the dogs.' }]
		},
		{
			id: 'u3', title: 'Building', aim: 'Build words from parts.', explain: ['mal- turns a word round.'], roots: ['san', 'lern', 'labor', 'koleg', 'kiam'], affixes: ['mal', 'ej', 'ul', '-is'],
			words: [built('mal< san .a', 'ill'), built('mal< san >ul .o', 'ill person'), built('mal< san >ul >ej .o', 'hospital'), built('lern >ej .o', 'school'), built('labor >ej .o', 'workplace'), built('koleg .o', 'colleague'), built('lern .i', 'to learn')],
			sentences: [{ eo: 'Kiam vi vidis la malsanulon?', en: 'When did you see the ill person?' }, { eo: 'La lernejo estas granda.', en: 'The school is big.' }], speak: []
		}
	]
};
