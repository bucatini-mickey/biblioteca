import { esc, ico, H, cover, contents } from './flow-kit.mjs';

// Shared defaults for the modern part of a book; each book overrides colours and faces.
const base = (o) => ({ radius: '10px', ui: "'Inter', system-ui, sans-serif", titleW: 400, surface2: o.surface2 || o.line, tabOnInk: o.onAccent, ...o });

// ----------------------------------------------------------------------------- Dispatch
const dispatchT = base({
	bg: '#f6f3ec', surface: '#ffffff', surface2: '#ece6d8', ink: '#1f1d1a', ink2: '#5a554b', line: '#e2dccd', accent: '#b8371f', onAccent: '#fff8ee', tabOn: '#1f1d1a', tabOnInk: '#f6f3ec',
	title: "'Shippori Mincho', serif", titleW: 600, foot: '#f6f3ec', footLine: '#e2dccd', footInk: '#5a554b', footOn: '#b8371f',
	cloth: '#1f1d1a', clothInk: '#f4efe3', gilt: '#e9dcc0', desk: '#d9d2c0', paper: '#f4efe3', paperInk: '#1f1d1a', paperInk2: '#5a554b', paperLine: '#cfc6b0', bookTitle: "'Shippori Mincho', serif", bookBody: "'Shippori Mincho', serif",
});
const dState = { run: ['#2e6b4f', 'running'], wait: ['#b8371f', 'waits on you'], queued: ['#8a8374', 'queued'], done: ['#4f6f9a', 'done'], held: ['#c08a2a', 'held'] };
const task = (h, name, proj, st, extra = '') => h.row(name, `${proj}${extra ? ' · ' + extra : ''}`, dState[st][1], { dot: dState[st][0], rc: st === 'wait' ? h.t.accent : h.t.ink2, href: 'Dispatch-Task.dc.html' });
export const dispatch = {
	id: 'dispatch', file: 'Dispatch', name: 'The Dispatch', fonts: 'family=Shippori+Mincho:wght@400;600;700', t: dispatchT,
	public: 'Private only: it carries the queue and the credits.',
	screens: [
		{ id: 'Cover', kind: 'cover', body: (h, b) => cover(b, 'The queue, the garden and the answers it waits for', 'Rosemary · the work'), does: 'The cover.', taps: 'Open → Contents.' },
		{ id: 'Contents', kind: 'contents', body: (h, b) => contents(b, [['The garden', 'every project at a glance', 'Garden', 3], ['Tasks', 'all work, three levels deep', 'Tasks', 4], ['Waiting on you', 'questions, answered your way', 'Decide', 7], ['The tidy sheet', 'clear out the old', 'Tidy', 8], ['The console', 'how hard and how often', 'Console', 9], ['New work', '', 'Add', 10]], 'Five chapters and a blank page'), does: 'The book’s home: one page of chapters.', taps: 'A chapter → its page.' },
		{ id: 'Garden', h1: 'The garden', sub: '3 running · 2 wait on you · 62% of the window used', banner: 'Stones on raked gravel · 8-bit, 96×32. A stone’s size is its weight; ringed if it waits on you', bh: 96,
			body: (h) => h.stats([['62%', 'window'], ['4/10', 'week'], ['2', 'wait on you', h.t.accent]]) + h.sec('Projects') + h.col(['biblioteca', 'grimoire', 'tachyon'].map((p, i) => h.row(p, ['3 running · 1 waits', '1 queued · 1 waits', 'resting'][i], ['heavy', 'medium', 'light'][i], { href: 'Dispatch-Tasks.dc.html', dot: i < 2 ? h.t.accent : '#8a8374' })).join(''), 0),
			does: 'Home of the work: the window, the week, and each project.', taps: 'A project → Tasks filtered to it. A red dot → Decide.' },
		{ id: 'Tasks', tabs: [['All', 'Tasks'], ['Waits', 'Decide'], ['Running', 'Tasks'], ['Done', 'Tasks']], tab: 'All', h1: 'Tasks', sub: 'Level 1: one line each. Tap to open a little; open again for everything.', banner: false,
			body: (h) => h.input('Search tasks', 'search') + h.chips(['All projects', 'biblioteca', 'grimoire', 'tachyon'], 0) + h.sec('biblioteca') + task(h, 'Redesign the books', 'biblioteca', 'wait', 'L') + task(h, 'Pixel Atelier: export to art/', 'biblioteca', 'run', 'M') + task(h, 'Public Sylva', 'biblioteca', 'queued', 'Someday') + h.sec('grimoire') + task(h, 'Art tab: read Atelier drawings', 'grimoire', 'queued', 'S') + task(h, 'Night order tests', 'grimoire', 'done', 'S'),
			does: 'Level 1: every task in one line, coloured by state.', taps: 'A row → Level 2 (opens in place). Tabs → by state.' },
		{ id: 'Task', tabs: [['All', 'Tasks'], ['Waits', 'Decide'], ['Running', 'Tasks'], ['Done', 'Tasks']], tab: 'All', h1: 'Tasks', sub: 'Level 2: a row opened in place.', banner: false,
			body: (h) => task(h, 'Pixel Atelier: export to art/', 'biblioteca', 'run', 'M') + h.card(h.rowf(h.pill('running', '#2e6b4f') + h.pill('Soon', h.t.ink2) + h.pill('M · ~40 min', h.t.ink2)) + `<div style="font-family: ${h.t.ui}; font-size: 17px; font-weight: 600">Redesign the books</div>` + h.p('Now: building the Sylva cover and contents on the new shell. Next: the species plate page.') + h.lab('Last word from the agent') + h.p('“The tab bar fits five tabs on a phone; six would need a scroll. I kept five.”', 'font-style: italic; color: ' + h.t.ink) + h.rowf(`<a href="Dispatch-Detail.dc.html" style="min-height: 44px; display: inline-flex; align-items: center; padding: 0 14px; border-radius: 10px; background: ${h.t.accent}; color: ${h.t.onAccent}; text-decoration: none; font-family: ${h.t.ui}; font-weight: 600">Everything</a>` + h.btn('Pin first') + h.btn('Hold'))) + task(h, 'Public Sylva', 'biblioteca', 'queued', 'Someday') + task(h, 'Art tab: read Atelier drawings', 'grimoire', 'queued', 'S'),
			does: 'Level 2: the gist, without leaving the list: state, size, what it is doing now, its last word.', taps: 'Everything → Level 3. Pin, hold here.' },
		{ id: 'Detail', h1: 'Redesign the books', kicker: 'biblioteca · task 14', sub: 'Level 3: everything about one task', banner: false,
			body: (h) => h.rowf(h.pill('waits on you') + h.pill('Normal', h.t.ink2) + h.pill('L', h.t.ink2) + h.pill('opus', h.t.ink2)) + h.card(h.lab('The question') + `<div style="font-family: ${h.t.title}; font-size: 19px; line-height: 1.3">Keep the cell grid for the drawings, or redraw them as images?</div>` + h.chips(['Keep the grid', 'Images', 'Both, per book'], -1) + h.area('Or tell it straight, in your own words…', 64) + h.rowf(h.btn('Send', 'pri') + h.btn('Tell me more'))) + h.sec('Brief') + h.p('A paper look for the books; a cover and contents in each, modern pages after. Public versions for Reel and Sylva.') + h.sec('What happened') + h.col([['14 Dec', 'Built the flows canvas'], ['14 Dec', 'Pixel Atelier published'], ['13 Dec', 'Asked: which books go public?']].map(([d, x]) => h.row(x, d)).join(''), 0),
			does: 'Level 3: brief, question, history, files. Answer with a button or in your own words.', taps: 'Send → the agent. Tell me more → it explains before you choose.' },
		{ id: 'Decide', tabs: [['All', 'Tasks'], ['Waits', 'Decide'], ['Running', 'Tasks'], ['Done', 'Tasks']], tab: 'Waits', h1: 'Waiting on you', sub: '2 questions. A button, your own words, or “I don’t mind”.', banner: false,
			body: (h) => h.card(`<div style="font-family: ${h.t.ui}; font-size: 12px; color: ${h.t.ink2}">grimoire · Art tab</div><div style="font-family: ${h.t.title}; font-size: 19px; line-height: 1.3">Read drawings straight from the Atelier, or only from art/?</div>` + h.p('If left: it keeps art/ only and moves on in 2 days.', 'font-size: 13px') + h.chips(['From the Atelier', 'art/ only'], -1) + h.area('Say what you really think…', 56) + h.rowf(h.btn('Send', 'pri') + h.btn('I don’t mind', 'soft') + h.btn('Ask me later'))) + h.card(`<div style="font-family: ${h.t.ui}; font-size: 12px; color: ${h.t.ink2}">biblioteca · Public Sylva</div><div style="font-family: ${h.t.title}; font-size: 19px; line-height: 1.3">Show the woods and trees to visitors too?</div>` + h.chips(['Yes', 'Species only'], -1)),
			does: 'Every question in one place, candid answers welcome.', taps: '“I don’t mind” lets the agent choose; “Ask me later” snoozes a day.' },
		{ id: 'Tidy', h1: 'The tidy sheet', sub: 'Everything old, each with what Rosemary suggests', banner: false,
			body: (h) => h.chips(['All', 'Tasks', 'Cards', 'Done batches'], 0) + ['Old poster fetch|task · 12 days quiet|Drop', 'Kanji deck v2|card · waiting 6 days|Keep', 'Laptop sizes|done batch|Archive', 'Sprite studio fixes|task|Merge into Atelier'].map((r) => { const [a, s, k] = r.split('|'); return h.row(a, s, k, { pill: true, rc: h.t.accent }); }).join('') + h.rowf(h.btn('Send all', 'pri') + h.btn('Accept all suggestions')),
			does: 'Clear the old in one sitting.', taps: 'Tap a suggestion to cycle it. Send hands the lot over.' },
		{ id: 'Console', h1: 'The console', sub: 'A rod per project; fuel is the credit left', banner: 'The control room · 8-bit, 96×24',
			body: (h) => h.col([['biblioteca', 70], ['grimoire', 40], ['tachyon', 10]].map(([p, v]) => `<div style="display: flex; align-items: center; gap: 10px; font-family: ${h.t.ui}"><span style="width: 90px; font-size: 14px">${p}</span><div style="flex: 1">${h.bar(v, h.t.ink)}</div><span style="font-size: 12px; width: 34px; text-align: right">${v}%</span></div>`).join('')) + h.sec('Mode') + h.chips(['Steady', 'Burst', 'Sleep'], 0) + h.sec('Pace') + h.chips(['15 min', '1 h', '4 h'], 1) + h.rowf(h.btn('Away') + h.btn('Hold') + h.btn('Push', 'pri')),
			does: 'How hard and how often the agents run.', taps: 'Each setting is sent as it changes.' },
		{ id: 'Add', h1: 'New work', sub: 'Say it as you would say it', banner: false,
			body: (h) => h.area('What should happen?', 120) + h.sec('Priority') + h.chips(['Urgent', 'Soon', 'Normal', 'Someday'], 2) + h.sec('Project') + h.chips(['biblioteca', 'grimoire', 'tachyon', 'New…'], 0) + h.sec('How much detail back?') + h.chips(['Just do it', 'Check with me first', 'Explain as you go'], 1) + h.rowf(h.btn('Send', 'pri') + h.btn('Do now', 'ghost', 'bolt')),
			does: 'Ask for something new.', taps: 'Send → Tasks. Do now → pinned first.' },
	],
};

