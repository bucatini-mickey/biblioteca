/** Stories and dialogues for units 17 to 24. The people of ./first.ts, a mayor, a dream and a very long word. */
import { ask, no, yes, type Tale } from './types.ts';

export const THIRD: Tale[] = [
	// ------------------------------------------------------------ 17: -ebl, -ind, -end, -em, -ec
	{
		id: 'kuraga-hundo', unit: 'qualities', title: 'Kuraĝa hundo', en: 'A brave dog', names: ['Karlo', 'Petro'], built: { aŭdebla: 'audible', nekredebla: 'unbelievable', elveni: 'to come out', kuraĝo: 'courage', reiri: 'to go back' },
		lines: [
			['Nia hundo Kato estas granda kaj forta, sed timema.', 'Our dog Kato is big and strong, but timid.'],
			['Ĝi timas la venton, aŭtojn kaj malgrandajn birdojn.', 'It is afraid of the wind, of cars and of small birds.'],
			['Kutime ĝi dormas sub mia lito, ĉar tie nenio danĝera okazas.', 'It usually sleeps under my bed, because nothing dangerous happens there.'],
			['Iun nokton bruo estis aŭdebla el la ĝardeno.', 'One night a noise could be heard from the garden.'],
			['"Iru, Kato! Estu kuraĝa!" diris Petro. Kato rigardis lin ĝentile kaj ne moviĝis.', '"Go, Kato! Be brave!" said Petro. Kato looked at him politely and did not move.'],
			['Miaj manoj malvarmiĝis, sed mi malfermis la pordon kaj eliris.', 'My hands turned cold, but I opened the door and went out.'],
			['Tie estis nur Nigra. Ĝi ludis per malnova telero.', 'There was only Nigra. It was playing with an old plate.'],
			['Nun ankaŭ Kato elvenis, laŭte kaj tre kuraĝe.', 'Now Kato came out too, loudly and very bravely.'],
			['Nigra rigardis ĝin. Kato reiris sub la liton.', 'Nigra looked at it. Kato went back under the bed.'],
			['"Nia hundo estas nekredeble kuraĝa," diris Petro.', '"Our dog is unbelievably brave," said Petro.'],
			['"Jes," mi respondis. "Sed ĝi ŝparas la kuraĝon por grava tago."', '"Yes," I answered. "But it is saving its courage for an important day."']
		],
		asks: [
			ask('Kion timas Kato?', ['Malgrandajn birdojn', 'La liton', 'Petron'], 2, 'What is Kato afraid of?'),
			ask('Kiu faris la bruon?', ['Nigra', 'La vento', 'Petro'], 7, 'Who made the noise?'),
			no('Kato eliris kun Karlo.', 'Kato went out with Karlo.', 8),
			ask('Kion Kato ŝparas?', ['Kuraĝon', 'Monon', 'Panon'], 11, 'What is Kato saving up?')
		]
	},
	{
		id: 'senpaga-kafo', unit: 'qualities', title: 'Kiu pagos?', en: 'Who will pay?', who: ['Marta', 'Karlo', 'Kafejisto'], names: ['Marta', 'Karlo'], built: { kafejisto: 'café keeper', malhonesta: 'dishonest', nekredebla: 'unbelievable', gesinjoroj: 'ladies and gentlemen, madam and sir' },
		lines: [
			['Karlo, lasu min pagi hodiaŭ.', 'Karlo, let me pay today.', 0],
			['Ne, ne! Mi deziras pagi.', 'No, no! I wish to pay.', 1],
			['Vi estas tre ĝentila, sed vi ĉiam pagas.', 'You are very polite, but you always pay.', 0],
			['Kompreneble. Kie estas mia monujo? Ĝi certe restis hejme.', 'Of course. Where is my wallet? It must have stayed at home.', 1],
			['Ne gravas. Mi pagos. Mia monujo estas... Nekredeble!', 'It does not matter. I will pay. My wallet is... Unbelievable!', 0],
			['Ankaŭ via?', 'Yours too?', 1],
			['Jes. Eble ni povas forkuri.', 'Yes. Perhaps we can run away.', 0],
			['Marta! Tio estas malhonesta. Kaj mi kuras tre malbone.', 'Marta! That is dishonest. And I run very badly.', 1],
			['Tiam ni devas purigi telerojn. Mi sentas, ke tio estos longa tago.', 'Then we must clean plates. I feel that this will be a long day.', 0],
			['Pardonu, gesinjoroj. Ĉu estas problemo?', 'Excuse me, madam, sir. Is there a problem?', 2],
			['Nur malgranda. Kiom ni devas pagi?', 'Only a small one. How much do we have to pay?', 0],
			['Nenion. Hodiaŭ la kafo estas senpaga!', 'Nothing. Today the coffee is free!', 2],
			['Mi ĝojas! Tiam ankoraŭ kafon, mi petas.', 'I am glad! Then some more coffee, please.', 1],
			['Dankon, Karlo. Vi estas tre ŝparema viro.', 'Thank you, Karlo. You are a very thrifty man.', 0]
		],
		asks: [
			ask('Kie estas la monujo de Karlo?', ['Hejme', 'Sur la tablo', 'Ĉe Marta'], 4, "Where is Karlo's wallet?"),
			ask('Kial Karlo ne volas forkuri?', ['Tio estas malhonesta, kaj li kuras malbone.', 'Li estas laca.', 'Li ne havas tempon.'], 8, 'Why does Karlo not want to run away?'),
			ask('Kiom ili pagas?', ['Nenion', 'Multe', 'Iom'], 12, 'How much do they pay?'),
			no('Marta havas monon.', 'Marta has money.', 5)
		]
	},
	// ------------------------------------------------------------ 18: numbers and the clock
	{
		id: 'trajno-de-la-oka', unit: 'numbers', title: 'La trajno de la oka', en: "The eight o'clock train", names: ['Karlo'], built: { malfrui: 'to be late', sesa: 'sixth' },
		lines: [
			['La trajno foriros je la oka matene.', 'The train will leave at eight in the morning.'],
			['Karlo vekiĝas je la sepa kaj duono. "Mi havas tridek minutojn," li pensas.', 'Karlo wakes up at half past seven. "I have thirty minutes," he thinks.'],
			['Dek minutojn li trinkas kafon.', 'For ten minutes he drinks coffee.'],
			['Dek minutojn li serĉas la ŝlosilojn.', 'For ten minutes he looks for the keys.'],
			['Kvin minutojn li salutas la hundon.', 'For five minutes he says hello to the dog.'],
			['Restas kvin minutoj. Li kuras, kaj la hundo kuras antaŭ li.', 'Five minutes are left. He runs, and the dog runs in front of him.'],
			['Je la oka kaj unu minuto li alvenas. Neniu trajno!', 'At one minute past eight he arrives. No train!'],
			['"Mi malfruis nur unu minuton!" li krias.', '"I was only one minute late!" he shouts.'],
			['Maljuna sinjorino sidas tie kun duono de pomo. "Kiun trajnon vi volas?" ŝi demandas.', 'An old lady is sitting there with half an apple. "Which train do you want?" she asks.'],
			['"La trajnon de la oka!"', '"The eight o\'clock train!"'],
			['"Tiu ĉiam venas dudek minutojn post la oka," ŝi diras.', '"That one always comes twenty minutes past eight," she says.'],
			['"Dankon! Kaj kiun trajnon vi atendas?"', '"Thank you! And which train are you waiting for?"'],
			['"La trajnon de la sepa."', '"The seven o\'clock train."']
		],
		asks: [
			ask('Je kioma horo Karlo vekiĝas?', ['Je la sepa kaj duono', 'Je la oka', 'Je la sesa'], 2, 'At what time does Karlo wake up?'),
			ask('Kiom da minutoj li salutas la hundon?', ['Kvin', 'Dek', 'Dudek'], 5, 'For how many minutes does he say hello to the dog?'),
			ask('Kiam kutime venas la trajno de la oka?', ['Je la oka kaj dudek', 'Je la oka', 'Je la sepa'], 11, "When does the eight o'clock train usually come?"),
			ask('What is wrong with the seven o\'clock train?', ['It is over an hour late.', 'It left early.', 'It does not exist.'], 13)
		]
	},
	{
		id: 'du-kaj-du', unit: 'numbers', title: 'Du kaj du', en: 'Two and two', who: ['Instruisto', 'Petro'], names: ['Petro'],
		lines: [
			['Petro, kiom estas du kaj du?', 'Petro, how much are two and two?', 0],
			['Kvar, sinjoro.', 'Four, sir.', 1],
			['Bone. Vi havas dek pomojn, kaj via frato prenas tri. Kiom da pomoj vi havas nun?', 'Good. You have ten apples, and your brother takes three. How many apples do you have now?', 0],
			['Dek.', 'Ten.', 1],
			['Dek? Kial?', 'Ten? Why?', 0],
			['Mia frato ne ŝatas pomojn.', 'My brother does not like apples.', 1],
			['Vi havas glason da lakto, kaj vi trinkas duonon. Kio restas?', 'You have a glass of milk, and you drink half. What is left?', 0],
			['Nenio. La alian duonon trinkas nia kato.', 'Nothing. Our cat drinks the other half.', 1],
			['Kiom da horoj havas unu tago?', 'How many hours does one day have?', 0],
			['Dudek kvar. Sed en la lernejo kvindek.', 'Twenty-four. But at school, fifty.', 1],
			['Kiom vi aĝas, Petro?', 'How old are you, Petro?', 0],
			['Naŭ jarojn. Post unu monato mi havos dek.', 'Nine. In one month I will be ten.', 1],
			['Kaj poste?', 'And afterwards?', 0],
			['Poste dek unu. Vere, sinjoro, tio ne estas malfacila.', 'After that, eleven. Really, sir, this is not difficult.', 1]
		],
		asks: [
			ask('Why does Petro still have ten apples?', ['His brother does not like apples.', 'He cannot count.', 'He bought three more.'], 6),
			ask('Kiu trinkas la duan duonon de la lakto?', ['La kato', 'La frato', 'La instruisto'], 8, 'Who drinks the second half of the milk?'),
			ask('Kiom Petro aĝas nun?', ['Naŭ jarojn', 'Dek jarojn', 'Dek unu jarojn'], 12, 'How old is Petro now?'),
			yes('Du kaj du estas kvar.', 'Two and two are four.', 2)
		]
	},
	// ------------------------------------------------------------ 19: families, groups and leaders
	{
		id: 'nova-estro', unit: 'groups', title: 'La nova estro', en: 'The new boss', built: { malvera: 'untrue', grandega: 'huge', eksestro: 'former boss' },
		lines: [
			['La bestoj de la vilaĝo volis elekti estron.', 'The animals of the village wanted to choose a boss.'],
			['"Elektu min," diris la ĉevalo. "Mia praavo portis reĝon."', '"Choose me," said the horse. "My great-grandfather carried a king."'],
			['"Elektu min," diris la bovo. "Mi estas granda, kaj mia familio estas grandega."', '"Choose me," said the ox. "I am big, and my family is huge."'],
			['"Mi vekas la tutan vilaĝon," diris la koko. "Sen mi ne estus mateno!"', '"I wake the whole village," said the cock. "Without me there would be no morning!"'],
			['La kokidoj, la bovidoj kaj la hundidoj ne komprenis la aferon, sed ili kriis laŭte.', 'The chicks, the calves and the puppies did not understand the matter, but they shouted loudly.'],
			['Nur la kato diris nenion. Ĝi dormis sur la tablo.', 'Only the cat said nothing. It was asleep on the table.'],
			['"Ĝi diras nenion malveran," pensis la bestoj, kaj ili elektis la katon.', '"It says nothing untrue," thought the animals, and they chose the cat.'],
			['La kato vekiĝis. "Kion faras estro?" ĝi demandis.', 'The cat woke up. "What does a boss do?" it asked.'],
			['"Estro havas ideojn, kaj la popolo sekvas ilin," diris la bovo.', '"A boss has ideas, and the people follow them," said the ox.'],
			['"Bone," diris la kato. "Mia ideo estas, ke ĉiuj dormu." Kaj ĝi ekdormis.', '"Good," said the cat. "My idea is that everyone should sleep." And it fell asleep.'],
			['Tio estis tre bona jaro por la vilaĝo.', 'That was a very good year for the village.'],
			['Nun la kato estas eksestro, sed ĝi ankoraŭ ne scias tion.', 'Now the cat is an ex-boss, but it does not know that yet.']
		],
		asks: [
			ask('Kial la bestoj elektis la katon?', ['Ĝi diris nenion malveran.', 'Ĝi portis reĝon.', 'Ĝi kriis laŭte.'], 7, 'Why did the animals choose the cat?'),
			ask('Kiu portis reĝon?', ['La praavo de la ĉevalo', 'La bovo', 'La kato'], 2, 'Who carried a king?'),
			ask('Kio estis la ideo de la kato?', ['Ke ĉiuj dormu', 'Ke ĉiuj laboru', 'Ke ĉiuj kriu'], 10, "What was the cat's idea?"),
			no('La kato scias, ke ĝi estas eksestro.', 'The cat knows that it is an ex-boss.', 12)
		]
	},
	{
		id: 'kiu-estas-kiu', unit: 'groups', title: 'Kiu estas kiu?', en: 'Who is who?', who: ['Marta', 'Karlo'], names: ['Marta', 'Karlo'], built: { praavino: 'great-grandmother' },
		lines: [
			['Tio estas granda familio, Karlo! Kiu estas tiu sinjoro kun la koko?', 'That is a big family, Karlo! Who is that gentleman with the cock?', 0],
			['Mia kuzo. La koko estas lia samideano.', 'My cousin. The cock is his fellow Esperantist.', 1],
			['Kaj tiu maljunulino?', 'And that old woman?', 0],
			['Mia praavino. Ŝi aĝas naŭdek kvin jarojn.', 'My great-grandmother. She is ninety-five years old.', 1],
			['Kaj la viro kun ŝi?', 'And the man with her?', 0],
			['Ŝia eksedzo. Ili ĉiutage manĝas kune.', 'Her ex-husband. They eat together every day.', 1],
			['Kiu estas la viro sur la ĉevalo?', 'Who is the man on the horse?', 0],
			['Mia bofrato. Li estas ŝipestro.', 'My brother-in-law. He is a captain.', 1],
			['Ŝipestro sur ĉevalo?', 'A captain on a horse?', 0],
			['Li ankoraŭ ne havas ŝipon. Li havas nur la ideon.', 'He does not have a ship yet. He has only the idea.', 1],
			['Kaj kiu estas la estro de la tuta familio?', 'And who is the head of the whole family?', 0],
			['Mia avo diras, ke li. Mia avino ridetas.', 'My grandfather says that he is. My grandmother smiles.', 1],
			['Kaj tiu hundido sub la tablo?', 'And that puppy under the table?', 0],
			['Tiu estas la vera estro.', 'That one is the real boss.', 1]
		],
		asks: [
			ask('Kiu estas la viro sur la ĉevalo?', ['La bofrato de Karlo', 'La kuzo de Karlo', 'La eksedzo de la praavino'], 8, 'Who is the man on the horse?'),
			ask('Kion la ŝipestro ne havas?', ['Ŝipon', 'Ĉevalon', 'Ideon'], 10, 'What does the captain not have?'),
			yes('La praavino manĝas kun la eksedzo.', 'The great-grandmother eats with her ex-husband.', 6),
			ask('Why does the grandmother smile?', ['She thinks the boss is someone else.', 'She likes horses.', 'She did not hear.'], 12)
		]
	},
	// ------------------------------------------------------------ 20: the rest of the prepositions
	{
		id: 'promeno', unit: 'relations', title: 'Promeno en la pluvo', en: 'A walk in the rain', names: ['Karlo', 'Marta'], built: { malsekega: 'soaking wet' },
		lines: [
			['Malgraŭ la pluvo Karlo eliris por promeni kun la hundo.', 'In spite of the rain Karlo went out for a walk with the dog.'],
			['Ili iris laŭ la strato, trans la riveron kaj tra la arbaro.', 'They went along the street, across the river and through the forest.'],
			['Dum la promeno la hundo trovis tri ŝtonojn kaj iun malnovan fromaĝon.', 'During the walk the dog found three stones and some old cheese.'],
			['Sub la ponto staris Marta. "Kial vi promenas en tia vetero?" ŝi demandis.', 'Under the bridge stood Marta. "Why are you walking in such weather?" she asked.'],
			['"Pro la hundo," diris Karlo. "Ĝi amas promeni."', '"Because of the dog," said Karlo. "It loves going for walks."'],
			['La hundo jam sidis apud Marta, ĉar tie estis seke.', 'The dog was already sitting beside Marta, because it was dry there.'],
			['"Laŭ mi, ĝi promenas pro vi," diris Marta.', '"If you ask me, it is walking because of you," said Marta.'],
			['Ili staris inter la muro kaj la akvo. Super ili veturis aŭtoj.', 'They stood between the wall and the water. Above them cars went by.'],
			['Post dek minutoj la pluvo finiĝis, kaj ili iris hejmen ĉirkaŭ la lago.', 'After ten minutes the rain ended, and they went home around the lake.'],
			['Hejme Nigra sidis apud la fajro, seka kaj varma.', 'At home Nigra was sitting by the fire, dry and warm.'],
			['Ĝi longe rigardis la malsekegan Karlon kaj la malsekegan hundon.', 'It looked for a long time at the soaking wet Karlo and the soaking wet dog.'],
			['"Krom mi," ĝi pensis, "neniu en ĉi tiu domo pensas."', '"Apart from me," it thought, "nobody in this house thinks."']
		],
		asks: [
			ask('Kial Karlo promenas?', ['Pro la hundo', 'Pro Marta', 'Pro la bela vetero'], 5, 'Why is Karlo out walking?'),
			ask('Kie staris Marta?', ['Sub la ponto', 'Apud la fajro', 'Trans la lago'], 4, 'Where was Marta standing?'),
			no('Dum la pluvo Nigra estis ekstere.', 'During the rain Nigra was outside.', 10),
			ask('"Trans la riveron": why the -n?', ['They go to the other side.', 'They are on the other side.', 'The river is big.'], 2)
		]
	},
	{
		id: 'kie-la-pregejo', unit: 'relations', title: 'Al la preĝejo', en: 'To the church', who: ['Sinjorino', 'Karlo'], names: ['Karlo'],
		lines: [
			['Pardonu, kiel oni iras al la preĝejo?', 'Excuse me, how does one get to the church?', 0],
			['Tre facile, sinjorino. Iru laŭ ĉi tiu strato ĝis la ponto.', 'Very easily, madam. Go along this street as far as the bridge.', 1],
			['Laŭ la strato ĝis la ponto. Bone.', 'Along the street as far as the bridge. Good.', 0],
			['Ne iru trans la riveron! Iru inter la rivero kaj la muro.', 'Do not go across the river! Go between the river and the wall.', 1],
			['Inter la rivero kaj la muro.', 'Between the river and the wall.', 0],
			['Poste iru tra la ĝardeno kaj ĉirkaŭ la granda arbo.', 'After that go through the garden and around the big tree.', 1],
			['Kaj tie estas la preĝejo?', 'And the church is there?', 0],
			['Ne, tie loĝas mia avino. Ŝi faras bonegan kafon.', 'No, my grandmother lives there. She makes excellent coffee.', 1],
			['Sed mi serĉas la preĝejon!', 'But I am looking for the church!', 0],
			['La preĝejo estas malantaŭ vi, sinjorino.', 'The church is behind you, madam.', 1],
			['Malantaŭ mi! Kial vi ne diris tion?', 'Behind me! Why did you not say that?', 0],
			['Vi demandis, kiel oni iras. Kaj mia avino ŝatas renkonti homojn.', 'You asked how one goes. And my grandmother likes to meet people.', 1],
			['Ĉu la kafo estas vere bonega?', 'Is the coffee really excellent?', 0],
			['Laŭ la tuta urbo!', 'So the whole town says!', 1]
		],
		asks: [
			ask('Kien volas iri la sinjorino?', ['Al la preĝejo', 'Al la ponto', 'Al la avino'], 1, 'Where does the lady want to go?'),
			ask('Kie estas la preĝejo?', ['Malantaŭ la sinjorino', 'Trans la rivero', 'Apud la ĝardeno'], 10, 'Where is the church?'),
			ask('Kiu loĝas malantaŭ la ĝardeno?', ['La avino de Karlo', 'Karlo', 'Neniu'], 8, 'Who lives behind the garden?'),
			ask('Why does Karlo send her the long way?', ['His grandmother likes company.', 'He does not know the town.', 'The street is closed.'], 12)
		]
	},
	// ------------------------------------------------------------ 21: comparing, sia, kiu
	{
		id: 'puraj-autoj', unit: 'compare', title: 'La plej pura aŭto', en: 'The cleanest car', names: ['Karlo', 'Marta', 'Petro'], built: { relavi: 'to wash again' },
		lines: [
			['Karlo lavis sian aŭton. Ĝi estis preskaŭ pura.', 'Karlo washed his car. It was almost clean.'],
			['Marta, kiu loĝas apud li, lavis sian aŭton multe pli rapide.', 'Marta, who lives next to him, washed her car much more quickly.'],
			['"Via aŭto estas pli pura ol la mia," diris Karlo, "sed la mia estas pli bela."', '"Your car is cleaner than mine," said Karlo, "but mine is more beautiful."'],
			['"Ju pli pura, des pli bela," respondis Marta.', '"The cleaner, the more beautiful," answered Marta.'],
			['Karlo relavis sian aŭton. Tiam Marta relavis la sian.', 'Karlo washed his car again. Then Marta washed hers again.'],
			['Ju pli Karlo laboris, des pli Marta laboris.', 'The more Karlo worked, the more Marta worked.'],
			['Vespere la aŭtoj brilis kiel la suno.', 'In the evening the cars shone like the sun.'],
			['"Mi opinias, ke ili estas same puraj," diris Petro.', '"In my opinion they are equally clean," said Petro.'],
			['Karlo kaj Marta sidiĝis sur la muro, lacaj kaj malsekaj.', 'Karlo and Marta sat down on the wall, tired and wet.'],
			['Tiam venis Nigra, kiu la tutan tagon ludis en malseka sablo.', 'Then came Nigra, who had been playing in wet sand all day.'],
			['Ĝi malrapide promenis sur la aŭto de Karlo, kaj poste sur tiu de Marta.', "It walked slowly over Karlo's car, and then over Marta's."],
			['"Nun ili estas vere similaj," diris Petro.', '"Now they are really alike," said Petro.']
		],
		asks: [
			ask('Kies aŭton lavis Marta?', ['Sian aŭton', 'La aŭton de Karlo', 'La aŭton de Petro'], 2, 'Whose car did Marta wash?'),
			yes('Marta laboris pli rapide ol Karlo.', 'Marta worked faster than Karlo.', 2),
			ask('Kie ludis Nigra?', ['En malseka sablo', 'En la aŭto', 'Sur la muro'], 10, 'Where had Nigra been playing?'),
			ask('In what way are the cars alike at the end?', ['Both are dirty.', 'Both are clean.', 'Both are old.'], 12)
		]
	},
	{
		id: 'hundo-au-kato', unit: 'compare', title: 'Hundo aŭ kato?', en: 'Dog or cat?', who: ['Marta', 'Karlo'], names: ['Marta', 'Karlo'], built: { lavado: 'washing' },
		lines: [
			['Kion vi preferas, hundojn aŭ katojn?', 'Which do you prefer, dogs or cats?', 0],
			['Hundojn. Hundo estas pli amika ol kato.', 'Dogs. A dog is friendlier than a cat.', 1],
			['Sed kato estas pli pura. Ĝi lavas sin mem.', 'But a cat is cleaner. It washes itself.', 0],
			['Ankaŭ mia hundo lavas sin. En la rivero!', 'My dog washes itself too. In the river!', 1],
			['Tio, kion via hundo faras en la rivero, ne estas lavado.', 'What your dog does in the river is not washing.', 0],
			['Kvankam ĝi iom odoras, ĝi estas la plej bona hundo en la mondo.', 'Although it smells a little, it is the best dog in the world.', 1],
			['Ĝi amas ĉiun, kiu havas fromaĝon.', 'It loves everyone who has cheese.', 0],
			['Kaj kiun amas via kato?', 'And whom does your cat love?', 1],
			['Sin mem. Tio estas klara opinio.', 'Itself. That is a clear opinion.', 0],
			['Ŝajnas al mi, ke vi estas tre simila al via kato.', 'It seems to me that you are very like your cat.', 1],
			['Dankon, Karlo! Tio estas la plej bela afero, kiun vi iam diris al mi.', 'Thank you, Karlo! That is the most beautiful thing you have ever said to me.', 0]
		],
		asks: [
			ask('Kion preferas Karlo?', ['Hundojn', 'Katojn', 'Birdojn'], 2, 'Which does Karlo prefer?'),
			ask('Kial kato estas pli pura, laŭ Marta?', ['Ĝi lavas sin mem.', 'Ĝi ne eliras.', 'Marta lavas ĝin.'], 3, 'Why is a cat cleaner, according to Marta?'),
			ask('Kiun amas la hundo?', ['Ĉiun, kiu havas fromaĝon', 'Nur Karlon', 'Sin mem'], 7, 'Whom does the dog love?'),
			no('Marta ne similas al la kato, laŭ Karlo.', 'Marta is not like the cat, according to Karlo.', 10)
		]
	},
	// ------------------------------------------------------------ 22: -ant, -int, -ont
	{
		id: 'songo', unit: 'doing', title: 'La lasta fromaĝo', en: 'The last cheese', names: ['Karlo'], built: { manĝonta: 'about to eat', sidante: 'while sitting', kriante: 'while shouting', saltante: 'while jumping', manĝante: 'while eating', dormonta: 'about to sleep' },
		lines: [
			['Fininte sian laboron, Karlo sidiĝis por ripozi.', 'Having finished his work, Karlo sat down to rest.'],
			['Sidante, li ekdormis, kaj dormante, li sonĝis.', 'Sitting, he fell asleep, and sleeping, he dreamed.'],
			['En la sonĝo li batalis kontraŭ fromaĝoj.', 'In the dream he was fighting against cheeses.'],
			['Kriante kaj saltante, ili venis el ĉiuj stratoj de la urbo.', 'Shouting and jumping, they came from every street of the town.'],
			['Karlo batalis kuraĝe, sed la lasta fromaĝo estis pli granda ol domo.', 'Karlo fought bravely, but the last cheese was bigger than a house.'],
			['Subite ĝi ĉesis salti. "Vi estas manĝonta min," ĝi diris. "Ĉu ne?"', 'Suddenly it stopped jumping. "You are about to eat me," it said. "Aren\'t you?"'],
			['Karlo silentis. Fine li respondis honeste: "Jes."', 'Karlo was silent. Finally he answered honestly: "Yes."'],
			['"Bone," diris la fromaĝo. "Sed kiu tiam rakontos mian historion?"', '"Good," said the cheese. "But who will tell my story then?"'],
			['Karlo ekploris kaj vekiĝis.', 'Karlo burst into tears and woke up.'],
			['Apud li sidis Nigra, manĝante la fromaĝon, kiun li lasis sur la telero.', 'Beside him sat Nigra, eating the cheese that he had left on the plate.'],
			['"Ne la lastan!" kriis Karlo.', '"Not the last one!" shouted Karlo.'],
			['Fininte, Nigra malaperis sen vorto.', 'Having finished, Nigra disappeared without a word.'],
			['Kaj Karlo rakontis la historion al la hundo, kiu aŭskultis, esperante ricevi fromaĝon.', 'And Karlo told the story to the dog, who listened, hoping to get some cheese.']
		],
		asks: [
			ask('Kontraŭ kio batalis Karlo en la sonĝo?', ['Kontraŭ fromaĝoj', 'Kontraŭ katoj', 'Kontraŭ hundoj'], 3, 'What did Karlo fight against in the dream?'),
			ask('Kiu manĝis la veran fromaĝon?', ['Nigra', 'Karlo', 'La hundo'], 10, 'Who ate the real cheese?'),
			ask('"Fininte" means that Nigra...', ['Has finished', 'Is finishing', 'Is about to finish'], 12),
			ask('Kial la hundo aŭskultis?', ['Ĝi esperis ricevi fromaĝon.', 'Ĝi amas historiojn.', 'Ĝi estis dormonta.'], 13, 'Why did the dog listen?')
		]
	},
	{
		id: 'gajninto', unit: 'doing', title: 'La gajninto', en: 'The winner', who: ['Demandanto', 'Gajninto'], built: { demandanto: 'one who asks, interviewer', kurado: 'running, race', laceco: 'tiredness', kuranto: 'runner' },
		lines: [
			['Vi estas la gajninto de la granda kurado! Kion vi sentas?', 'You are the winner of the great race! What do you feel?', 0],
			['Nur lacecon.', 'Only tiredness.', 1],
			['Komence vi estis la lasta. Kio okazis?', 'At the beginning you were the last. What happened?', 0],
			['La aliaj kurantoj eraris. Ili kuris laŭ la rivero, sed mi kuris tra la vilaĝo.', 'The other runners made a mistake. They ran along the river, but I ran through the village.', 1],
			['Kial tra la vilaĝo?', 'Why through the village?', 0],
			['Mi volis viziti mian avinon.', 'I wanted to visit my grandmother.', 1],
			['Dum la kurado?', 'During the race?', 0],
			['Jes. Mi trinkis kafon kaj iom ripozis. Ŝi rakontis al mi pri sia juneco.', 'Yes. I drank coffee and rested a little. She told me about her youth.', 1],
			['Kaj la aliaj? Kie ili estas?', 'And the others? Where are they?', 0],
			['La rivero estas tre longa. Mi esperas, ke ili baldaŭ aperos.', 'The river is very long. I hope that they will soon appear.', 1],
			['Kion vi diras al la venontaj kurantoj?', 'What do you say to future runners?', 0],
			['Vizitu viajn avinojn!', 'Visit your grandmothers!', 1]
		],
		asks: [
			ask('Kie kuris la gajninto?', ['Tra la vilaĝo', 'Laŭ la rivero', 'Ĉirkaŭ la lago'], 4, 'Where did the winner run?'),
			ask('Kion faris la gajninto dum la kurado?', ['Trinkis kafon', 'Dormis', 'Manĝis supon'], 8, 'What did the winner do during the race?'),
			ask('"Pri sia juneco": whose youth?', ["The grandmother's", "The winner's", "The interviewer's"], 8),
			no('La aliaj kurantoj jam alvenis.', 'The other runners have already arrived.', 10)
		]
	},
	// ------------------------------------------------------------ 23: -at, -it, -ot
	{
		id: 'stelita-pentrajo', unit: 'done', title: 'La ŝtelita pentraĵo', en: 'The stolen painting', built: { trovita: 'found', pentrita: 'painted', tenante: 'while holding', preparata: 'being prepared' },
		lines: [
			['En la oficejo de la urbestro staris granda pentraĵo, pentrita de li mem.', "In the mayor's office stood a big painting, painted by himself."],
			['Iun nokton ĝi estis ŝtelita.', 'One night it was stolen.'],
			['"Mia verko!" kriis la urbestro. "Kaptu la ŝteliston!"', '"My work!" shouted the mayor. "Catch the thief!"'],
			['Oni serĉis en ĉiu domo, sub ĉiu lito kaj malantaŭ ĉiu muro. Neniu estis kaptita.', 'They looked in every house, under every bed and behind every wall. Nobody was caught.'],
			['Post tri tagoj la pentraĵo estis trovita antaŭ la pordo de la oficejo. Kun ĝi estis letero.', 'After three days the painting was found in front of the office door. With it was a letter.'],
			['"Kara urbestro, mi redonas vian pentraĵon."', '"Dear mayor, I am giving back your painting."'],
			['"Mi provis vendi ĝin, sed neniu volis ĝin. Mi provis doni ĝin al mia frato, sed ĝi ne estis akceptita."', '"I tried to sell it, but nobody wanted it. I tried to give it to my brother, but it was not accepted."'],
			['"Tiam mia patrino vidis ĝin, kaj ŝi ekploris."', '"Then my mother saw it, and she burst into tears."'],
			['La urbestro longe silentis, tenante la leteron en la mano.', 'The mayor was silent for a long time, holding the letter in his hand.'],
			['"Ŝi ploris!" li diris fine, kaj li ridetis. "Jen homo, kiu komprenas arton!"', '"She cried!" he said at last, and he smiled. "There is a person who understands art!"'],
			['Nun nova verko estas preparata. Ĝi estos ankoraŭ pli granda.', 'Now a new work is being prepared. It will be even bigger.'],
			['Kaj nokte la fenestro de la oficejo ĉiam estas malfermita. Iu esperas.', 'And at night the office window is always open. Someone is hoping.']
		],
		asks: [
			ask('Kiu pentris la pentraĵon?', ['La urbestro mem', 'La ŝtelisto', 'Konata pentristo'], 1, 'Who painted the painting?'),
			ask('Kie estis trovita la pentraĵo?', ['Antaŭ la pordo de la oficejo', 'Sub lito', 'Malantaŭ muro'], 5, 'Where was the painting found?'),
			ask('Kial la ŝtelisto redonis ĝin?', ['Neniu volis ĝin.', 'Li estis kaptita.', 'Ĝi estis tro granda.'], 7, 'Why did the thief give it back?'),
			ask('What does the mayor misunderstand?', ['Why the mother cried', 'Who stole the painting', 'Where the letter came from'], 10)
		]
	},
	{
		id: 'fermita', unit: 'done', title: 'La oficejo estas fermita', en: 'The office is closed', who: ['Karlo', 'Oficisto'], names: ['Karlo'], built: { sendita: 'sent' },
		lines: [
			['Bonan tagon. Ĉu la oficejo estas malfermita?', 'Good day. Is the office open?', 0],
			['La pordo estas malfermita. La oficejo estas fermita.', 'The door is open. The office is closed.', 1],
			['Sed vi sidas ĉi tie.', 'But you are sitting here.', 0],
			['Mi sidas. Mi ne laboras.', 'I am sitting. I am not working.', 1],
			['Mi ricevis ĉi tiun leteron. Ĝi devas esti tradukita.', 'I received this letter. It has to be translated.', 0],
			['Kiam ĝi estos akceptita, ĝi estos sendita al la tradukisto.', 'When it has been accepted, it will be sent to the translator.', 1],
			['Kaj kiam ĝi estos akceptita?', 'And when will it be accepted?', 0],
			['Kiam ĝi estos tradukita.', 'When it has been translated.', 1],
			['Mi komprenas... Kiu estas la tradukisto?', 'I understand... Who is the translator?', 0],
			['Mi. Donu ĝin al mi. Ĝi estis skribita en ĉi tiu oficejo!', 'I am. Give it to me. It was written in this office!', 1],
			['Kaj kion ĝi diras?', 'And what does it say?', 0],
			['"La oficejo estas fermita." Jen, tradukita!', '"The office is closed." There, translated!', 1]
		],
		asks: [
			ask('Kio estas malfermita?', ['Nur la pordo', 'La oficejo', 'Nenio'], 2, 'What is open?'),
			ask('Kiu estas la tradukisto?', ['La oficisto', 'Karlo', 'Neniu'], 10, 'Who is the translator?'),
			ask('Kie estis skribita la letero?', ['En la sama oficejo', 'Hejme ĉe Karlo', 'En alia lando'], 10, 'Where was the letter written?'),
			ask('Why would the letter never have got anywhere?', ['It must first be translated, and for that accepted.', 'It is written badly.', 'It came too late.'], 8)
		]
	},
	// ------------------------------------------------------------ 24: compounds
	{
		id: 'longa-vorto', unit: 'compounds', title: 'La plej longa vorto', en: 'The longest word', names: ['Petro'],
		built: { kunmeti: 'to put together', panŝtelisto: 'bread thief', supofaristino: 'woman who makes soup', vortofaristo: 'word maker', terpoma: 'of potatoes', neĝhundo: 'snow dog', neĝhundokonstrua: 'to do with building snow dogs', litrestado: 'staying in bed', tagnokta: 'day and night, round the clock' },
		lines: [
			['"En Esperanto oni povas kunmeti vortojn," diris la instruisto.', '"In Esperanto one can put words together," said the teacher.'],
			['Petro tre ĝojis. Li tuj iris hejmen por labori.', 'Petro was very glad. He went home at once to work.'],
			['La hundo ricevis la nomon "panŝtelisto".', 'The dog was given the name "bread thief".'],
			['"Kio estas por vespermanĝo, supofaristino?" li demandis la avinon.', '"What is for dinner, soup-maker?" he asked his grandmother.'],
			['Ŝi ridetis. "Terpoma supo, vortofaristo."', 'She smiled. "Potato soup, word-maker."'],
			['Poste Petro konstruis grandan neĝhundon en la ĝardeno.', 'Afterwards Petro built a big snow dog in the garden.'],
			['Vespere li malvarmumis. "Mi havas neĝhundokonstruan kapdoloron!" li diris.', 'In the evening he caught a cold. "I have a snow-dog-building headache!" he said.'],
			['"Ju pli longa la vorto, des pli granda la doloro," diris lia patro.', '"The longer the word, the greater the pain," said his father.'],
			['Venis kuracisto. Li rigardis la okulojn de Petro kaj skribis ion sur folio.', "A doctor came. He looked at Petro's eyes and wrote something on a sheet of paper."],
			['"Tagnokta litrestado," legis Petro. "Ĉu tio signifas: sen lernejo?"', '"Round-the-clock staying in bed," read Petro. "Does that mean: no school?"'],
			['"Jes," diris la kuracisto. "Dum tri tagoj."', '"Yes," said the doctor. "For three days."'],
			['Petro brakumis lin. "Tio estas la plej bela vorto en la mondo!"', 'Petro hugged him. "That is the most beautiful word in the world!"']
		],
		asks: [
			ask('Kiun nomon ricevis la hundo?', ['Panŝtelisto', 'Vortofaristo', 'Neĝhundo'], 3, 'What name was the dog given?'),
			ask('Kial Petro havis kapdoloron?', ['Li malvarmumis.', 'Li legis tro multe.', 'Li falis de la muro.'], 7, 'Why did Petro have a headache?'),
			ask('Kion skribis la kuracisto?', ['"Tagnokta litrestado"', '"Terpoma supo"', '"Malsanulejo"'], 10, 'What did the doctor write?'),
			ask('Kial Petro brakumis la kuraciston?', ['Li ne devos iri al la lernejo.', 'La kapdoloro finiĝis.', 'Li volas esti kuracisto.'], 10, 'Why did Petro hug the doctor?')
		]
	},
	{
		id: 'postelefono', unit: 'compounds', title: 'La poŝtelefono', en: 'The mobile phone', who: ['Karlo', 'Marta'], names: ['Karlo', 'Marta'], built: { proksime: 'nearby' },
		lines: [
			['Marta, mi havas malbonan novaĵon. Mi perdis mian poŝtelefonon!', 'Marta, I have bad news. I have lost my mobile phone!', 0],
			['Tio ne estas novaĵo, Karlo. Ĉu vi serĉis en viaj poŝoj?', 'That is not news, Karlo. Have you looked in your pockets?', 1],
			['En ĉiuj. Ili estas plenaj de paneroj.', 'In all of them. They are full of crumbs.', 0],
			['Kaj en la dormoĉambro? Kaj sur la skribotablo?', 'And in the bedroom? And on the desk?', 1],
			['Ankaŭ tie. Mi foliumis ĉiujn librojn.', 'There too. I have leafed through every book.', 0],
			['Kiam vi laste uzis ĝin?', 'When did you last use it?', 1],
			['Dum la matenmanĝo. Mi telefonis al mia avino.', 'During breakfast. I phoned my grandmother.', 0],
			['Karlo, kiel vi nun parolas kun mi?', 'Karlo, how are you talking to me now?', 1],
			['Kun granda doloro en la koro!', 'With great pain in my heart!', 0],
			['Ne, Karlo. Per kio?', 'No, Karlo. By means of what?', 1],
			['Per... Marta, vi estas tre bonkora virino.', 'By means of... Marta, you are a very kind-hearted woman.', 0],
			['Kaj kie estas via telefono?', 'And where is your phone?', 1],
			['Proksime. Tre proksime. Ĉe mia kapo.', 'Near. Very near. By my head.', 0]
		],
		asks: [
			ask('Kion serĉas Karlo?', ['La poŝtelefonon', 'La monujon', 'La ŝlosilojn'], 1, 'What is Karlo looking for?'),
			ask('Kio estas en la poŝoj de Karlo?', ['Paneroj', 'Moneroj', 'Folioj'], 3, "What is in Karlo's pockets?"),
			ask('Kie estas la telefono?', ['Ĉe la kapo de Karlo', 'En la dormoĉambro', 'Ĉe la avino'], 13, 'Where is the phone?'),
			ask('How does Karlo misread "Kiel vi parolas"?', ['He answers in what manner, not by what means.', 'He thinks she asks where.', 'He thinks she asks why.'], 9)
		]
	}
];
