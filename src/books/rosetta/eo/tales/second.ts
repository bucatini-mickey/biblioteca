/** Stories and dialogues for units 9 to 16. The people of ./first.ts, and their neighbours. */
import { ask, no, yes, type Tale } from './types.ts';

export const SECOND: Tale[] = [
	// ------------------------------------------------------------ 9: the asking words
	{
		id: 'trajno', unit: 'ask', title: 'Kiam venos la trajno?', en: 'When will the train come?', names: ['Karlo'],
		lines: [
			['Karlo atendas la trajnon al la urbo.', 'Karlo is waiting for the train to the town.'],
			['"Kiam ĝi venos?" li demandas.', '"When will it come?" he asks.'],
			['"Baldaŭ," respondas maljuna homo. "Kien vi iras?"', '"Soon," answers an old man. "Where are you going?"'],
			['"Al la urbo. Kiel baldaŭ?"', '"To the town. How soon?"'],
			['"Tre baldaŭ. Kie vi loĝas? Kiu estas via patro? Kial vi iras al la urbo?"', '"Very soon. Where do you live? Who is your father? Why are you going to the town?"'],
			['Karlo respondas, respondas kaj respondas.', 'Karlo answers, answers and answers.'],
			['Nun la homo scias multe pri Karlo, pri lia frato kaj pri lia hundo.', 'Now the man knows a lot about Karlo, about his brother and about his dog.'],
			['"Kaj kiel vi fartas?" demandas la homo.', '"And how are you?" asks the man.'],
			['"Mi estas laca. Kaj vi? Kiu vi estas?"', '"I am tired. And you? Who are you?"'],
			['La trajno alvenas, kaj la homo eniras ĝin.', 'The train arrives, and the man gets on it.'],
			['"Kial vi volas scii?" li respondas.', '"Why do you want to know?" he answers.']
		],
		asks: [
			ask('Kion atendas Karlo?', ['La trajnon', 'La patron', 'La hundon'], 1, 'What is Karlo waiting for?'),
			ask('Kiu demandas multe?', ['La maljuna homo', 'La frato de Karlo', 'La hundo'], 5, 'Who asks a lot?'),
			yes('La homo scias, kie Karlo loĝas.', 'The man knows where Karlo lives.', 6),
			ask('What does Karlo learn about the man?', ['Nothing', 'His name', 'Where he lives'], 11)
		]
	},
	{
		id: 'kial', unit: 'ask', title: 'Kion vi serĉas?', en: 'What are you looking for?', who: ['Petro', 'Patro'], names: ['Petro'],
		lines: [
			['Kion vi serĉas, patro?', 'What are you looking for, father?', 0],
			['Mi serĉas libron.', 'I am looking for a book.', 1],
			['Kian libron?', 'What kind of book?', 0],
			['Libron pri trajnoj.', 'A book about trains.', 1],
			['Kial vi serĉas ĝin?', 'Why are you looking for it?', 0],
			['Ĉar mi ne trovas ĝin!', 'Because I cannot find it!', 1],
			['Kies libro ĝi estas?', 'Whose book is it?', 0],
			['Mia.', 'Mine.', 1],
			['Kiom ĝi kostis?', 'How much did it cost?', 0],
			['Multe... Petro, sur kio vi sidas?', 'A lot... Petro, what are you sitting on?', 1],
			['Sur libro.', 'On a book.', 0],
			['Kaj pri kio ĝi estas?', 'And what is it about?', 1],
			['Pri trajnoj. Kial? Ĉu vi volas legi ĝin?', 'About trains. Why? Do you want to read it?', 0]
		],
		asks: [
			ask('Pri kio estas la libro?', ['Pri trajnoj', 'Pri birdoj', 'Pri vortoj'], 4, 'What is the book about?'),
			ask('Kies libro ĝi estas?', ['De la patro', 'De Petro', 'De nia amiko'], 8, 'Whose book is it?'),
			ask('Kie estas la libro?', ['Sub Petro', 'Sur la tablo', 'En la ĝardeno'], 11, 'Where is the book?'),
			no('La libro kostis malmulte.', 'The book cost little.', 10)
		]
	},
	// ------------------------------------------------------------ 10: the pointing words
	{
		id: 'petro-vendas', unit: 'point', title: 'Petro vendas katon', en: 'Petro sells a cat', names: ['Petro', 'Marta'],
		lines: [
			['Petro volas aĉeti interesan libron, sed li ne havas monon.', 'Petro wants to buy an interesting book, but he has no money.'],
			['Tial li prenas la katon kaj iras al Marta.', 'So he takes the cat and goes to Marta.'],
			['"Ĉi tiu kato estas tre bona," li diras. "Kaj malmultekosta!"', '"This cat is very good," he says. "And cheap!"'],
			['Marta donas al li la monon kaj prenas Nigran.', 'Marta gives him the money and takes Nigra.'],
			['Sed katoj ne scias, kion signifas mono.', 'But cats do not know what money means.'],
			['Vespere Nigra jam sidas en la ĝardeno de Petro.', "In the evening Nigra is already sitting in Petro's garden."],
			['Matene Petro vendas la saman katon al alia homo.', 'In the morning Petro sells the same cat to another person.'],
			['Kaj vespere Nigra estas tie, kie ĝi loĝas.', 'And in the evening Nigra is there where it lives.'],
			['"Tio ne estas bona laboro, Petro!" diras la patro. "Donu al ili tiun monon!"', '"That is not good work, Petro!" says the father. "Give them that money!"'],
			['Petro donas la monon al ili. La libron li ne povas aĉeti.', 'Petro gives the money to them. The book he cannot buy.'],
			['Sed Marta donas al li alian libron: "Kio estas mono?"', 'But Marta gives him another book: "What is money?"']
		],
		asks: [
			ask('Kion vendas Petro?', ['Katon', 'Libron', 'Hundon'], 3, 'What does Petro sell?'),
			ask('Kial li vendas ĝin?', ['Li volas aĉeti libron.', 'La kato estas malbona.', 'Lia patro petis tion.'], 1, 'Why does he sell it?'),
			yes('Vespere la kato venas al la domo de Petro.', "In the evening the cat comes to Petro's house.", 6),
			no('Petro aĉetas la interesan libron.', 'Petro buys the interesting book.', 10)
		]
	},
	{
		id: 'libro-sen-vortoj', unit: 'point', title: 'Kiom kostas tiu libro?', en: 'How much is that book?', who: ['Karlo', 'Homo'], names: ['Karlo'], built: { malbela: 'ugly' },
		lines: [
			['Saluton! Kiom kostas ĉi tiu libro?', 'Hello! How much does this book cost?', 0],
			['Tiu? Ĝi estas tre malmultekosta.', 'That one? It is very cheap.', 1],
			['Montru ĝin al mi, mi petas.', 'Show it to me, please.', 0],
			['Jen! Bela libro, ĉu ne?', 'Here! A beautiful book, is it not?', 1],
			['Sed ĉi tiu libro ne havas vortojn!', 'But this book has no words!', 0],
			['Tial ĝi estas malkara.', 'That is why it is cheap.', 1],
			['Kaj tiu alia, sur la tablo?', 'And that other one, on the table?', 0],
			['Tiu havas multajn vortojn. Ĝi estas multekosta.', 'That one has many words. It is expensive.', 1],
			['En kiu lingvo ĝi estas?', 'What language is it in?', 0],
			['Mi ne scias. Interesa demando!', 'I do not know. Interesting question!', 1],
			['Mi prenas ĉi tiun, la libron sen vortoj.', 'I am taking this one, the book without words.', 0],
			['Vere? Kial?', 'Really? Why?', 1],
			['Ĉi tiun mi komprenas.', 'This one I understand.', 0]
		],
		asks: [
			ask('Kial la libro estas malkara?', ['Ĝi ne havas vortojn.', 'Ĝi estas malnova.', 'Ĝi estas malbela.'], 5, 'Why is the book cheap?'),
			ask('Kia estas la alia libro?', ['Multekosta', 'Malgranda', 'Facila'], 8, 'What is the other book like?'),
			no('La homo scias, en kiu lingvo la libro estas.', 'The man knows what language the book is in.', 10),
			ask('Kiun libron prenas Karlo?', ['La libron sen vortoj', 'La libron sur la tablo', 'La multekostan libron'], 11, 'Which book does Karlo take?')
		]
	},
	// ------------------------------------------------------------ 11: some, every, none
	{
		id: 'neniu', unit: 'all', title: 'Neniu', en: 'Nobody', names: ['Petro'],
		lines: [
			['Iu manĝis la tutan panon.', 'Someone has eaten all the bread.'],
			['"Kiu faris tion?" demandas la patro.', '"Who did that?" asks the father.'],
			['"Neniu," respondas ĉiuj.', '"Nobody," everyone answers.'],
			['La patro pensas. "Neniu loĝas en nia domo," li diras. "Neniu manĝas ĉion kaj perdas ĉion."', 'The father thinks. "Nobody lives in our house," he says. "Nobody eats everything and loses everything."'],
			['Vespere li metas alian panon sur la tablon. Tiam li sidas kaj atendas.', 'In the evening he puts another loaf on the table. Then he sits and waits.'],
			['Nokte iu venas. Tio estas la hundo.', 'At night someone comes. It is the dog.'],
			['Iu alia venas. Tio estas la kato.', 'Someone else comes. It is the cat.'],
			['Kaj tiam venas Petro.', 'And then comes Petro.'],
			['"Kien vi iras?" demandas la patro. "Nenien," diras Petro.', '"Where are you going?" asks the father. "Nowhere," says Petro.'],
			['"Kion vi volas?" "Nenion." "Bone!"', '"What do you want?" "Nothing." "Good!"'],
			['Matene ne estas pano sur la tablo.', 'In the morning there is no bread on the table.'],
			['"Kiu manĝis ĝin?" demandas ĉiuj.', '"Who ate it?" everyone asks.'],
			['"Neniu," respondas la patro. "Kaj ĝi estis tre bona."', '"Nobody," answers the father. "And it was very good."']
		],
		asks: [
			ask('Kiu venas nokte?', ['La hundo, la kato kaj Petro', 'Nur la hundo', 'Neniu'], 8, 'Who comes at night?'),
			ask('Kion diras Petro, kiam la patro demandas?', ['"Nenien" kaj "nenion"', '"Pardonu"', '"Mi volas panon"'], 9, 'What does Petro say when the father asks?'),
			ask('Who ate the second loaf?', ['The father', 'The dog', 'Petro'], 13),
			ask('What is the joke in "Neniu loĝas en nia domo"?', ['He treats "Nobody" as a person.', 'The house is empty.', 'Nobody likes the house.'], 4)
		]
	},
	{
		id: 'ien', unit: 'all', title: 'Ien, iam', en: 'Somewhere, sometime', who: ['Marta', 'Karlo'], names: ['Marta', 'Karlo'],
		lines: [
			['Karlo, mi volas vojaĝi ien.', 'Karlo, I want to travel somewhere.', 0],
			['Kien?', 'Where to?', 1],
			['Kien ajn! Mi volas vidi la tutan mondon.', 'Anywhere! I want to see the whole world.', 0],
			['Kaj kion vi faros tie?', 'And what will you do there?', 1],
			['Mi renkontos homojn, ĉiajn homojn!', 'I will meet people, every kind of people!', 0],
			['Mi ŝatas resti hejme. Hejme mi ĉiam trovas ĉion.', 'I like to stay at home. At home I always find everything.', 1],
			['Vi neniam trovas ion, Karlo. Vi ĉiam perdas ĉion.', 'You never find anything, Karlo. You always lose everything.', 0],
			['Nur miajn librojn. Kaj nur ofte.', 'Only my books. And only often.', 1],
			['Kaj kie estas via hundo?', 'And where is your dog?', 0],
			['Ĝi estas ie. Kato! Kato, venu!', 'It is somewhere. Kato! Kato, come!', 1],
			['Neniu venas.', 'Nobody is coming.', 0],
			['Ni devas serĉi ĝin. Ĝi povas esti ie ajn!', 'We must look for it. It can be anywhere at all!', 1],
			['Jen! Ni jam vojaĝas.', 'There! We are travelling already.', 0]
		],
		asks: [
			ask('Kion volas vidi Marta?', ['La tutan mondon', 'Nenion', 'La hejmon de Karlo'], 3, 'What does Marta want to see?'),
			ask('Kie ŝatas esti Karlo?', ['Hejme', 'Ĉie', 'En alia lando'], 6, 'Where does Karlo like to be?'),
			yes('Karlo ofte perdas librojn.', 'Karlo often loses books.', 8),
			ask('Kial ili nun vojaĝas?', ['Ili serĉas la hundon.', 'Ili iras al la trajno.', 'Ili renkontis iun.'], 12, 'Why are they travelling now?')
		]
	},
	// ------------------------------------------------------------ 12: people and places
	{
		id: 'malsana-rego', unit: 'folk', title: 'La malsana reĝo', en: 'The sick king', built: { instruistino: 'woman teacher' },
		lines: [
			['Iam en iu lando vivis riĉa reĝo.', 'Once in a certain country there lived a rich king.'],
			['Li havis multajn kuiristojn, sed neniun amikon.', 'He had many cooks, but no friend.'],
			['Iun tagon li estis malsana kaj malfeliĉa.', 'One day he was ill and unhappy.'],
			['Venis kuracisto. "Vi devas labori," li diris. "Reĝoj ne laboras," respondis la reĝo.', 'A doctor came. "You must work," he said. "Kings do not work," answered the king.'],
			['Venis instruistino. "Vi devas lerni," ŝi diris. "Reĝoj scias ĉion," respondis la reĝo.', 'A teacher came. "You must learn," she said. "Kings know everything," answered the king.'],
			['Venis muzikistoj kaj ludis. La reĝo dormis.', 'Musicians came and played. The king slept.'],
			['Vespere venis maljunulino, la avino de kuiristo. "Venu kun mi al la kuirejo," ŝi diris.', "In the evening came an old woman, a cook's grandmother. \"Come with me to the kitchen,\" she said."],
			['"Kie ĝi estas?" demandis la reĝo.', '"Where is it?" asked the king.'],
			['En la kuirejo sidis viroj kaj virinoj, knaboj kaj knabinoj. Ĉiuj manĝis kaj ridis kune.', 'In the kitchen sat men and women, boys and girls. Everyone was eating and laughing together.'],
			['Tiun vesperon la reĝo kuiris. Lia manĝo estis tre malbona, sed neniu diris tion.', 'That evening the king cooked. His meal was very bad, but nobody said so.'],
			['Nun li estas sana. Ĉiutage li kuiras por ĉiuj.', 'Now he is healthy. Every day he cooks for everyone.'],
			['Kaj ĉiutage la kuiristoj iras al la kuracisto.', 'And every day the cooks go to the doctor.']
		],
		asks: [
			ask('Kion la reĝo ne havis?', ['Amikon', 'Kuiriston', 'Kuirejon'], 2, 'What did the king not have?'),
			ask('Kiu helpis la reĝon?', ['La maljunulino', 'La kuracisto', 'La muzikistoj'], 7, 'Who helped the king?'),
			no('La manĝo de la reĝo estis bona.', "The king's meal was good.", 10),
			ask('Why do the cooks see the doctor every day?', ["The king's food makes them ill.", 'The doctor is their friend.', 'They work too much.'], 12)
		]
	},
	{
		id: 'kuracisto', unit: 'folk', title: 'Ĉe la kuracisto', en: "At the doctor's", who: ['Kuracisto', 'Maljunulo'], built: { kantistino: 'woman singer' },
		lines: [
			['Bonan tagon, sinjoro. Kiel vi fartas?', 'Good day, sir. How are you?', 0],
			['Bone, dankon. Kaj vi?', 'Well, thank you. And you?', 1],
			['Bone. Sed kial vi venis al la malsanulejo?', 'Well. But why have you come to the hospital?', 0],
			['Mia edzino diris, ke tio estas necesa.', 'My wife said that it is necessary.', 1],
			['Ĉu vi dormas bone?', 'Do you sleep well?', 0],
			['Jes, ĉie: en la trajno, en la kafejo, en la preĝejo...', 'Yes, everywhere: on the train, in the café, in church...', 1],
			['Kaj nokte?', 'And at night?', 0],
			['Nokte mi ne dormas. Nokte mia edzino kantas.', 'At night I do not sleep. At night my wife sings.', 1],
			['Ĉu ŝi estas kantistino?', 'Is she a singer?', 0],
			['Ne. Tial mi ne dormas.', 'No. That is why I do not sleep.', 1],
			['Mi komprenas. Ŝi devas kanti en alia loko.', 'I understand. She must sing in another place.', 0],
			['Bone! Kie?', 'Good! Where?', 1],
			['En la preĝejo.', 'In church.', 0],
			['Ne, ne, sinjoro! Tie mi dormas!', 'No, no, sir! That is where I sleep!', 1]
		],
		asks: [
			ask('Kial la maljunulo ne dormas nokte?', ['Lia edzino kantas.', 'Li laboras.', 'Li estas malsana.'], 8, 'Why does the old man not sleep at night?'),
			ask('Kie li dormas bone?', ['En la preĝejo', 'En la malsanulejo', 'Nenie'], 6, 'Where does he sleep well?'),
			no('Lia edzino estas kantistino.', 'His wife is a singer.', 10),
			ask('Why does he not like the doctor\'s idea?', ['He needs the church for sleeping.', 'His wife does not pray.', 'The church is too far.'], 14)
		]
	},
	// ------------------------------------------------------------ 13: tools and stuff
	{
		id: 'slosilo', unit: 'made', title: 'Kie estas la ŝlosilo?', en: 'Where is the key?', names: ['Karlo', 'Petro'],
		lines: [
			['Karlo bezonas la ŝlosilon de la domo.', 'Karlo needs the key of the house.'],
			['Li serĉas en la monujo, sed tie estas nur moneroj.', 'He looks in the wallet, but there are only coins there.'],
			['Li serĉas sur la tablo. Tie estas telero kun fromaĝo, tranĉilo kaj multaj paneroj.', 'He looks on the table. There is a plate with cheese, a knife and many crumbs.'],
			['"Ĉu ĝi estas en la sukerujo?" demandas Petro.', '"Is it in the sugar bowl?" asks Petro.'],
			['"Kiu metas ŝlosilon en sukerujon?" diras Karlo, sed li serĉas ankaŭ tie.', '"Who puts a key in a sugar bowl?" says Karlo, but he looks there too.'],
			['En la sukero li trovas skribilon. "Mia skribilo!" diras Petro feliĉe.', 'In the sugar he finds a pen. "My pen!" says Petro happily.'],
			['Kun kandelo en la mano ili iras en la ĝardenon.', 'With a candle in hand they go into the garden.'],
			['Tie sidas la hundo kun nova ludilo.', 'There sits the dog with a new toy.'],
			['La ludilo estas la ŝlosilaro de la patro!', "The toy is the father's bunch of keys!"],
			['"Dankon, Kato!" diras Karlo. Nun li havas ĉiujn ŝlosilojn de la domo.', '"Thank you, Kato!" says Karlo. Now he has all the keys of the house.'],
			['"Kaj por kio vi bezonis la ŝlosilon?" demandas Petro.', '"And what did you need the key for?" asks Petro.'],
			['Karlo pensas longe. "Mi forgesis."', 'Karlo thinks for a long time. "I have forgotten."']
		],
		asks: [
			ask('Kion Karlo trovas en la sukerujo?', ['Skribilon', 'Ŝlosilon', 'Monerojn'], 6, 'What does Karlo find in the sugar bowl?'),
			ask('Per kio ludas la hundo?', ['Per la ŝlosilaro', 'Per kandelo', 'Per tranĉilo'], 9, 'What is the dog playing with?'),
			yes('En la monujo estas moneroj.', 'There are coins in the wallet.', 2),
			ask('Why did Karlo want the key?', ['He no longer knows.', 'To lock the house.', 'To open the sugar bowl.'], 12)
		]
	},
	{
		id: 'supo', unit: 'made', title: 'Karlo kuiras', en: 'Karlo cooks', who: ['Karlo', 'Marta'], names: ['Karlo', 'Marta'],
		lines: [
			['Marta, mi kuiras supon. Kion mi bezonas?', 'Marta, I am cooking soup. What do I need?', 0],
			['Akvon, salon kaj ion bonan. Ĉu vi havas ovojn?', 'Water, salt and something good. Do you have eggs?', 1],
			['Ne, sed mi havas fromaĝon. Per kio mi tranĉu ĝin?', 'No, but I have cheese. What shall I cut it with?', 0],
			['Per tranĉilo, Karlo.', 'With a knife, Karlo.', 1],
			['Mi ne trovas la tranĉilon. Mi tranĉas per telero.', 'I cannot find the knife. I am cutting with a plate.', 0],
			['Per telero? Kaj viaj fingroj?', 'With a plate? And your fingers?', 1],
			['Mi ankoraŭ havas ilin. Ĉiujn!', 'I still have them. All of them!', 0],
			['Bone. Kaj la salo?', 'Good. And the salt?', 1],
			['La salujo ne estas ĉi tie. Mi prenis salon per mia skribilo.', 'The salt cellar is not here. I took some salt with my pen.', 0],
			['Karlo! Kia estas la supo nun?', 'Karlo! What is the soup like now?', 1],
			['Varma. Kaj blua.', 'Warm. And blue.', 0],
			['Mi manĝos ĉe mia avino.', "I will eat at my grandmother's.", 1]
		],
		asks: [
			ask('Per kio Karlo tranĉas la fromaĝon?', ['Per telero', 'Per tranĉilo', 'Per la mano'], 5, 'What does Karlo cut the cheese with?'),
			ask('Kial la supo estas blua?', ['Karlo prenis la salon per skribilo.', 'La fromaĝo estas blua.', 'La telero estas blua.'], 9, 'Why is the soup blue?'),
			no('Karlo perdis fingron.', 'Karlo has lost a finger.', 7),
			ask('Kie manĝos Marta?', ['Ĉe la avino', 'Ĉe Karlo', 'En la kafejo'], 12, 'Where will Marta eat?')
		]
	},
	// ------------------------------------------------------------ 14: size and tone
	{
		id: 'stona-supo', unit: 'size', title: 'Ŝtona supo', en: 'Stone soup', built: { ŝtona: 'of stone', fajreto: 'little fire', malbonega: 'terrible' },
		lines: [
			['Vespere maljunulo venis al malgranda vilaĝo sub la montoj.', 'In the evening an old man came to a small village under the mountains.'],
			['La vento kriegis, kaj pluvegis.', 'The wind was howling, and it was pouring with rain.'],
			['"Ĉu vi povas doni al mi ion por manĝi?" li demandis ĉe ĉiu dometo.', '"Can you give me something to eat?" he asked at every cottage.'],
			['"Ni havas nenion," respondis ĉiuj.', '"We have nothing," everyone answered.'],
			['La maljunulo ridetis. "Bonege! Mi havas ŝtonon."', 'The old man smiled. "Excellent! I have a stone."'],
			['Li faris fajreton sur la strato kaj metis la ŝtonon en varmegan akvon.', 'He made a little fire in the street and put the stone in hot water.'],
			['Baldaŭ venis kelkaj knaboj, kaj tiam iliaj patrinoj. "Kia odoro!"', 'Soon a few boys came, and then their mothers. "What a smell!"'],
			['"Mia ŝtona supo estas bonega," diris la maljunulo. "Sed ĝi bezonas salon."', '"My stone soup is excellent," said the old man. "But it needs salt."'],
			['Iu donis salon. Iu alia donis fromaĝon, kaj iu avino donis kelkajn ovojn.', 'Someone gave salt. Someone else gave cheese, and some grandmother gave a few eggs.'],
			['La tuta vilaĝo manĝis kaj ridegis.', 'The whole village ate and roared with laughter.'],
			['"Kia bonega ŝtono!" oni diris. "Ĉu vi vendas ĝin?"', '"What an excellent stone!" people said. "Are you selling it?"'],
			['"Ne ĉi tiun," diris la maljunulo. "Sed ĉe la rivereto estas multaj."', '"Not this one," said the old man. "But there are many by the stream."']
		],
		asks: [
			ask('Kia estis la vetero?', ['Malbonega', 'Varma kaj bela', 'Suna'], 2, 'What was the weather like?'),
			ask('Kion metis la maljunulo en la akvon?', ['Ŝtonon', 'Panon', 'Nur salon'], 6, 'What did the old man put in the water?'),
			ask('What made the soup good?', ['What the villagers gave', 'The stone', 'The hot water'], 9),
			no('La maljunulo vendis la ŝtonon.', 'The old man sold the stone.', 12)
		]
	},
	{
		id: 'autaco', unit: 'size', title: 'La aŭtaĉo', en: 'The old banger', who: ['Petro', 'Paĉjo'], names: ['Petro'], built: { lageto: 'little lake, pond', iomete: 'a tiny bit' },
		lines: [
			['Paĉjo, kial la aŭto bruas?', 'Dad, why is the car making a noise?', 0],
			['Ĝi ne bruas, Petro. Ĝi kantas.', 'It is not making a noise, Petro. It is singing.', 1],
			['Panjo diras, ke ĝi estas aŭtaĉo.', 'Mum says that it is an old banger.', 0],
			['Panjo ne komprenas muzikon.', 'Mum does not understand music.', 1],
			['Kaj kio estas tiu fiodoro?', 'And what is that stench?', 0],
			['Tio estas la maro!', 'That is the sea!', 1],
			['La maro ne odoras tiel, paĉjo.', 'The sea does not smell like that, dad.', 0],
			['Bone, tio estas la aŭto. Sed vidu, kia bela lageto!', 'All right, that is the car. But see what a beautiful little lake!', 1],
			['Paĉjo... ni ne iras nun.', 'Dad... we are not moving now.', 0],
			['La aŭto volas vidi la lageton.', 'The car wants to see the little lake.', 1],
			['Ni estas en la lageto, paĉjo.', 'We are in the little lake, dad.', 0],
			['Nur iomete.', 'Only a tiny bit.', 1],
			['Panjo pravis.', 'Mum was right.', 0]
		],
		asks: [
			ask('Kion diras panjo pri la aŭto?', ['Ĝi estas aŭtaĉo.', 'Ĝi kantas bele.', 'Ĝi estas nova.'], 3, 'What does mum say about the car?'),
			ask('Kio odoras?', ['La aŭto', 'La maro', 'La fromaĝo'], 8, 'What smells?'),
			ask('Kie estas la aŭto nun?', ['En la lageto', 'Ĉe la maro', 'Sur monto'], 11, 'Where is the car now?'),
			no('Petro ne aŭdas la aŭton.', 'Petro does not hear the car.', 1)
		]
	},
	// ------------------------------------------------------------ 15: -ig and -iĝ
	{
		id: 'pordo', unit: 'change', title: 'La pordo malfermiĝis', en: 'The door opened', names: ['Karlo'],
		lines: [
			['Nokte Karlo vekiĝis.', 'In the night Karlo woke up.'],
			['La pordo de lia ĉambro malrapide malfermiĝis.', 'The door of his room slowly opened.'],
			['Neniu malfermis ĝin. Neniu staris tie.', 'Nobody opened it. Nobody was standing there.'],
			['Karlo leviĝis kaj fermis ĝin. Ĝi malfermiĝis.', 'Karlo got up and closed it. It opened.'],
			['Li fermis ĝin. Ĝi malfermiĝis. La manoj de Karlo malvarmiĝis.', "He closed it. It opened. Karlo's hands turned cold."],
			['Tiam io rompiĝis en la kuirejo.', 'Then something broke in the kitchen.'],
			['Karlo bruligis kandelon kaj malrapide iris al la kuirejo.', 'Karlo lit a candle and slowly went to the kitchen.'],
			['Sur la tablo sidis Nigra. Sub la tablo estis telero, sed ne tuta.', 'On the table sat Nigra. Under the table was a plate, but not a whole one.'],
			['"Vi vekis min!" diris Karlo. "Vi malfermis mian pordon, kaj vi rompis la teleron!"', '"You woke me!" said Karlo. "You opened my door, and you broke the plate!"'],
			['Nigra ne moviĝis.', 'Nigra did not move.'],
			['"Vi vekiĝis," ĝi pensis. "La pordo malfermiĝis. Kaj la telero rompiĝis."', '"You woke up," it thought. "The door opened. And the plate got broken."']
		],
		asks: [
			ask('Kio rompiĝis?', ['Telero', 'Fenestro', 'La pordo'], 8, 'What got broken?'),
			ask('Kiu sidis en la kuirejo?', ['La kato', 'La hundo', 'Neniu'], 8, 'Who was sitting in the kitchen?'),
			ask('"Vi rompis" or "rompiĝis": why does Nigra choose the second?', ['It blames nobody.', 'It means the future.', 'It means the same.'], 11),
			no('Karlo malfermis la pordon.', 'Karlo opened the door.', 4)
		]
	},
	{
		id: 'naskigtago', unit: 'change', title: 'Naskiĝtago', en: 'A birthday', who: ['Marta', 'Karlo'], names: ['Marta', 'Karlo'],
		lines: [
			['Karlo, vekiĝu! La suno jam leviĝis.', 'Karlo, wake up! The sun has already risen.', 0],
			['Mi ne estas la suno.', 'I am not the sun.', 1],
			['Sed hodiaŭ estas via naskiĝtago!', 'But today is your birthday!', 0],
			['Mi naskiĝis vespere. Veku min vespere.', 'I was born in the evening. Wake me in the evening.', 1],
			['Via kafo malvarmiĝas.', 'Your coffee is getting cold.', 0],
			['Varmigu ĝin, mi petas.', 'Warm it, please.', 1],
			['Karlo, leviĝu kaj vestiĝu! Viaj amikoj venos.', 'Karlo, get up and get dressed! Your friends are coming.', 0],
			['Kiam ili venos?', 'When will they come?', 1],
			['Nun. Ĉu vi aŭdas? La pordo malfermiĝas.', 'Now. Do you hear? The door is opening.', 0],
			['Fermu ĝin! Mi ankoraŭ ne vestiĝis!', 'Close it! I have not got dressed yet!', 1],
			['Ĝi jam fermiĝis. Ĉiuj estas en via ĉambro.', 'It has already closed. Everyone is in your room.', 0],
			['Saluton al ĉiuj... Mi nun ruĝiĝas.', 'Hello, everyone... I am blushing now.', 1]
		],
		asks: [
			ask('Kiu tago estas hodiaŭ?', ['La naskiĝtago de Karlo', 'La naskiĝtago de Marta', 'Tago sen suno'], 3, 'What day is it today?'),
			ask('Kial Karlo ne volas leviĝi?', ['Li naskiĝis vespere.', 'Li estas malsana.', 'La kafo estas malvarma.'], 4, 'Why does Karlo not want to get up?'),
			ask('Kie estas la amikoj de Karlo nun?', ['En lia ĉambro', 'Sur la strato', 'Hejme'], 11, "Where are Karlo's friends now?"),
			no('Karlo jam vestiĝis.', 'Karlo has already got dressed.', 10)
		]
	},
	// ------------------------------------------------------------ 16: re-, ek-, dis-, mis-, -ad
	{
		id: 'letero', unit: 'action', title: 'La letero', en: 'The letter', built: { eksalti: 'to jump up' }, names: ['Karlo', 'Marta'],
		lines: [
			['Karlo skribis leteron al Marta: "Mi amas vin. Mi ne ŝatas vian hundon."', 'Karlo wrote a letter to Marta: "I love you. I do not like your dog."'],
			['Li relegis ĝin la tutan nokton, kaj matene li sendis ĝin.', 'He reread it all night, and in the morning he sent it.'],
			['Tiam li atendis respondon. Li rigardis el la fenestro kaj aŭskultis la bruon de la strato.', 'Then he waited for an answer. He looked out of the window and listened to the noise of the street.'],
			['Nenio venis. "Ŝi forĵetis mian leteron," li pensis, kaj li ekploris.', 'Nothing came. "She threw away my letter," he thought, and he burst into tears.'],
			['Li provis kanti, sed la kantado ne helpis.', 'He tried to sing, but the singing did not help.'],
			['Vespere Marta venis al li kun la hundo.', 'In the evening Marta came to him with the dog.'],
			['"Mi ricevis vian leteron," ŝi diris. "Sed la hundo disŝiris ĝin, kaj mi povis legi nur la komencon kaj la finon."', '"I got your letter," she said. "But the dog tore it up, and I could only read the beginning and the end."'],
			['"Mi amas... vian hundon," ŝi relegis kaj ridetis.', '"I love... your dog," she read again, and smiled.'],
			['"Tio estas tre bela letero, Karlo! Mi devas foriri ĝis morgaŭ. Mi lasas la hundon ĉe vi!"', '"That is a very beautiful letter, Karlo! I must go away until tomorrow. I am leaving the dog with you!"'],
			['Karlo volis diri, ke ŝi miskomprenis. Sed Marta jam foriris.', 'Karlo wanted to say that she had misunderstood. But Marta had already gone.'],
			['La hundo eksaltis, kuŝiĝis en la lito de Karlo kaj ekdormis.', "The dog jumped up, lay down in Karlo's bed and fell asleep."],
			['Tiun nokton Karlo komencis novan leteron. Mallongan, sen hundoj.', 'That night Karlo began a new letter. A short one, with no dogs.']
		],
		asks: [
			ask('Kion vere skribis Karlo?', ['Li ne ŝatas la hundon.', 'Li amas la hundon.', 'Li volas havi hundon.'], 1, 'What did Karlo really write?'),
			ask('Kio okazis al la letero?', ['La hundo disŝiris ĝin.', 'Marta forĵetis ĝin.', 'Ĝi falis en akvon.'], 7, 'What happened to the letter?'),
			yes('Marta miskomprenis la leteron.', 'Marta misunderstood the letter.', 10),
			ask('Kie dormas la hundo?', ['En la lito de Karlo', 'Sur la strato', 'Ĉe Marta'], 11, 'Where is the dog sleeping?')
		]
	},
	{
		id: 'gis-revido', unit: 'action', title: 'Ĝis revido, avino!', en: 'Goodbye, grandmother!', built: { reprovi: 'to try again' }, who: ['Karlo', 'Avino'], names: ['Karlo'],
		lines: [
			['Avino, mi devas foriri. Ĝis revido!', 'Grandmother, I must leave. Goodbye!', 0],
			['Jam? Sidiĝu kaj provu mian supon.', 'Already? Sit down and try my soup.', 1],
			['Mi jam provis ĝin. Ĝi estis bonega.', 'I have already tried it. It was excellent.', 0],
			['Reprovu ĝin! Kaj portu iom al via frato.', 'Try it again! And take some to your brother.', 1],
			['Dankon, avino. Nun mi vere foriras.', 'Thank you, grandmother. Now I am really leaving.', 0],
			['Ĝis revido, kara! Kaj kiel fartas via patro?', 'Goodbye, dear! And how is your father?', 1],
			['Bone, avino. Ĝis revido!', 'Well, grandmother. Goodbye!', 0],
			['Ĝis! Ĉu vi ricevis mian leteron?', 'Bye! Did you get my letter?', 1],
			['Jes, kaj mi relegis ĝin. Ĝis!', 'Yes, and I read it again. Bye!', 0],
			['Mi forgesis skribi pri la kato.', 'I forgot to write about the cat.', 1],
			['Kio okazis al la kato?', 'What happened to the cat?', 0],
			['Revenu kaj sidiĝu.', 'Come back and sit down.', 1],
			['Jen, mi sidas. Kio okazis?', 'There, I am sitting. What happened?', 0],
			['Nenio. Sed nun vi sidas. Manĝu!', 'Nothing. But now you are sitting. Eat!', 1]
		],
		asks: [
			ask('Kion volas la avino?', ['Ke Karlo restu', 'Ke Karlo foriru', 'Ke Karlo skribu'], 14, 'What does the grandmother want?'),
			ask('Kio okazis al la kato?', ['Nenio', 'Ĝi forkuris.', 'Ĝi falis en la supon.'], 14, 'What happened to the cat?'),
			yes('Karlo jam manĝis la supon.', 'Karlo has already eaten the soup.', 3),
			no('Karlo ne ricevis la leteron.', 'Karlo did not get the letter.', 9)
		]
	}
];