// ----------------------------------------------------------------------------- Sylva: an old botany book all through
const sylvaT = base({
	bg: '#ece6d2', surface: '#f4efdf', surface2: '#e2dbc3', ink: '#2a241a', ink2: '#5d5443', line: '#cfc4a6', accent: '#5b4a2a', onAccent: '#f4efdf', danger: '#8e2a1c', radius: '2px',
	title: "'IM Fell DW Pica', serif", ui: "'Crimson Pro', Georgia, serif", tabOn: '#2a241a', tabOnInk: '#f4efdf', foot: '#e2dbc3', footLine: '#cfc4a6', footInk: '#5d5443', footOn: '#2a241a',
	cloth: '#3a4a2c', clothInk: '#efe6c8', gilt: '#d8bd72', desk: '#b8b097', paper: '#f1ead4', paperInk: '#2a241a', paperInk2: '#5d5443', paperLine: '#cfc4a6', bookTitle: "'IM Fell DW Pica', serif", bookBody: "'Crimson Pro', serif", accentBook: '#5b4a2a',
});
const fig = (h, cap, hgt, letter) => `<figure style="margin: 0; display: flex; flex-direction: column; gap: 4px">${h.plate(cap, hgt, 'border: 1px solid ' + h.t.ink + '; outline: 1px solid ' + h.t.ink + '; outline-offset: 3px; margin: 4px')}<figcaption style="font-family: ${h.t.ui}; font-size: 13px; font-style: italic; text-align: center; color: ${h.t.ink2}">${letter}</figcaption></figure>`;
const orn = (h) => `<div aria-hidden="true" style="text-align: center; color: ${h.t.ink2}; font-size: 16px; letter-spacing: .6em">❧ · ❧</div>`;
const spTabs = [['Plate', 'Species'], ['Parts', 'Parts'], ['Beware', 'Lookalike'], ['Log', 'Log']];
export const sylva = {
	id: 'sylva', file: 'Sylva', name: 'Sylva', fonts: 'family=IM+Fell+DW+Pica:ital@0;1&family=IM+Fell+DW+Pica+SC&family=Crimson+Pro:ital,wght@0,400;0,600;1,400', t: sylvaT, coverSize: 76,
	public: 'Public: species plates, parts, look-alikes, trees, woods, Dubia, Beware. Private: Log and your places.',
	screens: [
		{ id: 'Cover', kind: 'cover', body: (h, b) => cover(b, 'or, A Discourse of Fungi, and the Trees they keep Company with', 'A field book'), does: 'The cover: an old botanical book, cloth and gilt.', taps: 'Open → Contents.' },
		{ id: 'Contents', kind: 'contents', body: (h, b) => contents(b, [['Quarry', 'what is up this month', 'Quarry', 3], ['Of the Fungi', 'each with its plate', 'Species', 4], ['The Parts', 'cap, gills, stem, ring', 'Parts', 5], ['Of Look-alikes', 'and how to tell them', 'Lookalike', 6], ['Of Trees', 'drawn whole', 'Trees', 7], ['Of Woods', 'the kinds of woodland', 'Woods', 8], ['Dubia', 'the doubtful', 'Dubia', 9], ['Beware', 'the deadly', 'Beware', 10], ['The Field Log', 'yours alone', 'Log', 11]], 'Plates, parts and places'), does: 'Contents.', taps: 'A chapter → its page.' },
		{ id: 'Quarry', kicker: 'Plate I · December', h1: 'What to seek this Month', banner: 'Forest floor in winter · 8-bit, 96×32', bh: 88,
			body: (h) => `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">${[['Wood Hedgehog', 'Hydnum repandum', 'Fig. 1'], ['Winter Chanterelle', 'Craterellus tubaeformis', 'Fig. 2'], ['Velvet Shank', 'Flammulina velutipes', 'Fig. 3'], ['Jelly Ear', 'Auricularia auricula-judae', 'Fig. 4']].map(([n, l, f]) => `<a href="Sylva-Species.dc.html" style="text-decoration: none; color: ${h.t.ink}; display: flex; flex-direction: column; gap: 4px">${h.plate('48×48', 96, 'border: 1px solid ' + h.t.ink)}<span style="font-family: ${h.t.ui}; font-size: 12px; font-style: italic; color: ${h.t.ink2}">${f}</span><span style="font-family: ${h.t.title}; font-size: 17px; line-height: 1.1">${n}</span><span style="font-family: ${h.t.ui}; font-size: 13px; font-style: italic; color: ${h.t.ink2}">${l}</span></a>`).join('')}</div>` + orn(h),
			does: 'This month’s fungi as a plate of figures.', taps: 'A figure → its species plate.' },
		{ id: 'Species', tabs: spTabs, tab: 'Plate', kicker: 'Plate VII', h1: 'The Wood Hedgehog', sub: 'Hydnum repandum L. · Hedgehog fungus', banner: false,
			body: (h) => fig(h, 'The fungus, whole and cut · 8-bit, 64×64', 180, 'a. whole · b. section showing the spines') + `<div style="font-family: ${h.t.ui}; font-size: 16px; line-height: 1.5"><span style="font-family: ${h.t.title}; font-size: 34px; float: left; line-height: .9; margin: 2px 6px 0 0; color: ${h.t.accent}">T</span>he cap buff to pale orange, often uneven; beneath it, in place of gills, soft pale spines that break away at a touch. Flesh firm and white.</div>` + `<div style="font-family: ${h.t.ui}; font-size: 14px; display: grid; grid-template-columns: 90px 1fr; gap: 4px 10px; border-top: 1px solid ${h.t.line}; padding-top: 8px"><i>Season</i><span>August to December</span><i>Habitat</i><span>Mixed woods, in moss, often in rings</span><i>Trees</i><span>Beech, oak, birch, spruce</span></div>`,
			does: 'One fungus as a plate: figure, letters, description, season.', taps: 'Parts · Beware · Log along the top.' },
		{ id: 'Parts', tabs: spTabs, tab: 'Parts', kicker: 'Plate VII, continued', h1: 'Its Parts', banner: false,
			body: (h) => `<div style="position: relative">${h.plate('Anatomy drawing · 8-bit, 64×80', 300, 'border: 1px solid ' + h.t.ink)}${[['A', 'Cap', 20, 40], ['B', 'Spines', 108, 210], ['C', 'Stem', 200, 150], ['D', 'Flesh', 250, 60]].map(([k, n, top, left]) => `<span style="position: absolute; top: ${top}px; left: ${left}px; font-family: ${h.t.title}; font-size: 16px; background: ${h.t.bg}; border: 1px solid ${h.t.ink}; border-radius: 50%; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center">${k}</span>`).join('')}</div>` + `<ol style="margin: 0; padding-left: 20px; font-family: ${h.t.ui}; font-size: 15px; line-height: 1.5; list-style: upper-alpha"><li><b>Cap</b>: 3–15 cm, dry, suede-like</li><li><b>Spines</b>: 2–6 mm, cream, running a little down the stem</li><li><b>Stem</b>: short, stout, often off-centre</li><li><b>Flesh</b>: white, firm, bruising orange</li></ol>`,
			does: 'A labelled anatomy plate, lettered like an old botany book.', taps: 'A letter → that part described.' },
		{ id: 'Lookalike', tabs: spTabs, tab: 'Beware', kicker: 'Of Look-alikes', h1: 'Not to be Confused', banner: false,
			body: (h) => `<div style="display: flex; gap: 10px">${['Wood Hedgehog', 'Terracotta Hedgehog'].map((n, i) => `<div style="flex: 1">${h.plate('48×48', 110, 'border: 1px solid ' + h.t.ink)}<div style="font-family: ${h.t.title}; font-size: 15px; text-align: center; margin-top: 4px">${n}</div></div>`).join('')}</div>` + `<div style="font-family: ${h.t.ui}; font-size: 15px; display: grid; grid-template-columns: 1fr 1fr; gap: 1px; background: ${h.t.line}; border: 1px solid ${h.t.line}">${['Larger, paler|Smaller, rusty', 'Spines run down the stem|Spines stop short', 'Under many trees|Mostly conifers'].map((r) => r.split('|').map((c) => `<span style="background: ${h.t.surface}; padding: 6px 8px">${c}</span>`).join('')).join('')}</div>` + `<div style="border: 1px solid ${h.t.danger}; color: ${h.t.ink}; padding: 8px 12px; font-family: ${h.t.ui}; font-size: 15px">This book never says a thing is safe to eat. Know it by other means.</div>`,
			does: 'The look-alikes side by side, with the differences as a table.', taps: 'A look-alike → its own plate.' },
		{ id: 'Trees', kicker: 'Of Trees', h1: 'The Trees they keep Company with', banner: false,
			body: (h) => `<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">${['Oak', 'Beech', 'Birch', 'Scots Pine', 'Alder', 'Hazel'].map((n, i) => `<div>${h.plate('32×40', 92, 'border: 1px solid ' + h.t.ink)}<div style="font-family: ${h.t.ui}; font-size: 12px; font-style: italic; text-align: center; color: ${h.t.ink2}">Fig. ${i + 1}</div><div style="font-family: ${h.t.title}; font-size: 15px; text-align: center">${n}</div></div>`).join('')}</div>` + orn(h),
			does: 'Each tree drawn whole, as a plate.', taps: 'A tree → its page and its fungi.' },
		{ id: 'Woods', kicker: 'Of Woods', h1: 'The Kinds of Woodland', banner: 'A grove · 8-bit, 96×32', bh: 84,
			body: (h) => ['Ancient woodland|four hundred years and more', 'Atlantic oak|west, wet, mossed', 'Caledonian pinewood|Scots pine and juniper', 'Wood pasture|old open trees, grazed'].map((r) => { const [a, s] = r.split('|'); return h.row(a, s, '', { href: 'Sylva-Woods.dc.html' }); }).join(''),
			does: 'Kinds of woodland and what to seek in each.', taps: 'A wood → its trees and fungi.' },
		{ id: 'Dubia', kicker: 'Dubia', h1: 'The Doubtful', sub: 'Edible only under conditions, or a drug, or against the law: known, not eaten.', banner: false,
			body: (h) => ['Fly Agaric|Amanita muscaria|a drug', 'Shaggy Ink Cap|Coprinus comatus|conditions', 'Liberty Cap|Psilocybe semilanceata|the law'].map((r) => { const [a, s, k] = r.split('|'); return h.row(a, s, k, { pill: true, lead: h.plate('', 44, 'width: 44px; border: 1px solid ' + h.t.ink) }); }).join('') + orn(h),
			does: 'Kinds to know about and leave.', taps: 'A fungus → its plate (no Log).' },
		{ id: 'Beware', kicker: 'Beware', h1: 'The Deadly', sub: 'Learn these first.', banner: false,
			body: (h) => ['Death Cap|Amanita phalloides', 'Destroying Angel|Amanita virosa', 'Funeral Bell|Galerina marginata', 'Deadly Webcap|Cortinarius rubellus'].map((r) => { const [a, s] = r.split('|'); return h.row(a, s, 'DEADLY', { pill: true, rc: h.t.danger, lead: h.plate('', 44, 'width: 44px; border: 1px solid ' + h.t.danger) }); }).join(''),
			does: 'The harmful fungi, each with how to tell it.', taps: 'A fungus → its plate.' },
		{ id: 'Log', kicker: 'The Field Log', h1: 'Your Finds', sub: 'Kept on your device; never public', banner: false,
			body: (h) => h.chips(['Wanted', 'Found', 'Eaten'], 1) + ['Wood Hedgehog|12 Nov · Beech hanger, north path', 'Velvet Shank|3 Dec · fallen elm by the stream', 'Jelly Ear|3 Dec · elder, same wood'].map((r) => { const [a, s] = r.split('|'); return h.row(a, s, '', { chev: 1 }); }).join('') + h.btn('Add a find', 'pri', 'plus'),
			does: 'Your own record: wanted, found, eaten, and where.', taps: 'Add a find → species, date, place, note.' },
	],
};

