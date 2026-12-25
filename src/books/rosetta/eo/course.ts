/**
 * course.ts - the Esperanto course: 24 short units in the order the language is built. First the endings, then
 * the pronouns, the object, tenses and the table of question words, then the affixes, numbers, the rest of the
 * prepositions, participles and compounds. Each unit only uses what it or an earlier one has introduced, and
 * tests/eo-course.test.ts holds it to that.
 *
 * Grammar checked against PMEG (Bertilo Wennergren) and the Fundamento; the roots are mostly those of the first
 * five groups of the Akademio's Baza Radikaro Oficiala, its list of basic roots by how often they are met.
 *
 * How a word is written here: its parts with spaces between, "mal- san -ul -ej .o". A dash after is a prefix, a
 * dash before a suffix, a dot before an ending, and nothing at all a root. The nine finishes of the table words
 * (kio, kiu, kie ...) are written as suffixes, since -u and -e do not mean there what they mean on other words.
 */
import type { Affix, Built, Course, Part, Root, Sentence, Unit } from './types.ts';

type NewAffix = [m: string, k: Affix['k'], means: string, note?: string];
type NewRoot = [r: string, en: string, note?: string];
interface Draft extends Omit<Unit, 'roots' | 'affixes' | 'words'> { roots: NewRoot[]; affixes: NewAffix[]; words: [parts: string, en: string][] }

const part = (t: string): Part =>
	t.startsWith('.') ? { m: t.slice(1), k: 'end' } : t.startsWith('-') ? { m: t.slice(1), k: 'suf' } : t.endsWith('-') ? { m: t.slice(0, -1), k: 'pre' } : { m: t, k: 'root' };
const built = ([spec, en]: [string, string]): Built => {
	const parts = spec.split(' ').map(part);
	return { w: parts.map((p) => p.m).join(''), parts, en };
};
const s = (eo: string, en: string, alt: string[] = [], altEn: string[] = []): Sentence => ({ eo, en, ...(alt.length ? { alt } : {}), ...(altEn.length ? { altEn } : {}) });

