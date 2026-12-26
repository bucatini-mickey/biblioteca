/**
 * scenes.ts - ten short conversations in Esperanto. Each is played three ways: choose the reply, build it from
 * its words, then say it from the English alone. Every wrong reply is a mistake a learner really makes, with the
 * reason it is wrong.
 */
export type Line = [eo: string, en: string];
export interface Them { them: Line }
export interface Me {
	/** What to get across, in English. */
	ask: string;
	me: Line;
	/** Another good reply, and what the other person then says instead. */
	or?: { me: Line; them: Line };
	no: [eo: string, why: string][];
}
export type Turn = Them | Me;
export interface Scene { id: string; title: string; en: string; who: string; set: string; turns: Turn[] }

const t = (eo: string, en: string): Them => ({ them: [eo, en] });
const m = (ask: string, eo: string, en: string, ...no: [string, string][]): Me => ({ ask, me: [eo, en], no });

export const SCENES: Scene[] = [
	{ id: 'renkonto', title: 'Unua renkonto', en: 'Meeting someone', who: 'Lena', set: 'A language evening. Lena sits down beside you.', turns: [
		t('Saluton! Kiel vi nomiĝas?', "Hello! What's your name?"),
		m('Say hello, and that you are called Aleks', 'Saluton! Mi nomiĝas Aleks.', "Hello! I'm called Aleks.", ['Saluton! Mi nomas Aleks.', 'nomi is to name someone else. To be called is nomiĝi.'], ['Saluton! Vi nomiĝas Aleks.', 'vi is you. For I, use mi.']),
		t('Mi estas Lena. Mi ĝojas renkonti vin!', "I'm Lena. I'm glad to meet you!"),
		m('Say you are glad too', 'Ankaŭ mi ĝojas!', "I'm glad too!", ['Ankaŭ mi ĝojis!', '-is is the past: I was glad. Now is -as.'], ['Ankaŭ min ĝojas!', 'You are the one who is glad, so mi, without -n.']),
		t('De kie vi venas?', 'Where do you come from?'),
		m('Say you come from Wales', 'Mi venas el Kimrio.', 'I come from Wales.', ['Mi venas al Kimrio.', 'al is towards. Out of a country is el.'], ['Mi venas en Kimrio.', 'en is in. Out of a country is el.']),
		t('Ĉu vi jam longe lernas Esperanton?', 'Have you been learning Esperanto long?'),
		m('Say no, you are a beginner', 'Ne, mi estas komencanto.', "No, I'm a beginner.", ['Ne, mi estas komencantoj.', '-j is for more than one, and there is one of you.'], ['Ne, mi estas komenci.', 'komenci is to begin. The one beginning is komencanto.']),
		t('Vi jam parolas tre bone!', 'You already speak very well!'),
		m('Thank her: she is very kind', 'Dankon! Vi estas tre afabla.', "Thanks! You're very kind.", ['Dankon! Vi estas tre afable.', '-e says how something is done. A person is afabla, with -a.'], ['Dankon! Vi estas tre afablan.', 'After estas there is no -n.'])
	] },
	{ id: 'kafejo', title: 'En la kafejo', en: 'At the café', who: 'the waiter', set: 'A small café. The waiter comes to your table.', turns: [
		t('Bonan tagon! Kion vi deziras?', 'Good day! What would you like?'),
		{ ask: 'Ask for something to drink, with milk', me: ['Kafon kun lakto, mi petas.', 'A coffee with milk, please.'], or: { me: ['Teon kun lakto, mi petas.', 'A tea with milk, please.'], them: ['Bone, unu teon. Ĉu ankaŭ ion por manĝi?', 'Right, one tea. Something to eat too?'] },
			no: [['Kafo kun lakto, mi petas.', 'It is what you are asking for, so it takes -n: kafon.'], ['Kafon kun lakton, mi petas.', 'After kun there is no -n: kun lakto.']] },
		t('Bone, unu kafon. Ĉu ankaŭ ion por manĝi?', 'Right, one coffee. Something to eat too?'),
		m('Ask for a piece of cake', 'Jes, pecon da kuko, mi petas.', 'Yes, a piece of cake, please.', ['Jes, pecon de kuko, mi petas.', 'After an amount, of is da: peco da kuko.'], ['Jes, pecon da kukon, mi petas.', 'After da there is no -n: da kuko.']),
		t('Kie vi volas sidi?', 'Where do you want to sit?'),
		m('By the window', 'Apud la fenestro.', 'By the window.', ['Sur la fenestro.', 'sur is on top of. Beside is apud.'], ['Apud la fenestron.', '-n after a place word means moving to it. You are only sitting there.']),
		t('Bone. Mi tuj revenos.', "Fine. I'll be right back."),
		m('Ask how much it costs', 'Kiom tio kostas?', 'How much does that cost?', ['Kiel tio kostas?', 'kiel is how, in what way. How much is kiom.'], ['Kiam tio kostas?', 'kiam is when. How much is kiom.']),
		t('Tio kostas kvin eŭrojn.', 'That costs five euros.'),
		m('Hand over five euros, and thank him', 'Jen kvin eŭroj. Dankon!', "Here's five euros. Thank you!", ['Jen kvin eŭro. Dankon!', 'There are five of them, so -j: eŭroj.'], ['Jen kvinj eŭroj. Dankon!', 'Numbers never change: kvin.'])
	] },
	{ id: 'strato', title: 'Sur la strato', en: 'Asking the way', who: 'a passer-by', set: 'You are looking for the museum, and stop someone.', turns: [
		m('Excuse yourself, and ask where the museum is', 'Pardonu, kie estas la muzeo?', "Excuse me, where's the museum?", ['Pardonu, kien estas la muzeo?', 'kien is where to. The museum stays put: kie.'], ['Pardonu, kiu estas la muzeo?', 'kiu is who or which. Where is kie.']),
		t('Iru rekte, kaj poste dekstren.', 'Go straight on, and then right.'),
		m('Check that you heard: to the right?', 'Ĉu dekstren?', 'To the right?', ['Ĉu maldekstren?', 'mal- turns it round: that is to the left.'], ['Kiu dekstren?', 'A yes or no question begins with ĉu.']),
		t('Jes, dekstren, apud la banko.', 'Yes, to the right, beside the bank.'),
		m('Ask if it is far', 'Ĉu ĝi estas malproksima?', 'Is it far?', ['Ĉu ĝi estas proksima?', 'proksima is near. mal- makes it far.'], ['Ĉu ĝi estas malproksimo?', '-o names a thing. To describe it, -a.']),
		t('Ne, nur kvin minutojn piede.', 'No, only five minutes on foot.'),
		m('Ask when it closes', 'Kiam ĝi fermiĝas?', 'When does it close?', ['Kiom ĝi fermiĝas?', 'kiom is how much. When is kiam.'], ['Kiam ĝi fermas?', 'fermi is to close something. To close by itself is fermiĝi.']),
		t('Je la sesa vespere.', 'At six in the evening.'),
		m('Thank them warmly', 'Multan dankon!', 'Many thanks!', ['Multaj dankon!', 'It matches its noun: dankon, so multan.'], ['Multa dankon!', 'It matches its noun, -n and all: multan dankon.'])
	] },
	{ id: 'bazaro', title: 'En la bazaro', en: 'At the market', who: 'the fruit seller', set: 'A fruit stall. The seller holds out an apple.', turns: [
		t('Freŝaj pomoj! Ĉu vi volas gustumi?', 'Fresh apples! Do you want to taste?'),
		m('Yes, gladly', 'Jes, volonte!', 'Yes, gladly!', ['Jes, volonto!', '-o names a thing. Gladly says how, so -e.'], ['Ne, volonte!', 'ne is no.']),
		t('Ĉu ili plaĉas al vi?', 'Do you like them?'),
		m('Yes, they are very sweet', 'Jes, ili estas tre dolĉaj.', "Yes, they're very sweet.", ['Jes, ili estas tre dolĉa.', 'There are several, so -j: dolĉaj.'], ['Jes, ili estas tre dolĉajn.', 'After estas there is no -n.']),
		t('Kiom da pomoj vi volas?', 'How many apples do you want?'),
		{ ask: 'Say how many you want', me: ['Unu kilogramon, mi petas.', 'One kilo, please.'], or: { me: ['Ses pomojn, mi petas.', 'Six apples, please.'], them: ['Jen ses belaj pomoj. Ĉu ion alian?', 'Here are six fine apples. Anything else?'] },
			no: [['Unu kilogramo, mi petas.', 'It is what you are asking for, so -n: kilogramon.'], ['Unun kilogramon, mi petas.', 'Numbers never take -n: unu.']] },
		t('Jen. Ĉu ion alian?', 'Here you are. Anything else?'),
		m('Three tomatoes as well', 'Ankaŭ tri tomatojn.', 'Three tomatoes as well.', ['Ankaŭ tri tomatoj.', 'You want them, so -n after the -j: tomatojn.'], ['Ankaŭ tri tomaton.', 'There are three, so -j before the -n: tomatojn.']),
		t('Entute tio kostas kvar eŭrojn.', 'Altogether that costs four euros.'),
		m('Say that is cheap', 'Tio estas malmultekosta!', "That's cheap!", ['Tio estas multekosta!', 'multekosta is dear. mal- makes it cheap.'], ['Tio estas malmultekoste!', 'You are describing it, so -a, not -e.'])
	] },
	{ id: 'stacidomo', title: 'En la stacidomo', en: 'At the station', who: 'the clerk', set: 'The ticket window. You are going to Berlin.', turns: [
		t('Bonan matenon! Kien vi veturas?', 'Good morning! Where are you travelling to?'),
		m('Ask for a ticket to Berlin', 'Bileton al Berlino, mi petas.', 'A ticket to Berlin, please.', ['Bileton en Berlino, mi petas.', 'en is in. Towards is al.'], ['Bileto al Berlino, mi petas.', 'It is what you are asking for, so -n: bileton.']),
		t('Ĉu nur tien, aŭ ankaŭ reen?', 'Only there, or back as well?'),
		m('There and back', 'Tien kaj reen, mi petas.', 'There and back, please.', ['Tie kaj reen, mi petas.', 'tie is there, standing still. Going there is tien.'], ['Tien aŭ reen, mi petas.', 'aŭ is or. And is kaj.']),
		t('Kiam vi volas veturi?', 'When do you want to travel?'),
		m('Tomorrow morning', 'Morgaŭ matene.', 'Tomorrow morning.', ['Hieraŭ matene.', 'hieraŭ is yesterday.'], ['Morgaŭ matena.', 'It says when, so -e: matene.']),
		t('La trajno ekveturas je la oka.', 'The train leaves at eight.'),
		m('Ask from which platform', 'De kiu kajo?', 'From which platform?', ['De kio kajo?', 'kio is what, and stands alone. Which, before a noun, is kiu.'], ['De kie kajo?', 'kie is where. Which is kiu.']),
		t('De kajo tri. Bonan vojaĝon!', 'From platform three. Have a good journey!'),
		m('Thank them, and say goodbye', 'Dankon, ĝis revido!', 'Thank you, goodbye!', ['Dankon, ĝis revidi!', 'Until the next seeing, a thing: revido.'], ['Dankon, ĝis revidon!', 'After ĝis there is no -n here.'])
	] },
	{ id: 'telefono', title: 'Per telefono', en: 'Making plans', who: 'Marko', set: 'You ring Marko about the weekend.', turns: [
		t('Halo! Kiu parolas?', "Hello! Who's speaking?"),
		m('It is you, Aleks', 'Estas mi, Aleks.', "It's me, Aleks.", ['Estas min, Aleks.', 'After estas there is no -n: mi.'], ['Estas mia, Aleks.', 'mia is my. Me, here, is mi.']),
		t('Ho, saluton! Kiel vi fartas?', 'Oh, hello! How are you?'),
		m('Well, thanks, and him?', 'Bone, dankon. Kaj vi?', 'Well, thanks. And you?', ['Bona, dankon. Kaj vi?', 'How you are doing takes -e: bone.'], ['Bone, dankon. Kaj vin?', 'Nothing is done to him, so vi, without -n.']),
		t('Tre bone! Kion vi faros sabate?', 'Very well! What will you do on Saturday?'),
		m('Nothing yet', 'Ankoraŭ nenion.', 'Nothing yet.', ['Ankoraŭ neniam.', 'neniam is never. Nothing is nenio, here with -n.'], ['Ankoraŭ nenio.', 'He asked kion, with -n, so the answer has it too: nenion.']),
		t('Ĉu vi volas veni al la lago?', 'Do you want to come to the lake?'),
		m('Yes! Ask when you will meet', 'Jes! Kiam ni renkontiĝos?', 'Yes! When shall we meet?', ['Jes! Kie ni renkontiĝos?', 'kie is where. When is kiam.'], ['Jes! Kiam ni renkontiĝis?', '-is is the past. What is to come is -os.']),
		t('Je la deka, ĉe la stacidomo.', 'At ten, at the station.'),
		m('Good: until Saturday', 'Bone, ĝis sabato!', 'Good, see you on Saturday!', ['Bone, de sabato!', 'de is from. Until is ĝis.'], ['Bone, ĝis sabate!', 'After ĝis comes the day itself: sabato.'])
	] },
	{ id: 'vetero', title: 'Bela tago', en: 'Small talk', who: 'your neighbour', set: 'Your neighbour is out in the garden.', turns: [
		t('Kia bela tago!', 'What a beautiful day!'),
		m('Agree: the sun is shining', 'Jes, la suno brilas.', 'Yes, the sun is shining.', ['Jes, la sunon brilas.', 'The sun does the shining, so no -n.'], ['Jes, la suno brilos.', '-os is what is to come. Now is -as.']),
		t('Kion vi faris hieraŭ?', 'What did you do yesterday?'),
		{ ask: 'Say what you did', me: ['Mi legis libron.', 'I read a book.'], or: { me: ['Mi spektis filmon.', 'I watched a film.'], them: ['Ho! Ĉu la filmo estis interesa?', 'Oh! Was the film interesting?'] },
			no: [['Mi legas libron.', '-as is now. Yesterday wants -is.'], ['Mi legis libro.', 'The book is what you read, so -n: libron.']] },
		t('Ĉu ĝi estis interesa?', 'Was it interesting?'),
		m('Yes, very', 'Jes, tre interesa!', 'Yes, very interesting!', ['Jes, tre intereso!', '-o names a thing. To describe it, -a.'], ['Jes, tro interesa!', 'tro is too much. Very is tre.']),
		t('Morgaŭ pluvos. Kion ni faru?', 'Tomorrow it will rain. What shall we do?'),
		m('Suggest going to the cinema', 'Ni iru al la kinejo!', "Let's go to the cinema!", ['Ni iris al la kinejo!', '-is is the past. A suggestion is -u.'], ['Ni iru de la kinejo!', 'de is from. Towards is al.']),
		t('Bona ideo! Je kioma horo?', 'Good idea! At what time?'),
		m('At seven', 'Je la sepa.', 'At seven.', ['Je la sep.', 'The hour is the seventh: sepa, with -a.'], ['En la sepa.', 'Clock time takes je.'])
	] },
	{ id: 'vespermanĝo', title: 'Ĉe amikoj', en: 'Dinner with friends', who: 'Sofia', set: 'Sofia has asked you to dinner. She opens the door.', turns: [
		t('Bonvenon! Envenu!', 'Welcome! Come in!'),
		m('Thank her for the invitation', 'Dankon pro la invito!', 'Thanks for the invitation!', ['Dankon al la invito!', 'al goes with the person you thank. The reason takes pro.'], ['Dankon pro la inviton!', 'After pro there is no -n.']),
		t('Ĉu vi malsatas?', 'Are you hungry?'),
		m('Yes, very hungry', 'Jes, mi tre malsatas!', "Yes, I'm very hungry!", ['Jes, mi tre satas!', 'sati is to be full. mal- makes it hungry.'], ['Jes, mi tre malsatis!', '-is is the past. Now is -as.']),
		t('Mi kuiris legoman supon.', 'I made vegetable soup.'),
		m('Say it smells good', 'Ĝi bonodoras!', 'It smells good!', ['Ĝi malbonodoras!', 'Careful: mal- makes it stink.'], ['Ŝi bonodoras!', 'ŝi is she. The soup is ĝi.']),
		t('Ĉu vi manĝas viandon?', 'Do you eat meat?'),
		m('No, you are a vegetarian', 'Ne, mi estas vegetarano.', "No, I'm a vegetarian.", ['Ne, mi estas vegetaraĵo.', '-aĵ- is a thing: you would be the dish.'], ['Ne, mi estis vegetarano.', '-is is the past: you were one once.']),
		t('Bonege! Do ni manĝu.', "Excellent! Then let's eat."),
		m('Wish her a good meal', 'Bonan apetiton!', 'Enjoy your meal!', ['Bona apetito!', 'A wish takes -n: I wish you bonan apetiton.'], ['Bonajn apetiton!', 'It matches its noun: apetiton, so bonan.'])
	] },
	{ id: 'kongreso', title: 'En la kongreso', en: 'At a congress', who: 'Hana', set: 'Your first Esperanto congress. A stranger stops by your row.', turns: [
		t('Ĉu ĉi tiu seĝo estas libera?', 'Is this chair free?'),
		m('Yes, invite her to sit down', 'Jes, sidiĝu!', 'Yes, sit down!', ['Jes, sidiĝi!', '-i is only to sit down. An invitation is -u.'], ['Jes, sidiĝis!', '-is is the past. An invitation is -u.']),
		t('Ĉu tio estas via unua kongreso?', 'Is this your first congress?'),
		m('Yes, and you are a little nervous', 'Jes, mi estas iom nervoza.', "Yes, I'm a little nervous.", ['Jes, mi estas iam nervoza.', 'iam is at some time. A little is iom.'], ['Jes, mi estas iom nervozo.', '-o names a thing. To describe yourself, -a.']),
		t('Ne zorgu! Ĉiuj estas afablaj.', "Don't worry! Everyone is friendly."),
		m('Ask what her job is', 'Kio estas via profesio?', 'What is your job?', ['Kie estas via profesio?', 'kie is where. What is kio.'], ['Kio estas vian profesion?', 'After estas there is no -n.']),
		t('Mi estas instruisto. Kaj vi?', "I'm a teacher. And you?"),
		m('You work with computers', 'Mi laboras per komputiloj.', 'I work with computers.', ['Mi laboras per komputistoj.', '-ist- is the person. The machine is -il-.'], ['Mi laboras per komputilojn.', 'After per there is no -n.']),
		t('Interese! Ĉu ni trinku kafon poste?', 'Interesting! Shall we have a coffee later?'),
		m('With pleasure', 'Kun plezuro!', 'With pleasure!', ['Sen plezuro!', 'sen is without!'], ['Kun plezuron!', 'After kun there is no -n.'])
	] },
	{ id: 'kuracisto', title: 'Ĉe la kuracisto', en: 'At the doctor', who: 'the doctor', set: 'You have felt unwell since yesterday.', turns: [
		t('Bonan tagon. Kio doloras?', 'Good day. What hurts?'),
		m('Your head hurts', 'Mia kapo doloras.', 'My head hurts.', ['Mian kapon doloras.', 'The head does the hurting, so no -n.'], ['Mi kapo doloras.', 'mi is I. My is mia.']),
		t('Ekde kiam?', 'Since when?'),
		m('Since yesterday', 'Ekde hieraŭ.', 'Since yesterday.', ['Ĝis hieraŭ.', 'ĝis is until. Since is ekde.'], ['Ekde morgaŭ.', 'morgaŭ is tomorrow.']),
		t('Ĉu vi havas febron?', 'Do you have a fever?'),
		m('No, but you are tired', 'Ne, sed mi estas laca.', "No, but I'm tired.", ['Ne, sed mi estas lacaj.', '-j is for more than one, and there is one of you.'], ['Ne, ĉar mi estas laca.', 'ĉar is because. But is sed.']),
		t('Ripozu, kaj trinku multe da akvo.', 'Rest, and drink plenty of water.'),
		m('Ask if you need medicine', 'Ĉu mi bezonas medikamenton?', 'Do I need medicine?', ['Ĉu mi bezonas medikamento?', 'It is what you need, so -n.'], ['Ĉu mi bezonis medikamenton?', '-is is the past. Now is -as.']),
		t('Ne, nur ripozon.', 'No, only rest.'),
		m('Thank the doctor', 'Dankon, doktoro!', 'Thank you, doctor!', ['Dankon, doktoron!', 'Calling someone by a title takes no -n.'], ['Dankon, doktora!', '-a describes. The person is doktoro.'])
	] }
];

/** The conversation as it goes when the first good reply is given each time. */
export const lines = (s: Scene): { mine: boolean; line: Line }[] => s.turns.map((q) => ('them' in q ? { mine: false, line: q.them } : { mine: true, line: q.me }));