// ----------------------------------------------------------------------------- Horarium
const horT = base({
	bg: '#f7f1e2', surface: '#fffaf0', surface2: '#efe4c9', ink: '#2a1d14', ink2: '#5e4c3d', line: '#e3d6b6', accent: '#a3271c', onAccent: '#fff6e6', tabOn: '#2a1d14', tabOnInk: '#f7f1e2',
	title: "'EB Garamond', serif", titleW: 500, foot: '#f7f1e2', footLine: '#e3d6b6', footInk: '#5e4c3d', footOn: '#a3271c',
	cloth: '#5b1a14', clothInk: '#f3e3bd', gilt: '#e8cf8a', desk: '#cbbd9c', paper: '#f3ead3', paperInk: '#2a1d14', paperInk2: '#5e4c3d', paperLine: '#d6c7a2', bookTitle: "'UnifrakturCook', serif", bookBody: "'EB Garamond', serif", coverFont: "'UnifrakturCook', serif",
});
export const horarium = {
	id: 'horarium', file: 'Horarium', name: 'Horarium', fonts: 'family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=UnifrakturCook:wght@700', t: horT, coverSize: 60,
	public: 'Public: the practice (Sit) as a routine others can follow.',
	screens: [
		{ id: 'Cover', kind: 'cover', body: (h, b) => cover(b, 'A book of hours: the day’s work and the evening’s practice', 'Liber horarum'), does: 'Cover.', taps: 'Open → Contents.' },
		{ id: 'Contents', kind: 'contents', body: (h, b) => contents(b, [['The day’s work', 'chores by the hour', 'Work', 3], ['Sit', 'the practice', 'Sit', 4], ['In practice', 'hands-free', 'Running', 5]], 'Work by day, practice by night'), does: 'Contents.', taps: 'A chapter → its page.' },
		{ id: 'Work', tabs: [['Today', 'Work'], ['Week', 'Work'], ['Sit', 'Sit']], tab: 'Today', kicker: 'Tuesday · Terce', h1: 'The hours', banner: 'Three windows filling with light · 8-bit, 72×24', bh: 80,
			body: (h) => h.sec('Lauds', '2 of 3') + h.check('Water the plants', 1) + h.check('Empty the dishwasher', 1) + h.check('Stretch, 5 min', 0) + h.sec('Sext') + h.check('Walk', 0, '30 min') + h.sec('Vespers') + h.check('Tidy the desk', 0) + h.check('Plan tomorrow', 0, '→ Commonplace'),
			does: 'Chores by the hour they belong to.', taps: 'Tick → the window fills. Hold → move or skip.' },
		{ id: 'Sit', tabs: [['Today', 'Work'], ['Week', 'Work'], ['Sit', 'Sit']], tab: 'Sit', kicker: 'By night', h1: 'Practice', sub: 'A body staying strong as it ages', banner: 'Incense in its bowl · 8-bit, 16×48 on a dark band', bh: 80,
			body: (h) => h.card(`<div style="font-family: ${h.t.title}; font-style: italic; font-size: 19px; text-align: center">Not the wind, not the flag.</div><div style="font-family: ${h.t.ui}; font-size: 12px; text-align: center; color: ${h.t.ink2}">Mumonkan 29</div>`) + h.sec('Stage') + h.chips(['Gentle', 'Steady', 'Strong'], 1) + h.row('Wake up', '6 moves · 8 min', '', { chev: 1 }) + h.row('The core', 'curl-up, side plank, bird dog', '', { chev: 1 }) + h.row('Knees and balance', '7 moves', '', { chev: 1 }) + h.btn('Start', 'pri'),
			does: 'Choose a part and a stage, then start.', taps: 'Start → In practice.' },
		{ id: 'Running', kicker: 'The core · 2 of 6', h1: 'Side plank', sub: '20 s each side · Steady', banner: false, noFade: 1,
			body: (h) => `<div style="display: flex; gap: 10px">${h.plate('start · 40×48', 150, 'flex: 1')}${h.plate('end · 40×48', 150, 'flex: 1')}</div><div style="text-align: center; font-family: ${h.t.title}; font-size: 72px; color: ${h.t.accent}; line-height: 1">0:14</div>${h.bar(30)}` + h.rowf(h.btn('Pause') + h.btn('Skip') + h.btn('End', 'soft'), 8, 'justify-content: center'),
			does: 'The practice itself, hands-free.', taps: 'A bell ends each move; the gong ends the part.' },
	],
};