const DRAFTS: Draft[] = [
	// ------------------------------------------------------------------------------------------------ 1
	{
		id: 'things', title: 'A thing and what it does',
		aim: 'Name things and say what they are doing.',
		explain: [
			'An Esperanto word is a root with an ending. The root carries the idea and the ending says what job the word does. Learn them as two separate things: hund- is dog, whatever happens to it afterwards.',
			'-o makes the name of a thing: hundo, a dog. There is no word for "a". The word for "the" is la, and it never changes: la hundo, the dog.',
			'-as makes a verb that is happening now: dormas, sleeps or is sleeping. It is the same for everyone and every verb, including esti: estas is am, is and are.',
			'To say no to something, put ne straight before it: ne dormas, is not sleeping. To point something out, use jen: jen kato, here is a cat.',
			'Every letter is always said, and always the same way. c is ts, j is the y of yes, and the letters with hats are ĉ (church), ĝ (gem), ĥ (loch), ĵ (measure), ŝ (ship) and ŭ (the w of cow). The last syllable but one is stressed: in-FA-no, ES-tas.'
		],
		roots: [
			['la', 'the', 'never changes'], ['kaj', 'and'], ['ne', 'no, not'], ['jen', 'here is, look'], ['est', 'be'],
			['hund', 'dog'], ['kat', 'cat'], ['bird', 'bird'], ['hom', 'person, human'], ['infan', 'child'], ['best', 'animal'],
			['dorm', 'sleep'], ['kur', 'run'], ['kant', 'sing'], ['lud', 'play', 'a game or an instrument'], ['flug', 'fly']
		],
		affixes: [['o', 'end', 'noun: names a thing'], ['as', 'end', 'verb: happening now']],
		words: [
			['la', 'the'], ['hund .o', 'dog'], ['dorm .as', 'sleeps'], ['kat .o', 'cat'], ['ne', 'no, not'], ['est .as', 'am, is, are'], ['best .o', 'animal'], ['bird .o', 'bird'], ['kaj', 'and'], ['kant .as', 'sings'],
			['jen', 'here is'], ['hom .o', 'person'], ['infan .o', 'child'], ['kur .as', 'runs'], ['lud .as', 'plays'], ['flug .as', 'flies'],
			['kant .o', 'song'], ['lud .o', 'game'], ['flug .o', 'flight']
		],
		sentences: [
			s('Jen kato.', 'Here is a cat.', [], ["Here's a cat."]),
			s('La hundo dormas.', 'The dog is sleeping.', ['Dormas la hundo.'], ['The dog sleeps.']),
			s('La birdo kantas.', 'The bird is singing.', ['Kantas la birdo.'], ['The bird sings.']),
			s('La infano ludas.', 'The child is playing.', ['Ludas la infano.'], ['The child plays.']),
			s('Hundo estas besto.', 'A dog is an animal.'),
			s('Birdo flugas.', 'A bird flies.', ['Flugas birdo.'], ['A bird is flying.']),
			s('Jen la infano.', 'Here is the child.', [], ["Here's the child."]),
			s('La kato ne dormas.', 'The cat is not sleeping.', ['Ne dormas la kato.'], ['The cat does not sleep.']),
			s('Birdo ne estas hundo.', 'A bird is not a dog.'),
			s('Infano estas homo.', 'A child is a person.', [], ['A child is a human.', 'A child is a human being.']),
			s('La kato kuras kaj ludas.', 'The cat runs and plays.', ['La kato ludas kaj kuras.'], ['The cat is running and playing.']),
			s('La hundo kaj la kato ludas.', 'The dog and the cat are playing.', ['La kato kaj la hundo ludas.', 'Ludas la hundo kaj la kato.'], ['The dog and the cat play.', 'The dog and cat are playing.']),
			s('Ne, la hundo ne kantas.', 'No, the dog is not singing.', [], ['No, the dog does not sing.']),
			s('La birdo flugas kaj la kato kuras.', 'The bird is flying and the cat is running.', ['La kato kuras kaj la birdo flugas.'], ['The bird flies and the cat runs.']),
			s('Kato estas besto, kaj homo estas besto.', 'A cat is an animal, and a person is an animal.', [], ['A cat is an animal, and a human is an animal.']),
			s('La infano ne ludas kaj ne kantas.', 'The child is not playing and not singing.', ['La infano ne kantas kaj ne ludas.'], ['The child does not play and does not sing.', 'The child is not playing and is not singing.'])
		],
		speak: [
			s('Jen la hundo.', 'Here is the dog.'),
			s('La kato dormas.', 'The cat is sleeping.'),
			s('La birdo kantas kaj la infano ludas.', 'The bird is singing and the child is playing.'),
			s('La hundo ne flugas.', 'The dog does not fly.'),
			s('Homo estas besto.', 'A person is an animal.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 2
	{
		id: 'kinds', title: 'What kind, and how many',
		aim: 'Describe things, and speak of more than one.',
		explain: [
			'-a makes a describing word: granda, big. It can stand before the thing or after it: granda domo and domo granda are both a big house, though before is usual.',
			'-j means more than one. It goes on the end, after -o: hundoj, dogs. Say -oj like the oy of boy.',
			'The describing word agrees: if the thing is plural, so is what describes it. Granda domo, grandaj domoj. That holds across estas too: la domoj estas grandaj. Say -aj like the word eye.',
			'The ending is what makes the word. Swap it and the same root does another job: verda is green, verdo is the colour green, la arbo verdas is the tree shows green.'
		],
		roots: [
			['bon', 'good'], ['bel', 'beautiful'], ['grand', 'big, great'], ['nov', 'new'], ['jun', 'young'],
			['ruĝ', 'red'], ['blu', 'blue'], ['verd', 'green'], ['blank', 'white'], ['nigr', 'black'],
			['dom', 'house'], ['arb', 'tree'], ['flor', 'flower'], ['tre', 'very'], ['sed', 'but'], ['aŭ', 'or']
		],
		affixes: [['a', 'end', 'adjective: describes a thing'], ['j', 'end', 'plural: more than one']],
		words: [
			['grand .a', 'big'], ['dom .o', 'house'], ['hund .o .j', 'dogs'], ['grand .a .j', 'big (of several)'], ['bel .a', 'beautiful'], ['flor .o', 'flower'], ['verd .a', 'green'], ['arb .o', 'tree'],
			['bon .a', 'good'], ['nov .a', 'new'], ['jun .a', 'young'],
			['ruĝ .a', 'red'], ['blu .a', 'blue'], ['blank .a', 'white'], ['nigr .a', 'black'],
			['tre', 'very'], ['sed', 'but'], ['aŭ', 'or'],
			['verd .o', 'green (the colour)'], ['infan .a', "childish, a child's"]
		],
		sentences: [
			s('La domo estas granda.', 'The house is big.', ['Granda estas la domo.'], ['The house is large.']),
			s('Jen bela floro.', 'Here is a beautiful flower.', ['Jen floro bela.'], ["Here's a beautiful flower."]),
			s('Hundoj estas bestoj.', 'Dogs are animals.'),
			s('La arboj estas verdaj.', 'The trees are green.', ['Verdaj estas la arboj.']),
			s('La granda domo estas nova.', 'The big house is new.', ['La domo granda estas nova.'], ['The large house is new.']),
			s('La junaj birdoj kantas.', 'The young birds are singing.', ['Kantas la junaj birdoj.', 'La birdoj junaj kantas.'], ['The young birds sing.']),
			s('La floroj estas ruĝaj kaj blankaj.', 'The flowers are red and white.', ['La floroj estas blankaj kaj ruĝaj.']),
			s('La kato estas nigra, sed la hundo estas blanka.', 'The cat is black, but the dog is white.', ['La hundo estas blanka, sed la kato estas nigra.']),
			s('La infanoj estas tre junaj.', 'The children are very young.', ['Tre junaj estas la infanoj.']),
			s('Bonaj hundoj ne kuras.', 'Good dogs do not run.', ['Hundoj bonaj ne kuras.']),
			s('Jen blankaj floroj kaj granda arbo.', 'Here are white flowers and a big tree.', ['Jen granda arbo kaj blankaj floroj.']),
			s('Ruĝa aŭ blua?', 'Red or blue?', ['Blua aŭ ruĝa?']),
			s('Nigra kato kaj blanka kato ludas.', 'A black cat and a white cat are playing.', ['Blanka kato kaj nigra kato ludas.', 'Ludas nigra kato kaj blanka kato.'], ['A black cat and a white cat play.']),
			s('La domoj ne estas tre novaj.', 'The houses are not very new.'),
			s('La birdo estas bela, sed ne granda.', 'The bird is beautiful but not big.', ['La birdo ne estas granda, sed bela.']),
			s('La nova domo estas granda kaj tre bela.', 'The new house is big and very beautiful.', ['La domo nova estas granda kaj tre bela.']),
			s('Belaj birdoj flugas.', 'Beautiful birds are flying.', ['Flugas belaj birdoj.', 'Birdoj belaj flugas.'], ['Beautiful birds fly.'])
		],
		speak: [
			s('La arbo estas granda kaj verda.', 'The tree is big and green.'),
			s('Jen bona hundo.', 'Here is a good dog.'),
			s('La floroj estas tre belaj.', 'The flowers are very beautiful.'),
			s('La junaj katoj ludas.', 'The young cats are playing.'),
			s('La domo estas blanka, sed la arboj estas verdaj.', 'The house is white, but the trees are green.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 3
	{
		id: 'opposites', title: 'How it is done, and the opposite',
		aim: 'Say how something is done, and double your describing words with one prefix.',
		explain: [
			'-e says how, when or where: rapida is quick, rapide is quickly. It never takes -j, because it describes the doing and not a thing.',
			'Use -e, not -a, when there is no thing to describe. The weather is the usual case: estas varme, it is warm. Nothing in that sentence is called warm, so there is nothing for -a to agree with.',
			'mal- turns a root into its exact opposite: granda is big, malgranda small; juna is young, maljuna old. It is not rude and not negative, only the other end of the scale. So bona is good and malbona bad, varma is warm and malvarma cold.',
			'Two kinds of old: maljuna is for what was once young (a person, a dog), malnova for what was once new (a house, a book).',
			'ankaŭ, also, goes just before what it adds: ankaŭ la hundo dormas means the dog sleeps as well as someone else.'
		],
		roots: [
			['rapid', 'fast, quick'], ['laŭt', 'loud'], ['fort', 'strong'], ['varm', 'warm'], ['long', 'long'], ['alt', 'tall, high'],
			['feliĉ', 'happy'], ['san', 'healthy'], ['facil', 'easy'], ['parol', 'speak'], ['labor', 'work', 'to do work; a machine that works uses another root'], ['ven', 'come'],
			['hodiaŭ', 'today'], ['nun', 'now'], ['ankaŭ', 'also, too']
		],
		affixes: [['e', 'end', 'adverb: how, when or where'], ['mal', 'pre', 'the exact opposite']],
		words: [
			['rapid .a', 'fast'], ['rapid .e', 'quickly'], ['mal- rapid .e', 'slowly'], ['laŭt .e', 'loudly'], ['mal- laŭt .e', 'quietly'], ['bon .e', 'well'], ['bel .e', 'beautifully'],
			['varm .a', 'warm'], ['varm .e', 'warmly; warm (of the weather)'], ['mal- varm .a', 'cold'], ['mal- grand .a', 'small'], ['mal- bon .a', 'bad'], ['mal- jun .a', 'old (of the living)'], ['mal- nov .a', 'old (of things)'],
			['fort .a', 'strong'], ['mal- fort .a', 'weak'], ['long .a', 'long'], ['mal- long .a', 'short'], ['alt .a', 'tall, high'], ['mal- alt .a', 'low, short'],
			['feliĉ .a', 'happy'], ['mal- feliĉ .a', 'unhappy'], ['san .a', 'healthy'], ['mal- san .a', 'ill'], ['facil .a', 'easy'], ['mal- facil .a', 'difficult'],
			['parol .as', 'speaks'], ['parol .o', 'speech'], ['labor .as', 'works'], ['labor .o', 'work'], ['ven .as', 'comes'], ['hodiaŭ', 'today'], ['nun', 'now'], ['ankaŭ', 'also']
		],
		sentences: [
			s('La hundo kuras rapide.', 'The dog runs quickly.', ['La hundo rapide kuras.', 'Rapide kuras la hundo.'], ['The dog is running quickly.', 'The dog runs fast.', 'The dog is running fast.']),
			s('Hodiaŭ estas malvarme.', 'It is cold today.', ['Estas malvarme hodiaŭ.', 'Malvarme estas hodiaŭ.'], ['Today it is cold.']),
			s('La malgranda birdo kantas bele.', 'The small bird sings beautifully.', ['La malgranda birdo bele kantas.', 'Bele kantas la malgranda birdo.'], ['The little bird sings beautifully.', 'The small bird is singing beautifully.', 'The little bird is singing beautifully.']),
			s('La malnova domo estas malalta.', 'The old house is low.', ['La domo malnova estas malalta.']),
			s('La maljuna kato kuras malrapide.', 'The old cat runs slowly.', ['La maljuna kato malrapide kuras.', 'Malrapide kuras la maljuna kato.'], ['The old cat is running slowly.']),
			s('Ankaŭ la hundo dormas.', 'The dog is sleeping too.', [], ['The dog is also sleeping.', 'The dog sleeps too.', 'The dog also sleeps.']),
			s('Nun la infanoj dormas.', 'Now the children are sleeping.', ['La infanoj nun dormas.', 'La infanoj dormas nun.'], ['The children are sleeping now.', 'The children are now sleeping.']),
			s('La laboro estas malfacila, sed bona.', 'The work is difficult but good.', [], ['The work is hard but good.']),
			s('La malsana infano ne venas hodiaŭ.', 'The ill child is not coming today.', ['Hodiaŭ la malsana infano ne venas.', 'La malsana infano hodiaŭ ne venas.'], ['The sick child is not coming today.', 'Today the ill child is not coming.']),
			s('La infanoj parolas laŭte.', 'The children speak loudly.', ['La infanoj laŭte parolas.', 'Laŭte parolas la infanoj.'], ['The children are speaking loudly.', 'The children are talking loudly.']),
			s('La malgranda hundo estas tre forta.', 'The small dog is very strong.', [], ['The little dog is very strong.']),
			s('La kato venas malrapide kaj mallaŭte.', 'The cat comes slowly and quietly.', ['La kato venas mallaŭte kaj malrapide.', 'Malrapide kaj mallaŭte venas la kato.'], ['The cat is coming slowly and quietly.']),
			s('La feliĉaj infanoj kantas laŭte.', 'The happy children are singing loudly.', ['La feliĉaj infanoj laŭte kantas.', 'Laŭte kantas la feliĉaj infanoj.'], ['The happy children sing loudly.']),
			s('La kanto estas mallonga kaj facila.', 'The song is short and easy.', ['La kanto estas facila kaj mallonga.']),
			s('Nun estas varme, sed la hundo ne ludas.', 'It is warm now, but the dog is not playing.', ['Estas varme nun, sed la hundo ne ludas.'], ['Now it is warm, but the dog is not playing.']),
			s('La malfeliĉa homo ne parolas.', 'The unhappy person does not speak.', ['Ne parolas la malfeliĉa homo.'], ['The unhappy person is not speaking.', 'The unhappy person is not talking.']),
			s('Rapida laboro ne estas bona laboro.', 'Quick work is not good work.', [], ['Fast work is not good work.']),
			s('La altaj arboj ne estas maljunaj.', 'The tall trees are not old.', ['Ne estas maljunaj la altaj arboj.'])
		],
		speak: [
			s('Hodiaŭ estas varme.', 'It is warm today.'),
			s('La birdo flugas alte.', 'The bird flies high.'),
			s('La infano parolas malrapide, sed bone.', 'The child speaks slowly but well.'),
			s('La malnova domo estas malgranda.', 'The old house is small.'),
			s('Ankaŭ la kato estas maljuna.', 'The cat is old too.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 4
	{
		id: 'people', title: 'I, you, and whose it is',
		aim: 'Talk about yourself and others, ask a yes or no question, and say whose something is.',
		explain: [
			'The persons are mi (I), vi (you, one or many), li (he), ŝi (she), ĝi (it), ni (we) and ili (they). The verb does not care which: mi estas, vi estas, ili estas.',
			'Add -a to say whose: mia (my), via, lia, ŝia, ĝia, nia, ilia. These are ordinary -a words, so they agree: mia amiko, miaj amikoj.',
			'ĉu at the front turns any statement into a yes or no question. Nothing else moves: vi dormas, you are sleeping; ĉu vi dormas?, are you sleeping? Answer jes or ne.',
			'ĝi is for things, for animals, and for a child when nobody has said boy or girl. Roots such as amik- are for anyone: ŝi estas mia amiko is fine.'
		],
		roots: [
			['mi', 'I, me'], ['vi', 'you'], ['li', 'he, him'], ['ŝi', 'she, her'], ['ĝi', 'it'], ['ni', 'we, us'], ['ili', 'they, them'],
			['ĉu', 'asks a yes or no question', 'inside a sentence: whether'], ['jes', 'yes'],
			['amik', 'friend'], ['patr', 'father'], ['frat', 'brother'], ['fil', 'son'], ['nom', 'name'], ['lac', 'tired'], ['rid', 'laugh']
		],
		affixes: [],
		words: [
			['mi', 'I'], ['vi', 'you'], ['li', 'he'], ['ŝi', 'she'], ['ĝi', 'it'], ['ni', 'we'], ['ili', 'they'],
			['mi .a', 'my, mine'], ['vi .a', 'your, yours'], ['li .a', 'his'], ['ŝi .a', 'her, hers'], ['ĝi .a', 'its'], ['ni .a', 'our, ours'], ['ili .a', 'their, theirs'], ['mi .a .j', 'my (of several things)'],
			['ĉu', 'asks a yes or no question'], ['jes', 'yes'], ['amik .o', 'friend'], ['mal- amik .o', 'enemy'], ['amik .a', 'friendly'], ['patr .o', 'father'], ['frat .o', 'brother'], ['fil .o', 'son'], ['nom .o', 'name'], ['lac .a', 'tired'], ['rid .as', 'laughs']
		],
		sentences: [
			s('Mi estas laca.', 'I am tired.', ['Laca mi estas.', 'Mi laca estas.']),
			s('Ĉu vi dormas?', 'Are you sleeping?', ['Ĉu dormas vi?'], ['Are you asleep?', 'Do you sleep?']),
			s('Jes, mi estas tre laca.', 'Yes, I am very tired.'),
			s('Ŝi estas mia amiko.', 'She is my friend.', ['Mia amiko ŝi estas.']),
			s('Nia hundo estas granda.', 'Our dog is big.', ['Granda estas nia hundo.'], ['Our dog is large.']),
			s('Lia patro estas alta.', 'His father is tall.', ['Alta estas lia patro.']),
			s('Ĉu via frato venas hodiaŭ?', 'Is your brother coming today?', ['Ĉu hodiaŭ venas via frato?', 'Ĉu via frato hodiaŭ venas?'], ['Does your brother come today?']),
			s('Miaj amikoj ridas laŭte.', 'My friends are laughing loudly.', ['Miaj amikoj laŭte ridas.', 'Laŭte ridas miaj amikoj.'], ['My friends laugh loudly.']),
			s('Vi parolas tre rapide.', 'You speak very quickly.', ['Vi tre rapide parolas.', 'Tre rapide vi parolas.'], ['You speak very fast.', 'You are speaking very quickly.', 'You are speaking very fast.', 'You talk very fast.', 'You talk very quickly.']),
			s('Ĝia nomo estas tre longa.', 'Its name is very long.'),
			s('Ĉu ŝia domo estas nova aŭ malnova?', 'Is her house new or old?', ['Ĉu ŝia domo estas malnova aŭ nova?']),
			s('Ni ne estas malamikoj.', 'We are not enemies.'),
			s('Ili estas lacaj, sed ili ridas.', 'They are tired, but they are laughing.', ['Ili ridas, sed ili estas lacaj.']),
			s('Mia patro kaj mia frato laboras nun.', 'My father and my brother are working now.', ['Mia frato kaj mia patro laboras nun.', 'Nun mia patro kaj mia frato laboras.', 'Mia patro kaj mia frato nun laboras.'], ['My father and brother are working now.', 'My father and my brother are now working.']),
			s('Ilia domo estas malgranda, sed tre bela.', 'Their house is small but very beautiful.', ['Ilia domo estas tre bela, sed malgranda.']),
			s('Mia filo estas juna, sed li parolas bone.', 'My son is young, but he speaks well.', ['Mia filo estas juna, sed li bone parolas.']),
			s('Ĉu ĝi estas via kato? Ne, ĝi estas lia.', 'Is it your cat? No, it is his.', [], ['Is that your cat? No, it is his.']),
			s('Viaj amikoj estas ankaŭ miaj amikoj.', 'Your friends are also my friends.', ['Viaj amikoj ankaŭ estas miaj amikoj.'], ['Your friends are my friends too.'])
		],
		speak: [
			s('Ĉu vi estas laca?', 'Are you tired?'),
			s('Ne, mi estas feliĉa.', 'No, I am happy.'),
			s('Ŝia frato estas mia amiko.', 'Her brother is my friend.'),
			s('Ĉu ili laboras hodiaŭ?', 'Are they working today?'),
			s('Ni ridas kaj kantas.', 'We are laughing and singing.'),
			s('Ĝia nomo estas mallonga.', 'Its name is short.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 5
	{
		id: 'object', title: 'The ending -n: who does what to whom',
		aim: 'Mark the thing acted on, and then put the words in any order you like.',
		explain: [
			'-n goes on whatever the verb acts on: mi vidas hundon, I see a dog. It comes last of all, after -o or -oj: hundon, hundojn. The one who acts has no -n.',
			'English shows who does what by the order of the words. Esperanto shows it by -n, so the order is free. La kato vidas la birdon and la birdon vidas la kato both say that the cat sees the bird. Move words to stress them, not to change the sense.',
			'What describes the object takes -n as well: mi legas bonan libron, mi legas bonajn librojn. The word la never changes.',
			'Persons take it too: min, vin, lin, ŝin, ĝin, nin, ilin. This is where English also has special words (me, him, her), but here it is one letter for all.',
			'No -n after esti. Mi estas homo: a person is not something I act on, it is what I am.'
		],
		roots: [
			['vid', 'see'], ['aŭd', 'hear'], ['am', 'love'], ['hav', 'have'], ['manĝ', 'eat'], ['trink', 'drink'], ['leg', 'read'], ['lern', 'learn', 'for studying a subject deeply, stud- is used'],
			['libr', 'book'], ['pan', 'bread'], ['pom', 'apple'], ['akv', 'water'], ['lakt', 'milk'], ['kaf', 'coffee'], ['te', 'tea'], ['esperant', 'Esperanto', 'once a pen name: a later unit takes it apart']
		],
		affixes: [['n', 'end', 'the object: what is acted on', 'also shows movement to a place, and how long or when']],
		words: [
			['vid .as', 'sees'], ['libr .o', 'book'], ['libr .o .n', 'book (as object)'], ['leg .as', 'reads'], ['hav .as', 'has'], ['mi .n', 'me'], ['vi .n', 'you (as object)'], ['libr .o .j .n', 'books (as object)'], ['am .as', 'loves'],
			['aŭd .as', 'hears'], ['am .o', 'love'], ['manĝ .as', 'eats'], ['manĝ .o', 'meal'], ['trink .as', 'drinks'], ['lern .as', 'learns'],
			['bon .a .j .n', 'good (of several objects)'], ['pan .o', 'bread'], ['pom .o', 'apple'], ['akv .o', 'water'], ['lakt .o', 'milk'], ['kaf .o', 'coffee'], ['te .o', 'tea'],
			['esperant .o', 'Esperanto'], ['li .n', 'him'], ['ŝi .n', 'her'], ['ĝi .n', 'it (as object)'], ['ni .n', 'us'], ['ili .n', 'them'], ['mal- am .as', 'hates']
		],
		sentences: [
			s('Mi vidas la hundon.', 'I see the dog.', ['La hundon mi vidas.', 'Mi la hundon vidas.'], ['I can see the dog.']),
			s('La kato vidas la birdon.', 'The cat sees the bird.', ['La birdon vidas la kato.', 'La birdon la kato vidas.', 'La kato la birdon vidas.', 'Vidas la kato la birdon.']),
			s('La katon vidas la birdo.', 'The bird sees the cat.', ['La birdo vidas la katon.', 'La katon la birdo vidas.', 'La birdo la katon vidas.']),
			s('Mi lernas Esperanton.', 'I am learning Esperanto.', ['Esperanton mi lernas.'], ['I learn Esperanto.']),
			s('Ĉu vi havas katon?', 'Do you have a cat?', ['Ĉu katon vi havas?'], ['Have you got a cat?', 'Have you a cat?']),
			s('Ŝi legas bonan libron.', 'She is reading a good book.', ['Ŝi legas libron bonan.', 'Bonan libron ŝi legas.'], ['She reads a good book.']),
			s('Ni trinkas kafon.', 'We are drinking coffee.', ['Kafon ni trinkas.', 'Ni kafon trinkas.'], ['We drink coffee.']),
			s('La infanoj manĝas ruĝajn pomojn.', 'The children are eating red apples.', ['Ruĝajn pomojn manĝas la infanoj.', 'La infanoj manĝas pomojn ruĝajn.'], ['The children eat red apples.']),
			s('Mi amas vin.', 'I love you.', ['Mi vin amas.', 'Vin mi amas.', 'Vin amas mi.']),
			s('Ili ne aŭdas nin.', 'They do not hear us.', ['Nin ili ne aŭdas.'], ['They cannot hear us.']),
			s('La kato trinkas lakton, sed la hundo trinkas akvon.', 'The cat drinks milk, but the dog drinks water.', ['Lakton trinkas la kato, sed akvon trinkas la hundo.', 'La hundo trinkas akvon, sed la kato trinkas lakton.'], ['The cat is drinking milk, but the dog is drinking water.']),
			s('Ĉu vi aŭdas la birdojn?', 'Do you hear the birds?', ['Ĉu la birdojn vi aŭdas?'], ['Can you hear the birds?']),
			s('Mia patro havas malnovajn librojn.', 'My father has old books.', ['Malnovajn librojn havas mia patro.', 'Mia patro havas librojn malnovajn.']),
			s('Libroj estas miaj amikoj.', 'Books are my friends.', ['Miaj amikoj estas libroj.']),
			s('La libro estas malfacila, sed mi legas ĝin.', 'The book is difficult, but I am reading it.', ['La libro estas malfacila, sed mi ĝin legas.'], ['The book is hard, but I am reading it.', 'The book is difficult, but I read it.']),
			s('Ŝi ne amas min, sed mi amas ŝin.', 'She does not love me, but I love her.', ['Ŝi min ne amas, sed mi ŝin amas.', 'Min ŝi ne amas, sed mi ŝin amas.', 'Mi amas ŝin, sed ŝi ne amas min.']),
			s('Ĉu vi trinkas varman lakton aŭ malvarman teon?', 'Do you drink warm milk or cold tea?', ['Ĉu vi trinkas malvarman teon aŭ varman lakton?'], ['Are you drinking warm milk or cold tea?']),
			s('Via hundo manĝas mian panon!', 'Your dog is eating my bread!', ['Mian panon manĝas via hundo!', 'Via hundo mian panon manĝas!'], ['Your dog eats my bread!']),
			s('La maljuna homo malamas laŭtajn infanojn.', 'The old person hates loud children.', ['Laŭtajn infanojn malamas la maljuna homo.'])
		],
		speak: [
			s('Mi trinkas teon.', 'I am drinking tea.'),
			s('Ĉu vi havas hundon?', 'Do you have a dog?'),
			s('Mi legas malfacilan libron.', 'I am reading a difficult book.'),
			s('La birdojn vidas la kato.', 'The cat sees the birds.'),
			s('Ni lernas Esperanton hodiaŭ.', 'We are learning Esperanto today.'),
			s('Mi vin aŭdas bone.', 'I hear you well.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 6
	{
		id: 'time', title: 'Yesterday, now, tomorrow',
		aim: 'Move any verb into the past or the future, and say when.',
		explain: [
			'Three endings, three times, told apart by the vowel: -as is now, -is is past, -os is to come. Mi manĝas, mi manĝis, mi manĝos. No verb is irregular, not even esti: estis, estos.',
			'One past ending does the work of several English ones. Mi legis can be I read, I was reading or I have read. When it matters, small words help: jam (already), ankoraŭ (still), ankoraŭ ne (not yet).',
			'Weather needs no "it": pluvas, it is raining; neĝis, it snowed.',
			'-e on a time word says when: matene, in the morning; nokte, at night. And -n on a time says how long: la tutan nokton, all night. It is the same -n, though nothing is acted on.',
			'Greetings take -n because a wish is left out: (I wish you) bonan tagon.'
		],
		roots: [
			['hieraŭ', 'yesterday'], ['morgaŭ', 'tomorrow'], ['jam', 'already'], ['ankoraŭ', 'still, yet'], ['baldaŭ', 'soon'],
			['tag', 'day'], ['nokt', 'night'], ['maten', 'morning'], ['vesper', 'evening'], ['fru', 'early'], ['tut', 'whole, all'],
			['sun', 'sun'], ['bril', 'shine'], ['pluv', 'rain'], ['neĝ', 'snow'], ['far', 'do, make']
		],
		affixes: [['is', 'end', 'verb: past'], ['os', 'end', 'verb: future']],
		words: [
			['hieraŭ', 'yesterday'], ['pluv .o', 'rain'], ['neĝ .is', 'it snowed'], ['manĝ .is', 'ate'], ['est .is', 'was, were'], ['morgaŭ', 'tomorrow'], ['manĝ .os', 'will eat'], ['jam', 'already'],
			['ankoraŭ', 'still, yet'], ['baldaŭ', 'soon'],
			['tag .o', 'day'], ['nokt .o', 'night'], ['nokt .e', 'at night'], ['maten .o', 'morning'], ['maten .e', 'in the morning'], ['vesper .o', 'evening'], ['vesper .e', 'in the evening'], ['fru .e', 'early'], ['mal- fru .e', 'late'],
			['tut .a', 'whole, all of'], ['tut .e', 'entirely'], ['sun .o', 'sun'], ['sun .a', 'sunny'], ['bril .as', 'shines'], ['pluv .as', 'it is raining'], ['neĝ .o', 'snow'],
			['far .is', 'did, made'], ['far .o', 'deed'], ['est .os', 'will be']
		],
		sentences: [
			s('Hieraŭ pluvis.', 'It rained yesterday.', ['Pluvis hieraŭ.'], ['Yesterday it rained.', 'It was raining yesterday.']),
			s('Morgaŭ mi laboros.', 'Tomorrow I will work.', ['Mi laboros morgaŭ.', 'Mi morgaŭ laboros.'], ['I will work tomorrow.', 'I will be working tomorrow.']),
			s('Bonan matenon!', 'Good morning!'),
			s('Ŝi jam manĝis.', 'She has already eaten.', ['Jam ŝi manĝis.', 'Ŝi manĝis jam.'], ['She already ate.']),
			s('La infanoj ankoraŭ dormas.', 'The children are still sleeping.', ['Ankoraŭ dormas la infanoj.', 'Ankoraŭ la infanoj dormas.'], ['The children are still asleep.']),
			s('Mi baldaŭ venos.', 'I will come soon.', ['Baldaŭ mi venos.', 'Mi venos baldaŭ.'], ['I will be coming soon.']),
			s('Mi vidis vian fraton hieraŭ.', 'I saw your brother yesterday.', ['Hieraŭ mi vidis vian fraton.', 'Vian fraton mi vidis hieraŭ.', 'Mi hieraŭ vidis vian fraton.'], ['Yesterday I saw your brother.']),
			s('Matene mi trinkas kafon.', 'In the morning I drink coffee.', ['Mi trinkas kafon matene.', 'Mi matene trinkas kafon.'], ['I drink coffee in the morning.', 'In the mornings I drink coffee.', 'I drink coffee in the mornings.']),
			s('Ĉu neĝos morgaŭ?', 'Will it snow tomorrow?', ['Ĉu morgaŭ neĝos?']),
			s('La tutan nokton pluvis.', 'It rained all night.', ['Pluvis la tutan nokton.'], ['It rained the whole night.', 'It was raining all night.']),
			s('Li ankoraŭ ne legis la libron.', 'He has not read the book yet.', ['Ankoraŭ li ne legis la libron.', 'La libron li ankoraŭ ne legis.'], ['He has not yet read the book.', 'He still has not read the book.']),
			s('Nun pluvas, sed baldaŭ la suno brilos.', 'It is raining now, but soon the sun will shine.', ['Pluvas nun, sed baldaŭ brilos la suno.', 'Nun pluvas, sed la suno baldaŭ brilos.', 'Nun pluvas, sed baldaŭ brilos la suno.'], ['Now it is raining, but soon the sun will shine.', 'It is raining now, but the sun will shine soon.']),
			s('Tage la kato dormas, nokte ĝi kuras.', 'By day the cat sleeps, by night it runs.', ['La kato dormas tage, kaj nokte ĝi kuras.'], ['In the day the cat sleeps, at night it runs.', 'The cat sleeps by day and runs by night.', 'During the day the cat sleeps, at night it runs.']),
			s('Vi faris bonan laboron.', 'You did good work.', ['Bonan laboron vi faris.'], ['You have done good work.', 'You did a good job.']),
			s('Ni legis la tutan vesperon.', 'We were reading all evening.', ['La tutan vesperon ni legis.'], ['We read the whole evening.', 'We read all evening.']),
			s('La vespero estis longa kaj malvarma.', 'The evening was long and cold.', ['La vespero estis malvarma kaj longa.']),
			s('Hieraŭ ŝi venis malfrue, sed morgaŭ ŝi venos frue.', 'Yesterday she came late, but tomorrow she will come early.', ['Ŝi venis malfrue hieraŭ, sed morgaŭ ŝi venos frue.', 'Hieraŭ ŝi malfrue venis, sed morgaŭ ŝi frue venos.'], ['She came late yesterday, but she will come early tomorrow.', 'She came late yesterday, but tomorrow she will come early.']),
			s('Mia frato manĝis la tutan panon!', 'My brother ate all the bread!', ['La tutan panon manĝis mia frato!'], ['My brother ate the whole loaf of bread!', 'My brother ate the whole bread!', 'My brother has eaten all the bread!', 'My brother ate the whole loaf!'])
		],
		speak: [
			s('Bonan tagon!', 'Good day!'),
			s('Bonan nokton, mia amiko.', 'Good night, my friend.'),
			s('Hieraŭ neĝis, sed hodiaŭ la suno brilas.', 'It snowed yesterday, but today the sun is shining.'),
			s('Mi ankoraŭ ne manĝis.', 'I have not eaten yet.'),
			s('Morgaŭ estos varme.', 'It will be warm tomorrow.'),
			s('Vespere ni ludos.', 'In the evening we will play.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 7
	{
		id: 'wishes', title: 'To do, do!, would do',
		aim: 'Say what you want, can and must do, give orders, and imagine.',
		explain: [
			'-i is the bare verb, the form you look up: dormi, to sleep. It follows verbs such as voli (want), povi (can), devi (must) and ŝati (like): mi volas dormi.',
			'-u is a wish or an order: venu!, come! It works for anyone, not only you: ni manĝu, let us eat; li venu, let him come. After "I want that" the second verb takes it too: mi volas, ke vi venu, I want you to come.',
			'-us is what would be, and both halves of the "if" take it: se mi havus katon, mi estus feliĉa.',
			'Two kinds of knowing: koni is to be acquainted with a person or a place, scii is to know a fact. Mi konas vin; mi scias, ke vi venos. English drops the "that" but Esperanto keeps ke, with a comma before it.',
			'After ke the verb keeps the time it had when it was said or thought: li diris, ke li venos, he said that he would come (his words were "I will come").',
			'oni is people in general: oni diras, people say. To ask nicely, bonvolu and a bare verb: bonvolu veni, please come. It is bon- and vol-, have the good will to.'
		],
		roots: [
			['vol', 'want'], ['pov', 'can, be able'], ['dev', 'must, have to'], ['ŝat', 'like'], ['kon', 'know (a person or place)'], ['sci', 'know (a fact)'], ['kompren', 'understand'], ['pens', 'think'], ['dir', 'say, tell'], ['help', 'help'], ['dank', 'thank'], ['pardon', 'forgive'],
			['oni', 'one, people'], ['ke', 'that', 'joins two sentences; never left out'], ['se', 'if'], ['ĉar', 'because']
		],
		affixes: [['i', 'end', 'verb: the bare form, to do'], ['u', 'end', 'verb: an order or a wish'], ['us', 'end', 'verb: would']],
		words: [
			['vol .i', 'to want'], ['ven .u', 'come!'], ['pov .i', 'to be able'], ['help .i', 'to help'], ['est .us', 'would be'], ['hav .us', 'would have'], ['se', 'if'],
			['dev .i', 'to have to'], ['ŝat .i', 'to like'], ['kon .i', 'to know (a person or place)'], ['sci .i', 'to know (a fact)'], ['kompren .i', 'to understand'], ['pens .i', 'to think'], ['pens .o', 'thought'], ['dir .i', 'to say'], ['help .o', 'help'],
			['dank .i', 'to thank'], ['dank .o .n', 'thank you'], ['pardon .i', 'to forgive'], ['pardon .u', 'sorry, excuse me'], ['bon vol .u', 'please'], ['est .u', 'be!'],
			['oni', 'one, people'], ['ke', 'that'], ['ĉar', 'because']
		],
		sentences: [
			s('Mi volas dormi.', 'I want to sleep.', ['Dormi mi volas.', 'Mi dormi volas.']),
			s('Venu!', 'Come!'),
			s('Ĉu vi povas helpi min?', 'Can you help me?', ['Ĉu vi povas min helpi?'], ['Are you able to help me?', 'Could you help me?']),
			s('Mi ne komprenas.', 'I do not understand.'),
			s('Ŝi ŝatas legi.', 'She likes to read.', ['Ŝi legi ŝatas.'], ['She likes reading.']),
			s('Ni manĝu!', 'Let us eat!', [], ["Let's eat!"]),
			s('Vi devas labori hodiaŭ.', 'You must work today.', ['Hodiaŭ vi devas labori.', 'Vi hodiaŭ devas labori.'], ['You have to work today.', 'Today you must work.', 'Today you have to work.']),
			s('Mi scias, ke vi estas laca.', 'I know that you are tired.', [], ['I know you are tired.']),
			s('Mi ne konas vian fraton.', 'I do not know your brother.', ['Vian fraton mi ne konas.']),
			s('Se mi havus katon, mi estus feliĉa.', 'If I had a cat, I would be happy.', ['Mi estus feliĉa, se mi havus katon.'], ['I would be happy if I had a cat.']),
			s('Bonvolu paroli malrapide.', 'Please speak slowly.', ['Bonvolu malrapide paroli.'], ['Speak slowly, please.', 'Please talk slowly.']),
			s('Mi pensas, ke pluvos.', 'I think that it will rain.', [], ['I think it will rain.', 'I think it is going to rain.']),
			s('Mi volas, ke vi venu.', 'I want you to come.'),
			s('Oni diras, ke la libro estas bona.', 'People say that the book is good.', [], ['They say that the book is good.', 'They say the book is good.', 'People say the book is good.', 'It is said that the book is good.']),
			s('Pardonu, mi ne aŭdis vin.', 'Sorry, I did not hear you.', ['Pardonu, mi vin ne aŭdis.'], ['Excuse me, I did not hear you.']),
			s('Mi ŝatus trinki teon.', 'I would like to drink tea.', ['Mi ŝatus teon trinki.', 'Teon mi ŝatus trinki.'], ['I would like to drink some tea.']),
			s('Ne kuru, ĉar la infanoj dormas.', 'Do not run, because the children are sleeping.', ['Ĉar la infanoj dormas, ne kuru.'], ['Do not run, for the children are sleeping.', 'Do not run, because the children are asleep.']),
			s('Se vi volas, ni povas kanti.', 'If you want, we can sing.', ['Ni povas kanti, se vi volas.'], ['If you like, we can sing.', 'We can sing if you want.', 'We can sing if you like.']),
			s('Mi dankas vin, ĉar vi helpis min.', 'I thank you because you helped me.', ['Ĉar vi helpis min, mi dankas vin.', 'Mi dankas vin, ĉar vi min helpis.'], ['Thank you for helping me.', 'I thank you, because you have helped me.']),
			s('Li diris, ke li venos morgaŭ.', 'He said that he would come tomorrow.', ['Li diris, ke morgaŭ li venos.', 'Li diris, ke li morgaŭ venos.'], ['He said he would come tomorrow.', 'He said that he will come tomorrow.', 'He said he will come tomorrow.'])
		],
		speak: [
			s('Bonvolu helpi min.', 'Please help me.'),
			s('Dankon, mi komprenas.', 'Thank you, I understand.'),
			s('Pardonu, mi ne scias.', 'Sorry, I do not know.'),
			s('Mi ŝatas lerni Esperanton.', 'I like learning Esperanto.'),
			s('Se mi povus, mi dormus la tutan tagon.', 'If I could, I would sleep all day.'),
			s('Ni ludu!', 'Let us play!')
		]
	},
	// ------------------------------------------------------------------------------------------------ 8
	{
		id: 'places', title: 'In, on, under, and into',
		aim: 'Say where things are, where they are going, and whose they are.',
		explain: [
			'A preposition is a small word that never changes, and the thing after it stays plain, with no -n: en la domo, in the house; kun mi, with me; sen lakto, without milk.',
			'There is one use of -n here. After a word for a place, -n means movement to it. La kato kuras en la ĝardeno: the cat is in the garden, running about. La kato kuras en la ĝardenon: it runs into the garden. English says in and into, on and onto; Esperanto adds -n.',
			'al (to), de (from) and el (out of) already speak of movement, so nothing after them ever takes -n: al la urbo, de la urbo, el la urbo.',
			'de is also of: la libro de mia frato, my brother\'s book. The one who has it always comes second.',
			'Prepositions join on to the front of other words: en- and iri make eniri, to go in; el- and iri make eliri, to go out; al- and veni make alveni, to arrive; sen- and labora make senlabora, out of work.'
		],
		roots: [
			['en', 'in'], ['sur', 'on'], ['sub', 'under'], ['kun', 'with', 'in company with; for a tool use per'], ['sen', 'without'], ['al', 'to'], ['de', 'of, from'], ['el', 'out of'], ['por', 'for', 'and with a bare verb: in order to'],
			['urb', 'town, city'], ['tabl', 'table'], ['ĝarden', 'garden'], ['ĉambr', 'room'], ['ir', 'go'], ['sid', 'sit', 'to be sitting, not to sit down'], ['star', 'stand'], ['loĝ', 'live, dwell'], ['met', 'put']
		],
		affixes: [],
		words: [
			['en', 'in'], ['urb .o', 'town'], ['loĝ .i', 'to live (somewhere)'], ['sur', 'on'], ['tabl .o', 'table'], ['sid .i', 'to sit'], ['al', 'to'], ['ir .i', 'to go'], ['kun', 'with'], ['ĝarden .o', 'garden'],
			['sub', 'under'], ['sen', 'without'], ['de', 'of, from'], ['el', 'out of'], ['por', 'for'],
			['ĉambr .o', 'room'], ['star .i', 'to stand'], ['met .i', 'to put'],
			['en ir .i', 'to go in, to enter'], ['el ir .i', 'to go out'], ['al ven .i', 'to arrive'], ['kun ven .i', 'to come together, to meet'], ['sen labor .a', 'unemployed'], ['kun .e', 'together']
		],
		sentences: [
			s('La kato sidas sur la tablo.', 'The cat is sitting on the table.', ['Sur la tablo sidas la kato.', 'La kato sur la tablo sidas.'], ['The cat sits on the table.']),
			s('Mi loĝas en malgranda urbo.', 'I live in a small town.', ['En malgranda urbo mi loĝas.'], ['I live in a small city.']),
			s('Ĉu vi venos kun mi?', 'Will you come with me?', ['Ĉu kun mi vi venos?'], ['Are you coming with me?']),
			s('Mi trinkas teon sen lakto.', 'I drink tea without milk.', ['Teon mi trinkas sen lakto.', 'Sen lakto mi trinkas teon.'], ['I am drinking tea without milk.']),
			s('Jen pomo por vi.', 'Here is an apple for you.', [], ["Here's an apple for you."]),
			s('Ni iras al la urbo.', 'We are going to the town.', ['Al la urbo ni iras.'], ['We go to the town.', 'We are going to town.', 'We are going to the city.']),
			s('La infanoj kuris en la ĝardenon.', 'The children ran into the garden.', ['En la ĝardenon kuris la infanoj.']),
			s('Metu la librojn sur la tablon.', 'Put the books on the table.', ['La librojn metu sur la tablon.', 'Sur la tablon metu la librojn.'], ['Put the books onto the table.']),
			s('Sub la arbo sidas maljuna hundo.', 'Under the tree sits an old dog.', ['Maljuna hundo sidas sub la arbo.'], ['An old dog is sitting under the tree.', 'An old dog sits under the tree.', 'Under the tree an old dog is sitting.']),
			s('La libro de mia frato estas sur la tablo.', "My brother's book is on the table.", ['Sur la tablo estas la libro de mia frato.'], ['The book of my brother is on the table.']),
			s('Ŝi eliris el la ĉambro sen mi.', 'She went out of the room without me.', ['Sen mi ŝi eliris el la ĉambro.', 'El la ĉambro ŝi eliris sen mi.'], ['She left the room without me.']),
			s('La birdo eniris la ĉambron.', 'The bird entered the room.', ['La birdo eniris en la ĉambron.', 'La ĉambron eniris la birdo.', 'En la ĉambron eniris la birdo.'], ['The bird came into the room.', 'The bird went into the room.']),
			s('Miaj amikoj alvenis malfrue vespere.', 'My friends arrived late in the evening.', ['Malfrue vespere alvenis miaj amikoj.', 'Miaj amikoj malfrue vespere alvenis.']),
			s('Mi ne povas labori sen kafo.', 'I cannot work without coffee.', ['Sen kafo mi ne povas labori.'], ['Without coffee I cannot work.']),
			s('La domo staras sub altaj arboj.', 'The house stands under tall trees.', ['Sub altaj arboj staras la domo.'], ['The house is standing under tall trees.']),
			s('Ŝi laboras por mia patro.', 'She works for my father.', ['Por mia patro ŝi laboras.'], ['She is working for my father.']),
			s('La kato kuras en la ĝardeno.', 'The cat is running around in the garden.', ['En la ĝardeno kuras la kato.'], ['The cat is running in the garden.', 'The cat runs in the garden.']),
			s('Mi venis por helpi vin.', 'I came to help you.', ['Por helpi vin mi venis.', 'Mi venis por vin helpi.'], ['I came in order to help you.', 'I have come to help you.']),
			s('Ni vespere sidas kune en la ĝardeno.', 'In the evening we sit together in the garden.', ['Vespere ni sidas kune en la ĝardeno.', 'Ni sidas vespere kune en la ĝardeno.', 'Vespere ni kune sidas en la ĝardeno.'], ['We sit together in the garden in the evening.', 'In the evenings we sit together in the garden.'])
		],
		speak: [
			s('Mi loĝas en granda urbo.', 'I live in a big city.'),
			s('Metu la teon sur la tablon.', 'Put the tea on the table.'),
			s('Ni iru al la ĝardeno.', 'Let us go to the garden.'),
			s('La hundo de mia amiko sidas sub la tablo.', "My friend's dog is sitting under the table."),
			s('Bonvolu eniri.', 'Please come in.'),
			s('Mi volas kafon sen lakto.', 'I want coffee without milk.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 9
	{
		id: 'ask', title: 'The table, first row: asking',
		aim: 'Ask who, what, where, when, why, how, how much, what kind and whose.',
		explain: [
			'Forty-five of the commonest words are built on one small table: five beginnings and nine finishes. Learn fourteen pieces and you have them all. ki- is the beginning that asks.',
			'The nine finishes: -o a thing (kio, what), -u one person or one of several (kiu, who, which), -a a kind (kia, what sort of), -es belonging (kies, whose), -e a place (kie, where), -am a time (kiam, when), -al a reason (kial, why), -el a manner (kiel, how), -om an amount (kiom, how much, how many).',
			'The question word goes first and nothing else needs to move: kie vi loĝas?, where do you live? No ĉu here, since ki- already asks.',
			'The object rule still holds. Kiu vidas vin? is who sees you; kiun vi vidas? is whom do you see. In the same way kio and kion, kia and kian, and for movement kien, where to. Only the words in -o, -u and -a take -n for an object, and only -u and -a take -j.',
			'kio or kiu? kio asks for a thing you cannot name yet; kiu chooses among known ones and goes with a noun: kiu libro?, which book?',
			'A preposition stays in front of its word: pri kio vi pensas?, about what do you think? It cannot be left at the end as in English.'
		],
		roots: [
			['ki', 'which, what (the asking words)', 'only in the table of 45 words'], ['pri', 'about'], ['mult', 'much, many'],
			['kost', 'cost'], ['temp', 'time'], ['demand', 'ask (a question)', 'to ask for something is pet-'], ['respond', 'answer'], ['okaz', 'happen'], ['serĉ', 'look for'], ['atend', 'wait for', 'takes an object, with no word for "for"'], ['trov', 'find'],
			['fart', 'be (well or ill), feel'], ['salut', 'greet'], ['trajn', 'train'], ['vort', 'word'], ['signif', 'mean']
		],
		affixes: [
			['o', 'suf', 'in the table: a thing'], ['u', 'suf', 'in the table: a person, or one of several'], ['a', 'suf', 'in the table: a kind'], ['es', 'suf', 'in the table: belonging to'], ['e', 'suf', 'in the table: a place'],
			['am', 'suf', 'in the table: a time'], ['al', 'suf', 'in the table: a reason'], ['el', 'suf', 'in the table: a manner, or how far'], ['om', 'suf', 'in the table: an amount']
		],
		words: [
			['ki -o', 'what'], ['ki -u', 'who, which'], ['ki -a', 'what kind of'], ['ki -es', 'whose'], ['ki -e', 'where'], ['ki -am', 'when'], ['ki -al', 'why'], ['ki -el', 'how'], ['ki -om', 'how much, how many'],
			['ki -o .n', 'what (as object)'], ['ki -u .n', 'whom, which (as object)'], ['ki -u .j', 'which ones, who (several)'], ['ki -e .n', 'where to'],
			['pri', 'about'], ['mult .a .j', 'many'], ['mult .e', 'much, a lot'], ['mal- mult .e', 'little, not much'], ['kost .i', 'to cost'], ['temp .o', 'time'], ['demand .i', 'to ask'], ['demand .o', 'question'], ['respond .i', 'to answer'], ['respond .o', 'answer'], ['okaz .i', 'to happen'],
			['serĉ .i', 'to look for'], ['atend .i', 'to wait for'], ['trov .i', 'to find'], ['fart .i', 'to be (well or ill)'], ['salut .i', 'to greet'], ['salut .o .n', 'hello'], ['trajn .o', 'train'], ['vort .o', 'word'], ['signif .i', 'to mean']
		],
		sentences: [
			s('Kio estas en la ĉambro?', 'What is in the room?'),
			s('Kion vi serĉas?', 'What are you looking for?', ['Kion serĉas vi?']),
			s('Kie vi loĝas?', 'Where do you live?', ['Kie loĝas vi?']),
			s('Kiu estas via amiko?', 'Who is your friend?', [], ['Which one is your friend?']),
			s('Kiun vi atendas?', 'Who are you waiting for?', [], ['Whom are you waiting for?']),
			s('Kiel vi fartas?', 'How are you?', ['Kiel fartas vi?']),
			s('Kien vi iras?', 'Where are you going?', ['Kien iras vi?'], ['Where are you going to?']),
			s('Kiam alvenos la trajno?', 'When will the train arrive?', ['Kiam la trajno alvenos?'], ['When does the train arrive?']),
			s('Kial vi ridas?', 'Why are you laughing?', ['Kial ridas vi?'], ['Why do you laugh?']),
			s('Kiom kostas la pomoj?', 'How much do the apples cost?', ['Kiom la pomoj kostas?'], ['How much are the apples?']),
			s('Kies libro estas sur la tablo?', 'Whose book is on the table?', ['Kies libro sur la tablo estas?']),
			s('Kia homo li estas?', 'What kind of person is he?', ['Kia homo estas li?'], ['What sort of person is he?']),
			s('Kion signifas la vorto?', 'What does the word mean?', ['Kion la vorto signifas?']),
			s('Mi ne scias, kie ŝi estas.', 'I do not know where she is.', ['Mi ne scias, kie estas ŝi.']),
			s('Kio okazis?', 'What happened?', [], ['What has happened?']),
			s('Kiujn librojn vi jam legis?', 'Which books have you already read?', ['Kiujn librojn jam vi legis?'], ['Which books have you read already?']),
			s('Pri kio vi pensas?', 'What are you thinking about?', ['Pri kio pensas vi?'], ['About what are you thinking?', 'What do you think about?']),
			s('Multaj homoj havas malmultan tempon.', 'Many people have little time.', ['Malmultan tempon havas multaj homoj.']),
			s('Mi multe demandas, sed li malmulte respondas.', 'I ask a lot, but he answers little.', ['Mi demandas multe, sed li respondas malmulte.'], ['I ask a lot, but he does not answer much.']),
			s('Li diris saluton kaj eliris.', 'He said hello and went out.', ['Li saluton diris kaj eliris.'], ['He said hello and left.'])
		],
		speak: [
			s('Saluton! Kiel vi fartas?', 'Hello! How are you?'),
			s('Mi fartas bone, dankon. Kaj vi?', 'I am well, thank you. And you?'),
			s('Kio estas via nomo?', 'What is your name?'),
			s('Kie estas la trajno al la urbo?', 'Where is the train to the town?'),
			s('Pardonu, kion vi diris?', 'Sorry, what did you say?'),
			s('Kiom ĝi kostas?', 'How much does it cost?'),
			s('Mi ne scias, kion la vorto signifas.', 'I do not know what the word means.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 10
	{
		id: 'point', title: 'The second row: this and that',
		aim: 'Point things out, compare two that are alike, and buy something.',
		explain: [
			'ti- points. Put it on the same nine finishes: tio (that thing), tiu (that one), tia (that kind of), ties (that one\'s), tie (there), tiam (then), tial (for that reason), tiel (in that way, so), tiom (that much).',
			'ĉi brings it near: tio is that, ĉi tio this; tiu domo is that house, ĉi tiu domo this house; tie is there, ĉi tie here. ĉi may also follow: tiu ĉi domo.',
			'The rows answer each other. Kie? Tie. Kiam? Tiam. Kiom? Tiom. Kial? Tial.',
			'Pair the two rows to compare: tiel alta kiel is as tall as; tia vorto, kia is the kind of word that.',
			'pravi is to be right about something and is a verb: vi pravas, you are right. vera describes what is said: tio estas vera, that is true.'
		],
		roots: [
			['ti', 'that (the pointing words)', 'only in the table of 45 words'], ['ĉi', 'on its own: near, this. In the table: every', 'ĉi tiu is this one, ĉiu is every one'],
			['don', 'give'], ['pet', 'ask for, request', 'to ask a question is demand-'], ['montr', 'show'], ['aĉet', 'buy'], ['pren', 'take'], ['vend', 'sell'], ['kar', 'dear', 'both beloved and expensive'], ['mon', 'money'], ['ver', 'true'], ['prav', 'right (in what one says)'],
			['grav', 'important'], ['interes', 'interest'], ['sam', 'same'], ['ali', 'other'], ['lingv', 'language'], ['land', 'country, land']
		],
		affixes: [],
		words: [
			['ti -o', 'that (thing)'], ['ti -u', 'that (one)'], ['ti -a', 'that kind of, such'], ['ti -es', "that one's"], ['ti -e', 'there'], ['ti -am', 'then'], ['ti -al', 'therefore'], ['ti -el', 'so, in that way'], ['ti -om', 'that much, so much'], ['ti -e .n', 'to there'],
			['ĉi', 'near: turns that into this'], ['don .i', 'to give'], ['pet .i', 'to ask for; mi petas: please'], ['montr .i', 'to show'], ['aĉet .i', 'to buy'], ['pren .i', 'to take'], ['vend .i', 'to sell'], ['kar .a', 'dear'], ['mal- kar .a', 'cheap'], ['mult .e kost .a', 'expensive'], ['mal- mult .e kost .a', 'cheap'], ['mon .o', 'money'],
			['ver .a', 'true'], ['ver .o', 'truth'], ['ver .e', 'truly, really'], ['prav .i', 'to be right'], ['mal- prav .i', 'to be wrong'], ['grav .a', 'important'], ['interes .a', 'interesting'], ['interes .i', 'to interest'], ['sam .a', 'same'], ['mal- sam .a', 'different'], ['ali .a', 'other'], ['lingv .o', 'language'], ['land .o', 'country']
		],
		sentences: [
			s('Kio estas tio?', 'What is that?', ['Kio tio estas?']),
			s('Ĉi tiu libro estas tre interesa.', 'This book is very interesting.', ['Tiu ĉi libro estas tre interesa.', 'Tre interesa estas ĉi tiu libro.']),
			s('Mi volas aĉeti tiun domon.', 'I want to buy that house.', ['Tiun domon mi volas aĉeti.', 'Mi volas tiun domon aĉeti.']),
			s('Tio ne estas vera.', 'That is not true.', [], ['It is not true.']),
			s('Tiam mi loĝis en alia lando.', 'At that time I lived in another country.', ['Mi tiam loĝis en alia lando.', 'Mi loĝis tiam en alia lando.', 'Mi loĝis en alia lando tiam.'], ['Then I lived in another country.', 'I lived in another country then.', 'I was living in another country then.']),
			s('Ĉi tie oni parolas Esperanton.', 'Esperanto is spoken here.', ['Oni parolas Esperanton ĉi tie.', 'Tie ĉi oni parolas Esperanton.', 'Oni ĉi tie parolas Esperanton.'], ['People speak Esperanto here.', 'Here people speak Esperanto.', 'They speak Esperanto here.']),
			s('Mi estis laca; tial mi ne venis.', 'I was tired; that is why I did not come.', ['Mi estis laca, tial mi ne venis.'], ['I was tired, therefore I did not come.', 'I was tired, so I did not come.']),
			s('Ŝi estas tiel alta kiel mia patro.', 'She is as tall as my father.'),
			s('Montru tion al mi.', 'Show me that.', ['Montru al mi tion.', 'Tion montru al mi.'], ['Show that to me.', 'Show it to me.']),
			s('La domo ne kostas tiom.', 'The house does not cost that much.', ['Tiom la domo ne kostas.'], ['The house does not cost so much.']),
			s('Vi pravas: tio estas grava.', 'You are right: that is important.', ['Vi pravas, tio estas grava.'], ['You are right, that is important.', 'You are right: it is important.']),
			s('Mi prenos ĉi tiun.', 'I will take this one.', ['Mi prenos tiun ĉi.', 'Ĉi tiun mi prenos.']),
			s('Ni havas la saman nomon!', 'We have the same name!', ['La saman nomon ni havas!']),
			s('Donu al mi tiun ruĝan pomon.', 'Give me that red apple.', ['Donu tiun ruĝan pomon al mi.', 'Tiun ruĝan pomon donu al mi.'], ['Give that red apple to me.']),
			s('Mi ŝatas tiajn florojn.', 'I like flowers like that.', ['Tiajn florojn mi ŝatas.'], ['I like that kind of flower.', 'I like that kind of flowers.', 'I like such flowers.', 'I like flowers of that kind.']),
			s('Kiu estas tiu homo?', 'Who is that person?', ['Kiu tiu homo estas?']),
			s('Jen mia amiko kaj ties hundo.', "Here is my friend and that friend's dog.", [], ['Here is my friend and his dog.', 'Here is my friend and her dog.', "Here is my friend and that one's dog."]),
			s('La sama vorto, sed en alia lingvo.', 'The same word, but in another language.'),
			s('Kiu vendis al vi tiun multekostan hundon?', 'Who sold you that expensive dog?', ['Kiu vendis tiun multekostan hundon al vi?'], ['Who sold that expensive dog to you?']),
			s('Mi petis teon, sed li donis al mi kafon.', 'I asked for tea, but he gave me coffee.', ['Mi petis teon, sed li donis kafon al mi.', 'Teon mi petis, sed kafon li donis al mi.'], ['I asked for tea, but he gave coffee to me.']),
			s('Tio min ne interesas.', 'That does not interest me.', ['Tio ne interesas min.'], ['I am not interested in that.'])
		],
		speak: [
			s('Kiom kostas ĉi tio?', 'How much does this cost?'),
			s('Tio estas tre grava.', 'That is very important.'),
			s('Vere? Mi tion ne sciis!', 'Really? I did not know that!'),
			s('Bonvolu montri al mi alian.', 'Please show me another.'),
			s('Ĉi tiu lingvo estas facila.', 'This language is easy.'),
			s('Mi ne komprenas tiun vorton.', 'I do not understand that word.'),
			s('Ĉi tiun, mi petas.', 'This one, please.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 11
	{
		id: 'all', title: 'The other rows: some, every, none',
		aim: 'Finish the table: speak of something, everything and nothing.',
		explain: [
			'Three beginnings are left. i- is some or any (io, something; iam, at some time). ĉi- is every (ĉio, everything; ĉiam, always). neni- is none (nenio, nothing; neniam, never).',
			'Now all 45 are yours: pick a beginning, pick a finish. If you know ĉiam and kie, you can work out ĉie without having met it.',
			'One no is enough. Mi vidis neniun is I saw nobody. Adding ne as well would turn it round: then there was somebody you did see.',
			'ĉiu is each or every one, and goes with one thing: ĉiu tago. ĉiuj is all of them: ĉiuj tagoj. ĉio is everything there is, and has no plural.',
			'ajn after a table word makes it wide open: kiu ajn, whoever; io ajn, anything at all; kie ajn, wherever.',
			'The words also grow: ĉiutage, every day; ĉiufoje, every time. For movement, those in -e take -n: ĉien, to everywhere; nenien, to nowhere.'
		],
		roots: [
			['i', 'some, any (in the table)', 'only in the table of 45 words'], ['neni', 'no, none (in the table)', 'only in the table of 45 words'], ['ajn', 'ever, at all', 'after a table word'], ['nur', 'only'],
			['foj', 'time, occasion', 'a time you can count; temp- is time that passes'], ['mond', 'world'], ['kred', 'believe'], ['forges', 'forget'], ['perd', 'lose'], ['hejm', 'home'], ['vojaĝ', 'travel'], ['voj', 'way, road'], ['rest', 'stay, remain'], ['oft', 'often, frequent'], ['viv', 'live, be alive'], ['renkont', 'meet']
		],
		affixes: [],
		words: [
			['i -o', 'something'], ['i -u', 'someone'], ['i -a', 'some kind of'], ['i -es', "someone's"], ['i -e', 'somewhere'], ['i -am', 'at some time, once'], ['i -al', 'for some reason'], ['i -el', 'somehow'], ['i -om', 'some, a little'],
			['ĉi -o', 'everything'], ['ĉi -u', 'each, every one'], ['ĉi -u .j', 'all, everyone'], ['ĉi -a', 'every kind of'], ['ĉi -es', "everyone's"], ['ĉi -e', 'everywhere'], ['ĉi -am', 'always'], ['ĉi -al', 'for every reason'], ['ĉi -el', 'in every way'], ['ĉi -om', 'the whole amount'],
			['neni -o', 'nothing'], ['neni -u', 'nobody'], ['neni -a', 'no kind of'], ['neni -es', "nobody's"], ['neni -e', 'nowhere'], ['neni -am', 'never'], ['neni -al', 'for no reason'], ['neni -el', 'in no way'], ['neni -om', 'none, no amount'],
			['ajn', 'ever, at all'], ['nur', 'only'], ['oft .e', 'often'], ['mal- oft .e', 'rarely'], ['foj .o', 'time, occasion'], ['mond .o', 'world'], ['kred .i', 'to believe'], ['forges .i', 'to forget'], ['perd .i', 'to lose'], ['hejm .o', 'home'], ['hejm .e', 'at home'], ['hejm .e .n', 'homewards'], ['vojaĝ .i', 'to travel'], ['voj .o', 'way, road'], ['rest .i', 'to stay'], ['viv .i', 'to live'], ['viv .o', 'life'], ['renkont .i', 'to meet'],
			['ĉi -u tag .e', 'every day'], ['ĉi -u foj .e', 'every time']
		],
		sentences: [
			s('Ĉu iu estas en la domo?', 'Is anyone in the house?', ['Ĉu estas iu en la domo?'], ['Is anybody in the house?', 'Is someone in the house?', 'Is there anyone in the house?', 'Is there anybody in the house?', 'Is there someone in the house?']),
			s('Mi vidis neniun.', 'I saw nobody.', ['Neniun mi vidis.', 'Mi neniun vidis.'], ['I did not see anyone.', 'I did not see anybody.', 'I saw no one.']),
			s('Nenio okazis.', 'Nothing happened.', ['Okazis nenio.'], ['Nothing has happened.']),
			s('Ĉiuj volas feliĉan vivon.', 'Everyone wants a happy life.', ['Feliĉan vivon volas ĉiuj.', 'Ĉiuj volas vivon feliĉan.'], ['Everybody wants a happy life.', 'All want a happy life.']),
			s('Mi neniam forgesos vin.', 'I will never forget you.', ['Mi vin neniam forgesos.', 'Neniam mi forgesos vin.', 'Vin mi neniam forgesos.']),
			s('Ŝi ĉiam perdas ion.', 'She is always losing something.', ['Ĉiam ŝi perdas ion.', 'Ŝi ion ĉiam perdas.'], ['She always loses something.']),
			s('Iam mi vojaĝos al tiu lando.', 'One day I will travel to that country.', ['Mi iam vojaĝos al tiu lando.', 'Al tiu lando mi iam vojaĝos.'], ['Someday I will travel to that country.', 'Sometime I will travel to that country.', 'Some day I will travel to that country.']),
			s('Iu forgesis libron en la trajno.', 'Someone forgot a book on the train.', ['En la trajno iu forgesis libron.', 'Iu en la trajno forgesis libron.'], ['Someone left a book on the train.', 'Someone forgot a book in the train.', 'Somebody left a book on the train.']),
			s('Mi iras nenien; mi restas hejme.', 'I am going nowhere; I am staying at home.', ['Nenien mi iras; mi restas hejme.', 'Mi iras nenien, mi restas hejme.'], ['I am not going anywhere; I am staying at home.', 'I am not going anywhere, I am staying home.']),
			s('Mi ĉiutage lernas iom.', 'I learn a little every day.', ['Ĉiutage mi lernas iom.', 'Mi lernas iom ĉiutage.', 'Mi lernas ĉiutage iom.'], ['Every day I learn a little.', 'I learn some every day.']),
			s('Ne kredu ĉion!', 'Do not believe everything!', ['Ĉion ne kredu!']),
			s('Ies hundo sidas en nia ĝardeno.', "Someone's dog is sitting in our garden.", ['En nia ĝardeno sidas ies hundo.'], ["Somebody's dog is sitting in our garden."]),
			s('Kie ajn vi estas, mi trovos vin.', 'Wherever you are, I will find you.', ['Mi trovos vin, kie ajn vi estas.', 'Kie ajn vi estos, mi trovos vin.']),
			s('Ial la kato ne volas eniri.', 'For some reason the cat does not want to come in.', ['La kato ial ne volas eniri.'], ['For some reason the cat does not want to go in.', 'For some reason, the cat does not want to enter.']),
			s('Nur vi komprenas min.', 'Only you understand me.', ['Min komprenas nur vi.', 'Nur vi min komprenas.']),
			s('Iel ŝi trovis la vojon hejmen.', 'Somehow she found the way home.', ['Ŝi iel trovis la vojon hejmen.', 'La vojon hejmen ŝi iel trovis.'], ['She somehow found the way home.', 'Somehow she found her way home.']),
			s('Ĉiufoje li forgesas mian nomon.', 'Every time, he forgets my name.', ['Li ĉiufoje forgesas mian nomon.', 'Mian nomon li ĉiufoje forgesas.'], ['He forgets my name every time.', 'Each time he forgets my name.']),
			s('Ĉie en la mondo oni ridas en la sama lingvo.', 'Everywhere in the world people laugh in the same language.', ['Oni ridas en la sama lingvo ĉie en la mondo.'], ['All over the world people laugh in the same language.']),
			s('Mi ofte forgesas nomojn.', 'I often forget names.', ['Ofte mi forgesas nomojn.', 'Mi forgesas ofte nomojn.', 'Nomojn mi ofte forgesas.']),
			s('Demandu ion ajn.', 'Ask anything at all.', ['Ion ajn demandu.'], ['Ask anything.', 'Ask me anything.']),
			s('Ni renkontis neniun sur la vojo.', 'We met nobody on the road.', ['Sur la vojo ni renkontis neniun.', 'Neniun ni renkontis sur la vojo.'], ['We did not meet anyone on the way.', 'We met no one on the road.', 'We met nobody on the way.', 'We did not meet anybody on the road.', 'We did not meet anyone on the road.'])
		],
		speak: [
			s('Mi scias nenion pri tio.', 'I know nothing about that.'),
			s('Ĉu vi volas ion trinki?', 'Do you want something to drink?'),
			s('Ĉio estas bona.', 'Everything is good.'),
			s('Mi iom komprenas, sed ne ĉion.', 'I understand a little, but not everything.'),
			s('Li neniam estas hejme.', 'He is never at home.'),
			s('Venu kiam ajn vi volas.', 'Come whenever you like.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 12
	{
		id: 'folk', title: 'People and places: -ist, -in, -ul, -ej, ge-',
		aim: 'Build the word for a worker, a woman, a type of person or a place from a root you know.',
		explain: [
			'From here on most new words cost nothing: they are roots you know with a suffix between root and ending. Read them from the back. lern-ej-o is a thing (-o) that is a place (-ej-) of learning (lern-): a school.',
			'-ej- is a place for something: lernejo, school; kuirejo, kitchen; necesejo, the necessary place, a toilet.',
			'-ist- is a person who does it as a trade or a cause: instruisto, teacher; kuracisto, doctor; esperantisto. -ul- is a person marked by a quality: junulo, a young person; riĉulo, a rich one.',
			'-in- makes it female. Some roots are male by themselves and pair up: viro and knabo, the family words (patro and patrino, frato and fratino) and a few titles (reĝo and reĝino). Most roots for people (amiko, instruisto, kuracisto) fit anyone, and -in- there is optional.',
			'ge- puts both sexes together: gepatroj, parents; gefratoj, brothers and sisters. So these words are normally plural.',
			'They stack in order: mal-san-ul-ej-o, the un-well-person-place, is a hospital.'
		],
		roots: [
			['instru', 'teach'], ['kuir', 'cook'], ['kurac', 'treat (an illness)'], ['neces', 'necessary'], ['lok', 'place'], ['art', 'art'], ['muzik', 'music'], ['preĝ', 'pray'], ['riĉ', 'rich'],
			['vir', 'man'], ['knab', 'boy'], ['edz', 'husband'], ['onkl', 'uncle'], ['av', 'grandfather'], ['reĝ', 'king'], ['sinjor', 'sir, gentleman, Mr'], ['ĉe', 'at', "at a place or at someone's home"]
		],
		affixes: [['ist', 'suf', 'person who does it as a trade, or follows it'], ['in', 'suf', 'female'], ['ul', 'suf', 'person with that quality'], ['ej', 'suf', 'place for it'], ['ge', 'pre', 'both sexes together']],
		words: [
			['instru .i', 'to teach'], ['instru -ist .o', 'teacher'], ['kuir .i', 'to cook'], ['kuir -ej .o', 'kitchen'], ['kuir -ist .o', 'cook'], ['kurac .i', 'to treat'], ['kurac -ist .o', 'doctor'], ['labor -ist .o', 'worker'], ['vend -ist .o', 'shop assistant'], ['art .o', 'art'], ['art -ist .o', 'artist'], ['muzik .o', 'music'], ['muzik -ist .o', 'musician'], ['kant -ist .o', 'singer'], ['esperant -ist .o', 'Esperantist'],
			['lern -ej .o', 'school'], ['labor -ej .o', 'workplace'], ['vend -ej .o', 'shop'], ['loĝ -ej .o', 'flat, dwelling'], ['trink -ej .o', 'bar'], ['kaf -ej .o', 'café'], ['neces .a', 'necessary'], ['lok .o', 'place'], ['neces -ej .o', 'toilet'], ['preĝ .i', 'to pray'], ['preĝ -ej .o', 'church'], ['mal- san -ul -ej .o', 'hospital'],
			['jun -ul .o', 'young person'], ['mal- jun -ul .o', 'old person'], ['mal- jun -ul -in .o', 'old woman'], ['mal- san -ul .o', 'patient, ill person'], ['riĉ .a', 'rich'], ['mal- riĉ .a', 'poor'], ['riĉ -ul .o', 'rich person'], ['bel -ul -in .o', 'beautiful woman'],
			['vir .o', 'man'], ['vir -in .o', 'woman'], ['knab .o', 'boy'], ['knab -in .o', 'girl'], ['patr -in .o', 'mother'], ['frat -in .o', 'sister'], ['fil -in .o', 'daughter'], ['edz .o', 'husband'], ['edz -in .o', 'wife'], ['onkl .o', 'uncle'], ['onkl -in .o', 'aunt'], ['av .o', 'grandfather'], ['av -in .o', 'grandmother'], ['reĝ .o', 'king'], ['reĝ -in .o', 'queen'], ['sinjor .o', 'gentleman, Mr'], ['sinjor -in .o', 'lady, Mrs, Ms'],
			['ge- patr .o .j', 'parents'], ['ge- frat .o .j', 'brothers and sisters'], ['ge- av .o .j', 'grandparents'], ['ge- edz .o .j', 'husband and wife'], ['ĉe', 'at']
		],
		sentences: [
			s('Mia patrino estas kuracisto.', 'My mother is a doctor.', ['Kuracisto estas mia patrino.']),
			s('Kie estas la necesejo?', 'Where is the toilet?', ['Kie la necesejo estas?'], ['Where is the bathroom?', 'Where is the lavatory?']),
			s('Ŝi laboras en malgranda lernejo.', 'She works in a small school.', ['En malgranda lernejo ŝi laboras.'], ['She works at a small school.']),
			s('Ĉu vi havas gefratojn?', 'Do you have any brothers or sisters?', ['Ĉu gefratojn vi havas?'], ['Do you have brothers and sisters?', 'Do you have siblings?', 'Do you have any siblings?', 'Have you got any brothers or sisters?', 'Do you have any brothers and sisters?']),
			s('La instruisto parolas kun la gepatroj.', 'The teacher is speaking with the parents.', ['Kun la gepatroj parolas la instruisto.'], ['The teacher is talking to the parents.', 'The teacher is talking with the parents.', 'The teacher speaks with the parents.', 'The teacher is speaking to the parents.']),
			s('En la kuirejo iu kantas.', 'Someone is singing in the kitchen.', ['Iu kantas en la kuirejo.', 'En la kuirejo kantas iu.'], ['Somebody is singing in the kitchen.', 'In the kitchen someone is singing.']),
			s('La junuloj iris al la trinkejo, kaj la maljunuloj restis hejme.', 'The young people went to the bar, and the old people stayed at home.', ['La maljunuloj restis hejme, kaj la junuloj iris al la trinkejo.'], ['The young went to the bar and the old stayed at home.', 'The young people went to the pub, and the old people stayed at home.']),
			s('Mi atendos vin ĉe la vendejo.', 'I will wait for you at the shop.', ['Ĉe la vendejo mi atendos vin.', 'Mi vin atendos ĉe la vendejo.'], ['I will wait for you at the store.', 'I will be waiting for you at the shop.']),
			s('Mi konas bonan lokon por manĝi.', 'I know a good place to eat.', ['Bonan lokon por manĝi mi konas.'], ['I know a good place for eating.']),
			s('La riĉulo ne estas feliĉa.', 'The rich man is not happy.', ['Ne estas feliĉa la riĉulo.'], ['The rich person is not happy.']),
			s('La fratoj de mia patro estas miaj onkloj.', "My father's brothers are my uncles.", ['Miaj onkloj estas la fratoj de mia patro.'], ['The brothers of my father are my uncles.']),
			s('Lia edzino estas bona muzikisto.', 'His wife is a good musician.', ['Bona muzikisto estas lia edzino.']),
			s('La reĝo kaj la reĝino havas multajn hundojn.', 'The king and the queen have many dogs.', ['Multajn hundojn havas la reĝo kaj la reĝino.', 'La reĝino kaj la reĝo havas multajn hundojn.'], ['The king and queen have many dogs.', 'The king and the queen have a lot of dogs.']),
			s('Miaj geavoj loĝas en malnova domo ĉe la vojo.', 'My grandparents live in an old house by the road.', ['En malnova domo ĉe la vojo loĝas miaj geavoj.']),
			s('La artisto estas malriĉa, sed feliĉa.', 'The artist is poor but happy.', ['La artisto estas feliĉa, sed malriĉa.']),
			s('Sinjorino, ĉu vi perdis ion?', 'Madam, have you lost something?', ['Ĉu vi perdis ion, sinjorino?'], ['Madam, did you lose something?', 'Madam, have you lost anything?']),
			s('La malsanulo ne volas resti en la malsanulejo.', 'The patient does not want to stay in the hospital.', ['En la malsanulejo la malsanulo ne volas resti.'], ['The patient does not want to stay in hospital.', 'The ill person does not want to stay in the hospital.']),
			s('Nia loĝejo estas malgranda, sed ĝi ne estas multekosta.', 'Our flat is small, but it is not expensive.', [], ['Our apartment is small, but it is not expensive.']),
			s('Ĉe miaj gepatroj oni ĉiam manĝas bone.', "At my parents' house one always eats well.", ['Oni ĉiam manĝas bone ĉe miaj gepatroj.', 'Ĉe miaj gepatroj oni ĉiam bone manĝas.'], ["At my parents' one always eats well.", "You always eat well at my parents'.", "At my parents' place you always eat well.", "At my parents' house you always eat well."]),
			s('La knabino demandis la vendiston pri la pomoj.', 'The girl asked the shop assistant about the apples.', ['Pri la pomoj la knabino demandis la vendiston.', 'La vendiston la knabino demandis pri la pomoj.'], ['The girl asked the salesperson about the apples.']),
			s('Mia avino instruis min kuiri.', 'My grandmother taught me to cook.', ['Mia avino instruis al mi kuiri.'], ['My grandmother taught me how to cook.'])
		],
		speak: [
			s('Mia fratino estas instruisto.', 'My sister is a teacher.'),
			s('Pardonu, kie estas la malsanulejo?', 'Excuse me, where is the hospital?'),
			s('Mi atendos vin en la kafejo.', 'I will wait for you in the café.'),
			s('Miaj gepatroj loĝas en alia urbo.', 'My parents live in another town.'),
			s('Ĉu vi estas esperantisto?', 'Are you an Esperantist?'),
			s('La maljunulino vendas florojn ĉe la preĝejo.', 'The old woman sells flowers by the church.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 13
	{
		id: 'made', title: 'Tools and stuff: -il, -aĵ, -uj, -ing, -ar, -er',
		aim: 'Name tools, things, containers, whole groups and single pieces.',
		explain: [
			'-il- is the tool for doing it: skribi, to write; skribilo, a pen. tranĉi, to cut; tranĉilo, a knife. Use it with per, by means of: mi skribas per skribilo.',
			'-aĵ- is a thing, as against an idea or an act: something made of it, marked by it or got by doing it. manĝi, to eat; manĝaĵo, food. nova, new; novaĵo, a piece of news. ovo, an egg; ovaĵo, a dish of eggs.',
			'-uj- holds a lot of it and closes round it: monujo, a purse; salujo, a salt cellar. -ing- holds one of it by the end, with the rest sticking out: kandelingo, a candlestick; ovingo, an egg cup.',
			'-ar- is the whole lot seen as one: arbo, tree; arbaro, forest. vorto, word; vortaro, dictionary. -er- is the smallest single piece: neĝo, snow; neĝero, a snowflake. mono, money; monero, a coin.',
			'You will also meet -uj- in older names of countries and of fruit trees: pomujo, an apple tree, now more often pomarbo.'
		],
		roots: [
			['per', 'by means of, with (a tool)'], ['skrib', 'write'], ['tranĉ', 'cut'], ['ŝlos', 'lock'], ['kandel', 'candle'], ['fingr', 'finger'], ['man', 'hand'], ['ov', 'egg'], ['sal', 'salt'], ['suker', 'sugar'], ['sabl', 'sand'], ['fajr', 'fire'], ['fromaĝ', 'cheese'], ['sup', 'soup'], ['teler', 'plate'], ['leter', 'letter (to post)', 'a letter of the alphabet is litero'], ['bezon', 'need']
		],
		affixes: [['il', 'suf', 'tool for doing it'], ['aĵ', 'suf', 'a concrete thing'], ['uj', 'suf', 'container', 'in older use also a country or a fruit tree'], ['ing', 'suf', 'holder for one, open at the end'], ['ar', 'suf', 'the whole group of them'], ['er', 'suf', 'one small piece of it']],
		words: [
			['per', 'by means of'], ['skrib .i', 'to write'], ['skrib -il .o', 'pen, thing to write with'], ['tranĉ .i', 'to cut'], ['tranĉ -il .o', 'knife'], ['ŝlos .i', 'to lock'], ['ŝlos -il .o', 'key'], ['lud -il .o', 'toy'], ['kuir -il .o', 'cooking utensil'],
			['manĝ -aĵ .o', 'food'], ['trink -aĵ .o', 'a drink'], ['nov -aĵ .o', 'piece of news'], ['mal- nov -aĵ .o', 'antique, old thing'], ['ov .o', 'egg'], ['ov -aĵ .o', 'egg dish'], ['skrib -aĵ .o', 'piece of writing'],
			['sal .o', 'salt'], ['sal -uj .o', 'salt cellar'], ['suker .o', 'sugar'], ['suker -uj .o', 'sugar bowl'], ['mon -uj .o', 'purse, wallet'], ['kandel .o', 'candle'], ['kandel -ing .o', 'candlestick'], ['fingr .o', 'finger'], ['man .o', 'hand'], ['fingr -ing .o', 'thimble'], ['ov -ing .o', 'egg cup'],
			['arb -ar .o', 'forest'], ['vort -ar .o', 'dictionary'], ['hom -ar .o', 'humankind'], ['hund -ar .o', 'pack of dogs'], ['ŝlos -il -ar .o', 'bunch of keys'], ['sabl .o', 'sand'], ['sabl -er .o', 'grain of sand'], ['neĝ -er .o', 'snowflake'], ['mon -er .o', 'coin'], ['pan -er .o', 'crumb'], ['fajr .o', 'fire'], ['fajr -er .o', 'spark'],
			['fromaĝ .o', 'cheese'], ['sup .o', 'soup'], ['teler .o', 'plate'], ['leter .o', 'letter'], ['bezon .i', 'to need']
		],
		sentences: [
			s('Mi skribas leteron per malnova skribilo.', 'I am writing a letter with an old pen.', ['Per malnova skribilo mi skribas leteron.', 'Leteron mi skribas per malnova skribilo.'], ['I write a letter with an old pen.']),
			s('Kie estas miaj ŝlosiloj?', 'Where are my keys?', ['Kie miaj ŝlosiloj estas?']),
			s('Oni tranĉas panon per tranĉilo.', 'One cuts bread with a knife.', ['Panon oni tranĉas per tranĉilo.', 'Per tranĉilo oni tranĉas panon.'], ['You cut bread with a knife.', 'People cut bread with a knife.', 'Bread is cut with a knife.']),
			s('Nokte la arbaro estas malvarma.', 'At night the forest is cold.', ['La arbaro estas malvarma nokte.', 'La arbaro nokte estas malvarma.'], ['The forest is cold at night.']),
			s('Mi bezonas bonan vortaron.', 'I need a good dictionary.', ['Bonan vortaron mi bezonas.', 'Mi bezonas vortaron bonan.']),
			s('La infano trovis moneron sub la tablo.', 'The child found a coin under the table.', ['Sub la tablo la infano trovis moneron.', 'Moneron trovis la infano sub la tablo.']),
			s('Ĉu vi povas doni al mi la salujon?', 'Can you give me the salt cellar?', ['Ĉu vi povas doni la salujon al mi?', 'Ĉu vi povas al mi doni la salujon?'], ['Can you pass me the salt?', 'Can you pass me the salt cellar?', 'Could you pass me the salt?', 'Can you give me the salt?']),
			s('En mia monujo estas nur moneroj.', 'There are only coins in my purse.', ['Nur moneroj estas en mia monujo.', 'Estas nur moneroj en mia monujo.'], ['In my purse there are only coins.', 'There are only coins in my wallet.', 'In my wallet there are only coins.']),
			s('Ĉu vi aŭdis la novaĵojn?', 'Have you heard the news?', ['Ĉu la novaĵojn vi aŭdis?'], ['Did you hear the news?']),
			s('Metu la kandelon en la kandelingon.', 'Put the candle in the candlestick.', ['La kandelon metu en la kandelingon.', 'En la kandelingon metu la kandelon.'], ['Put the candle into the candlestick.', 'Put the candle in the candle holder.']),
			s('La supo bezonas salon.', 'The soup needs salt.', ['Salon bezonas la supo.']),
			s('Neĝeroj estas belaj, sed malvarmaj.', 'Snowflakes are beautiful but cold.', ['Neĝeroj estas malvarmaj, sed belaj.']),
			s('La tuta homaro havas nur ĉi tiun mondon.', 'All humankind has only this world.', ['Nur ĉi tiun mondon havas la tuta homaro.', 'La tuta homaro havas nur tiun ĉi mondon.'], ['The whole of humanity has only this world.', 'All humanity has only this world.', 'All of humanity only has this world.', 'All humanity only has this world.']),
			s('Infanoj ne ludu per tranĉiloj!', 'Children should not play with knives!', ['Per tranĉiloj infanoj ne ludu!'], ['Children must not play with knives!', 'Children are not to play with knives!']),
			s('Mi manĝas mian ovon sen ovingo.', 'I eat my egg without an egg cup.', ['Mian ovon mi manĝas sen ovingo.', 'Sen ovingo mi manĝas mian ovon.'], ['I am eating my egg without an egg cup.']),
			s('Sur la telero restas nur paneroj.', 'Only crumbs are left on the plate.', ['Nur paneroj restas sur la telero.', 'Restas nur paneroj sur la telero.'], ['Only crumbs remain on the plate.', 'On the plate only crumbs remain.', 'There are only crumbs left on the plate.']),
			s('La hundaro kuris en la arbaron.', 'The pack of dogs ran into the forest.', ['En la arbaron kuris la hundaro.'], ['The dog pack ran into the forest.']),
			s('Ĉu la manĝaĵo jam estas sur la tablo?', 'Is the food already on the table?', ['Ĉu la manĝaĵo estas jam sur la tablo?', 'Ĉu jam estas la manĝaĵo sur la tablo?'], ['Is the food on the table already?', 'Is the food on the table yet?']),
			s('El fajrero povas veni granda fajro.', 'A big fire can come from a spark.', ['Granda fajro povas veni el fajrero.'], ['A great fire can come from a spark.', 'From a spark can come a big fire.']),
			s('Kion vi havas en la mano?', 'What do you have in your hand?', [], ['What have you got in your hand?', 'What do you have in the hand?']),
			s('Mi tranĉis mian fingron per via tranĉilo.', 'I cut my finger with your knife.', ['Mian fingron mi tranĉis per via tranĉilo.', 'Per via tranĉilo mi tranĉis mian fingron.'], ['I have cut my finger with your knife.']),
			s('Estas sablo en mia supo!', 'There is sand in my soup!', ['En mia supo estas sablo!'])
		],
		speak: [
			s('Mi perdis miajn ŝlosilojn.', 'I have lost my keys.'),
			s('Mi bezonas ion por skribi.', 'I need something to write with.'),
			s('Kia bona manĝaĵo!', 'What good food!'),
			s('Kafon sen sukero, dankon.', 'Coffee without sugar, thanks.'),
			s('Kion signifas ĉi tiu vorto en via vortaro?', 'What does this word mean in your dictionary?'),
			s('La fromaĝo estas sur la granda telero.', 'The cheese is on the big plate.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 14
	{
		id: 'size', title: 'Size and tone: -et, -eg, -aĉ, fi-, -ĉj, -nj',
		aim: 'Turn a word up or down, and show what you feel about it.',
		explain: [
			'-et- makes it small or faint, -eg- makes it big or intense. They work on anything: monto, montego and monteto; varma, varmega (hot) and varmeta (lukewarm); ridi, ridegi (roar with laughter) and rideti (smile).',
			'They change degree, not only size, so the result is often a word of its own in English: ventego, a gale; pordego, a gate; dormeti, to doze.',
			'-aĉ- says the thing is poor or nasty: domaĉo, a hovel; skribaĉi, to scrawl. fi- says it is shameful or disgusting: fiago, a vile deed; fiodoro, a stench. A bad pen is -aĉ-, a bad deed is fi-.',
			'-ĉj- and -nj- make pet names, for men and women. They are the one place where a root may be cut short: patro gives paĉjo, dad, and patrino panjo, mum. Nothing else in the language does this.'
		],
		roots: [
			['mont', 'mountain'], ['river', 'river'], ['lag', 'lake'], ['mar', 'sea'], ['vent', 'wind'], ['veter', 'weather'], ['nub', 'cloud'], ['vilaĝ', 'village'], ['strat', 'street'], ['ŝton', 'stone'], ['aŭt', 'car'], ['kri', 'shout'], ['bru', 'make a noise'], ['odor', 'smell', 'to give off a smell'], ['ag', 'act'], ['pa', 'short for patr-, only in pet names'], ['kelk', 'some, a few']
		],
		affixes: [['et', 'suf', 'small, slight'], ['eg', 'suf', 'big, intense'], ['aĉ', 'suf', 'poor, nasty'], ['fi', 'pre', 'shameful, disgusting'], ['ĉj', 'suf', 'pet name, male', 'may cut the root short'], ['nj', 'suf', 'pet name, female', 'may cut the root short']],
		words: [
			['mont .o', 'mountain'], ['mont -et .o', 'hill'], ['river .o', 'river'], ['river -et .o', 'stream'], ['lag .o', 'lake'], ['mar .o', 'sea'], ['vent .o', 'wind'], ['vent -et .o', 'breeze'], ['vent -eg .o', 'gale'], ['nub .o', 'cloud'], ['veter .o', 'weather'], ['vilaĝ .o', 'village'], ['strat .o', 'street'], ['strat -et .o', 'lane, alley'], ['ŝton .o', 'stone'], ['ŝton -et .o', 'pebble'],
			['dom -et .o', 'cottage'], ['dom -eg .o', 'mansion'], ['dom -aĉ .o', 'hovel'], ['urb -eg .o', 'metropolis'], ['hund -et .o', 'little dog'], ['bon -eg .a', 'excellent'], ['bel -eg .a', 'gorgeous'], ['varm -eg .a', 'hot'], ['varm -et .a', 'lukewarm'], ['mal- varm -eg .a', 'freezing'],
			['rid -et .i', 'to smile'], ['rid -eg .i', 'to roar with laughter'], ['pluv -eg .i', 'to pour with rain'], ['pluv -et .i', 'to drizzle'], ['dorm -et .i', 'to doze'], ['manĝ -et .i', 'to have a snack'],
			['aŭt .o', 'car'], ['aŭt -aĉ .o', 'old banger'], ['knab -aĉ .o', 'brat'], ['skrib -aĉ .i', 'to scrawl'], ['kri .i', 'to shout'], ['kri -eg .i', 'to yell'], ['bru .i', 'to make a noise'], ['odor .o', 'smell'], ['fi- odor .o', 'stench'], ['ag .o', 'act'], ['ag .i', 'to act'], ['fi- ag .o', 'vile deed'], ['fi- vort .o', 'dirty word'], ['pa -ĉj .o', 'dad'], ['pa -nj .o', 'mum'], ['kelk .a .j', 'a few']
		],
		sentences: [
			s('Hodiaŭ pluvegas.', 'It is pouring with rain today.', ['Pluvegas hodiaŭ.'], ['It is pouring today.', 'Today it is pouring.', 'Today it is pouring with rain.', 'It is raining heavily today.']),
			s('Ŝi ridetis al mi.', 'She smiled at me.', ['Al mi ŝi ridetis.', 'Ŝi al mi ridetis.']),
			s('La kato dormetas sur la aŭto.', 'The cat is dozing on the car.', ['Sur la aŭto dormetas la kato.'], ['The cat dozes on the car.']),
			s('Nia aŭtaĉo bruas, sed mi amas ĝin.', 'Our old banger is noisy, but I love it.', ['Nia aŭtaĉo bruas, sed mi ĝin amas.'], ['Our old banger makes a noise, but I love it.', 'Our rubbish car is noisy, but I love it.', 'Our crappy car is noisy, but I love it.']),
			s('Ne kriegu! Mi aŭdas vin.', 'Do not yell! I can hear you.', ['Ne kriegu! Mi vin aŭdas.'], ['Do not yell! I hear you.', 'Do not scream! I can hear you.']),
			s('Paĉjo, kie estas panjo?', 'Dad, where is mum?', ['Kie estas panjo, paĉjo?'], ['Daddy, where is mummy?', 'Dad, where is mom?', 'Daddy, where is mommy?']),
			s('En la domego loĝas nur maljunulo kaj lia hundeto.', 'Only an old man and his little dog live in the mansion.', ['Nur maljunulo kaj lia hundeto loĝas en la domego.'], ['In the mansion live only an old man and his little dog.', 'Only an old person and his little dog live in the mansion.']),
			s('La ventego venis de la maro.', 'The gale came from the sea.', ['De la maro venis la ventego.'], ['The storm came from the sea.']),
			s('Tio estas bonega!', 'That is excellent!', [], ['That is great!']),
			s('Kia fiodoro! Ĉu tio estas la fromaĝo?', 'What a stench! Is that the cheese?', ['Kia fiodoro! Ĉu estas la fromaĝo?']),
			s('Kelkaj nuboj, venteto, suno: bonega tago.', 'A few clouds, a breeze, sun: an excellent day.', [], ['Some clouds, a breeze, sun: a great day.', 'A few clouds, a light breeze, sun: an excellent day.', 'A few clouds, a breeze, sun: a great day.']),
			s('Kia bela vetero!', 'What beautiful weather!', [], ['What lovely weather!', 'What nice weather!']),
			s('La akvo estas nur varmeta.', 'The water is only lukewarm.', ['Nur varmeta estas la akvo.'], ['The water is just lukewarm.']),
			s('Mi trovis belan ŝtoneton ĉe la maro.', 'I found a beautiful pebble by the sea.', ['Ĉe la maro mi trovis belan ŝtoneton.', 'Belan ŝtoneton mi trovis ĉe la maro.'], ['I found a beautiful little stone by the sea.', 'I found a beautiful pebble at the sea.']),
			s('Li skribaĉis ion, sed neniu povas legi ĝin.', 'He scrawled something, but nobody can read it.', ['Li ion skribaĉis, sed neniu povas ĝin legi.'], ['He scribbled something, but nobody can read it.', 'He scribbled something, but no one can read it.']),
			s('La knabaĉoj kriegas sur la strato.', 'The brats are yelling in the street.', ['Sur la strato kriegas la knabaĉoj.', 'La knabaĉoj kriegas en la strato.'], ['The brats are yelling on the street.', 'The brats yell in the street.']),
			s('Tio ne estis bona ago; ĝi estis fiago.', 'That was not a good deed; it was a vile one.', [], ['That was not a good deed; it was a vile deed.', 'That was not a good act; it was a vile act.']),
			s('Rivereto iras de la monto al la lago.', 'A stream goes from the mountain to the lake.', ['De la monto al la lago iras rivereto.'], ['A stream runs from the mountain to the lake.', 'A little river goes from the mountain to the lake.']),
			s('Ni manĝetis en la aŭto.', 'We had a snack in the car.', ['En la aŭto ni manĝetis.'], ['We snacked in the car.'])
		],
		speak: [
			s('La nokto estas belega.', 'The night is gorgeous.'),
			s('Hodiaŭ estas malvarmege!', 'It is freezing today!'),
			s('En nia vilaĝo estas nur kelkaj stratetoj.', 'There are only a few lanes in our village.'),
			s('Ŝi ridetas, sed diras nenion.', 'She smiles but says nothing.'),
			s('Panjo, mi volas la grandan pomon!', 'Mum, I want the big apple!'),
			s('Nur pluvetas; ni iru al la lago.', 'It is only drizzling; let us go to the lake.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 15
	{
		id: 'change', title: 'Make it so, become so: -ig and -iĝ',
		aim: 'Tell apart doing something to a thing and the thing doing it by itself.',
		explain: [
			'Nearly every verb root either takes an object or does not, and you learn which along with the root. fermi is to close something, so it needs an object. boli is what water does, so it cannot have one. English uses "close" and "boil" both ways; Esperanto does not.',
			'-ig- is make it so, and what it makes always takes an object: boligi akvon, to boil water; purigi, to clean; mortigi, to kill.',
			'-iĝ- is become so, or happen by itself, and never takes an object: la pordo fermiĝas, the door closes; ruĝiĝi, to turn red; sidiĝi, to sit down.',
			'So learn which side a root starts on, then cross over with one suffix. fermi, rompi, komenci, fini, ŝanĝi, movi, levi, vesti, veki, naski start with an object: use -iĝ- to lose it. boli, bruli, morti, sidi, dormi start without one: use -ig- to gain it.',
			'Do not add what is already there. To finish a job is fini, not finigi; the water boils is bolas, not boliĝas.',
			'With describing roots both work: pura, purigi, puriĝi; granda, grandigi, grandiĝi.'
		],
		roots: [
			['ferm', 'close', 'takes an object'], ['romp', 'break', 'takes an object'], ['komenc', 'begin', 'takes an object'], ['fin', 'finish, end', 'takes an object'], ['ŝanĝ', 'change', 'takes an object'], ['mov', 'move', 'takes an object'], ['vek', 'wake', 'takes an object'], ['lev', 'lift, raise', 'takes an object'], ['vest', 'dress, clothe', 'takes an object; vestoj are clothes'], ['nask', 'give birth to', 'takes an object'],
			['mort', 'die', 'no object'], ['bol', 'boil', 'no object: what the water does'], ['brul', 'burn', 'no object: what the wood does'], ['pur', 'clean'], ['sek', 'dry'], ['pord', 'door'], ['fenestr', 'window'], ['glaci', 'ice']
		],
		affixes: [['ig', 'suf', 'make it so: takes an object'], ['iĝ', 'suf', 'become so, happen by itself: no object']],
		words: [
			['ferm .i', 'to close (something)'], ['ferm -iĝ .i', 'to close (by itself)'], ['mal- ferm .i', 'to open (something)'], ['mal- ferm -iĝ .i', 'to open (by itself)'], ['romp .i', 'to break (something)'], ['romp -iĝ .i', 'to get broken'], ['komenc .i', 'to begin (something)'], ['komenc -iĝ .i', 'to begin, to start'], ['fin .i', 'to finish (something)'], ['fin -iĝ .i', 'to come to an end'], ['fin .o', 'end'],
			['ŝanĝ .i', 'to change (something)'], ['ŝanĝ -iĝ .i', 'to change, become different'], ['mov .i', 'to move (something)'], ['mov -iĝ .i', 'to move, budge'], ['vek .i', 'to wake (someone)'], ['vek -iĝ .i', 'to wake up'], ['lev .i', 'to lift'], ['lev -iĝ .i', 'to rise, to get up'], ['vest .o', 'garment'], ['vest .i', 'to dress (someone)'], ['vest -iĝ .i', 'to get dressed'], ['nask .i', 'to give birth to'], ['nask -iĝ .i', 'to be born'], ['nom -iĝ .i', 'to be called'], ['nask -iĝ tag .o', 'birthday'],
			['mort .i', 'to die'], ['mort -ig .i', 'to kill'], ['bol .i', 'to boil, be boiling'], ['bol -ig .i', 'to boil (something)'], ['brul .i', 'to burn, be on fire'], ['brul -ig .i', 'to burn (something)'], ['pur .a', 'clean'], ['mal- pur .a', 'dirty'], ['pur -ig .i', 'to clean'], ['sek .a', 'dry'], ['mal- sek .a', 'wet'], ['sek -iĝ .i', 'to get dry'],
			['glaci .o', 'ice'], ['glaci -iĝ .i', 'to freeze over'], ['mal- varm -iĝ .i', 'to get cold'], ['varm -ig .i', 'to warm, heat'], ['ruĝ -iĝ .i', 'to turn red, blush'], ['lac -iĝ .i', 'to get tired'], ['sid -iĝ .i', 'to sit down'], ['san -ig .i', 'to cure'], ['san -iĝ .i', 'to recover'], ['rid -ig .i', 'to make laugh'], ['feliĉ -ig .i', 'to make happy'], ['edz -iĝ .i', 'to become a husband, marry'], ['edz -in -iĝ .i', 'to become a wife, marry'], ['al -iĝ .i', 'to join'],
			['pord .o', 'door'], ['fenestr .o', 'window']
		],
		sentences: [
			s('Mi malfermis la pordon.', 'I opened the door.', ['La pordon mi malfermis.', 'Mi la pordon malfermis.']),
			s('La pordo malfermiĝis.', 'The door opened.', ['Malfermiĝis la pordo.']),
			s('Kiu rompis la fenestron?', 'Who broke the window?', ['Kiu la fenestron rompis?']),
			s('La fenestro rompiĝis nokte.', 'The window broke in the night.', ['Nokte rompiĝis la fenestro.', 'Nokte la fenestro rompiĝis.', 'La fenestro nokte rompiĝis.'], ['The window broke at night.', 'The window got broken at night.', 'The window got broken in the night.']),
			s('Boligu la akvon!', 'Boil the water!', ['La akvon boligu!']),
			s('La akvo jam bolas.', 'The water is already boiling.', ['Jam bolas la akvo.', 'La akvo bolas jam.'], ['The water is boiling already.']),
			s('Mi vekiĝis, ĉar la hundo bruis.', 'I woke up because the dog was making a noise.', ['Ĉar la hundo bruis, mi vekiĝis.'], ['I woke up because the dog made a noise.', 'I woke up because the dog was noisy.']),
			s('Ĉu vi povas veki min frue?', 'Can you wake me early?', ['Ĉu vi povas frue veki min?', 'Ĉu vi povas min frue veki?', 'Ĉu vi povas min veki frue?'], ['Can you wake me up early?', 'Could you wake me early?']),
			s('La suno leviĝas, sed mi ne leviĝas.', 'The sun is rising, but I am not getting up.', ['Leviĝas la suno, sed mi ne leviĝas.'], ['The sun rises, but I do not get up.', 'The sun is getting up, but I am not getting up.']),
			s('Vestiĝu rapide, la trajno ne atendos!', 'Get dressed quickly, the train will not wait!', ['Rapide vestiĝu, la trajno ne atendos!', 'Vestiĝu rapide; la trajno ne atendos!'], ['Get dressed quickly; the train will not wait!', 'Get dressed fast, the train will not wait!']),
			s('Nia kato naskiĝis en la ĝardeno.', 'Our cat was born in the garden.', ['En la ĝardeno naskiĝis nia kato.', 'Nia kato en la ĝardeno naskiĝis.']),
			s('Tiu libro ridigis min.', 'That book made me laugh.', ['Tiu libro min ridigis.', 'Min ridigis tiu libro.']),
			s('La lago glaciiĝis.', 'The lake froze.', ['Glaciiĝis la lago.'], ['The lake has frozen.', 'The lake froze over.', 'The lake has frozen over.']),
			s('Ni laciĝis kaj sidiĝis sur granda ŝtono.', 'We got tired and sat down on a big stone.', ['Ni laciĝis kaj sur granda ŝtono sidiĝis.', 'Ni laciĝis kaj sidiĝis sur grandan ŝtonon.'], ['We became tired and sat down on a big stone.']),
			s('Purigu la kuirejon, ĉar ĝi estas tre malpura.', 'Clean the kitchen, because it is very dirty.', ['La kuirejo estas tre malpura; purigu ĝin.']),
			s('Ĉio ŝanĝiĝas.', 'Everything changes.', ['Ŝanĝiĝas ĉio.'], ['Everything is changing.']),
			s('Li ŝanĝis nur kelkajn vortojn.', 'He changed only a few words.', ['Nur kelkajn vortojn li ŝanĝis.'], ['He only changed a few words.']),
			s('Ne movu la tablon!', 'Do not move the table!', ['La tablon ne movu!']),
			s('La stratoj jam sekiĝis.', 'The streets have already dried.', ['Jam sekiĝis la stratoj.', 'La stratoj sekiĝis jam.'], ['The streets have dried already.', 'The streets are already dry.']),
			s('La laboro komenciĝas matene kaj finiĝas vespere.', 'The work begins in the morning and ends in the evening.', ['Matene la laboro komenciĝas kaj vespere ĝi finiĝas.'], ['Work begins in the morning and ends in the evening.', 'Work starts in the morning and ends in the evening.', 'The work starts in the morning and ends in the evening.', 'The work starts in the morning and finishes in the evening.']),
			s('Se la domo brulas, ne serĉu vian monujon.', 'If the house is on fire, do not look for your wallet.', ['Ne serĉu vian monujon, se la domo brulas.'], ['If the house is burning, do not look for your wallet.', 'If the house is on fire, do not look for your purse.']),
			s('La supo malvarmiĝas; ni manĝu!', 'The soup is getting cold; let us eat!', ['Ni manĝu; la supo malvarmiĝas!'], ["The soup is getting cold; let's eat!"]),
			s('La reĝo mortis, sed neniu mortigis lin.', 'The king died, but nobody killed him.', ['La reĝo mortis, sed lin mortigis neniu.'], ['The king died, but no one killed him.', 'The king is dead, but nobody killed him.']),
			s('Li ruĝiĝas, kiam ŝi parolas al li.', 'He blushes when she speaks to him.', ['Kiam ŝi parolas al li, li ruĝiĝas.'], ['He turns red when she speaks to him.', 'He blushes when she talks to him.', 'He goes red when she speaks to him.'])
		],
		speak: [
			s('Bonvolu fermi la fenestron.', 'Please close the window.'),
			s('Kiam vi vekiĝas matene?', 'When do you wake up in the morning?'),
			s('Sidiĝu, mi petas!', 'Sit down, please!'),
			s('Kiel vi nomiĝas?', 'What are you called?'),
			s('Feliĉan naskiĝtagon!', 'Happy birthday!'),
			s('Mi naskiĝis en malgranda urbo.', 'I was born in a small town.'),
			s('La pordo ne volas fermiĝi.', 'The door does not want to close.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 16
	{
		id: 'action', title: 'Again, suddenly, apart: re-, ek-, dis-, mis-, -ad',
		aim: 'Shade an action: repeat it, start it, scatter it, get it wrong or keep it going.',
		explain: [
			're- is back or again: reveni, to come back; relegi, to read again. The most useful one is ĝis revido, until seeing again: goodbye.',
			'ek- is the moment something starts, or a quick burst of it: dormi, to sleep; ekdormi, to fall asleep. vidi, to see; ekvidi, to catch sight of.',
			'dis- is apart, in different directions: doni, to give; disdoni, to hand out. mis- is wrongly: kompreni, to understand; miskompreni, to misunderstand. Do not mix mis- with mal-: mal- is the opposite, mis- is a mistake.',
			'-ad- is the doing itself, going on or repeated: paroli, to speak; parolado, a speech; kantado, singing. It is the plainest way to name an activity: mi ŝatas legadon.',
			'The small word for, away, joins on in the same way: foriri, to go away; forgesi has nothing to do with it and is a root of its own.'
		],
		roots: [
			['ĝis', 'until, as far as'], ['for', 'away'], ['send', 'send'], ['ricev', 'receive, get'], ['las', 'leave (behind), let'], ['ĵet', 'throw'], ['fal', 'fall'], ['salt', 'jump'], ['danc', 'dance'], ['plor', 'cry, weep'], ['uz', 'use'], ['ŝir', 'tear'], ['port', 'carry, wear'], ['prov', 'try'], ['rigard', 'look at'], ['aŭskult', 'listen to'], ['kuŝ', 'lie', 'to be lying, not to lie down'], ['lit', 'bed']
		],
		affixes: [['re', 'pre', 'again, back'], ['ek', 'pre', 'start of it, sudden burst'], ['dis', 'pre', 'apart, in all directions'], ['mis', 'pre', 'wrongly'], ['ad', 'suf', 'the doing of it, going on or repeated']],
		words: [
			['re- ven .i', 'to come back'], ['ĝis', 'until'], ['re- vid .o', 'seeing again'], ['ek- dorm .i', 'to fall asleep'], ['fal .i', 'to fall'], ['ek- plor .i', 'to burst into tears'], ['mis- kompren .i', 'to misunderstand'], ['send .i', 'to send'], ['ricev .i', 'to receive'], ['dis- don .i', 'to hand out'], ['kant -ad .o', 'singing'],
			['for', 'away'], ['las .i', 'to leave (behind), to let'], ['ĵet .i', 'to throw'], ['salt .i', 'to jump'], ['danc .i', 'to dance'], ['plor .i', 'to cry'], ['uz .i', 'to use'], ['ŝir .i', 'to tear'], ['port .i', 'to carry, to wear'], ['prov .i', 'to try'], ['rigard .i', 'to look at'], ['aŭskult .i', 'to listen to'], ['kuŝ .i', 'to lie, be lying'], ['lit .o', 'bed'],
			['re- don .i', 'to give back'], ['re- leg .i', 'to read again'], ['re- trov .i', 'to find again'],
			['ek- rid .i', 'to burst out laughing'], ['ek- vid .i', 'to catch sight of'], ['ek- kri .i', 'to cry out'], ['ek- brul .i', 'to catch fire'], ['ek- kant .i', 'to start singing'],
			['dis- ir .i', 'to go separate ways'], ['dis- ŝir .i', 'to tear up'], ['dis- fal .i', 'to fall apart'],
			['mis- aŭd .i', 'to mishear'], ['mis- uz .i', 'to misuse'],
			['danc -ad .o', 'dancing'], ['leg -ad .o', 'reading'], ['parol -ad .o', 'speech, talk'], ['for ir .i', 'to go away'], ['for ĵet .i', 'to throw away'], ['for kur .i', 'to run away'], ['kuŝ -iĝ .i', 'to lie down']
		],
		sentences: [
			s('Kiam vi revenos?', 'When will you come back?', ['Kiam revenos vi?'], ['When are you coming back?', 'When will you return?', 'When will you be back?']),
			s('Mi misaŭdis vian nomon.', 'I misheard your name.', ['Vian nomon mi misaŭdis.']),
			s('Redonu mian libron!', 'Give my book back!', ['Mian libron redonu!'], ['Give back my book!', 'Return my book!']),
			s('La infano falis kaj ekploris.', 'The child fell and burst into tears.', ['Falis la infano kaj ekploris.'], ['The child fell and started crying.', 'The child fell and began to cry.', 'The child fell over and burst into tears.']),
			s('Li disŝiris la leteron kaj forĵetis ĝin.', 'He tore up the letter and threw it away.', ['La leteron li disŝiris kaj forĵetis.'], ['He tore the letter up and threw it away.']),
			s('Ŝi rigardis min kaj ekridis.', 'She looked at me and burst out laughing.', ['Ŝi min rigardis kaj ekridis.'], ['She looked at me and started laughing.', 'She looked at me and began to laugh.']),
			s('La kato saltis sur la tablon, kaj la telero falis.', 'The cat jumped onto the table, and the plate fell.', ['Sur la tablon saltis la kato, kaj falis la telero.'], ['The cat jumped on the table, and the plate fell.']),
			s('Mi provis dormi, sed la infano ekploris.', 'I tried to sleep, but the child started crying.', ['Dormi mi provis, sed la infano ekploris.'], ['I tried to sleep, but the child burst into tears.', 'I tried to sleep, but the child began to cry.', 'I was trying to sleep, but the child started crying.']),
			s('Ni dancis ĝis la mateno.', 'We danced until morning.', ['Ĝis la mateno ni dancis.'], ['We danced until the morning.', 'We danced till morning.']),
			s('Mi aŭskultis la pluvon la tutan nokton.', 'I listened to the rain all night.', ['La tutan nokton mi aŭskultis la pluvon.', 'La pluvon mi aŭskultis la tutan nokton.'], ['I listened to the rain the whole night.', 'I was listening to the rain all night.', 'All night I listened to the rain.']),
			s('Kantado feliĉigas ŝin.', 'Singing makes her happy.', ['Ŝin feliĉigas kantado.', 'Kantado ŝin feliĉigas.']),
			s('Ĉu vi ricevis mian leteron?', 'Did you get my letter?', ['Ĉu mian leteron vi ricevis?'], ['Did you receive my letter?', 'Have you received my letter?', 'Have you got my letter?']),
			s('La malnova domaĉo disfalas.', 'The old hovel is falling apart.', ['Disfalas la malnova domaĉo.'], ['The old hovel falls apart.', 'The old shack is falling apart.']),
			s('Mi ekdormis en la trajno kaj vekiĝis en alia lando.', 'I fell asleep on the train and woke up in another country.', ['En la trajno mi ekdormis, kaj en alia lando mi vekiĝis.'], ['I fell asleep in the train and woke up in another country.']),
			s('Mi lasis la monon sur la tablo.', 'I left the money on the table.', ['La monon mi lasis sur la tablo.', 'Sur la tablo mi lasis la monon.'], ['I have left the money on the table.']),
			s('Ne miskomprenu min.', 'Do not misunderstand me.', ['Min ne miskomprenu.'], ['Do not get me wrong.']),
			s('Kiu portas la ŝlosilojn?', 'Who is carrying the keys?', ['Kiu la ŝlosilojn portas?'], ['Who carries the keys?']),
			s('La kato kuŝas en mia lito.', 'The cat is lying in my bed.', ['En mia lito kuŝas la kato.'], ['The cat lies in my bed.']),
			s('Vespere ĉiuj disiris.', 'In the evening everyone went their separate ways.', ['Ĉiuj disiris vespere.', 'Vespere disiris ĉiuj.', 'Ĉiuj vespere disiris.'], ['Everyone went their separate ways in the evening.', 'In the evening everybody went their separate ways.']),
			s('Ŝi foriris sen vorto.', 'She left without a word.', ['Sen vorto ŝi foriris.'], ['She went away without a word.']),
			s('Sendu al ni leteron, kiam vi alvenos.', 'Send us a letter when you arrive.', ['Kiam vi alvenos, sendu al ni leteron.', 'Sendu leteron al ni, kiam vi alvenos.'], ['When you arrive, send us a letter.', 'Send a letter to us when you arrive.']),
			s('Vi misuzas tiun vorton.', 'You are misusing that word.', ['Tiun vorton vi misuzas.', 'Vi tiun vorton misuzas.'], ['You misuse that word.', 'You are using that word wrongly.'])
		],
		speak: [
			s('Ĝis revido!', 'Goodbye!'),
			s('Provu ĉi tiun supon.', 'Try this soup.'),
			s('Mi ŝatas legadon kaj dancadon.', 'I like reading and dancing.'),
			s('Li ekdormis sur la tablo.', 'He fell asleep on the table.'),
			s('Aŭskultu! La birdoj ekkantis.', 'Listen! The birds have started singing.'),
			s('Mi baldaŭ revenos hejmen.', 'I will come back home soon.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 17
	{
		id: 'qualities', title: 'Can be, should be, tends to be: -ebl, -ind, -end, -em, -ec',
		aim: 'Say what is possible, worth it or due, what someone is like, and name the quality.',
		explain: [
			'Three suffixes look at a thing from the side of the verb. -ebl- it can be done: videbla, visible. -ind- it is worth doing: vidinda, worth seeing. -end- it has to be done: farenda, that must be done. They go on verbs that take an object.',
			'Compare them on one root: legebla, legible; leginda, worth reading; legenda, on the reading list.',
			'-em- is about the person: inclined to do it. parolema, talkative; timema, timid; laborema, hard-working. With mal- in front: mallaborema, lazy.',
			'-ec- names the quality itself, like English -ness or -ity: bela, beautiful; beleco, beauty. amiko, friend; amikeco, friendship. It is for the idea; for a thing that has it, use -aĵ-: belaĵo is something beautiful.',
			'Several of these stand on their own as words: ebla, possible, and eble, perhaps, are two you will use every day.'
		],
		roots: [
			['kuraĝ', 'brave, courage'], ['ĝentil', 'polite'], ['honest', 'honest'], ['liber', 'free', 'free to act; free of charge is senpaga'], ['cert', 'certain, sure'], ['danĝer', 'danger'], ['fid', 'trust', 'takes al, or an object'], ['pag', 'pay'], ['solv', 'solve'], ['problem', 'problem'], ['tim', 'fear, be afraid of'], ['sent', 'feel'], ['ŝpar', 'save (money, effort)'], ['kutim', 'be in the habit, custom'], ['respekt', 'respect'], ['ĝoj', 'be glad, joy'], ['dezir', 'wish for']
		],
		affixes: [['ebl', 'suf', 'can be done'], ['ind', 'suf', 'worth doing, deserves it'], ['end', 'suf', 'must be done'], ['em', 'suf', 'inclined to it'], ['ec', 'suf', 'the quality or state']],
		words: [
			['-ebl .a', 'possible'], ['-ebl .e', 'perhaps, maybe'], ['vid -ebl .a', 'visible'], ['ne vid -ebl .a', 'invisible'], ['manĝ -ebl .a', 'edible'], ['trink -ebl .a', 'drinkable'], ['kompren -ebl .a', 'understandable'], ['kompren -ebl .e', 'of course'], ['leg -ebl .a', 'legible'], ['solv -ebl .a', 'solvable'],
			['leg -ind .a', 'worth reading'], ['vid -ind .a', 'worth seeing'], ['am -ind .a', 'lovable'], ['fid -ind .a', 'trustworthy, reliable'], ['dank -ind .e', "worth thanks; ne dankinde: don't mention it"],
			['far -end .a', 'that must be done'], ['pag -end .a', 'payable, due'],
			['labor -em .a', 'hard-working'], ['mal- labor -em .a', 'lazy'], ['parol -em .a', 'talkative'], ['tim -em .a', 'timid'], ['forges -em .a', 'forgetful'], ['ŝpar -em .a', 'thrifty'], ['help -em .a', 'helpful'],
			['bel -ec .o', 'beauty'], ['amik -ec .o', 'friendship'], ['jun -ec .o', 'youth'], ['liber -ec .o', 'freedom'], ['grand -ec .o', 'size'], ['san -ec .o', 'healthiness'],
			['kuraĝ .a', 'brave'], ['kuraĝ .e', 'bravely'], ['ĝentil .a', 'polite'], ['mal- ĝentil .a', 'rude'], ['honest .a', 'honest'], ['liber .a', 'free'], ['mal- liber -ej .o', 'prison'], ['cert .a', 'certain'], ['cert .e', 'certainly'], ['danĝer .o', 'danger'], ['danĝer .a', 'dangerous'], ['fid .i', 'to trust'], ['pag .i', 'to pay'], ['sen pag .a', 'free of charge'], ['solv .i', 'to solve'], ['problem .o', 'problem'], ['tim .i', 'to fear'], ['sent .i', 'to feel'], ['sent .o', 'feeling'], ['ŝpar .i', 'to save'], ['kutim .o', 'habit'], ['kutim .e', 'usually'], ['respekt .i', 'to respect'], ['ĝoj .i', 'to be glad'], ['ĝoj .o', 'joy'], ['dezir .i', 'to wish for'], ['dezir .o', 'wish']
		],
		sentences: [
			s('Eble neĝos morgaŭ.', 'Perhaps it will snow tomorrow.', ['Eble morgaŭ neĝos.', 'Morgaŭ eble neĝos.', 'Neĝos eble morgaŭ.'], ['Maybe it will snow tomorrow.', 'It might snow tomorrow.', 'It may snow tomorrow.']),
			s('Ĉi tiu akvo ne estas trinkebla.', 'This water is not drinkable.', ['Tiu ĉi akvo ne estas trinkebla.', 'Oni ne povas trinki ĉi tiun akvon.'], ['This water is not fit to drink.']),
			s('Nia kato estas mallaborema, sed aminda.', 'Our cat is lazy but lovable.', ['Nia kato estas aminda, sed mallaborema.']),
			s('Mia onklo estas tre parolema.', 'My uncle is very talkative.', ['Tre parolema estas mia onklo.']),
			s('Ĉi tiu libro estas vere leginda.', 'This book is really worth reading.', ['Tiu ĉi libro estas vere leginda.', 'Ĉi tiu libro vere estas leginda.'], ['This book is truly worth reading.']),
			s('Tiu problemo estas facile solvebla.', 'That problem is easily solved.', ['Facile solvebla estas tiu problemo.'], ['That problem is easy to solve.', 'That problem is easily solvable.']),
			s('Kio estas farenda hodiaŭ?', 'What has to be done today?', ['Kio hodiaŭ estas farenda?'], ['What needs to be done today?', 'What must be done today?', 'What needs doing today?']),
			s('Mia patro estas forgesema: li ĉiutage serĉas la ŝlosilojn.', 'My father is forgetful: he looks for the keys every day.', ['Mia patro estas forgesema: ĉiutage li serĉas la ŝlosilojn.'], ['My father is forgetful: every day he looks for the keys.', 'My father is forgetful: he looks for his keys every day.']),
			s('Honesta homo estas fidinda.', 'An honest person is trustworthy.', ['Fidinda estas honesta homo.'], ['An honest person can be trusted.', 'An honest person is reliable.']),
			s('Mi sentas nenion.', 'I feel nothing.', ['Nenion mi sentas.', 'Mi nenion sentas.'], ['I do not feel anything.', 'I feel nothing at all.']),
			s('Timema hundo povas esti danĝera.', 'A timid dog can be dangerous.', ['Danĝera povas esti timema hundo.'], ['A fearful dog can be dangerous.', 'A nervous dog can be dangerous.']),
			s('En la neĝo la blanka birdo estas nevidebla.', 'In the snow the white bird is invisible.', ['La blanka birdo estas nevidebla en la neĝo.', 'Nevidebla estas la blanka birdo en la neĝo.'], ['The white bird is invisible in the snow.']),
			s('Kutime mi vekiĝas frue.', 'I usually wake up early.', ['Mi kutime vekiĝas frue.', 'Mi vekiĝas frue kutime.'], ['Usually I wake up early.']),
			s('Ŝi kuraĝe malfermis la pordon.', 'She bravely opened the door.', ['Kuraĝe ŝi malfermis la pordon.', 'Ŝi malfermis la pordon kuraĝe.'], ['Bravely she opened the door.', 'She opened the door bravely.']),
			s('Mi ĝojas, ke vi venis.', 'I am glad that you came.', [], ['I am glad you came.', 'I am happy that you came.', 'I am glad that you have come.']),
			s('La juneco ne revenas.', 'Youth does not come back.', ['Ne revenas la juneco.'], ['Youth does not return.']),
			s('Mi volis pagi, sed la kafo estis senpaga.', 'I wanted to pay, but the coffee was free.', ['La kafo estis senpaga, sed mi volis pagi.'], ['I wanted to pay, but the coffee was free of charge.']),
			s('Amikeco kostas nenion, sed donas multe.', 'Friendship costs nothing but gives a lot.', ['Amikeco nenion kostas, sed multe donas.'], ['Friendship costs nothing but gives much.']),
			s('Li ne timas la danĝeron, ĉar li ne vidas ĝin.', 'He does not fear the danger, because he does not see it.', ['Ĉar li ne vidas la danĝeron, li ne timas ĝin.'], ['He is not afraid of the danger, because he does not see it.', 'He is not afraid of the danger because he cannot see it.']),
			s('Se vi dezirus, vi certe povus helpi.', 'If you wished, you could certainly help.', ['Vi certe povus helpi, se vi dezirus.', 'Se vi dezirus, certe vi povus helpi.'], ['You could certainly help if you wished.', 'If you wanted to, you could certainly help.']),
			s('En la malliberejo oni ofte pensas pri libereco.', 'In prison people often think about freedom.', ['En la malliberejo oni pensas ofte pri libereco.', 'Oni ofte pensas pri libereco en la malliberejo.'], ['In prison one often thinks about freedom.', 'In prison you often think about freedom.']),
			s('Estu ĝentila al ĉiuj.', 'Be polite to everyone.', ['Al ĉiuj estu ĝentila.'], ['Be polite to everybody.', 'Be polite to all.']),
			s('Se ni ŝparos, ni povos aĉeti domon.', 'If we save, we will be able to buy a house.', ['Ni povos aĉeti domon, se ni ŝparos.'], ['If we save, we can buy a house.', 'If we save up, we will be able to buy a house.', 'We will be able to buy a house if we save.']),
			s('Ĉiuj respektas nian instruiston.', 'Everyone respects our teacher.', ['Nian instruiston respektas ĉiuj.'], ['Everybody respects our teacher.'])
		],
		speak: [
			s('Dankon! Ne dankinde.', "Thank you! You're welcome."),
			s('Kia beleco!', 'What beauty!'),
			s('Eble vi pravas.', 'Perhaps you are right.'),
			s('Tio estas komprenebla.', 'That is understandable.'),
			s('Certe, mi helpos vin!', 'Certainly, I will help you!'),
			s('La malnova urbo estas vidinda.', 'The old town is worth seeing.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 18
	{
		id: 'numbers', title: 'Numbers, amounts and the clock',
		aim: 'Count, say which one, what part and how many times, and tell the time.',
		explain: [
			'Thirteen words take you from nothing to 999,999. Tens and hundreds are written as one word (dudek, 20; tricent, 300) and the rest apart: tricent dudek kvin, 325. Numbers take no -j and no -n: mi havas tri katojn.',
			'The endings work as ever: tria, third; trie, thirdly. -on- is a part: duono, a half; kvarono, a quarter. -obl- is times over: duobla, double. -op- is so many together: duope, in twos.',
			'da joins an amount to what it is an amount of: glaso da akvo, kiom da kafo, multe da homoj. The thing after da has no -n. A bare number needs no da: cent homoj, but cento da homoj, since cento is a noun.',
			'The clock counts hours in order: kioma horo estas?, which hour is it? Estas la tria, it is three; la tria kaj dek, ten past three; la tria kaj duono, half past three. je is at: je la tria.',
			'je has no meaning of its own. It is there for when no other preposition fits, and time is its main use.',
			'antaŭ is before and also ago: antaŭ tri tagoj, three days ago. post is after and also in: post tri tagoj, in three days.'
		],
		roots: [
			['nul', 'zero'], ['unu', 'one'], ['du', 'two'], ['tri', 'three'], ['kvar', 'four'], ['kvin', 'five'], ['ses', 'six'], ['sep', 'seven'], ['ok', 'eight'], ['naŭ', 'nine'], ['dek', 'ten'], ['cent', 'hundred'], ['mil', 'thousand'],
			['da', 'of (after an amount)'], ['je', 'at (a time); when no other fits'], ['antaŭ', 'before, in front of; ago'], ['post', 'after, behind; in (so long)'],
			['jar', 'year'], ['monat', 'month'], ['semajn', 'week'], ['hor', 'hour'], ['minut', 'minute'], ['aĝ', 'age'], ['glas', 'glass (to drink from)']
		],
		affixes: [['on', 'suf', 'fraction'], ['obl', 'suf', 'times over'], ['op', 'suf', 'so many together']],
		words: [
			['unu', 'one'], ['du', 'two'], ['tri', 'three'], ['hor .o', 'hour'], ['ki -om .a', 'which (in a series)'], ['da', 'of (after an amount)'], ['glas .o', 'glass'], ['kvar', 'four'], ['je', 'at (a time)'], ['kvin', 'five'], ['antaŭ', 'before; ago'], ['jar .o', 'year'], ['dek', 'ten'], ['post', 'after; in'], ['minut .o', 'minute'],
			['nul', 'zero'], ['ses', 'six'], ['sep', 'seven'], ['ok', 'eight'], ['naŭ', 'nine'], ['cent', 'hundred'], ['mil', 'thousand'],
			['du dek', 'twenty'], ['tri dek', 'thirty'], ['kvin dek', 'fifty'], ['naŭ dek', 'ninety'], ['du cent', 'two hundred'], ['tri cent', 'three hundred'], ['cent .o', 'a hundred (as a group)'],
			['unu .a', 'first'], ['du .a', 'second'], ['tri .a', 'third'], ['kvin .a', 'fifth'], ['sep .a', 'seventh'], ['ok .a', 'eighth'], ['dek .a', 'tenth'], ['unu .e', 'firstly'], ['du -on .o', 'half'], ['kvar -on .o', 'quarter'], ['du -obl .a', 'double'], ['du -obl .e', 'twice as much'], ['du -op .e', 'in twos, as a pair'], ['tri -op .e', 'in threes'],
			['mal- antaŭ', 'behind'], ['antaŭ hieraŭ', 'the day before yesterday'], ['post morgaŭ', 'the day after tomorrow'], ['antaŭ .e', 'beforehand, earlier'], ['post .e', 'afterwards'],
			['monat .o', 'month'], ['semajn .o', 'week'], ['jar cent .o', 'century'], ['aĝ .o', 'age'], ['aĝ .i', 'to be (so old)']
		],
		sentences: [
			s('Kioma horo estas?', 'What time is it?', [], ['What is the time?']),
			s('Estas la sepa kaj duono.', 'It is half past seven.', ['Estas duono post la sepa.', 'Estas la sepa horo kaj duono.', 'Estas la sepa kaj tridek.'], ['It is seven thirty.', "It's half seven."]),
			s('La trajno alvenos je la oka.', 'The train will arrive at eight.', ['Je la oka alvenos la trajno.', 'La trajno alvenos je la oka horo.', 'Je la oka la trajno alvenos.'], ["The train will arrive at eight o'clock.", 'The train arrives at eight.']),
			s('Mi havas du fratojn kaj unu fratinon.', 'I have two brothers and one sister.', ['Mi havas unu fratinon kaj du fratojn.', 'Du fratojn kaj unu fratinon mi havas.'], ['I have two brothers and a sister.']),
			s('Donu al mi duonon de la pomo.', 'Give me half of the apple.', ['Donu duonon de la pomo al mi.', 'Duonon de la pomo donu al mi.'], ['Give me half the apple.']),
			s('Kiom da kafo vi trinkas ĉiutage?', 'How much coffee do you drink every day?', ['Kiom da kafo ĉiutage vi trinkas?', 'Kiom da kafo vi ĉiutage trinkas?'], ['How much coffee do you drink a day?', 'How much coffee do you drink each day?']),
			s('Mi trinkas multe da akvo.', 'I drink a lot of water.', ['Multe da akvo mi trinkas.'], ['I drink much water.', 'I drink lots of water.']),
			s('Semajno havas sep tagojn.', 'A week has seven days.', ['Sep tagojn havas semajno.']),
			s('Mia avino aĝas naŭdek jarojn.', 'My grandmother is ninety years old.', ['Naŭdek jarojn aĝas mia avino.'], ['My grandmother is ninety.']),
			s('Tio estas jam la tria fojo!', 'That is already the third time!', ['Jam estas la tria fojo!'], ['That is the third time already!']),
			s('Ili ĉiam venas duope.', 'They always come as a pair.', ['Ĉiam ili venas duope.', 'Duope ili ĉiam venas.'], ['They always come in twos.', 'They always come together, the two of them.']),
			s('Nun la pano kostas duoble.', 'Now bread costs twice as much.', ['La pano nun kostas duoble.', 'La pano kostas duoble nun.'], ['Bread now costs twice as much.', 'Now the bread costs double.', 'Now the bread costs twice as much.', 'Bread costs twice as much now.']),
			s('Antaŭ cent jaroj ĉi tie estis lago.', 'A hundred years ago there was a lake here.', ['Ĉi tie estis lago antaŭ cent jaroj.', 'Antaŭ cent jaroj estis lago ĉi tie.', 'Antaŭ jarcento ĉi tie estis lago.'], ['There was a lake here a hundred years ago.', 'A century ago there was a lake here.', 'One hundred years ago there was a lake here.']),
			s('La akvo bolos post kvin minutoj.', 'The water will boil in five minutes.', ['Post kvin minutoj la akvo bolos.', 'Post kvin minutoj bolos la akvo.'], ['In five minutes the water will boil.', 'The water will be boiling in five minutes.']),
			s('Mi lernas dek minutojn ĉiutage.', 'I study for ten minutes every day.', ['Ĉiutage mi lernas dek minutojn.', 'Dek minutojn ĉiutage mi lernas.', 'Mi ĉiutage lernas dek minutojn.'], ['I study ten minutes every day.', 'I learn for ten minutes every day.', 'Every day I study for ten minutes.', 'I study for ten minutes a day.']),
			s('Centoj da birdoj sidas sur la arboj.', 'Hundreds of birds are sitting in the trees.', ['Sur la arboj sidas centoj da birdoj.', 'Centoj da birdoj sidas en la arboj.'], ['Hundreds of birds sit in the trees.', 'Hundreds of birds are sitting on the trees.']),
			s('Malantaŭ la domo estas ĝardeno.', 'Behind the house there is a garden.', ['Estas ĝardeno malantaŭ la domo.', 'Ĝardeno estas malantaŭ la domo.'], ['There is a garden behind the house.', 'Behind the house is a garden.']),
			s('Ili alvenis antaŭhieraŭ kaj foriros postmorgaŭ.', 'They arrived the day before yesterday and will leave the day after tomorrow.', ['Antaŭhieraŭ ili alvenis kaj postmorgaŭ ili foriros.'], ['They came the day before yesterday and are leaving the day after tomorrow.', 'They arrived the day before yesterday and are leaving the day after tomorrow.']),
			s('Unue ni manĝu, poste ni laboru.', 'First let us eat, then let us work.', ['Ni unue manĝu, poste laboru.', 'Unue ni manĝu kaj poste ni laboru.'], ['First let us eat, afterwards let us work.', "First let's eat, then let's work.", "Let's eat first and work afterwards.", 'Let us eat first and work afterwards.']),
			s('Glason da akvo, mi petas.', 'A glass of water, please.', ['Mi petas glason da akvo.']),
			s('Jaro havas dek du monatojn.', 'A year has twelve months.', ['Dek du monatojn havas jaro.']),
			s('Nul kaj nul estas nul.', 'Zero and zero is zero.', [], ['Zero and zero are zero.', 'Zero plus zero is zero.'])
		],
		speak: [
			s('Unu, du, tri, kvar, kvin, ses, sep, ok, naŭ, dek.', 'One, two, three, four, five, six, seven, eight, nine, ten.'),
			s('Mil dankojn!', 'A thousand thanks!'),
			s('Je kioma horo vi vekiĝas?', 'What time do you wake up?'),
			s('Estas la kvina kaj dudek.', 'It is twenty past five.'),
			s('Mi aĝas tridek kvin jarojn.', 'I am thirty-five years old.'),
			s('Ĝis post du semajnoj!', 'See you in two weeks!')
		]
	},
	// ------------------------------------------------------------------------------------------------ 19
	{
		id: 'groups', title: 'Family, groups and leaders: bo-, pra-, eks-, ĉef-, -estr, -an, -id, -ism',
		aim: 'Name relations, members, heads, offspring and beliefs.',
		explain: [
			'bo- is by marriage: bopatro, father-in-law. pra- goes back or forward a generation, or far into the past: praavo, great-grandfather; pranepo, great-grandson; prahomo, early human. eks- is former: eksedzo, ex-husband.',
			'ĉef- is the main one: ĉefurbo, capital; ĉefstrato, high street. As a word of its own it is ĉefa, main. -estr- is the person in charge of it: urbestro, mayor; ŝipestro, captain; lernejestro, head teacher.',
			'-an- is a member or an inhabitant: klubano, club member; vilaĝano, villager. samideano, someone with the same idea, is what Esperantists have long called each other.',
			'-id- is the young of: kato and katido, kitten; bovo and bovido, calf. -ism- is a doctrine or movement, as in English.',
			'With these you have met every official prefix and nearly every suffix. The participles and the odd one, -um-, are all that is left.'
		],
		roots: [
			['famili', 'family'], ['nep', 'grandson'], ['kuz', 'cousin'], ['ŝip', 'ship'], ['ide', 'idea'], ['afer', 'thing, matter', 'a matter, not an object you can touch'], ['klub', 'club'], ['naci', 'nation'], ['popol', 'people, a people'], ['bov', 'ox, cow'], ['kok', 'cock, chicken'], ['ĉeval', 'horse'], ['elekt', 'choose, elect'], ['gvid', 'guide, lead'], ['ministr', 'minister (of state)'], ['histori', 'history, story'], ['sekv', 'follow', 'takes an object']
		],
		affixes: [['bo', 'pre', 'by marriage'], ['pra', 'pre', 'a generation further; of the distant past'], ['eks', 'pre', 'former'], ['ĉef', 'pre', 'chief, main'], ['estr', 'suf', 'head of it'], ['an', 'suf', 'member, inhabitant'], ['id', 'suf', 'offspring of'], ['ism', 'suf', 'doctrine, movement, way']],
		words: [
			['bo- patr .o', 'father-in-law'], ['bo- patr -in .o', 'mother-in-law'], ['bo- frat .o', 'brother-in-law'], ['pra- av .o', 'great-grandfather'], ['pra- ge- av .o .j', 'great-grandparents'], ['pra- nep .o', 'great-grandson'], ['pra- hom .o', 'early human'], ['pra- arb -ar .o', 'primeval forest'],
			['eks- edz .o', 'ex-husband'], ['eks- ministr .o', 'former minister'], ['ĉef- .a', 'main'], ['ĉef- urb .o', 'capital city'], ['ĉef- strat .o', 'high street'], ['ĉef- ministr .o', 'prime minister'],
			['ŝip -estr .o', 'captain'], ['urb -estr .o', 'mayor'], ['lern -ej -estr .o', 'head teacher'], ['-estr .o', 'boss, head'], ['klub -an .o', 'club member'], ['vilaĝ -an .o', 'villager'], ['urb -an .o', 'townsperson'], ['famili -an .o', 'family member'], ['sam ide -an .o', 'one who shares the idea, fellow Esperantist'],
			['kat -id .o', 'kitten'], ['hund -in .o', 'female dog'], ['hund -id .o', 'puppy'], ['bov -id .o', 'calf'], ['kok -id .o', 'chick'], ['reĝ -id .o', 'prince'], ['naci -ism .o', 'nationalism'], ['esperant -ism .o', 'the Esperanto movement'],
			['famili .o', 'family'], ['nep .o', 'grandson'], ['kuz .o', 'cousin'], ['ŝip .o', 'ship'], ['ide .o', 'idea'], ['afer .o', 'thing, matter'], ['klub .o', 'club'], ['naci .o', 'nation'], ['popol .o', 'a people'], ['bov .o', 'ox'], ['bov -in .o', 'cow'], ['kok .o', 'cock'], ['kok -in .o', 'hen'], ['ĉeval .o', 'horse'], ['elekt .i', 'to choose'], ['gvid .i', 'to guide, to lead'], ['ministr .o', 'minister'], ['histori .o', 'history, story'], ['sekv .i', 'to follow']
		],
		sentences: [
			s('Mia bopatrino estas lernejestro.', 'My mother-in-law is a head teacher.', ['Lernejestro estas mia bopatrino.'], ['My mother-in-law is a headteacher.', 'My mother-in-law is a school principal.', 'My mother-in-law is a headmistress.']),
			s('Nia hundino naskis kvin hundidojn.', 'Our female dog had five puppies.', ['Kvin hundidojn naskis nia hundino.'], ['Our dog had five puppies.', 'Our dog gave birth to five puppies.', 'Our dog has had five puppies.']),
			s('La bovino kaj la bovido staras sub la arbo.', 'The cow and the calf are standing under the tree.', ['Sub la arbo staras la bovino kaj la bovido.', 'La bovido kaj la bovino staras sub la arbo.'], ['The cow and calf are standing under the tree.', 'The cow and the calf stand under the tree.']),
			s('La ŝipestro neniam dormas longe.', 'The captain never sleeps long.', ['Neniam la ŝipestro dormas longe.', 'La ŝipestro neniam longe dormas.'], ['The captain never sleeps for long.']),
			s('La urbestro volas novan lernejon.', 'The mayor wants a new school.', ['Novan lernejon volas la urbestro.']),
			s('Kiu urbo estas la ĉefurbo de tiu lando?', 'Which city is the capital of that country?', ['Kiu estas la ĉefurbo de tiu lando?', 'Kio estas la ĉefurbo de tiu lando?'], ['What is the capital of that country?', 'What city is the capital of that country?', 'What is the capital city of that country?']),
			s('Miaj praavoj estis vilaĝanoj.', 'My great-grandfathers were villagers.', ['Vilaĝanoj estis miaj praavoj.']),
			s('Li estas eksministro; nun li vendas ĉevalojn.', 'He is a former minister; now he sells horses.', ['Li estas eksministro, sed nun li vendas ĉevalojn.'], ['He is an ex-minister; now he sells horses.', 'He is a former minister; he now sells horses.']),
			s('La reĝido forkuris sur blanka ĉevalo.', 'The prince ran away on a white horse.', ['Sur blanka ĉevalo forkuris la reĝido.'], ['The prince fled on a white horse.', 'The prince escaped on a white horse.']),
			s('Naciismo kaj esperantismo estas tre malsamaj ideoj.', 'Nationalism and Esperantism are very different ideas.', ['Esperantismo kaj naciismo estas tre malsamaj ideoj.']),
			s('Ĉiuj klubanoj elektis ŝin.', 'All the club members chose her.', ['Ŝin elektis ĉiuj klubanoj.'], ['All the club members elected her.', 'All the members of the club chose her.', 'All the members of the club elected her.']),
			s('La kokidoj sekvas la kokinon.', 'The chicks follow the hen.', ['La kokinon sekvas la kokidoj.'], ['The chicks are following the hen.']),
			s('La tuta familio sidas ĉe la tablo.', 'The whole family is sitting at the table.', ['Ĉe la tablo sidas la tuta familio.'], ['The whole family sits at the table.']),
			s('Nia kuzo gvidas la klubon jam dek jarojn.', 'Our cousin has been leading the club for ten years.', ['Jam dek jarojn nia kuzo gvidas la klubon.', 'Nia kuzo jam dek jarojn gvidas la klubon.'], ['Our cousin has led the club for ten years.', 'Our cousin has been running the club for ten years.']),
			s('Prahomoj loĝis en ĉi tiu arbaro.', 'Early humans lived in this forest.', ['En ĉi tiu arbaro loĝis prahomoj.', 'Prahomoj loĝis en tiu ĉi arbaro.'], ['Prehistoric people lived in this forest.', 'Early people lived in this forest.']),
			s('Mia nepo havas bonan ideon: ni aĉetu ĉevalon!', 'My grandson has a good idea: let us buy a horse!'),
			s('Kiu estas la estro ĉi tie?', 'Who is the boss here?', ['Kiu estas ĉi tie la estro?'], ['Who is in charge here?']),
			s('Tiu popolo havas longan historion.', 'That people has a long history.', ['Longan historion havas tiu popolo.'], ['That people have a long history.']),
			s('Ŝia eksedzo kaj ŝia edzo estas bonaj amikoj.', 'Her ex-husband and her husband are good friends.', ['Ŝia edzo kaj ŝia eksedzo estas bonaj amikoj.']),
			s('Tio estas alia afero.', 'That is another matter.', [], ['That is a different matter.', 'That is another thing.', 'That is a different thing.']),
			s('La ĉefa problemo estas la tempo.', 'The main problem is time.', ['La tempo estas la ĉefa problemo.'], ['The main problem is the time.', 'Time is the main problem.']),
			s('Karaj samideanoj, bonvolu sidiĝi.', 'Dear fellow Esperantists, please sit down.', ['Bonvolu sidiĝi, karaj samideanoj.'], ['Dear friends of the idea, please sit down.'])
		],
		speak: [
			s('Kiom da familianoj vi havas?', 'How many family members do you have?'),
			s('La katidoj ludas en la kuirejo.', 'The kittens are playing in the kitchen.'),
			s('Mia bofrato estas tre parolema.', 'My brother-in-law is very talkative.'),
			s('Tio estas bona ideo!', 'That is a good idea!'),
			s('Ni renkontis la urbestron sur la ĉefstrato.', 'We met the mayor on the high street.'),
			s('Diru al mi la tutan historion.', 'Tell me the whole story.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 20
	{
		id: 'relations', title: 'The rest of the prepositions',
		aim: 'Say through, across, between, around, because of, in spite of and the rest.',
		explain: [
			'Place: inter (between), tra (through), trans (on the other side of), apud (beside), ĉirkaŭ (around), super (above), ekster (outside), kontraŭ (against, opposite). As before, add -n to what follows when there is movement to that place: la kato saltis trans la muron. tra does without it.',
			'Time: dum is during, and before a sentence it is while: dum la nokto; dum vi dormis.',
			'Reasons and the like: pro (because of), malgraŭ (in spite of), laŭ (according to, along), krom (besides, or except), anstataŭ (instead of).',
			'pro looks back at a cause, por looks forward to a purpose. Mi venis pro vi: you are why I came. Mi venis por vi: I came to do you some good.',
			'krom can be besides or except, and the sentence tells you which. Ĉiuj venis krom vi is everyone except you.',
			'por and anstataŭ can stand before a bare verb: anstataŭ labori, instead of working.',
			'Like the first ones, these join on in front: eksterlando, abroad; internacia, international; ĉirkaŭiri, to go round.'
		],
		roots: [
			['inter', 'between, among'], ['tra', 'through'], ['trans', 'across, beyond'], ['apud', 'beside, near'], ['ĉirkaŭ', 'around, about'], ['super', 'above, over'], ['ekster', 'outside'], ['kontraŭ', 'against, opposite'], ['dum', 'during, while'], ['pro', 'because of'], ['malgraŭ', 'in spite of'], ['laŭ', 'according to, along'], ['krom', 'besides, except'], ['anstataŭ', 'instead of'],
			['pont', 'bridge'], ['mur', 'wall'], ['vetur', 'go by vehicle'], ['promen', 'go for a walk']
		],
		affixes: [],
		words: [
			['inter', 'between'], ['tra', 'through'], ['trans', 'across, beyond'], ['apud', 'beside'], ['ĉirkaŭ', 'around'], ['super', 'above'], ['ekster', 'outside'], ['kontraŭ', 'against'], ['dum', 'during, while'], ['pro', 'because of'], ['malgraŭ', 'in spite of'], ['laŭ', 'according to, along'], ['krom', 'besides, except'], ['anstataŭ', 'instead of'],
			['ekster land .e', 'abroad'], ['ekster .e', 'outside'], ['ekster .e .n', 'outwards, to the outside'], ['inter naci .a', 'international'], ['ĉirkaŭ ir .i', 'to go round'], ['tra leg .i', 'to read through'], ['trans don .i', 'to hand over'], ['kontraŭ .a', 'opposite'], ['apud .a', 'neighbouring'], ['anstataŭ .i', 'to replace, stand in for'], ['inter temp .e', 'meanwhile'],
			['pont .o', 'bridge'], ['mur .o', 'wall'], ['vetur .i', 'to go (by vehicle)'], ['vetur -il .o', 'vehicle'], ['promen .i', 'to go for a walk']
		],
		sentences: [
			s('Ni promenis tra la arbaro.', 'We walked through the forest.', ['Tra la arbaro ni promenis.'], ['We went for a walk through the forest.', 'We strolled through the forest.', 'We walked through the wood.']),
			s('La kato saltis trans la muron.', 'The cat jumped over the wall.', ['Trans la muron saltis la kato.', 'La kato saltis super la muron.']),
			s('Mi sidas inter miaj gepatroj.', 'I am sitting between my parents.', ['Inter miaj gepatroj mi sidas.'], ['I sit between my parents.']),
			s('Pro la pluvo ni restis hejme.', 'Because of the rain we stayed at home.', ['Ni restis hejme pro la pluvo.'], ['We stayed at home because of the rain.', 'We stayed home because of the rain.']),
			s('Neĝis dum la nokto.', 'It snowed during the night.', ['Dum la nokto neĝis.'], ['During the night it snowed.', 'It snowed in the night.']),
			s('Malgraŭ la vento ŝi veturis al la urbo.', 'In spite of the wind she drove to the town.', ['Ŝi veturis al la urbo malgraŭ la vento.', 'Al la urbo ŝi veturis malgraŭ la vento.'], ['Despite the wind she drove to the town.', 'She drove to the town in spite of the wind.', 'She drove to town despite the wind.', 'Despite the wind she drove to town.']),
			s('Laŭ mia patrino, ĉiu problemo estas solvebla.', 'According to my mother, every problem can be solved.', ['Ĉiu problemo estas solvebla, laŭ mia patrino.'], ['According to my mother, every problem is solvable.']),
			s('La infanoj kuras ĉirkaŭ la tablo.', 'The children are running around the table.', ['Ĉirkaŭ la tablo kuras la infanoj.'], ['The children run around the table.', 'The children are running round the table.']),
			s('Apud la rivero staras malnova domo.', 'Beside the river stands an old house.', ['Malnova domo staras apud la rivero.', 'Staras malnova domo apud la rivero.'], ['An old house stands beside the river.', 'An old house stands by the river.', 'By the river stands an old house.']),
			s('Anstataŭ labori, li ludas kun la hundido.', 'Instead of working, he plays with the puppy.', ['Li ludas kun la hundido anstataŭ labori.'], ['Instead of working, he is playing with the puppy.', 'He is playing with the puppy instead of working.', 'He plays with the puppy instead of working.']),
			s('Ĉiuj venis krom vi.', 'Everyone came except you.', ['Krom vi ĉiuj venis.', 'Ĉiuj krom vi venis.'], ['Everybody came except you.', 'Everyone came but you.']),
			s('Ni veturis laŭ la rivero ĝis la maro.', 'We drove along the river to the sea.', ['Laŭ la rivero ni veturis ĝis la maro.'], ['We drove along the river as far as the sea.', 'We travelled along the river to the sea.', 'We drove along the river until the sea.']),
			s('Super la ponto flugas du blankaj birdoj.', 'Two white birds are flying above the bridge.', ['Du blankaj birdoj flugas super la ponto.'], ['Above the bridge two white birds are flying.', 'Two white birds are flying over the bridge.', 'Two white birds fly over the bridge.']),
			s('Dum vi dormis, la tuta urbo brulis.', 'While you were sleeping, the whole town was burning.', ['La tuta urbo brulis, dum vi dormis.'], ['While you slept, the whole city burned.', 'While you were asleep, the whole town was burning.', 'While you were sleeping, the whole city was burning.', 'While you were sleeping, the whole town burned.']),
			s('Mia filino loĝas eksterlande.', 'My daughter lives abroad.', ['Eksterlande loĝas mia filino.'], ['My daughter is living abroad.']),
			s('Esperanto estas internacia lingvo.', 'Esperanto is an international language.', ['Internacia lingvo estas Esperanto.']),
			s('Krom hundo ni havas tri katojn.', 'Besides a dog we have three cats.', ['Ni havas tri katojn krom hundo.'], ['We have three cats besides a dog.', 'As well as a dog we have three cats.', 'We have three cats as well as a dog.']),
			s('Mi venis pro vi, ne pro la manĝaĵo.', 'I came because of you, not because of the food.', ['Pro vi mi venis, ne pro la manĝaĵo.']),
			s('Ĉu vi estas por aŭ kontraŭ tiu ideo?', 'Are you for or against that idea?', ['Ĉu vi estas kontraŭ aŭ por tiu ideo?']),
			s('Transdonu ĉi tion al via estro.', 'Hand this over to your boss.', ['Ĉi tion transdonu al via estro.', 'Transdonu al via estro ĉi tion.'], ['Pass this on to your boss.', 'Give this to your boss.'])
		],
		speak: [
			s('La vendejo estas trans la strato.', 'The shop is across the street.'),
			s('Ni iru eksteren!', 'Let us go outside!'),
			s('Laŭ mi, vi pravas.', 'In my view, you are right.'),
			s('Mi vojaĝos dum tri semajnoj.', 'I will travel for three weeks.'),
			s('Pro kio vi ploras?', 'What are you crying about?'),
			s('La kafejo estas inter la preĝejo kaj la ponto.', 'The café is between the church and the bridge.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 21
	{
		id: 'compare', title: 'More than, one\'s own, and the one who',
		aim: 'Compare things, tell his from his own, and join sentences with kiu.',
		explain: [
			'pli is more and plej is most; ol is than. pli alta ol, taller than; la plej alta el, the tallest of. Less and least are malpli and malplej. There are no special forms: pli bona, better; la plej bona, best.',
			'ju and des go as a pair: ju pli mi lernas, des pli mi komprenas, the more I learn, the more I understand.',
			'si points back to whoever the sentence is about, for he, she, it and they. Ŝi amas sin, she loves herself. sia is one\'s own: li perdis sian ŝlosilon is his own key; li perdis lian ŝlosilon is another man\'s. It can never be, or be part of, the subject: lia frato venis, not sia frato.',
			'With mi, ni and vi there is nothing to confuse, so nothing changes: mi lavas min, mia ŝlosilo.',
			'mem stresses, but is not the object by itself: mi mem faris ĝin, I made it myself; konu vin mem, know yourself.',
			'kiu joins on a sentence that says more about a person or thing: la viro, kiu venis. It takes -n if it is the object there: la libro, kiun mi legis. It takes -j if there are several. English may leave out "that"; Esperanto never does. Put a comma before it.'
		],
		roots: [
			['pli', 'more'], ['plej', 'most'], ['ol', 'than'], ['ju', 'the (more), first half of the pair'], ['des', 'the (more), second half of the pair'], ['si', 'himself, herself, itself, themselves'], ['mem', 'self (for stress)'], ['kvankam', 'although'], ['tro', 'too (much)'], ['preskaŭ', 'almost'],
			['larĝ', 'wide'], ['pez', 'weigh', 'peza is heavy'], ['profund', 'deep'], ['simil', 'similar'], ['klar', 'clear'], ['opini', 'be of the opinion'], ['prefer', 'prefer'], ['ŝajn', 'seem'], ['lav', 'wash', 'takes an object']
		],
		affixes: [],
		words: [
			['pli', 'more'], ['plej', 'most'], ['ol', 'than'], ['ju', 'the (more) ...'], ['des', '... the (more)'], ['mal- pli', 'less'], ['mal- plej', 'least'], ['si .n', 'himself, herself, itself, themselves'], ['si .a', "his, her, its, their own"], ['mem', 'self'], ['kvankam', 'although'], ['tro', 'too'], ['preskaŭ', 'almost'],
			['larĝ .a', 'wide'], ['mal- larĝ .a', 'narrow'], ['pez .a', 'heavy'], ['mal- pez .a', 'light'], ['profund .a', 'deep'], ['simil .a', 'similar'], ['klar .a', 'clear'], ['klar -ig .i', 'to explain'], ['opini .o', 'opinion'], ['opini .i', 'to be of the opinion'], ['prefer .i', 'to prefer'], ['ŝajn .i', 'to seem'], ['lav .i', 'to wash (something)'], ['pli bon -ig .i', 'to improve'], ['mem star .a', 'independent'], ['perd -iĝ .i', 'to get lost']
		],
		sentences: [
			s('Mia hundo estas pli granda ol via.', 'My dog is bigger than yours.', ['Pli granda ol via estas mia hundo.'], ['My dog is larger than yours.']),
			s('Ŝi estas la plej juna el la gefratoj.', 'She is the youngest of the brothers and sisters.', ['Ŝi estas la plej juna inter la gefratoj.', 'El la gefratoj ŝi estas la plej juna.'], ['She is the youngest of the siblings.', 'She is the youngest sibling.']),
			s('Ju pli mi lernas, des pli mi komprenas.', 'The more I learn, the more I understand.', ['Des pli mi komprenas, ju pli mi lernas.']),
			s('Li amas nur sin mem.', 'He loves only himself.', ['Nur sin mem li amas.', 'Li nur sin mem amas.'], ['He only loves himself.']),
			s('Li perdis sian monujon, kaj ŝi trovis ĝin.', 'He lost his wallet, and she found it.', ['Li perdis sian monujon, kaj ŝi ĝin trovis.', 'Sian monujon li perdis, kaj ŝi trovis ĝin.'], ['He lost his purse, and she found it.']),
			s('La knabino vidis sian patrinon kaj ŝian amikon.', "The girl saw her mother and her mother's friend.", ['Sian patrinon kaj ŝian amikon vidis la knabino.'], ["The girl saw her own mother and her mother's friend."]),
			s('Via libro estas pli peza ol mia hundo!', 'Your book is heavier than my dog!', ['Pli peza ol mia hundo estas via libro!']),
			s('La viro, kiu loĝas apud ni, havas tri ĉevalojn.', 'The man who lives next to us has three horses.', ['Tri ĉevalojn havas la viro, kiu loĝas apud ni.', 'La viro, kiu apud ni loĝas, havas tri ĉevalojn.'], ['The man who lives beside us has three horses.', 'The man who lives next door to us has three horses.', 'The man that lives next to us has three horses.']),
			s('La libro, kiun mi legas, estas tro longa.', 'The book I am reading is too long.', ['Tro longa estas la libro, kiun mi legas.'], ['The book that I am reading is too long.', 'The book which I am reading is too long.']),
			s('Jen la knabino, kies kato perdiĝis.', 'Here is the girl whose cat got lost.', [], ["Here's the girl whose cat got lost.", 'This is the girl whose cat got lost.', 'Here is the girl whose cat has got lost.']),
			s('La rivero estas pli larĝa ol profunda.', 'The river is wider than it is deep.', ['Pli larĝa ol profunda estas la rivero.'], ['The river is more wide than deep.']),
			s('Tio, kion vi diris, estas tute klara.', 'What you said is quite clear.', ['Tute klara estas tio, kion vi diris.'], ['What you said is completely clear.', 'What you said is entirely clear.', 'What you said is perfectly clear.']),
			s('Kvankam mi estas laca, mi legos ankoraŭ iom.', 'Although I am tired, I will read a little more.', ['Mi legos ankoraŭ iom, kvankam mi estas laca.', 'Kvankam mi estas laca, mi ankoraŭ iom legos.'], ['Although I am tired, I will read a bit more.', 'Though I am tired, I will read a little more.', 'I will read a little more although I am tired.']),
			s('Ŝajnas, ke pluvos.', 'It seems that it will rain.', [], ['It seems it will rain.', 'It looks like it will rain.', 'It looks like rain.', 'It seems it is going to rain.']),
			s('Laŭ mia opinio, tio estas la plej bela vorto.', 'In my opinion, that is the most beautiful word.', ['Tio estas laŭ mia opinio la plej bela vorto.', 'Tio estas la plej bela vorto, laŭ mia opinio.']),
			s('Hodiaŭ estas malpli varme ol hieraŭ.', 'It is less warm today than yesterday.', ['Estas malpli varme hodiaŭ ol hieraŭ.'], ['Today is less warm than yesterday.', 'Today it is less warm than yesterday.']),
			s('Tiuj vortoj estas similaj, sed ne samaj.', 'Those words are similar but not the same.', ['Tiuj vortoj ne estas samaj, sed similaj.']),
			s('Preskaŭ ĉiuj jam foriris.', 'Almost everyone has already left.', ['Jam foriris preskaŭ ĉiuj.', 'Jam preskaŭ ĉiuj foriris.'], ['Almost everyone has left already.', 'Nearly everyone has already left.', 'Almost everybody has already left.', 'Almost everyone has already gone.']),
			s('La urbo, en kiu mi naskiĝis, estas ĉe la maro.', 'The town where I was born is by the sea.', ['La urbo, kie mi naskiĝis, estas ĉe la maro.', 'Ĉe la maro estas la urbo, en kiu mi naskiĝis.'], ['The town in which I was born is by the sea.', 'The town I was born in is by the sea.', 'The city where I was born is by the sea.']),
			s('La kato lavas sin, kaj la infanoj lavas la hundon.', 'The cat is washing itself, and the children are washing the dog.', ['La kato sin lavas, kaj la infanoj lavas la hundon.'], ['The cat washes itself, and the children wash the dog.']),
			s('Mi preferas malgrandan domon kun granda ĝardeno.', 'I prefer a small house with a big garden.', ['Malgrandan domon kun granda ĝardeno mi preferas.'], ['I prefer a small house with a large garden.']),
			s('Ĉu vi mem kuiris ĉi tion?', 'Did you cook this yourself?', ['Ĉu vi kuiris ĉi tion mem?', 'Ĉu ĉi tion vi mem kuiris?', 'Ĉu vi mem kuiris tion ĉi?'], ['Did you make this yourself?', 'Have you cooked this yourself?'])
		],
		speak: [
			s('Tio estas multe pli bona.', 'That is much better.'),
			s('Li ĉiam parolas pri si mem.', 'He always talks about himself.'),
			s('Ju pli rapide, des pli bone.', 'The faster the better.'),
			s('Tio estas la plej bona supo en la mondo.', 'That is the best soup in the world.'),
			s('Kiu estas la homo, kiun vi salutis?', 'Who is the person you greeted?'),
			s('La vojo ŝajnas pli longa vespere.', 'The road seems longer in the evening.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 22
	{
		id: 'doing', title: 'Doing, having done, about to do: -ant, -int, -ont',
		aim: 'Describe someone by what they are doing, have done or are about to do.',
		explain: [
			'You know the vowels already: a for now, i for past, o for to come. Put them before -nt- and the verb becomes a describing part: leganta, reading; leginta, having read; legonta, about to read.',
			'With -a they describe a thing: dormanta kato, a sleeping cat; la venonta semajno, next week; la pasinta jaro, last year.',
			'With -o they are a person: lernanto, a learner; komencanto, a beginner; parolanto, a speaker; gajninto, a winner. Doktoro Esperanto was the pen name on the first book of the language: Dr One-who-hopes, from esperi.',
			'With -e they set the scene, and it is the subject of the sentence who does it: ridante, ŝi malfermis la leteron, laughing, she opened the letter; fininte la laboron, li ripozis, having finished the work, he rested.',
			'They can follow esti: ŝi estis foririnta, she had left. Use this only when the order of events would not be clear. Esperanto prefers the simple verb, so I am reading is just mi legas, not mi estas leganta.'
		],
		roots: [
			['esper', 'hope'], ['batal', 'fight'], ['gajn', 'win, gain'], ['rakont', 'tell (a story)'], ['silent', 'be silent'], ['ripoz', 'rest'], ['vizit', 'visit'], ['ĉes', 'stop, cease', 'no object'], ['erar', 'make a mistake'], ['aper', 'appear'], ['pas', 'pass, go by', 'no object'], ['sukces', 'succeed'], ['paŝ', 'step'], ['sonĝ', 'dream (asleep)', 'to daydream is rev-'], ['last', 'last, final'], ['subit', 'sudden']
		],
		affixes: [['ant', 'suf', 'doing it now'], ['int', 'suf', 'having done it'], ['ont', 'suf', 'about to do it']],
		words: [
			['lern -ant .o', 'learner, pupil'], ['esper .i', 'to hope'], ['komenc -ant .o', 'beginner'], ['dorm -ant .a', 'sleeping'], ['ven -ont .a', 'next, coming'], ['vizit .i', 'to visit'], ['pas -int .a', 'last, past'], ['sukces .i', 'to succeed'], ['gajn .i', 'to win'], ['gajn -int .o', 'winner'],
			['esper .o', 'hope'], ['batal .i', 'to fight'], ['rakont .i', 'to tell'], ['rakont .o', 'story'], ['silent .i', 'to be silent'], ['silent .o', 'silence'], ['ripoz .i', 'to rest'], ['ĉes .i', 'to stop'], ['erar .i', 'to make a mistake'], ['erar .o', 'mistake'], ['aper .i', 'to appear'], ['mal- aper .i', 'to disappear'], ['pas .i', 'to pass'], ['paŝ .o', 'step'], ['sonĝ .i', 'to dream'], ['sonĝ .o', 'dream'], ['last .a', 'last'], ['subit .e', 'suddenly'],
			['fal -ant .a', 'falling'], ['pas -int -ec .o', 'the past'], ['est -ont -ec .o', 'the future'], ['est -ant -ec .o', 'the present'],
			['parol -ant .o', 'speaker'], ['loĝ -ant .o', 'inhabitant'], ['vojaĝ -ant .o', 'traveller'], ['aŭskult -ant .o', 'listener'], ['mort -int .o', 'dead person'],
			['rid -ant .e', 'while laughing'], ['fin -int .e', 'having finished'], ['for ir -int .a', 'gone, having left'], ['for ir -ont .a', 'about to leave']
		],
		sentences: [
			s('La dormanta kato aŭdas ĉion.', 'The sleeping cat hears everything.', ['Ĉion aŭdas la dormanta kato.']),
			s('Mi estas komencanto, sed mi jam parolas.', 'I am a beginner, but I already speak.', ['Mi estas komencanto, sed jam mi parolas.'], ['I am a beginner, but I can already speak.', 'I am a beginner, but I am already speaking.']),
			s('Ridante, ŝi malfermis la leteron.', 'Laughing, she opened the letter.', ['Ŝi ridante malfermis la leteron.', 'Ŝi malfermis la leteron ridante.'], ['She opened the letter laughing.', 'She laughed as she opened the letter.']),
			s('Fininte la laboron, li ripozis.', 'Having finished the work, he rested.', ['Li ripozis, fininte la laboron.'], ['After finishing the work, he rested.', 'When he had finished the work, he rested.', 'Having finished his work, he rested.']),
			s('Kiam mi alvenis, ŝi jam estis foririnta.', 'When I arrived, she had already left.', ['Kiam mi alvenis, ŝi jam foriris.', 'Ŝi jam estis foririnta, kiam mi alvenis.', 'Kiam mi alvenis, ŝi estis jam foririnta.'], ['When I arrived, she had already gone.', 'She had already left when I arrived.']),
			s('La venontan semajnon ni vizitos miajn gepatrojn.', 'Next week we will visit my parents.', ['Ni vizitos miajn gepatrojn la venontan semajnon.', 'Venontan semajnon ni vizitos miajn gepatrojn.', 'En la venonta semajno ni vizitos miajn gepatrojn.'], ['We will visit my parents next week.', 'We are visiting my parents next week.']),
			s('En la pasinta jaro li legis nur unu libron.', 'Last year he read only one book.', ['La pasintan jaron li legis nur unu libron.', 'Li legis nur unu libron en la pasinta jaro.', 'Li legis nur unu libron la pasintan jaron.'], ['He read only one book last year.', 'Last year he only read one book.']),
			s('Mi esperas, ke vi sukcesos.', 'I hope that you will succeed.', [], ['I hope you will succeed.', 'I hope you succeed.']),
			s('Ne veku dormantan hundon.', 'Do not wake a sleeping dog.', ['Dormantan hundon ne veku.'], ['Do not wake up a sleeping dog.', 'Let sleeping dogs lie.']),
			s('La loĝantoj de la vilaĝo silentis.', 'The inhabitants of the village were silent.', ['Silentis la loĝantoj de la vilaĝo.'], ['The inhabitants of the village kept silent.', 'The people of the village were silent.', 'The residents of the village were silent.']),
			s('La lasta gajninto estis mia bofrato.', 'The last winner was my brother-in-law.', ['Mia bofrato estis la lasta gajninto.']),
			s('Mi estis forironta, kiam la knabo ekkriis.', 'I was about to leave when the boy cried out.', ['Kiam la knabo ekkriis, mi estis forironta.'], ['I was about to go when the boy cried out.', 'I was about to leave when the boy shouted.']),
			s('La du fratoj ĉiam batalas pri nenio.', 'The two brothers always fight about nothing.', ['Ĉiam la du fratoj batalas pri nenio.', 'La du fratoj batalas ĉiam pri nenio.'], ['The two brothers are always fighting about nothing.', 'The two brothers are always fighting over nothing.', 'The two brothers always fight over nothing.']),
			s('La suno malaperis malantaŭ la monto.', 'The sun disappeared behind the mountain.', ['Malantaŭ la monto malaperis la suno.', 'Malaperis la suno malantaŭ la monto.'], ['The sun vanished behind the mountain.']),
			s('Subite la pluvo ĉesis.', 'Suddenly the rain stopped.', ['La pluvo subite ĉesis.', 'La pluvo ĉesis subite.', 'Subite ĉesis la pluvo.'], ['The rain suddenly stopped.', 'The rain stopped suddenly.']),
			s('Mia avino rakontis al ni pri sia juneco.', 'My grandmother told us about her youth.', ['Mia avino al ni rakontis pri sia juneco.', 'Pri sia juneco mia avino rakontis al ni.'], ['My grandmother told us about when she was young.', 'My grandma told us about her youth.']),
			s('Ŝi sonĝis, ke ŝi flugas.', 'She dreamed that she was flying.', [], ['She dreamt that she was flying.', 'She dreamed she was flying.', 'She dreamt she was flying.']),
			s('Unu eraro ne estas la fino de la mondo.', 'One mistake is not the end of the world.', ['Eraro ne estas la fino de la mondo.'], ['A mistake is not the end of the world.']),
			s('Kiu parolas pri la estonteco, tiu ofte eraras.', 'Whoever talks about the future is often wrong.', ['Tiu, kiu parolas pri la estonteco, ofte eraras.'], ['Anyone who talks about the future is often wrong.', 'Whoever speaks about the future is often wrong.', 'Those who talk about the future are often wrong.']),
			s('Lacaj vojaĝantoj sidis apud la fajro kaj rakontis historiojn.', 'Tired travellers sat by the fire and told stories.', ['Apud la fajro sidis lacaj vojaĝantoj kaj rakontis historiojn.'], ['Tired travellers sat beside the fire and told stories.', 'Tired travelers sat by the fire and told stories.', 'Tired travellers were sitting by the fire and telling stories.']),
			s('Paŝo post paŝo ni sukcesos.', 'Step by step we will succeed.', ['Ni sukcesos paŝo post paŝo.'], ['We will succeed step by step.'])
		],
		speak: [
			s('Ĝis la venonta semajno!', 'Until next week!'),
			s('Mi esperas, ke vi fartas bone.', 'I hope that you are well.'),
			s('Pardonu, mi eraris.', 'Sorry, I made a mistake.'),
			s('Ĉu vi konas la parolanton?', 'Do you know the speaker?'),
			s('La falantaj neĝeroj silentas.', 'The falling snowflakes are silent.'),
			s('Ni ripozu iom.', 'Let us rest a little.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 23
	{
		id: 'done', title: 'Being done, done, to be done: -at, -it, -ot',
		aim: 'Describe a thing by what is done to it, and say by whom.',
		explain: [
			'Take away the n and the view turns round. leganta is reading; legata is being read. The vowels are the same: -at- is being done, -it- is done, -ot- is still to be done. Only verbs that take an object have these.',
			'La pordo estas fermita, the door is closed: someone closed it and it stays so. La ponto estas konstruata, the bridge is being built: work goes on. By is de: skribita de mia avino.',
			'The tense of esti says when, the vowel says how far along: estis konstruata, was being built; estis konstruita, was built, the work complete.',
			'A state you put something in, or keep it in, takes no -n, because it is not part of the thing: tenu la pordon malfermita, keep the door open. La malfermitan pordon would be the door that is open already.',
			'With -o it is the person it happens to: konato, someone who is known, an acquaintance; invitito, a guest; vundito, a casualty.',
			'English leans on the passive, Esperanto does not. Before you reach for it, try oni (oni kaptis lin, he was caught), a change of order with -n (la leteron skribis mia avino), or -iĝ- (la pordo fermiĝis).'
		],
		roots: [
			['konstru', 'build'], ['detru', 'destroy'], ['invent', 'invent'], ['akcept', 'accept'], ['kapt', 'catch'], ['ten', 'hold, keep'], ['vund', 'wound, injure'], ['ŝtel', 'steal'], ['traduk', 'translate'], ['verk', 'write (a work)'], ['pentr', 'paint (a picture)'], ['plant', 'plant'], ['kaŝ', 'hide', 'takes an object'], ['invit', 'invite'], ['prepar', 'prepare'], ['tuj', 'at once'], ['ofic', 'office, post']
		],
		affixes: [['at', 'suf', 'being done'], ['it', 'suf', 'done'], ['ot', 'suf', 'still to be done']],
		words: [
			['konstru .i', 'to build'], ['konstru -aĵ .o', 'building'], ['konstru -at .a', 'being built'], ['konstru -it .a', 'built'], ['detru .i', 'to destroy'], ['detru -it .a', 'destroyed'], ['invent .i', 'to invent'], ['invent -it .a', 'invented'], ['akcept .i', 'to accept'], ['akcept -it .a', 'accepted'], ['kapt .i', 'to catch'], ['ten .i', 'to hold, to keep'], ['kapt -it .a', 'caught'], ['vund .i', 'to injure'], ['vund -it .o', 'casualty, injured person'],
			['ŝtel .i', 'to steal'], ['ŝtel -it .a', 'stolen'], ['ŝtel -ist .o', 'thief'], ['traduk .i', 'to translate'], ['traduk -it .a', 'translated'], ['traduk -ist .o', 'translator'], ['verk .o', 'work (of art, of writing)'], ['verk -ist .o', 'writer'], ['pentr .i', 'to paint'], ['pentr -aĵ .o', 'painting'], ['pentr -ist .o', 'painter'], ['plant .i', 'to plant'], ['plant -it .a', 'planted'], ['kaŝ .i', 'to hide (something)'], ['kaŝ -it .a', 'hidden'], ['invit .i', 'to invite'], ['invit -it .o', 'guest'], ['prepar .i', 'to prepare'], ['prepar -it .a', 'prepared, ready'],
			['kon -at .a', 'known, well-known'], ['ne kon -at .a', 'unknown'], ['kon -at .o', 'acquaintance'], ['am -at .o', 'beloved'], ['ŝat -at .a', 'liked, popular'], ['ferm -it .a', 'closed'], ['mal- ferm -it .a', 'open'], ['romp -it .a', 'broken'], ['skrib -it .a', 'written'], ['perd -it .a', 'lost'], ['forges -it .a', 'forgotten'], ['far -ot .a', 'to be done'], ['tuj', 'at once'], ['ofic -ej .o', 'office'], ['ofic -ist .o', 'office worker, official']
		],
		sentences: [
			s('La oficejo estas fermita hodiaŭ.', 'The office is closed today.', ['Hodiaŭ la oficejo estas fermita.', 'La oficejo hodiaŭ estas fermita.', 'Fermita estas la oficejo hodiaŭ.'], ['Today the office is closed.']),
			s('La ponto estis konstruita antaŭ cent jaroj.', 'The bridge was built a hundred years ago.', ['Antaŭ cent jaroj la ponto estis konstruita.', 'Antaŭ cent jaroj oni konstruis la ponton.', 'Oni konstruis la ponton antaŭ cent jaroj.'], ['The bridge was built one hundred years ago.', 'The bridge was built a century ago.']),
			s('La nova lernejo ankoraŭ estas konstruata.', 'The new school is still being built.', ['Ankoraŭ estas konstruata la nova lernejo.', 'La nova lernejo estas ankoraŭ konstruata.', 'Oni ankoraŭ konstruas la novan lernejon.']),
			s('La letero estis skribita de mia avino.', 'The letter was written by my grandmother.', ['Skribita de mia avino estis la letero.', 'La leteron skribis mia avino.']),
			s('La libro estas tradukita en dudek lingvojn.', 'The book has been translated into twenty languages.', ['En dudek lingvojn estas tradukita la libro.', 'Oni tradukis la libron en dudek lingvojn.'], ['The book is translated into twenty languages.']),
			s('La ŝtelisto estis tuj kaptita.', 'The thief was caught at once.', ['La ŝtelisto tuj estis kaptita.', 'Oni tuj kaptis la ŝteliston.', 'La ŝteliston oni tuj kaptis.', 'Tuj estis kaptita la ŝtelisto.'], ['The thief was caught immediately.', 'The thief was immediately caught.']),
			s('Sub la tablo kuŝas rompita telero.', 'Under the table lies a broken plate.', ['Rompita telero kuŝas sub la tablo.'], ['A broken plate is lying under the table.', 'A broken plate lies under the table.', 'Under the table there is a broken plate.']),
			s('Li estas konata pentristo.', 'He is a well-known painter.', ['Konata pentristo li estas.'], ['He is a famous painter.', 'He is a known painter.']),
			s('Hieraŭ mi renkontis malnovan konaton.', 'Yesterday I met an old acquaintance.', ['Mi renkontis malnovan konaton hieraŭ.', 'Mi hieraŭ renkontis malnovan konaton.', 'Malnovan konaton mi renkontis hieraŭ.'], ['I met an old acquaintance yesterday.']),
			s('La vunditoj tuj ricevis helpon.', 'The injured received help at once.', ['Tuj ricevis helpon la vunditoj.', 'La vunditoj ricevis helpon tuj.'], ['The injured got help immediately.', 'The injured people received help at once.', 'The casualties received help at once.', 'The injured received help immediately.']),
			s('La mono estis kaŝita malantaŭ la pentraĵo.', 'The money was hidden behind the painting.', ['Malantaŭ la pentraĵo estis kaŝita la mono.', 'Kaŝita malantaŭ la pentraĵo estis la mono.'], ['The money had been hidden behind the painting.']),
			s('La laboro farota estas longa.', 'The work to be done is long.', ['La farota laboro estas longa.', 'Longa estas la laboro farota.'], ['The work that is to be done is long.']),
			s('Forgesita kafo estas malvarma kafo.', 'Forgotten coffee is cold coffee.', ['Malvarma kafo estas forgesita kafo.']),
			s('Ĉi tiu arbo estis plantita de mia praavo.', 'This tree was planted by my great-grandfather.', ['Tiu ĉi arbo estis plantita de mia praavo.', 'Ĉi tiun arbon plantis mia praavo.', 'Mia praavo plantis ĉi tiun arbon.']),
			s('Ĉu ĉiuj invititoj jam alvenis?', 'Have all the guests arrived already?', ['Ĉu jam alvenis ĉiuj invititoj?', 'Ĉu ĉiuj invititoj alvenis jam?'], ['Have all the guests already arrived?', 'Have all the guests arrived yet?', 'Have all the guests arrived?']),
			s('Mi amas kaj estas amata.', 'I love and am loved.', [], ['I love and I am loved.']),
			s('La manĝaĵo estas preparita; venu al la tablo!', 'The food is ready; come to the table!', ['Venu al la tablo; la manĝaĵo estas preparita!'], ['The food is prepared; come to the table!']),
			s('Nekonata verkisto skribis tiun kanton.', 'An unknown writer wrote that song.', ['Tiun kanton skribis nekonata verkisto.', 'Tiu kanto estis skribita de nekonata verkisto.'], ['That song was written by an unknown writer.']),
			s('La tuta urbo estis detruita en unu nokto.', 'The whole town was destroyed in one night.', ['En unu nokto la tuta urbo estis detruita.', 'En unu nokto estis detruita la tuta urbo.'], ['The whole city was destroyed in one night.', 'In one night the whole town was destroyed.', 'The entire town was destroyed in one night.']),
			s('Ĉu ili akceptis vian inviton?', 'Did they accept your invitation?', ['Ĉu vian inviton ili akceptis?'], ['Have they accepted your invitation?']),
			s('Tenu la pordon malfermita, mi petas.', 'Hold the door open, please.', [], ['Keep the door open, please.', 'Please hold the door open.', 'Please keep the door open.']),
			s('Kiu inventis la fenestron?', 'Who invented the window?', ['Kiu la fenestron inventis?']),
			s('La pordo estis malfermita, sed neniu estis hejme.', 'The door was open, but nobody was at home.', ['Malfermita estis la pordo, sed neniu estis hejme.', 'La pordo estis malfermita, sed hejme estis neniu.'], ['The door was open, but no one was at home.', 'The door was open, but nobody was home.', 'The door was open, but no one was home.'])
		],
		speak: [
			s('La necesejo estas fermita.', 'The toilet is closed.'),
			s('Mia aŭto estis ŝtelita!', 'My car has been stolen!'),
			s('Vi estas invitita!', 'You are invited!'),
			s('Tiu kafejo estas tre ŝatata.', 'That café is very popular.'),
			s('Kiu pentris ĉi tiun pentraĵon?', 'Who painted this painting?'),
			s('Mi venos tuj.', 'I am coming right away.')
		]
	},
	// ------------------------------------------------------------------------------------------------ 24
	{
		id: 'compounds', title: 'Building your own: compounds and -um',
		aim: 'Join roots into new words, take long ones apart, and make your own.',
		explain: [
			'Any two roots can be joined. The last one says what it is and the first says which sort: akvofalo is a fall, of water; ŝipvaporo would be steam, from a ship, while vaporŝipo is a ship that goes by steam.',
			'Put -o- between them when the join would be hard to say: akvofalo, skribotablo. Leave it out when it would not: sunfloro, matenmanĝo. Both are allowed, and the ear decides.',
			'To take a long word apart, find the ending, then read backwards. tertremo: -o, a thing; trem-, shaking; ter-, of the earth.',
			'-um- is the one suffix with no fixed meaning. It says only that the word has something to do with the root, so each is learnt by itself: plenumi, to carry out; gustumi, to taste; brakumi, to hug; malvarmumi, to catch a cold.',
			'That is the whole system. A word you have never seen is now something to work out, and a word you lack is something to make. If the endings are right and others can follow it, it is a good word.'
		],
		roots: [
			['vapor', 'steam'], ['ter', 'earth'], ['trem', 'tremble, shake'], ['telefon', 'telephone'], ['poŝ', 'pocket'], ['kap', 'head'], ['kor', 'heart'], ['dolor', 'ache, pain'], ['mez', 'middle'], ['plen', 'full'], ['gust', 'taste', 'to have a taste'], ['brak', 'arm'], ['aer', 'air'], ['proksim', 'near'], ['foli', 'leaf, sheet of paper'], ['ret', 'net'], ['okul', 'eye']
		],
		affixes: [['um', 'suf', 'something to do with it: no fixed meaning']],
		words: [
			['vapor .o', 'steam'], ['vapor ŝip .o', 'steamship'], ['ter .o', 'earth, soil'], ['trem .i', 'to tremble'], ['ter trem .o', 'earthquake'], ['ter pom .o', 'potato'], ['sub ter .a', 'underground'], ['akv .o fal .o', 'waterfall'], ['sun flor .o', 'sunflower'], ['maten manĝ .o', 'breakfast'], ['vesper manĝ .o', 'evening meal'], ['nokt .o mez .o', 'midnight'], ['mez .o', 'middle'],
			['telefon .o', 'telephone'], ['telefon .i', 'to telephone'], ['poŝ .o', 'pocket'], ['poŝ telefon .o', 'mobile phone'], ['kap .o', 'head'], ['kor .o', 'heart'], ['bon kor .a', 'kind-hearted'], ['dolor .o', 'pain'], ['kap dolor .o', 'headache'], ['dorm .o ĉambr .o', 'bedroom'], ['skrib .o tabl .o', 'desk'], ['lern .o libr .o', 'textbook'], ['tag libr .o', 'diary'], ['neĝ hom .o', 'snowman'], ['ret .o', 'net'], ['inter ret .o', 'internet'], ['du lingv .a', 'bilingual'], ['okul .o', 'eye'], ['blu okul .a', 'blue-eyed'], ['tut mond .a', 'worldwide'],
			['plen .a', 'full'], ['mal- plen .a', 'empty'], ['plen -um .i', 'to carry out, fulfil'], ['gust .o', 'taste'], ['gust -um .i', 'to taste (something)'], ['brak .o', 'arm'], ['brak -um .i', 'to hug'], ['aer .o', 'air'], ['aer -um .i', 'to air'], ['sun -um .i', 'to expose to the sun'], ['foli .o', 'leaf, sheet'], ['foli -um .i', 'to leaf through'], ['mal- varm -um .i', 'to catch a cold'], ['proksim .a', 'near'], ['mal- proksim .a', 'far'], ['proksim -um .e', 'approximately']
		],
		sentences: [
			s('Matenmanĝo sen kafo ne estas matenmanĝo.', 'Breakfast without coffee is not breakfast.', ['Sen kafo matenmanĝo ne estas matenmanĝo.'], ['A breakfast without coffee is not a breakfast.']),
			s('Mi malvarmumis kaj havas kapdoloron.', 'I have caught a cold and have a headache.', ['Mi havas kapdoloron, ĉar mi malvarmumis.'], ['I caught a cold and have a headache.', 'I have caught a cold and I have a headache.', 'I have a cold and a headache.']),
			s('Je noktomezo tertremo vekis nin.', 'At midnight an earthquake woke us.', ['Tertremo vekis nin je noktomezo.', 'Tertremo nin vekis je noktomezo.', 'Noktomeze tertremo vekis nin.'], ['An earthquake woke us at midnight.', 'At midnight an earthquake woke us up.']),
			s('Ŝi longe brakumis sian avinon.', 'She hugged her grandmother for a long time.', ['Longe ŝi brakumis sian avinon.', 'Ŝi brakumis sian avinon longe.', 'Sian avinon ŝi longe brakumis.'], ['For a long time she hugged her grandmother.']),
			s('Mi nur foliumis vian taglibron, mi ne legis ĝin!', 'I only leafed through your diary, I did not read it!', ['Mi nur foliumis vian taglibron; mi ne legis ĝin!', 'Vian taglibron mi nur foliumis, mi ne legis ĝin!'], ['I only flicked through your diary, I did not read it!']),
			s('Malnova vaporŝipo kuŝas sub la maro.', 'An old steamship lies under the sea.', ['Sub la maro kuŝas malnova vaporŝipo.'], ['An old steamship is lying under the sea.', 'An old steamer lies beneath the sea.']),
			s('Mia poŝtelefono estas en la dormoĉambro.', 'My mobile phone is in the bedroom.', ['En la dormoĉambro estas mia poŝtelefono.'], ['My phone is in the bedroom.', 'My mobile is in the bedroom.', 'My cell phone is in the bedroom.', 'My cellphone is in the bedroom.']),
			s('Gustumu la supon; eble ĝi bezonas salon.', 'Taste the soup; perhaps it needs salt.', ['Gustumu la supon; ĝi eble bezonas salon.', 'La supon gustumu; eble ĝi bezonas salon.'], ['Taste the soup; maybe it needs salt.', 'Taste the soup; it may need salt.', 'Taste the soup; it might need salt.']),
			s('Aerumu la ĉambron, ĉar ĝi odoras je fromaĝo.', 'Air the room, because it smells of cheese.', ['La ĉambro odoras je fromaĝo; aerumu ĝin.']),
			s('La vilaĝo havas proksimume ducent loĝantojn.', 'The village has about two hundred inhabitants.', ['Proksimume ducent loĝantojn havas la vilaĝo.', 'La vilaĝo havas ĉirkaŭ ducent loĝantojn.'], ['The village has approximately two hundred inhabitants.', 'The village has around two hundred inhabitants.', 'The village has roughly two hundred inhabitants.']),
			s('Li ĉiam plenumas tion, kion li diras.', 'He always does what he says.', ['Tion, kion li diras, li ĉiam plenumas.', 'Li plenumas ĉiam tion, kion li diras.'], ['He always carries out what he says.']),
			s('En la interreto oni trovas ĉion, ankaŭ erarojn.', 'On the internet one finds everything, including mistakes.', ['Oni trovas ĉion en la interreto, ankaŭ erarojn.', 'Ĉion oni trovas en la interreto, ankaŭ erarojn.'], ['On the internet you find everything, including mistakes.', 'On the internet one finds everything, mistakes too.', 'You can find everything on the internet, including mistakes.', 'On the internet you can find everything, including mistakes.', 'You find everything on the internet, mistakes too.']),
			s('La kato sunumas sin sur la muro.', 'The cat is sunning itself on the wall.', ['Sur la muro la kato sunumas sin.', 'La kato sin sunumas sur la muro.', 'Sur la muro sunumas sin la kato.'], ['The cat is sunbathing on the wall.', 'The cat suns itself on the wall.']),
			s('Terpomo ne estas pomo.', 'A potato is not an apple.'),
			s('La subtera rivero neniam vidas la sunon.', 'The underground river never sees the sun.', ['La sunon neniam vidas la subtera rivero.', 'Neniam la subtera rivero vidas la sunon.']),
			s('La sunfloroj estas pli altaj ol mia avo.', 'The sunflowers are taller than my grandfather.', ['Pli altaj ol mia avo estas la sunfloroj.']),
			s('Dulingvaj infanoj ofte forgesas, kiun lingvon ili parolas.', 'Bilingual children often forget which language they are speaking.', ['Ofte dulingvaj infanoj forgesas, kiun lingvon ili parolas.'], ['Bilingual children often forget what language they are speaking.']),
			s('La monujo estas malplena, sed la kapo estas plena de ideoj.', 'The wallet is empty, but the head is full of ideas.', ['La kapo estas plena de ideoj, sed la monujo estas malplena.'], ['The purse is empty, but the head is full of ideas.', 'The wallet is empty, but my head is full of ideas.']),
			s('Ŝi havas grandan koron kaj malgrandan monujon.', 'She has a big heart and a small purse.', ['Ŝi havas malgrandan monujon kaj grandan koron.', 'Grandan koron kaj malgrandan monujon ŝi havas.'], ['She has a big heart and a small wallet.']),
			s('La infanoj konstruis neĝhomon kun bluaj okuloj.', 'The children built a snowman with blue eyes.', ['Neĝhomon kun bluaj okuloj konstruis la infanoj.', 'La infanoj konstruis bluokulan neĝhomon.'], ['The children made a snowman with blue eyes.']),
			s('Nun vi mem povas fari novajn vortojn.', 'Now you can make new words yourself.', ['Vi mem nun povas fari novajn vortojn.', 'Nun vi povas mem fari novajn vortojn.', 'Vi nun mem povas fari novajn vortojn.'], ['Now you yourself can make new words.'])
		],
		speak: [
			s('Kio estas por matenmanĝo?', 'What is there for breakfast?'),
			s('Mi havas kapdoloron.', 'I have a headache.'),
			s('Telefonu al mi morgaŭ.', 'Phone me tomorrow.'),
			s('La akvofalo estas proksima.', 'The waterfall is near.'),
			s('Ĉu mi povas gustumi ĝin?', 'Can I taste it?'),
			s('Mi parolas Esperanton!', 'I speak Esperanto!')
		]
	}
];

/** The course: every root and affix belongs to the unit that first brings it in. */
export const COURSE: Course = {
	roots: DRAFTS.flatMap((u) => u.roots.map(([r, en, note]): Root => ({ r, en, ...(note ? { note } : {}) }))),
	affixes: DRAFTS.flatMap((u) => u.affixes.map(([m, k, means, note]): Affix => ({ m, k, means, ...(note ? { note } : {}) }))),
	units: DRAFTS.map((u) => ({ ...u, roots: u.roots.map(([r]) => r), affixes: u.affixes.map(([m]) => m), words: u.words.map(built) }))
};
