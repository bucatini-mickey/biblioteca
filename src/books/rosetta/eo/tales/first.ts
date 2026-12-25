/**
 * Stories and dialogues for units 1 to 8. Karlo, his small brother Petro, their father, Marta next door, a white
 * cat called Nigra ("Black") and a black dog called Kato ("Cat") are met here and stay to the end of the course.
 */
import { ask, no, yes, type Tale } from './types.ts';

export const FIRST: Tale[] = [
	// ------------------------------------------------------------ 1: nouns and the present
	{
		id: 'birdo', unit: 'things', title: 'Kato kaj birdo', en: 'A cat and a bird',
		lines: [
			['Jen kato.', 'Here is a cat.'],
			['La kato dormas.', 'The cat is sleeping.'],
			['Jen birdo.', 'Here is a bird.'],
			['La birdo kantas kaj kantas.', 'The bird sings and sings.'],
			['La kato ne dormas.', 'The cat is not sleeping.'],
			['La kato kuras!', 'The cat is running!'],
			['La birdo flugas.', 'The bird is flying.'],
			['Kato ne flugas.', 'A cat does not fly.'],
			['La birdo kantas.', 'The bird is singing.'],
			['La kato dormas.', 'The cat is sleeping.']
		],
		asks: [
			yes('La birdo kantas.', 'The bird sings.', 4),
			no('La kato flugas.', 'The cat flies.', 8),
			ask('Why does the cat wake up?', ['The bird is singing.', 'A dog is running.', 'A child is playing.'], 4),
			ask('What is the cat doing at the end?', ['Sleeping', 'Running', 'Singing'], 10)
		]
	},
	{
		id: 'fluganta-hundo', unit: 'things', title: 'La hundo flugas!', en: 'The dog is flying!', who: ['Infano', 'Homo'],
		lines: [
			['Jen hundo!', 'Look, a dog!', 0],
			['La hundo kantas.', 'The dog is singing.', 0],
			['Ne. Hundo ne kantas.', 'No. A dog does not sing.', 1],
			['La hundo kantas kaj flugas!', 'The dog is singing and flying!', 0],
			['Hundo ne flugas.', 'A dog does not fly.', 1],
			['Jen! La hundo flugas!', 'Look! The dog is flying!', 0],
			['Ne, ne. Jen birdo. Birdo kantas kaj flugas.', 'No, no. That is a bird. A bird sings and flies.', 1],
			['Birdo ne estas hundo.', 'A bird is not a dog.', 0],
			['Ne. Birdo estas birdo.', 'No. A bird is a bird.', 1],
			['Jen hundo!', 'Look, a dog!', 0],
			['Ne. Jen kato.', 'No. That is a cat.', 1]
		],
		asks: [
			ask('What was the flying dog?', ['A bird', 'A cat', 'A dog'], 7),
			no('Hundo flugas.', 'A dog flies.', 5),
			yes('Birdo flugas kaj kantas.', 'A bird flies and sings.', 7),
			ask('What is the second "dog"?', ['A cat', 'A bird', 'A child'], 11)
		]
	},
	// ------------------------------------------------------------ 2: adjectives and the plural
	{
		id: 'bona-kato', unit: 'kinds', title: 'Bona kato', en: 'A good cat',
		lines: [
			['Jen granda domo. La domo estas blanka kaj tre bela.', 'Here is a big house. The house is white and very beautiful.'],
			['Jen ruĝaj floroj kaj verdaj arboj.', 'Here are red flowers and green trees.'],
			['Jen juna hundo. La hundo estas granda kaj nigra.', 'Here is a young dog. The dog is big and black.'],
			['La hundo kuras kaj ludas.', 'The dog runs and plays.'],
			['La floroj ne estas tre belaj.', 'The flowers are not very beautiful.'],
			['La hundo estas bona, sed tre juna.', 'The dog is good, but very young.'],
			['Jen bela, blanka kato.', 'Here is a beautiful white cat.'],
			['La kato ne kuras kaj ne ludas.', 'The cat does not run and does not play.'],
			['Bona kato? Aŭ nova kato?', 'A good cat? Or a new cat?'],
			['Ne. Katoj ne estas bonaj aŭ novaj. Katoj dormas.', 'No. Cats are not good or new. Cats sleep.']
		],
		asks: [
			yes('La hundo estas nigra.', 'The dog is black.', 3),
			no('La floroj estas bluaj.', 'The flowers are blue.', 2),
			ask('What happened to the flowers?', ['The dog ran about in them.', 'The cat slept on them.', 'They were too old.'], 5),
			ask('What do cats do, according to the story?', ['They sleep.', 'They play.', 'They are good.'], 10)
		]
	},
	{
		id: 'bonaj-birdoj', unit: 'kinds', title: 'Bonaj birdoj', en: 'Good birds', who: ['Kato', 'Hundo'],
		lines: [
			['Jen arbo. La arbo estas granda kaj verda.', 'Here is a tree. The tree is big and green.', 1],
			['Kaj jen birdoj! Belaj birdoj!', 'And here are birds! Beautiful birds!', 0],
			['Ruĝaj birdoj, bluaj birdoj...', 'Red birds, blue birds...', 1],
			['Junaj birdoj. Grandaj birdoj. Bonaj birdoj.', 'Young birds. Big birds. Good birds.', 0],
			['Bonaj aŭ belaj?', 'Good or beautiful?', 1],
			['Belaj kaj bonaj. Tre, tre bonaj.', 'Beautiful and good. Very, very good.', 0],
			['Jen! La birdoj flugas.', 'Look! The birds are flying.', 1],
			['Birdoj ne estas bonaj bestoj.', 'Birds are not good animals.', 0],
			['Kaj la arbo?', 'And the tree?', 1],
			['La arbo estas tre bona. Arboj ne flugas.', 'The tree is very good. Trees do not fly.', 0]
		],
		asks: [
			no('La birdoj dormas.', 'The birds are sleeping.', 7),
			yes('La arbo estas verda.', 'The tree is green.', 1),
			ask('Why are the birds no longer "good" at the end?', ['They flew away.', 'They are too young.', 'They sing badly.'], 8),
			ask('What does the cat like about trees?', ['They do not fly.', 'They are green.', 'They are big.'], 10)
		]
	},
	// ------------------------------------------------------------ 3: adverbs and mal-
	{
		id: 'malrapida-hundo', unit: 'opposites', title: 'La malrapida hundo', en: 'The slow dog',
		lines: [
			['La hundo estas maljuna, granda kaj tre malrapida.', 'The dog is old, big and very slow.'],
			['La kato estas juna, malgranda kaj rapida.', 'The cat is young, small and fast.'],
			['Hodiaŭ estas varme.', 'It is warm today.'],
			['La kato kuras rapide. La hundo venas malrapide.', 'The cat runs quickly. The dog comes slowly.'],
			['Nun venas infano.', 'Now a child comes.'],
			['"Bela hundo! Bona hundo!" La infano parolas laŭte kaj longe.', '"Beautiful dog! Good dog!" The child talks loudly and for a long time.'],
			['La hundo estas feliĉa.', 'The dog is happy.'],
			['La kato ne estas feliĉa.', 'The cat is not happy.'],
			['Nun la kato ne kuras. Ankaŭ la kato venas malrapide, tre malrapide.', 'Now the cat is not running. The cat comes slowly too, very slowly.'],
			['"Bela kato! Bona kato!"', '"Beautiful cat! Good cat!"'],
			['Malrapida laboro estas bona laboro.', 'Slow work is good work.']
		],
		asks: [
			no('La kato estas maljuna.', 'The cat is old.', 2),
			yes('La infano parolas laŭte.', 'The child talks loudly.', 6),
			ask('Why is the cat unhappy at first?', ['The child praises only the dog.', 'It is too warm.', 'The dog is too fast.'], 8),
			ask('What does the cat learn?', ['Coming slowly pays.', 'Running is healthy.', 'Dogs are strong.'], 9)
		]
	},
	{
		id: 'ne', unit: 'opposites', title: 'Ne, malgranda!', en: 'No, small!', who: ['Homo', 'Infano'],
		lines: [
			['Jen granda hundo.', 'Here is a big dog.', 0],
			['Ne, malgranda!', 'No, small!', 1],
			['La hundo kuras rapide.', 'The dog is running quickly.', 0],
			['Ne, malrapide!', 'No, slowly!', 1],
			['Hodiaŭ estas varme.', 'It is warm today.', 0],
			['Ne, malvarme!', 'No, cold!', 1],
			['La infano parolas tre laŭte.', 'The child is talking very loudly.', 0],
			['Ne, mallaŭte!', 'No, quietly!', 1],
			['Kaj nun la infano ne dormas.', 'And now the child is not sleeping.', 0],
			['Ne! Nun la infano dormas!', 'No! Now the child is sleeping!', 1],
			['Tre bone.', 'Very good.', 0]
		],
		asks: [
			ask('What does the child do every time?', ['Says the opposite', 'Laughs', 'Runs about'], 2),
			ask('What does the child call the big dog?', ['Small', 'Slow', 'Cold'], 2),
			yes('La infano parolas laŭte.', 'The child talks loudly.', 7),
			ask('How does the adult win?', ['By saying the child is not asleep', 'By talking louder', 'By fetching the dog'], 9)
		]
	},
	// ------------------------------------------------------------ 4: pronouns and possessives
	{
		id: 'nigra', unit: 'people', title: 'Nigra estas blanka', en: 'Nigra is white', names: ['Karlo'],
		lines: [
			['Mi estas Karlo, kaj jen nia kato.', 'I am Karlo, and here is our cat.'],
			['Ĝi estas bela kaj tre, tre blanka.', 'It is beautiful and very, very white.'],
			['Ĝia nomo estas Nigra.', 'Its name is Nigra ("Black").'],
			['Mia patro ridas. Li estas feliĉa homo.', 'My father laughs. He is a happy man.'],
			['Jen nia hundo. Ĝi estas granda kaj nigra.', 'Here is our dog. It is big and black.'],
			['Ĝia nomo estas Kato.', 'Its name is Kato ("Cat").'],
			['Mia patro ridas tre laŭte.', 'My father laughs very loudly.'],
			['Hodiaŭ venas niaj amikoj.', 'Our friends are coming today.'],
			['"Ĉu via kato estas nigra?" "Ne. Ĝi estas Nigra."', '"Is your cat black?" "No. It is Nigra."'],
			['"Kaj ĉu ĝi estas via hundo?" "Jes, ĝi estas Kato."', '"And is it your dog?" "Yes, it is Kato."'],
			['Mia patro ne parolas. Li ridas kaj ridas.', 'My father does not speak. He laughs and laughs.'],
			['Niaj amikoj ne ridas. Ili estas lacaj.', 'Our friends are not laughing. They are tired.']
		],
		asks: [
			no('Nigra estas nigra kato.', 'Nigra is a black cat.', 2),
			yes('Kato estas granda hundo.', 'Kato is a big dog.', 5),
			ask('Who finds the names funny?', ["Karlo's father", 'The friends', 'The cat'], 7),
			ask('Why are the friends tired?', ['The names confuse them.', 'They have run a long way.', 'The dog is too loud.'], 10)
		]
	},
	{
		id: 'via-kato', unit: 'people', title: 'Ĉu ĝi estas via kato?', en: 'Is it your cat?', who: ['Marta', 'Karlo'], names: ['Marta', 'Karlo'],
		lines: [
			['Ĉu ĝi estas via kato?', 'Is it your cat?', 0],
			['Ne, ĝi estas mia hundo.', 'No, it is my dog.', 1],
			['Bela hundo! Kaj ĝia nomo?', 'Beautiful dog! And its name?', 0],
			['Kato.', 'Kato ("Cat").', 1],
			['Ne, ne la kato. La hundo.', 'No, not the cat. The dog.', 0],
			['Jes, la hundo. Ĝia nomo estas Kato.', 'Yes, the dog. Its name is Kato.', 1],
			['Kaj la nomo... ĉu ĝi estas bona nomo?', 'And the name... is it a good name?', 0],
			['Mia patro estas tre feliĉa homo.', 'My father is a very happy man.', 1],
			['Kaj vi? Ĉu vi estas Hundo?', 'And you? Are you Hundo ("Dog")?', 0],
			['Ne! Mi estas Karlo.', 'No! I am Karlo.', 1],
			['Bone. Mi estas Marta, kaj mi ne estas kato.', 'Good. I am Marta, and I am not a cat.', 0],
			['Kato! Ne! Ŝi estas mia amiko!', 'Kato! No! She is my friend!', 1]
		],
		asks: [
			ask('Whose is the animal?', ["Karlo's", "Marta's", "Their friend's"], 2),
			no('La hundo estas Karlo.', 'The dog is Karlo.', 6),
			ask('What does Marta first take "Kato" to mean?', ['A cat, not the dog', "Karlo's own name", 'A bad dog'], 5),
			yes('Marta ne estas kato.', 'Marta is not a cat.', 11)
		]
	},
	// ------------------------------------------------------------ 5: the object
	{
		id: 'mia-pano', unit: 'object', title: 'Mia pano', en: 'My bread', names: ['Petro'],
		lines: [
			['Mi havas bonan panon. Mia frato Petro havas ruĝan pomon.', 'I have good bread. My brother Petro has a red apple.'],
			['Mi legas longan libron.', 'I am reading a long book.'],
			['Mi ne vidas la hundon.', 'I do not see the dog.'],
			['La hundo vidas la panon.', 'The dog sees the bread.'],
			['La panon vidas ankaŭ la kato.', 'The cat sees the bread too.'],
			['La hundo manĝas mian panon!', 'The dog is eating my bread!'],
			['La kato ne manĝas panon. Ĝi trinkas mian lakton.', 'The cat does not eat bread. It is drinking my milk.'],
			['Nun mi havas libron, sed mi ne havas panon.', 'Now I have a book, but I do not have bread.'],
			['Petro manĝas la pomon kaj ridas.', 'Petro is eating the apple and laughing.'],
			['"Ĉu vi amas la bestojn?" Mi aŭdas mian patron.', '"Do you love the animals?" I hear my father.'],
			['"Jes, mi amas ilin. Sed mi amas ankaŭ panon!"', '"Yes, I love them. But I love bread too!"']
		],
		asks: [
			ask('Who eats the bread?', ['The dog', 'The cat', 'Petro'], 6),
			yes('La kato trinkas lakton.', 'The cat drinks milk.', 7),
			ask('"La panon vidas ankaŭ la kato." Who sees what?', ['The cat sees the bread.', 'The bread sees the cat.', 'The dog sees the cat.'], 5),
			no('Petro legas libron.', 'Petro is reading a book.', 9)
		]
	},
	{
		id: 'teo-kafo', unit: 'object', title: 'Teo aŭ kafo?', en: 'Tea or coffee?', who: ['Marta', 'Karlo'], names: ['Marta', 'Karlo'],
		lines: [
			['Ĉu vi trinkas teon aŭ kafon?', 'Do you drink tea or coffee?', 0],
			['Mi trinkas lakton.', 'I drink milk.', 1],
			['Mi ne havas lakton. Mi havas teon, kafon kaj akvon.', 'I do not have milk. I have tea, coffee and water.', 0],
			['Ĉu vi havas malvarman akvon?', 'Do you have cold water?', 1],
			['Jes... Ne. Mia hundo trinkas ĝin.', 'Yes... No. My dog is drinking it.', 0],
			['Kaj ĉu vi havas panon?', 'And do you have bread?', 1],
			['La panon manĝas miaj fratoj.', 'My brothers are eating the bread.', 0],
			['Ĉu vi havas pomojn?', 'Do you have apples?', 1],
			['Miaj fratoj estas tre grandaj, Karlo.', 'My brothers are very big, Karlo.', 0],
			['Mi vidas. Bone, teon!', 'I see. All right, tea!', 1],
			['Jen via teo. Ĝi estas bona, sed malvarma.', 'Here is your tea. It is good, but cold.', 0],
			['Mi amas malvarman teon. Kaj mi amas mian malgrandan fraton!', 'I love cold tea. And I love my small brother!', 1]
		],
		asks: [
			ask('What does Karlo want at first?', ['Milk', 'Coffee', 'Tea'], 2),
			yes('La hundo trinkas la akvon.', 'The dog is drinking the water.', 5),
			ask('Where have the bread and the apples gone?', ["To Marta's big brothers", "To Marta's dog", 'To Karlo'], 9),
			no('Karlo trinkas varman teon.', 'Karlo is drinking warm tea.', 11)
		]
	},
	// ------------------------------------------------------------ 6: past and future
	{
		id: 'morgau', unit: 'time', title: 'Morgaŭ mi laboros', en: 'Tomorrow I will work',
		lines: [
			['Hieraŭ la suno brilis la tutan tagon.', 'Yesterday the sun shone all day.'],
			['Mi vidis birdojn, mi trinkis kafon, kaj mi ne laboris.', 'I saw birds, I drank coffee, and I did not work.'],
			['Hodiaŭ matene pluvis.', 'This morning it rained.'],
			['Mi manĝis malfrue kaj malrapide.', 'I ate late and slowly.'],
			['Nun estas vespero. Mi ankoraŭ ne laboris.', 'Now it is evening. I have still not worked.'],
			['Morgaŭ mi laboros! Mi laboros la tutan tagon!', 'Tomorrow I will work! I will work all day!'],
			['Mi faros bonan laboron, kaj mia patro estos tre feliĉa.', 'I will do good work, and my father will be very happy.'],
			['Mi jam estas laca. Bonan nokton!', 'I am tired already. Good night!'],
			['Jen nova tago. Frue matene neĝis!', 'Here is a new day. Early in the morning it snowed!'],
			['La domoj estas blankaj, kaj la infanoj ludas.', 'The houses are white, and the children are playing.'],
			['Hodiaŭ mi ne laboros.', 'Today I will not work.'],
			['Morgaŭ ne estos neĝo, sed ankoraŭ estos laboro.', 'Tomorrow there will be no snow, but there will still be work.']
		],
		asks: [
			yes('Hieraŭ la suno brilis.', 'Yesterday the sun shone.', 1),
			no('Hieraŭ li laboris la tutan tagon.', 'Yesterday he worked all day.', 2),
			ask('What stops him working on the third day?', ['It has snowed.', 'It is raining.', 'He is ill.'], 9),
			ask('Why can the work wait, in his view?', ['It will still be there tomorrow.', 'His father will do it.', 'It is already done.'], 12)
		]
	},
	{
		id: 'cu-mateno', unit: 'time', title: 'Ĉu jam estas mateno?', en: 'Is it morning yet?', who: ['Petro', 'Patro'], names: ['Petro'],
		lines: [
			['Patro, ĉu jam estas mateno?', 'Father, is it morning yet?', 0],
			['Ne, Petro. Ankoraŭ estas nokto.', 'No, Petro. It is still night.', 1],
			['Sed mi vidas la sunon! Ĝi brilas!', 'But I can see the sun! It is shining!', 0],
			['Ne la suno brilas. La neĝo brilas.', 'It is not the sun that is shining. It is the snow.', 1],
			['Ĉu neĝis? Ĉu ni ludos?', 'Has it snowed? Will we play?', 0],
			['Jes, morgaŭ ni ludos la tutan tagon. Nun vi dormos.', 'Yes, tomorrow we will play all day. Now you will sleep.', 1],
			['Bone... Patro, ĉu jam estas morgaŭ?', 'All right... Father, is it tomorrow yet?', 0],
			['Ankoraŭ ne.', 'Not yet.', 1],
			['Ĉu baldaŭ?', 'Soon?', 0],
			['Mi jam dormas, Petro.', 'I am already asleep, Petro.', 1],
			['Vi ne dormas. Vi parolas.', 'You are not asleep. You are talking.', 0],
			['Bonan nokton, Petro!', 'Good night, Petro!', 1],
			['Bonan nokton, patro... Ĉu nun?', 'Good night, father... Now?', 0]
		],
		asks: [
			no('Estas mateno.', 'It is morning.', 2),
			ask('What is shining outside?', ['The snow', 'The sun', 'A white house'], 4),
			ask('How does Petro know his father is awake?', ['He is talking.', 'He is laughing.', 'He is running.'], 11),
			yes('Morgaŭ ili ludos.', 'Tomorrow they will play.', 6)
		]
	},
	// ------------------------------------------------------------ 7: -i, -u, -us
	{
		id: 'se-kato', unit: 'wishes', title: 'Se mi estus kato', en: 'If I were a cat',
		lines: [
			['Se mi estus kato, mi dormus la tutan tagon.', 'If I were a cat, I would sleep all day.'],
			['Mi ne devus labori, kaj mi ne devus pensi.', 'I would not have to work, and I would not have to think.'],
			['Oni dirus: "Bela kato! Bona kato!"', 'People would say: "Beautiful cat! Good cat!"'],
			['Mi ne dirus dankon, ĉar katoj ne dankas.', 'I would not say thank you, because cats do not say thank you.'],
			['Se mi volus lakton, oni komprenus min.', 'If I wanted milk, people would understand me.'],
			['Sed mi estas homo, kaj mi devas labori.', 'But I am a human, and I must work.'],
			['Mi devas labori, ĉar nia kato volas manĝi.', 'I must work, because our cat wants to eat.'],
			['Nun Nigra venas. Mi scias, ke ĝi pensas:', 'Now Nigra comes. I know that it is thinking:'],
			['"Se mi estus homo, mi havus la tutan lakton."', '"If I were a human, I would have all the milk."'],
			['Pardonu, Nigra!', 'Sorry, Nigra!'],
			['Homoj povas havi lakton, sed katoj havas homojn.', 'Humans can have milk, but cats have humans.']
		],
		asks: [
			ask('What would he do as a cat?', ['Sleep all day', 'Say thank you', 'Work hard'], 1),
			yes('Li devas labori, ĉar la kato volas manĝi.', 'He has to work because the cat wants to eat.', 7),
			no('Katoj dankas.', 'Cats say thank you.', 4),
			ask('Who has the better life, in the end?', ['The cat: it has a human', 'The man: he has milk', 'Neither of them'], 11)
		]
	},
	{
		id: 'malfacila-libro', unit: 'wishes', title: 'Malfacila libro', en: 'A difficult book', who: ['Karlo', 'Marta'], names: ['Karlo', 'Marta'],
		lines: [
			['Marta, ĉu vi povas helpi min?', 'Marta, can you help me?', 0],
			['Mi ne scias. Ĉu la laboro estas facila?', 'I do not know. Is the work easy?', 1],
			['Mi volas legi la novan libron, sed mi ne komprenas ĝin.', 'I want to read the new book, but I do not understand it.', 0],
			['Mi konas ĝin. Mi legis ĝin hieraŭ.', 'I know it. I read it yesterday.', 1],
			['Bone! Ĉu vi komprenis ĝin?', 'Good! Did you understand it?', 0],
			['Ne. Sed oni diras, ke ĝi estas tre bela.', 'No. But people say that it is very beautiful.', 1],
			['Se vi ne komprenis ĝin, vi ne povas helpi min.', 'If you did not understand it, you cannot help me.', 0],
			['Mi povas fari kafon.', 'I can make coffee.', 1],
			['Dankon, Marta! Vi helpas tre bone.', 'Thank you, Marta! You are a very good help.', 0],
			['Ne danku min. Trinku kaj legu!', 'Do not thank me. Drink and read!', 1],
			['Mi pensas... mi pensas, ke mi jam komprenas!', 'I think... I think that I understand already!', 0],
			['La libron?', 'The book?', 1],
			['Ne. La kafon.', 'No. The coffee.', 0]
		],
		asks: [
			ask('Why can Marta not explain the book?', ['She did not understand it either.', 'She has not read it.', 'She does not like it.'], 6),
			yes('Marta povas fari kafon.', 'Marta can make coffee.', 8),
			no('Karlo jam komprenas la libron.', 'Karlo understands the book already.', 13),
			ask('"Trinku kaj legu!" What is Marta doing?', ['Telling him to drink and read', 'Saying that she drinks and reads', 'Asking whether he can read'], 10)
		]
	},
	// ------------------------------------------------------------ 8: places
	{
		id: 'nigra-ne-venis', unit: 'places', title: 'Nigra ne venis', en: 'Nigra did not come', names: ['Petro'],
		lines: [
			['Ni loĝas en malgranda domo kun granda ĝardeno.', 'We live in a small house with a big garden.'],
			['Hodiaŭ Nigra ne venis por manĝi.', 'Today Nigra did not come to eat.'],
			['Ĝi ne estis en la ĉambro de Petro, kaj ĝi ne sidis sur la tablo.', "It was not in Petro's room, and it was not sitting on the table."],
			['Mi iris en la ĝardenon. Sub la arbo sidis la hundo.', 'I went into the garden. Under the tree sat the dog.'],
			['"Ĉu vi vidis Nigran?" mi diris al ĝi. La hundo ne parolis.', '"Have you seen Nigra?" I said to it. The dog did not speak.'],
			['Mi eliris el la ĝardeno kaj iris al la urbo. Mia patro iris kun mi.', 'I went out of the garden and went to the town. My father went with me.'],
			['En la urbo ni vidis hundojn, birdojn kaj nigran katon, sed ne nian blankan Nigran.', 'In the town we saw dogs, birds and a black cat, but not our white Nigra.'],
			['Vespere ni venis al nia domo sen Nigra.', 'In the evening we came to our house without Nigra.'],
			['Mia patro volis legi, kaj ni eniris la ĉambron.', 'My father wanted to read, and we went into the room.'],
			['Sur la libro de mia patro sidis Nigra.', "On my father's book sat Nigra."],
			['"Ĝi legas," diris mia patro kaj ridis.', '"It is reading," said my father, and laughed.'],
			['Se Nigra povus paroli, ĝi dirus: "Bonvolu eliri el mia ĉambro."', 'If Nigra could speak, it would say: "Please leave my room."']
		],
		asks: [
			no('Nigra sidis sub la arbo.', 'Nigra was sitting under the tree.', 4),
			ask('Where had Nigra been?', ['At home, on a book', 'In the town', 'In the garden'], 10),
			yes('En la urbo ili vidis nigran katon.', 'In the town they saw a black cat.', 7),
			ask('"Mi iris en la ĝardenon": why the -n?', ['He goes into it.', 'He is already in it.', 'There is more than one garden.'], 4)
		]
	},
	{
		id: 'tablo', unit: 'places', title: 'La nova tablo', en: 'The new table', who: ['Marta', 'Karlo'], names: ['Marta', 'Karlo'],
		lines: [
			['Karlo, bonvolu meti la novan tablon en la ĝardenon.', 'Karlo, please put the new table in the garden.', 0],
			['Jen ĝi staras sub la arbo.', 'There, it is standing under the tree.', 1],
			['Ne sub la arbo! En la arbo sidas birdoj.', 'Not under the tree! There are birds sitting in the tree.', 0],
			['Mi komprenas. Ĉu mi metu ĝin en vian ĉambron?', 'I understand. Shall I put it in your room?', 1],
			['Bone, en mian ĉambron.', 'Good, in my room.', 0],
			['Via ĉambro estas malgranda, kaj la tablo estas granda.', 'Your room is small, and the table is big.', 1],
			['Ĉu ĝi povas eniri?', 'Can it go in?', 0],
			['Jes. Sed se ĝi eniros, vi devos eliri.', 'Yes. But if it goes in, you will have to go out.', 1],
			['Bone! Mi loĝos en la ĝardeno, kun kafo kaj bona libro.', 'Good! I will live in the garden, with coffee and a good book.', 0],
			['Sen tablo?', 'Without a table?', 1],
			['Ne, ne sen tablo. Karlo, mi devas danki vin.', 'No, not without a table. Karlo, I must thank you.', 0],
			['Por la laboro?', 'For the work?', 1],
			['Por la penso. Bonvolu meti la tablon en la ĝardenon.', 'For the thought. Please put the table in the garden.', 0]
		],
		asks: [
			ask('Why may the table not stand under the tree?', ['Birds sit in the tree.', 'It is raining.', 'The tree is too small.'], 3),
			yes('La ĉambro de Marta estas malgranda.', "Marta's room is small.", 6),
			ask('Where does the table end up?', ['In the garden, where it began', "In Marta's room", "In Karlo's house"], 13),
			no('Marta volas loĝi en la urbo.', 'Marta wants to live in the town.', 9)
		]
	}
];