// ----------------------------------------------------------------------------- Cellarium
const celT = base({
	bg: '#faf5ea', surface: '#ffffff', surface2: '#f0e6d2', ink: '#2b2118', ink2: '#5f5040', line: '#e8dcc4', accent: '#8f3f1c', onAccent: '#fff5e8', tabOn: '#8f3f1c',
	title: "'Fraunces', serif", titleW: 600, foot: '#faf5ea', footLine: '#e8dcc4', footInk: '#5f5040', footOn: '#8f3f1c',
	cloth: '#6b3a1e', clothInk: '#f6e4c0', gilt: '#f0d9a8', desk: '#c9b89c', paper: '#f5eddc', paperInk: '#2b2118', paperInk2: '#5f5040', paperLine: '#d8c9ac', bookTitle: "'Fraunces', serif", bookBody: "'Fraunces', serif",
});
const celTabs = [['Pantry', 'Pantry'], ['Cook', 'Cook'], ['Shop', 'Shop'], ['Recipes', 'Recipes']];
export const cellarium = {
	id: 'cellarium', file: 'Cellarium', name: 'Cellarium', fonts: 'family=Fraunces:opsz,wght@9..144,400;9..144,600', t: celT,
	public: 'Public: Recipes. Private: pantry and shopping.',
	screens: [
		{ id: 'Cover', kind: 'cover', body: (h, b) => cover(b, 'The larder and the stove', 'The cellarer’s book'), does: 'Cover.', taps: 'Open → Contents.' },
		{ id: 'Contents', kind: 'contents', body: (h, b) => contents(b, [['The pantry', 'what is in', 'Pantry', 3], ['Cook now', 'from what is in', 'Cook', 4], ['A recipe', '', 'Recipe', 5], ['To buy', '', 'Shop', 6], ['All recipes', '', 'Recipes', 7]], 'From the shelf to the table'), does: 'Contents.', taps: 'A chapter → its page.' },
		{ id: 'Pantry', tabs: celTabs, tab: 'Pantry', h1: 'The pantry', banner: 'Shelves of jars · 8-bit, 96×24',
			body: (h) => h.stats([['3', 'use soon'], ['5', 'cook now'], ['4', 'to buy']]) + h.sec('Use soon') + h.row('Spinach', 'fridge', '2 days', { rc: h.t.accent }) + h.row('Cream', 'fridge', 'Thu') + h.sec('Shelves') + h.row('Arborio rice', 'jar', 'half') + h.row('Puy lentils', 'jar', 'full'),
			does: 'What is in, and what to use soon.', taps: 'An item → amount and date.' },
		{ id: 'Cook', tabs: celTabs, tab: 'Cook', h1: 'Cook now', sub: 'From what is in, nearest first', banner: false,
			body: (h) => h.row('Spinach and lentil dal', 'have all · 45 min', 'ready', { href: 'Cellarium-Recipe.dc.html', rc: '#2e6b4f', pill: 1 }) + h.row('Shakshuka', 'have all · 30 min', 'ready', { href: 'Cellarium-Recipe.dc.html', rc: '#2e6b4f', pill: 1 }) + h.row('Risotto bianco', 'need parmesan', '1 missing', { href: 'Cellarium-Recipe.dc.html', pill: 1 }),
			does: 'What you can make now, or nearly.', taps: 'A recipe → its page.' },
		{ id: 'Recipe', tabs: celTabs, tab: 'Recipes', kicker: 'Recipe', h1: 'Spinach and lentil dal', sub: '45 min · serves 4', banner: 'The dish · 8-bit, 64×32', bh: 96,
			body: (h) => h.sec('You need') + h.check('Puy lentils, 250 g', 1, 'in') + h.check('Spinach, 200 g', 1, 'in') + h.check('Cumin seeds', 1, 'in') + h.rowf(h.btn('Cook it', 'pri') + h.btn('Add missing')),
			does: 'One recipe; Cook it walks the steps full screen.', taps: 'Cook it → steps. Missing → Shop.' },
		{ id: 'Shop', tabs: celTabs, tab: 'Shop', h1: 'To buy', sub: '4 things, by aisle', banner: false,
			body: (h) => h.sec('Dairy') + h.check('Parmesan', 0) + h.check('Eggs', 1) + h.sec('Fruit and veg') + h.check('Lemons', 0) + h.check('Coriander', 0) + h.input('Add to the list', 'plus'),
			does: 'The shopping list.', taps: 'Tick → into the pantry.' },
		{ id: 'Recipes', tabs: celTabs, tab: 'Recipes', h1: 'All recipes', banner: false,
			body: (h) => h.input('Search: lentils, quick, Sunday…', 'search') + h.chips(['Quick', 'Soup', 'Bake', 'Sunday'], -1) + h.row('Dal', '45 min', '', { href: 'Cellarium-Recipe.dc.html' }) + h.row('Risotto bianco', '40 min', '', { href: 'Cellarium-Recipe.dc.html' }) + h.row('Soda bread', '1 h', '', { href: 'Cellarium-Recipe.dc.html' }),
			does: 'Every recipe, searchable.', taps: 'A recipe → its page.' },
	],
};

// ----------------------------------------------------------------------------- Commonplace: notes and several kinds of to-do
const comT = base({
	bg: '#f7f2e6', surface: '#fffdf7', surface2: '#ece5d3', ink: '#2a2620', ink2: '#5a5246', line: '#e3dac6', accent: '#a8322a', onAccent: '#fff6ea', tabOn: '#2a2620', tabOnInk: '#f7f2e6',
	title: "'IM Fell English', serif", foot: '#f7f2e6', footLine: '#e3dac6', footInk: '#5a5246', footOn: '#a8322a',
	cloth: '#3b3a5a', clothInk: '#ece2c8', gilt: '#e9dcc0', desk: '#c7bea6', paper: '#f2ebd7', paperInk: '#2a2620', paperInk2: '#5a5246', paperLine: '#9db4cf', bookTitle: "'IM Fell English', serif", bookBody: "'IM Fell English', serif",
});
const comTabs = [['Today', 'Today'], ['ASAP', 'Asap'], ['Later', 'Later'], ['Notes', 'Chapter']];
export const commonplace = {
	id: 'commonplace', file: 'Commonplace', name: 'The Commonplace', fonts: 'family=IM+Fell+English:ital@0;1', t: comT, coverSize: 46,
	public: 'Private only.',
	screens: [
		{ id: 'Cover', kind: 'cover', body: (h, b) => cover(b, 'Lists, plans and notes, a chapter to each subject', 'A commonplace book'), does: 'Cover.', taps: 'Open → Contents.' },
		{ id: 'Contents', kind: 'contents', body: (h, b) => contents(b, [['Today', 'the plan for the day', 'Today', 3], ['As soon as may be', 'urgent, with a date', 'Asap', 4], ['Later', 'check on it some time', 'Later', 5], ['Notes', 'a chapter to each project', 'Chapter', 6], ['Write', '', 'Write', 7]], 'Three kinds of list, and the notes'), does: 'Contents: the three lists, then the notes.', taps: 'A chapter → its page.' },
		{ id: 'Today', tabs: comTabs, tab: 'Today', kicker: 'Tuesday 15 December', h1: 'The plan for today', sub: '3 of 7 done · 2 carried from yesterday', banner: false,
			body: (h) => h.sec('Morning') + h.check('Reply to the builder', 1, '9:00') + h.check('Draw the Sylva cover device', 0, 'carried', { mc: h.t.accent }) + h.sec('Afternoon') + h.check('Answer the Dispatch questions', 0, 'from Dispatch') + h.check('Walk', 1, '30 min') + h.sec('Evening') + h.check('Plan tomorrow', 0) + h.rowf(h.btn('Add', 'pri', 'plus') + h.btn('Pull from ASAP') + h.btn('Clear done')),
			does: 'The day’s plan in morning, afternoon and evening; what was not done carries over and says so.', taps: 'Pull from ASAP → pick urgent items into today.' },
		{ id: 'Asap', tabs: comTabs, tab: 'ASAP', h1: 'As soon as may be', sub: 'Urgent things, by when', banner: false,
			body: (h) => h.sec('Overdue') + h.check('Renew the car tax', 0, '2 days late', { mc: h.t.accent }) + h.sec('This week') + h.check('Book the dentist', 0, 'Thu') + h.check('Send the invoice', 0, 'Fri') + h.sec('No date') + h.check('Fix the bike light', 0) + h.input('Something urgent…', 'plus'),
			does: 'Things to do soon, grouped by when they are due.', taps: 'Swipe → into Today. A date → reminder.' },
		{ id: 'Later', tabs: comTabs, tab: 'Later', h1: 'Later', sub: 'Broad things: check on it at some point', banner: false,
			body: (h) => ['Look into solar panels|last looked: 3 months ago|in 1 month', 'Check on the Rosetta streak idea|added 2 Nov|some time', 'See how Grimoire games are going|last: 6 weeks ago|now?'].map((r) => { const [a, s, k] = r.split('|'); return h.card(`<div style="font-family: ${h.t.ui}; font-size: 16px; font-weight: 600">${esc(a)}</div><div style="font-family: ${h.t.ui}; font-size: 13px; color: ${h.t.ink2}">${esc(s)}</div>` + h.rowf(h.pill('nudge ' + k, k === 'now?' ? h.t.accent : h.t.ink2) + h.btn('Looked', 'soft') + h.btn('To today', 'ghost')), 'padding: 12px; gap: 6px'); }).join(''),
			does: 'Open-ended things that come back now and then, not to-dos.', taps: 'Looked → resets the nudge. To today → onto the plan.' },
		{ id: 'Chapter', tabs: comTabs, tab: 'Notes', kicker: 'Notes', h1: 'biblioteca', sub: '12 notes · 4 from the queue', banner: false,
			body: (h) => h.chips(['biblioteca', 'grimoire', 'tachyon', 'Loose leaves'], 0) + h.row('Paper look over the grid?', 'here · 14 Dec', '', { href: 'Commonplace-Write.dc.html' }) + h.row('Public versions: Reel, Sylva', 'from the brief', 'queue', { href: 'Commonplace-Write.dc.html', pill: 1 }) + h.row('Shelf: the lantern is the lock', 'here · 2 Dec', '', { href: 'Commonplace-Write.dc.html' }),
			does: 'A project’s notes, from its brief and from here.', taps: 'A note → Write. “To the queue” sends it to the Dispatch.' },
		{ id: 'Write', kicker: 'biblioteca', h1: 'A note', banner: false,
			body: (h) => h.area('Copied in as it came…', 300) + h.sec('Make it a to-do instead?') + h.chips(['Today', 'ASAP', 'Later'], -1) + h.rowf(h.btn('Keep', 'pri') + h.btn('To the queue')),
			does: 'Write a note, or turn it into a to-do on any of the three lists.', taps: 'Keep → Notes.' },
	],
};

// ----------------------------------------------------------------------------- Reel Ledger
const reelT = base({
	bg: '#0f0e0d', surface: '#1a1917', surface2: '#2a2824', ink: '#f1e8d2', ink2: '#b9ae95', line: '#2f2c27', accent: '#d4a94a', onAccent: '#121110', tabOn: '#f1e8d2', tabOnInk: '#121110', radius: '8px',
	title: "'Limelight', serif", foot: '#0f0e0d', footLine: '#2f2c27', footInk: '#b9ae95', footOn: '#d4a94a',
	cloth: '#0b0a09', clothInk: '#efe3c4', gilt: '#d4a94a', desk: '#050504', paper: '#121110', paperInk: '#efe3c4', paperInk2: '#bfb393', paperLine: '#4a4436', bookTitle: "'Limelight', serif", bookBody: "'Cormorant Garamond', serif",
});
const FILMS = [['Sátántangó', 1994, '#3a3c38', 'Hungary'], ['Marketa Lazarová', 1967, '#5a5248', 'Czechoslovakia'], ['Seven Samurai', 1954, '#3a3a3a', 'Japan'], ['Persona', 1966, '#6a6a6a', 'Sweden'], ['Alice', 1988, '#7a4a2a', 'Czechoslovakia'], ['Kuroneko', 1968, '#1d1d24', 'Japan'], ['Valerie and Her Week of Wonders', 1970, '#7a2630', 'Czechoslovakia'], ['Onibaba', 1964, '#2a2f22', 'Japan']];
const poster = (h, [n, y, c], w, hh, big) => `<div style="width: ${w}px; flex: none; display: flex; flex-direction: column; gap: 4px"><div style="height: ${hh}px; border-radius: 6px; background: linear-gradient(160deg, ${c}, #0b0a09); border: 1px solid ${h.t.line}; display: flex; align-items: flex-end; padding: 8px; box-sizing: border-box; font-family: ${h.t.title}; font-size: ${big ? 22 : 13}px; line-height: 1.05; color: #f3ece0">${esc(n)}</div>${big ? '' : `<span style="font-family: ${h.t.ui}; font-size: 11px; color: ${h.t.ink2}">${y} · <span style="color: ${h.t.accent}">★★★★★</span></span>`}</div>`;
const reelTabs = [['Home', 'Home'], ['Browse', 'Browse'], ['Pick', 'Pick'], ['Diary', 'Diary']];
export const reel = {
	id: 'reel', file: 'Reel', name: 'Reel Ledger', fonts: 'family=Limelight&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500', t: reelT, coverSize: 54,
	public: 'Public: Home (favourites), Browse, the public picker. Private: Diary, your Pick, reviews you hold back.',
	screens: [
		{ id: 'Cover', kind: 'cover', body: (h, b) => cover(b, 'Films kept, rated and remembered', 'An intertitle card'), does: 'Cover: the intertitle card.', taps: 'Open → Contents.' },
		{ id: 'Contents', kind: 'contents', body: (h, b) => contents(b, [['Favourites', 'the films that matter most', 'Home', 3], ['Browse', 'lists and tags', 'Browse', 4], ['A tag', '', 'Tag', 5], ['A film', '', 'Film', 6], ['Pick for me', 'by mood', 'Pick', 7], ['Ask me for one', 'for visitors', 'Ask', 8], ['The diary', '', 'Diary', 10]], 'A ledger of films'), does: 'Contents.', taps: 'A chapter → its page.' },
		{ id: 'Home', tabs: reelTabs, tab: 'Home', h1: 'Favourites', sub: '412 films · 38 this year', banner: false,
			body: (h) => `<div style="display: flex; gap: 10px">${poster(h, FILMS[0], 220, 300, true)}<div style="display: flex; flex-direction: column; gap: 6px; font-family: ${h.t.ui}"><span style="font-size: 12px; color: ${h.t.accent}; letter-spacing: .1em; text-transform: uppercase">The one</span><span style="font-family: ${h.t.title}; font-size: 20px; line-height: 1.1">Sátántangó</span><span style="font-size: 13px; color: ${h.t.ink2}">1994 · Béla Tarr</span><span style="font-size: 14px; color: ${h.t.ink2}; font-style: italic">“Seven and a half hours, and not one wasted.”</span></div></div>` + h.sec('Top shelf', 'All favourites') + `<div style="display: flex; gap: 10px; overflow: hidden">${FILMS.slice(1, 5).map((f) => poster(h, f, 82, 120)).join('')}</div>` + `<div style="font-family: ${h.t.ui}; font-size: 11px; color: ${h.t.ink2}">Sample films</div>`,
			does: 'A proper home for favourites: the one, then the top shelf.', taps: 'A poster → Film. All favourites → the full wall.' },
		{ id: 'Browse', tabs: reelTabs, tab: 'Browse', h1: 'Browse', banner: false,
			body: (h) => h.input('Films, people, tags', 'search') + h.sec('Lists') + `<div style="display: flex; gap: 8px; overflow: hidden">${[['Watchlist', '86'], ['Japanese horror', '24'], ['Silent era', '31']].map(([n, c]) => `<a href="Reel-Tag.dc.html" style="flex: none; width: 140px; height: 84px; border-radius: 8px; background: ${h.t.surface2}; padding: 10px; box-sizing: border-box; text-decoration: none; display: flex; flex-direction: column; justify-content: flex-end; color: ${h.t.ink}; font-family: ${h.t.ui}"><b style="font-size: 15px">${n}</b><span style="font-size: 12px; color: ${h.t.ink2}">${c} films</span></a>`).join('')}</div>` + h.sec('Tags') + [['Genre', 'Horror · Drama · Comedy · Animation · +12'], ['Mood', 'Eerie · Tender · Wild · Slow · +6'], ['Country', 'Japan · France · USSR · USA · +20'], ['Decade', '1920s → 2020s']].map(([a, s]) => h.row(a, s, '', { href: 'Reel-Tag.dc.html' })).join(''),
			does: 'A sleek navigator: search, lists as cards, tags as a tree (Genre › Horror › Folk horror).', taps: 'A list or tag → its films.' },
		{ id: 'Tag', tabs: reelTabs, tab: 'Browse', kicker: 'Genre › Horror', h1: 'Horror', sub: '41 films · 6 favourites', banner: false,
			body: (h) => h.chips(['All', 'Folk horror', 'Ghosts', 'Body', 'Silent'], 1) + h.chips(['Rating', 'Year', 'Length'], 0) + `<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">${[FILMS[5], FILMS[7], FILMS[6], FILMS[0], FILMS[2], FILMS[4]].map((f) => poster(h, f, 104, 150)).join('')}</div>`,
			does: 'One tag: its sub-tags as chips, its films as a grid.', taps: 'A sub-tag narrows. A poster → Film.' },
		{ id: 'Film', tabs: reelTabs, tab: 'Browse', kicker: 'Film', h1: 'Kuroneko', sub: '1968 · Kaneto Shindō · 99 min', banner: 'Backdrop from the film, or your drawing of the cat', bh: 120,
			body: (h) => h.rowf(`<span style="color: ${h.t.accent}; font-size: 20px">★★★★</span>` + h.pill('Horror') + h.pill('Japan') + h.pill('1960s') + h.pill('Eerie')) + h.sec('Your review') + h.p('A ghost story told in moonlight and bamboo; the cat is the best thing in it.') + h.sec('In lists') + h.row('Japanese horror', '24 films', '', { href: 'Reel-Tag.dc.html' }),
			does: 'One film: your stars, tags, review, lists.', taps: 'A tag → Tag. Letterboxd ↗ opens the site.' },
		{ id: 'Pick', tabs: reelTabs, tab: 'Pick', h1: 'Pick for me', sub: 'Unseen films ranked for a mood', banner: false,
			body: (h) => h.chips(['Eerie', 'Tender', 'Wild', 'Slow', 'Funny'], [0, 3]) + h.card(`<div style="display: flex; gap: 12px">${poster(h, ['[Picked film]', '', '#3a2f4a'], 96, 140, true)}<div style="display: flex; flex-direction: column; gap: 6px; font-family: ${h.t.ui}"><b style="font-size: 17px">[Picked film]</b><span style="font-size: 13px; color: ${h.t.ink2}">[year] · [runtime]</span><span style="font-size: 13px; color: ${h.t.ink2}">Why: eerie and slow, like three you rated five stars</span></div></div>` + h.rowf(h.btn('Another') + h.btn('Watchlist', 'pri'))),
			does: 'Your own picker (as now): unseen films for a mood.', taps: 'Another → next. Watchlist adds it.' },
		{ id: 'Ask', kicker: 'For visitors · step 1 of 3', h1: 'What kind of night is it?', sub: 'Answer three questions; get a film I love.', banner: false,
			body: (h) => h.col(['Something to laugh at', 'Something gripping', 'Something strange', 'Something to feel', 'Something beautiful to look at'].map((x, i) => `<a href="Reel-Asked.dc.html" style="min-height: 56px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; border-radius: 8px; border: 1px solid ${i === 2 ? h.t.accent : h.t.line}; background: ${h.t.surface}; color: ${h.t.ink}; text-decoration: none; font-family: ${h.t.ui}; font-size: 17px">${x}${ico('chev', 18, h.t.ink2)}</a>`).join(''), 8) + h.p('Next: how strange (a little odd, dreamlike, unsettling), then how long.', 'font-size: 13px'),
			does: 'The public picker: a short tree of plain questions; each answer maps to tags.', taps: 'An answer → the next question → results.' },
		{ id: 'Asked', kicker: 'Strange › Unsettling › Any length', h1: 'Three for you', sub: 'From my favourites, with my stars', banner: false,
			body: (h) => [FILMS[5], FILMS[7], FILMS[6]].map((f) => h.card(`<div style="display: flex; gap: 12px; align-items: center">${poster(h, f, 60, 86, true)}<div style="font-family: ${h.t.ui}; display: flex; flex-direction: column; gap: 2px"><b style="font-size: 16px">${f[0]}</b><span style="font-size: 13px; color: ${h.t.ink2}">${f[1]} · ${f[3]}</span><span style="color: ${h.t.accent}">★★★★½</span></div></div>`, 'padding: 10px')).join('') + h.rowf(h.btn('Start again') + h.btn('Show more like these')),
			does: 'Results: favourites that fit, the path shown as breadcrumbs.', taps: 'A film → its public card. Tags link into Browse.' },
		{ id: 'Diary', tabs: reelTabs, tab: 'Diary', h1: 'The diary', sub: 'By month, newest first', banner: false,
			body: (h) => h.sec('December') + h.row('Kuroneko', '12 Dec · rewatch', '★★★★') + h.row('Persona', '8 Dec', '★★★★★') + h.row('Onibaba', '3 Dec', '★★★★½'),
			does: 'Every watch, with date and rating.', taps: 'A film → Film.' },
	],
};

// ----------------------------------------------------------------------------- Rosetta
const rosT = base({
	bg: '#f3f5f1', surface: '#ffffff', surface2: '#e3e9e4', ink: '#1b2524', ink2: '#4a5856', line: '#dbe2dc', accent: '#1d5c62', onAccent: '#f2f6f3', red: '#b23a2e', tabOn: '#1d5c62',
	title: "'Alegreya', serif", titleW: 500, foot: '#f3f5f1', footLine: '#dbe2dc', footInk: '#4a5856', footOn: '#1d5c62',
	cloth: '#1d4f55', clothInk: '#f4e9d8', gilt: '#f0d6a0', desk: '#b9c3be', paper: '#eef0ea', paperInk: '#1b2524', paperInk2: '#4a5856', paperLine: '#c4ccc6', bookTitle: "'Alegreya', serif", bookBody: "'Alegreya', serif",
});
const rosTabs = [['Study', 'Study'], ['Review', 'Review'], ['Practise', 'Practise'], ['Lessons', 'Lessons']];
export const rosetta = {
	id: 'rosetta', file: 'Rosetta', name: 'Rosetta', fonts: 'family=Alegreya:ital,wght@0,400;0,500;0,600;1,400', t: rosT,
	public: 'Public: lessons, letters, grammar. Private: your boxes and progress.',
	screens: [
		{ id: 'Cover', kind: 'cover', body: (h, b) => cover(b, 'Languages and scripts, a card at a time', 'Cymraeg · Español · Latina · 日本語 · 한글'), does: 'Cover.', taps: 'Open → Contents.' },
		{ id: 'Contents', kind: 'contents', body: (h, b) => contents(b, [['Languages', 'choose one', 'Languages', 3], ['Today’s study', '', 'Study', 4], ['Review', 'the cards due', 'Review', 5], ['Practise', 'listen, write, match', 'Practise', 6], ['Lessons', '', 'Lessons', 7], ['Grammar', 'notes to keep', 'Grammar', 8], ['Progress', '', 'Progress', 9]], 'Eight tongues, one method'), does: 'Contents.', taps: 'A chapter → its page.' },
		{ id: 'Languages', h1: 'Languages', banner: 'The stone · 8-bit, 96×24',
			body: (h) => [['Cymraeg', 'Bore da · 12 due', 'plait'], ['Español', 'Hola · 4 due', 'azulejo'], ['Lingua Latina', 'Salve', 'arch'], ['Japanese', 'Ohayou · 20 due', 'waves'], ['Hangeul', 'Annyeong', 'trio'], ['Morse', '-.-. --.-', '']].map(([a, s, k]) => h.row(a, s, k, { href: 'Rosetta-Study.dc.html' })).join(''),
			does: 'Choose a language or script.', taps: 'A language → its Study page.' },
		{ id: 'Study', tabs: rosTabs, tab: 'Study', kicker: 'Cymraeg', h1: 'Today', sub: '12 to review · 5 new · 9 days running', banner: 'Plaited border · 8-bit, 96×16', bh: 56,
			body: (h) => h.card(`<div style="font-family: ${h.t.ui}; font-size: 15px; font-weight: 600">Today’s session · about 12 min</div>` + h.bar(25) + h.rowf(h.btn('Start', 'pri') + h.btn('Just review'))) + h.sec('Sections') + [['Review', '12 cards due', 'Review'], ['Practise', 'listen · write · match', 'Practise'], ['Lessons', 'lesson 3 of 10', 'Lessons'], ['Grammar', '6 notes', 'Grammar'], ['Progress', 'the boxes', 'Progress']].map(([a, s, f]) => h.row(a, s, '', { href: `Rosetta-${f}.dc.html` })).join(''),
			does: 'One language’s home: today’s session and every section.', taps: 'Start runs review, then new words, then a practice.' },
		{ id: 'Review', tabs: rosTabs, tab: 'Review', kicker: 'Review · 3 of 12', h1: 'Bore da', banner: false, noFade: 1,
			body: (h) => h.card(`<div style="font-family: ${h.t.title}; font-size: 40px; text-align: center; padding: 30px 0 10px">Bore da</div><div style="text-align: center; font-family: ${h.t.ui}; color: ${h.t.ink2}">tap to show</div>` + h.rowf(h.btn('Hear', 'soft', 'speak') + h.btn('Show', 'pri', 'eye'), 8, 'justify-content: center'), 'padding: 18px') + h.rowf(h.btn('Missed it') + h.btn('Hard') + h.btn('Knew it', 'pri'), 8, 'justify-content: center'),
			does: 'Spaced review: knowing a card moves it up a box.', taps: 'Missed / Hard / Knew → next card.' },
		{ id: 'Practise', tabs: rosTabs, tab: 'Practise', h1: 'Practise', sub: 'Other ways in, beyond the cards', banner: false,
			body: (h) => [['Listen and type', 'hear it, write it', 'speak'], ['Say it', 'speak, then compare', 'mic'], ['Match pairs', 'words to meanings', 'repeat'], ['Fill the gap', 'in a sentence', 'pen']].map(([a, s, i]) => h.row(a, s, '', { lead: `<span style="width: 40px; height: 40px; border-radius: 10px; background: ${h.t.surface2}; display: flex; align-items: center; justify-content: center; color: ${h.t.accent}">${ico(i, 20)}</span>`, chev: 1 })).join('') + h.card(h.lab('Listen and type') + h.rowf(h.btn('Play again', 'soft', 'speak')) + h.input('Type what you hear')),
			does: 'Practice modes: listening, speaking, matching, gaps.', taps: 'A mode → a round of 10.' },
		{ id: 'Lessons', tabs: rosTabs, tab: 'Lessons', h1: 'Lessons', sub: 'A few new words join each day', banner: false,
			body: (h) => [['1  Greetings', '12 words', 'done'], ['2  The family', '15 words', 'done'], ['3  Weather', '14 words', 'now'], ['4  Food', '16 words', '']].map(([a, s, k]) => h.row(a, s, k, { pill: !!k, rc: k === 'now' ? h.t.accent : h.t.ink2, chev: 1 })).join(''),
			does: 'Read a lesson; its words join the cards.', taps: 'A lesson → its reading page.' },
		{ id: 'Grammar', kicker: 'Cymraeg', h1: 'Grammar notes', banner: false,
			body: (h) => h.card(`<div style="font-family: ${h.t.title}; font-size: 19px">Soft mutation</div>` + h.p('After “ei” (his), the first letter softens: cath → ei gath.') + `<div style="font-family: ${h.t.ui}; font-size: 14px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px">${['c → g', 'p → b', 't → d', 'g → ·', 'b → f', 'd → dd'].map((x) => `<span style="background: ${h.t.surface2}; border-radius: 6px; padding: 6px; text-align: center">${x}</span>`).join('')}</div>`) + h.row('Word order', 'verb first', '', { chev: 1 }) + h.row('The definite article', 'y, yr, ’r', '', { chev: 1 }),
			does: 'Short grammar notes to read and come back to.', taps: 'A note → in full, with examples to practise.' },
		{ id: 'Progress', kicker: 'Cymraeg', h1: 'Progress', banner: false,
			body: (h) => h.stats([['9', 'days running'], ['142', 'words known'], ['74%', 'kept']]) + h.sec('The six boxes') + `<div style="display: flex; gap: 6px; align-items: flex-end; height: 100px">${[12, 30, 18, 9, 4, 2].map((n, i) => `<div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px"><div style="width: 100%; height: ${n * 2.5}px; border-radius: 4px; background: ${i ? h.t.accent : h.t.red}"></div><span style="font-family: ${h.t.ui}; font-size: 11px; color: ${h.t.ink2}">${n}</span></div>`).join('')}</div>` + h.p('Box 1 is new or missed; box 6 is known for good.', 'font-size: 13px'),
			does: 'How it is going: streak, words known, the boxes.', taps: 'A box → its words.' },
	],
};

export const BOOKS = [dispatch, sylva, horarium, cellarium, commonplace, reel, rosetta];
