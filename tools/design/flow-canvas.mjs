import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { BOOKS } from './flow-books.mjs';
import { H, frame, esc, ico } from './flow-kit.mjs';
import { looks } from './flow-looks.mjs';
import { looks2 } from './flow-looks2.mjs';
import { looks3, looks4, looks5, CHOSEN, finalLooks, finalSpec, FINAL } from './flow-looks3.mjs';

const OUT = new URL('../../out/flow-canvas/project/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const LIVE = process.argv[2];
const live = JSON.parse(readFileSync(LIVE, 'utf8'));
const W = 390, HH = 844, GAP = 80;

const wrap = (title, w, h, fonts, inner, bg) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts.replace(/&/g, '&amp;')}&amp;family=Inter:wght@400;500;600;700&amp;family=Courier+Prime&amp;display=swap">
<style>
body{margin:0}
a{color:inherit}
</style>
</helmet>
${inner}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;

// ---- the shelf ----
function shelf() {
	const spines = BOOKS.map((b, i) => `<a href="${b.file}-Cover.dc.html" style="width: 40px; height: ${252 - (i % 3) * 18}px; background: ${b.t.cloth}; color: ${b.t.gilt}; text-decoration: none; display: flex; align-items: center; justify-content: center; border-radius: 2px 2px 0 0; box-shadow: inset 3px 0 0 rgba(255,255,255,.08), inset -3px 0 0 rgba(0,0,0,.25)"><span style="writing-mode: vertical-rl; transform: rotate(180deg); font-family: 'Cormorant Garamond', serif; font-size: 17px; font-weight: 600; white-space: nowrap">${esc(b.name)}</span></a>`).join('');
	const list = BOOKS.map((b) => `<a href="${b.file}-Cover.dc.html" style="display: flex; align-items: baseline; gap: 8px; padding: 8px 0; border-bottom: 1px solid #c9b896; text-decoration: none; color: #2a2118"><span style="width: 12px; height: 12px; background: ${b.t.cloth}; flex: none"></span><span style="font-size: 18px; font-weight: 600">${esc(b.name)}</span><span style="font-size: 14px; color: #5e4f3c; font-style: italic; flex: 1">${esc(b.public.split(':')[0])}</span></a>`).join('');
	return wrap('The Library: shelf', W, HH, 'family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500', `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #e9dcc1; color: #2a2118; font-family: 'Cormorant Garamond', serif; display: flex; flex-direction: column; padding: 22px 18px; gap: 14px; overflow: hidden">
<div style="display: flex; align-items: center; justify-content: space-between">
<h1 style="margin: 0; font-size: 34px; font-weight: 600">Biblioteca</h1>
<button aria-label="Lantern: log in" style="width: 44px; height: 44px; border: 1px solid #c9b896; background: #f5ecd8; border-radius: 3px; font-family: 'Courier Prime', monospace; font-size: 12px; color: #7a4a1c">lamp</button>
</div>
<div style="background: #5a3a22; padding: 14px 12px 0; border-radius: 3px; box-shadow: inset 0 -10px 0 #3f2816">
<div style="height: 60px; margin-bottom: 8px; border: 1px dashed #c9a46a; display: flex; align-items: center; justify-content: center; font-family: 'Courier Prime', monospace; font-size: 12px; color: #e6cf9f">Almond blossom + lantern · 8-bit, 96×16</div>
<div style="display: flex; align-items: flex-end; gap: 4px; padding-bottom: 10px">${spines}</div>
</div>
<div style="display: flex; flex-direction: column">${list}</div>
</div>`);
}

// ---- Android home screen with the widgets ----
function widgets() {
	const box = (inner, extra = '') => `<div style="background: rgba(250,246,236,.94); border-radius: 22px; padding: 14px; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; color: #2a2620; font-family: 'Inter', sans-serif; ${extra}">${inner}</div>`;
	const head = (name, c) => `<div style="display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: ${c}"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c}"></span>${name}</div>`;
	const chk = (l, on) => `<div style="display: flex; gap: 8px; align-items: center; font-size: 14px; ${on ? 'color: #8a8274; text-decoration: line-through' : ''}"><span style="width: 16px; height: 16px; border-radius: 4px; border: 1.5px solid #a8322a; background: ${on ? '#a8322a' : 'transparent'}; flex: none"></span>${l}</div>`;
	return wrap('Android widgets', W, HH, 'family=Limelight', `<div style="width: 390px; height: 844px; box-sizing: border-box; background: linear-gradient(170deg, #2c4a44, #1b2a33 60%, #261c2a); padding: 46px 14px 20px; display: flex; flex-direction: column; gap: 12px; overflow: hidden">
<div style="color: #f2efe6; font-family: 'Inter', sans-serif"><div style="font-size: 56px; font-weight: 300; line-height: 1">9:41</div><div style="font-size: 14px; opacity: .85">Tuesday 15 December</div></div>
${box(head('Taccuino · Today', '#a8322a') + chk('Reply to the builder', 1) + chk('Draw the Sylva cover device', 0) + chk('Answer the Dispatch questions', 0) + chk('Plan tomorrow', 0) + `<div style="font-size: 12px; color: #6a6254">3 of 7 · tap to add</div>`)}
<div style="display: flex; gap: 12px">
${box(head('Dispatch', '#b8371f') + `<div style="font-family: 'Shippori Mincho', serif; font-size: 30px; line-height: 1">2</div><div style="font-size: 13px">wait on you</div><div style="font-size: 12px; color: #6a6254">Art tab: Atelier or art/?</div><div style="display: flex; gap: 4px"><span style="font-size: 12px; border: 1px solid #b8371f; color: #b8371f; border-radius: 999px; padding: 2px 8px">Atelier</span><span style="font-size: 12px; border: 1px solid #c9c0ae; border-radius: 999px; padding: 2px 8px">art/</span></div>`, 'flex: 1')}
<div style="flex: 1; display: flex; flex-direction: column; gap: 12px">
${box(head('Horarium', '#a3271c') + `<div style="font-size: 13px">Next · Sext</div><div style="font-size: 16px; font-weight: 600">Walk, 30 min</div>`)}
${box(head('Rosetta', '#1d5c62') + `<div style="font-size: 16px; font-weight: 600">12 cards due</div><div style="font-size: 12px; color: #6a6254">Cymraeg · 9 days</div>`)}
</div>
</div>
${box(`<div style="display: flex; gap: 12px; align-items: center"><div style="width: 70px; height: 100px; border-radius: 8px; background: linear-gradient(160deg, #3a2f4a, #0b0a09); flex: none"></div><div style="display: flex; flex-direction: column; gap: 3px">${head('Reel Ledger · tonight', '#8a6a1f')}<div style="font-family: 'Limelight', serif; font-size: 18px">[Picked film]</div><div style="font-size: 12px; color: #6a6254">eerie · slow · 1h 39m</div><div style="font-size: 12px; color: #8a6a1f">Another ›</div></div></div>`)}
<div style="display: flex; justify-content: space-around; margin-top: auto">${BOOKS.slice(0, 5).map((b) => `<div style="width: 54px; height: 54px; border-radius: 16px; background: ${b.t.cloth}; display: flex; align-items: center; justify-content: center; color: ${b.t.gilt}; font-family: 'Inter', sans-serif; font-weight: 700; font-size: 18px">${b.name.replace('The ', '')[0]}</div>`).join('')}</div>
</div>`);
}

// ---- the kit: the shell's anatomy and each book's colours ----
function kit() {
	const t = BOOKS[4].t, h = H(t);
	const anat = `<div style="width: 300px; height: 620px; border: 2px solid #2a2118; border-radius: 26px; overflow: hidden; display: flex; flex-direction: column; background: #f7f2e6; font-family: 'Inter', sans-serif; flex: none">
<div style="display: flex; gap: 4px; padding: 8px"><span style="flex: 1; text-align: center; background: #2a2620; color: #f7f2e6; border-radius: 8px; padding: 6px 0; font-size: 12px">Tab</span><span style="flex: 1; text-align: center; padding: 6px 0; font-size: 12px; color: #5a5246">Tab</span><span style="flex: 1; text-align: center; padding: 6px 0; font-size: 12px; color: #5a5246">Tab</span></div>
<div style="margin: 0 8px; height: 70px; border: 1px dashed #5a5246; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #5a5246">Banner (8-bit)</div>
<div style="padding: 10px 12px 4px; font-family: 'IM Fell English', serif; font-size: 24px">Title</div>
<div style="flex: 1; margin: 6px 12px; border: 1px dashed #c9bfa8; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #5a5246">Content: modern, scrolls</div>
<div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px 12px; border-top: 1px solid #e3dac6; font-size: 11px; color: #5a5246"><span>Library</span><span>Contents</span><span>◀ 4 / 9 ▶</span></div>
</div>`;
	const notes = [['Tabs', 'Only where a page has views of the same thing (Today / ASAP / Later). Above the banner and title.'], ['Banner', 'Your 8-bit drawing for the page, full width. Optional; a page of lists can drop it.'], ['Title', 'In the book’s own face. A small kicker above when it helps (Plate VII, Cymraeg).'], ['Content', 'Plain, modern, and it scrolls: rows, cards, chips, a clean sans. The book face only in headings.'], ['Foot', 'Always: Library (the shelf), Contents (the book’s home), and ◀ ▶ turning to the page before or after, with where you are.'], ['Cover and contents', 'The only pages set as a book: cloth and gilt, then a leaf with numbered chapters. Sylva keeps the old botany look throughout.']];
	const cards = BOOKS.map((b) => `<div style="border-radius: 10px; overflow: hidden; border: 1px solid #d9cfba; display: flex; flex-direction: column"><div style="background: ${b.t.cloth}; color: ${b.t.gilt}; padding: 14px 16px; font-family: ${b.t.coverFont || b.t.title}; font-size: 24px">${esc(b.name)}</div><div style="background: ${b.t.bg}; color: ${b.t.ink}; padding: 12px 16px; display: flex; flex-direction: column; gap: 8px"><div style="display: flex; gap: 4px">${['bg', 'surface', 'ink', 'ink2', 'line', 'accent', 'cloth', 'gilt'].map((k) => `<span title="${k}" style="width: 24px; height: 24px; border-radius: 4px; background: ${b.t[k]}; border: 1px solid rgba(0,0,0,.15)"></span>`).join('')}</div><div style="font-family: ${b.t.ui}; font-size: 13px; color: ${b.t.ink2}">${esc(b.public)}</div></div></div>`).join('');
	return wrap('The kit: the shell and the books', 1440, 1000, BOOKS.map((b) => b.fonts).join('&'), `<div style="box-sizing: border-box; width: 1440px; background: #efe8d8; color: #2a2118; padding: 48px; display: flex; flex-direction: column; gap: 28px; font-family: 'Inter', sans-serif">
<div><h1 style="margin: 0; font-family: 'IM Fell English', serif; font-weight: 400; font-size: 48px">A book outside, an app inside</h1><p style="margin: 6px 0 0; font-size: 17px; color: #5a4a36; max-width: 60rem">Each book opens on a cover and a contents page. Past them, pages are modern and plain, in the book’s colours, with one shell for every book.</p></div>
<div style="display: flex; gap: 36px; align-items: flex-start">${anat}<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 28px; flex: 1">${notes.map(([a, b]) => `<div><div style="font-weight: 700; font-size: 16px">${a}</div><div style="font-size: 15px; color: #5a4a36; line-height: 1.45">${b}</div></div>`).join('')}</div></div>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px">${cards}</div>
</div>`);
}

// ---- the template: the new shell with placeholders (banner before the title, as you moved it) ----
function template() {
	const b = { id: 'template', file: 'Template', name: '[Book]', fonts: 'family=IM+Fell+English', t: BOOKS[4].t };
	const s = { id: 'Template', title: 'Screen template', tabs: [['[Tab]', ''], ['[Tab]', ''], ['[Tab]', '']], tab: '[Tab]', kicker: '[Kicker]', h1: '[Page title]', sub: '[One line on what this page is for]', banner: '[8-bit banner · w×h]' };
	const h = H(b.t);
	const body = h.sec('[Section]') + h.row('[Row]', '[detail]', '[mark]', { chev: 1 }) + h.row('[Row]', '[detail]', '', { chev: 1 }) + h.chips(['[Choice]', '[Choice]', '[Choice]'], 0) + h.rowf(h.btn('[Main action]', 'pri') + h.btn('[Other]'));
	return frame(b, s, { prev: 'Template.dc.html', next: 'Template.dc.html', n: 1, of: 1 }, body).replace(/Template-[A-Za-z]*\.dc\.html/g, 'Template.dc.html').replace(/href="Template-\.dc\.html"/g, 'href="Template.dc.html"');
}

// ---- write it all ----
const files = {};
const boards = {}, order = [], notes = {};
const put = (f, html, box) => { files[f] = html; boards[f] = box; order.push(f); };
put('Main.dc.html', shelf(), { x: 0, y: 0, w: W, h: HH, title: 'The shelf', page: 'library', is_interactive: true });
put('Template.dc.html', template(), { x: W + GAP, y: 0, w: W, h: HH, title: 'Screen template (duplicate me)', page: 'library' });
put('Widgets.dc.html', widgets(), { x: 2 * (W + GAP), y: 0, w: W, h: HH, title: 'Android widgets', page: 'library' });
put('Kit.dc.html', kit(), { x: 3 * (W + GAP), y: 0, w: 1440, h: 1000, title: 'The kit', page: 'library' });
notes.libTitle = { ...live.notes.libTitle, text: 'Library & kit', maxW: 3 * (W + GAP) + 1440 };
notes.libHow = { x: 0, y: HH + 40, w: 390, page: 'library', text: 'How to use this canvas\n\nOne page per book. Each opens on a cover and a contents page; past them the pages are modern. The foot is always Library, Contents and ◀ ▶, so Play turns pages like a book.\n\nUnder each screen: what it does and where taps go. Retype anything; duplicate the template for new screens.\n\nDashed boxes are 8-bit drawings for the Pixel Atelier.' };
notes.libShelf = { x: W + GAP, y: HH + 40, w: 390, page: 'library', fill: 'blue', text: 'Template\n\nTabs (only if the page needs them), then the banner, then the title, as you moved it; content scrolls; the foot is fixed.' };
notes.libWidgets = { x: 2 * (W + GAP), y: HH + 40, w: 390, page: 'library', fill: 'purple', text: 'Android widgets\n\nA web app alone cannot put a widget on the home screen. It needs a small Android shell around the Library (a Trusted Web Activity or Capacitor app) with native widgets reading the same synced data. Worth it for Today, Waiting on you and Cards due.' };

for (const b of BOOKS) {
	const n = b.screens.length;
	b.screens.forEach((s, i) => {
		const f = `${b.file}-${s.id}.dc.html`;
		const nav = { prev: `${b.file}-${b.screens[(i - 1 + n) % n].id}.dc.html`, next: `${b.file}-${b.screens[(i + 1) % n].id}.dc.html`, n: i + 1, of: n };
		const html = frame(b, s, nav, s.body(H(b.t), b));
		put(f, html, { x: i * (W + GAP), y: 0, w: W, h: HH, title: `${b.name} · ${s.title || s.id}`, page: b.id, is_interactive: true });
		notes[`${b.id}_${s.id}`] = { x: i * (W + GAP), y: HH + 40, w: 390, page: b.id, text: `Does: ${s.does}\n\nTaps → ${s.taps}` };
	});
	const old = live.notes[`${b.id}_title`] || {};
	notes[`${b.id}_title`] = { ...old, x: 0, y: -300, text: `${b.name}: the flow`, kind: 'title1', maxW: n * (W + GAP) - GAP, page: b.id };
	notes[`${b.id}_public`] = { x: n * (W + GAP), y: 0, w: 360, page: b.id, fill: 'green', text: `Public version?\n\n${b.public}\n\n(Change this to what you want shown and hidden.)` };
	notes[`${b.id}_q`] = { x: n * (W + GAP), y: 560, w: 360, page: b.id, fill: 'pink', text: 'Missing screens? Better order? Note them here, or duplicate a screen beside the one it follows.' };
}
// what changed, per book
const changed = {
	dispatch: 'Tasks now come in three levels: one line (Tasks), opened in place (Task), and everything (Detail). Every question takes a button, your own words, “I don’t mind” or “Ask me later”.',
	sylva: 'An old botany book all through: plates, figure numbers, lettered anatomy, a look-alike table, drop capitals.',
	reel: 'Home is your favourites. Browse is lists and a tag tree. Pick stays as yours; Ask is the public picker, three plain questions to a film you love, with the path kept as tags.',
	rosetta: 'A Study home per language, with Review, Practise (listen, say, match, gaps), Lessons, Grammar and Progress.',
	commonplace: 'Three kinds of to-do: Today (the plan, carried over when not done), ASAP (by when), Later (check on it some time, with a nudge). Notes sit beside them.',
};
for (const [id, text] of Object.entries(changed)) notes[`${id}_changed`] = { x: BOOKS.find((b) => b.id === id).screens.length * (W + GAP), y: 300, w: 360, page: id, fill: 'teal', text: `What changed\n\n${text}` };

// ---- three looks per book, in a second row under the flow ----
const LY = 2000;
for (const L of looks()) {
	const x = L.li * (2 * W + 40 + 160) + (L.sid === 'Cover' ? 0 : W + 40);
	put(L.file, L.html, { x, y: LY, w: W, h: HH, title: `${L.book.name} · ${L.look.name} · ${L.sid === 'Cover' ? 'cover' : L.sid}`, page: L.book.id, is_interactive: true });
	if (L.sid === 'Cover') notes[`${L.book.id}_look${L.li}`] = { x, y: LY + HH + 40, w: 2 * W + 40, page: L.book.id, fill: L.look.keep ? 'gray' : 'orange', text: `${String.fromCharCode(65 + L.li)}. ${L.look.name}${L.look.keep ? ' (as now)' : ''}\n\n${L.look.note}` };
}
for (const b of BOOKS) notes[`${b.id}_looksTitle`] = { x: 0, y: LY - 300, text: `${b.name}: three looks`, kind: 'title1', maxW: 3 * (2 * W + 40) + 2 * 160, page: b.id };
// ---- round two, after the first notes: a third row ----
const L2Y = 3500, R2 = looks2();
for (const L of R2.out) {
	const x = L.li * (2 * W + 40 + 160) + (L.sid === 'Cover' ? 0 : W + 40);
	put(L.file, L.html, { x, y: L2Y, w: W, h: HH, title: `${L.book.name} · round 2 · ${L.look.name} · ${L.sid === 'Cover' ? 'cover' : L.sid}`, page: L.book.id, is_interactive: true });
	if (L.sid === 'Cover') notes[`${L.book.id}_r2_${L.li}`] = { x, y: L2Y + HH + 40, w: 2 * W + 40, page: L.book.id, fill: 'green', text: `${L.li + 1}. ${L.look.name}\n\n${L.look.note}` };
}
for (const b of BOOKS) { notes[`${b.id}_r2Title`] = { x: 0, y: L2Y - 300, text: `${b.name}: round 2`, kind: 'title1', maxW: 3 * (2 * W + 40) + 2 * 160, page: b.id }; notes[`${b.id}_r2Head`] = { x: 0, y: L2Y - 200, w: 2 * W + 40, page: b.id, fill: 'blue', text: `After your notes\n\n${R2.heads[b.id]}` }; }
// ---- round three, and what is chosen so far ----
const L3Y = 5000, R3 = looks3();
for (const L of R3.out) {
	const covers = !R3.out.some((o) => o.book.id === L.book.id && o.sid !== 'Cover');
	const x = covers ? L.li * (W + 120) : L.li * (2 * W + 40 + 160) + (L.sid === 'Cover' ? 0 : W + 40);
	put(L.file, L.html, { x, y: L3Y, w: W, h: HH, title: `${L.book.name} · round 3 · ${L.look.name} · ${L.sid === 'Cover' ? 'cover' : L.sid}`, page: L.book.id, is_interactive: true });
	if (L.sid === 'Cover') notes[`${L.book.id}_r3_${L.li}`] = { x, y: L3Y + HH + 40, w: covers ? W : 2 * W + 40, page: L.book.id, fill: 'green', text: `${L.li + 1}. ${L.look.name}\n\n${L.look.note}` };
}
for (const id of Object.keys(R3.heads)) { const b = BOOKS.find((x) => x.id === id); notes[`${id}_r3Title`] = { x: 0, y: L3Y - 300, text: `${b.name}: round 3`, kind: 'title1', maxW: 3 * (2 * W + 40) + 2 * 160, page: id }; notes[`${id}_r3Head`] = { x: 0, y: L3Y - 200, w: 2 * W + 40, page: id, fill: 'blue', text: `After your notes\n\n${R3.heads[id]}` }; }
const L4Y = 6500, R4 = looks4();
for (const L of R4.out) {
	const x = L.li * (2 * W + 40 + 160) + (L.sid === 'Cover' ? 0 : W + 40);
	put(L.file, L.html, { x, y: L4Y, w: W, h: HH, title: `${L.book.name} · round 4 · ${L.look.name} · ${L.sid === 'Cover' ? 'cover' : L.sid}`, page: L.book.id, is_interactive: true });
	if (L.sid === 'Cover') notes[`${L.book.id}_r4_${L.li}`] = { x, y: L4Y + HH + 40, w: 2 * W + 40, page: L.book.id, fill: 'green', text: `${L.li + 1}. ${L.look.name}\n\n${L.look.note}` };
}
for (const id of Object.keys(R4.heads)) { const b = BOOKS.find((x) => x.id === id); notes[`${id}_r4Title`] = { x: 0, y: L4Y - 300, text: `${b.name}: round 4`, kind: 'title1', maxW: 3 * (2 * W + 40) + 2 * 160, page: id }; notes[`${id}_r4Head`] = { x: 0, y: L4Y - 200, w: 2 * W + 40, page: id, fill: 'blue', text: `After your notes\n\n${R4.heads[id]}` }; }
const L5Y = 8000, R5 = looks5();
for (const L of R5.out) {
	const x = L.li * (2 * W + 40 + 160) + (L.sid === 'Cover' ? 0 : W + 40);
	put(L.file, L.html, { x, y: L5Y, w: W, h: HH, title: `${L.book.name} · round 5 · ${L.look.name} · ${L.sid === 'Cover' ? 'cover' : L.sid}`, page: L.book.id, is_interactive: true });
	if (L.sid === 'Cover') notes[`${L.book.id}_r5_${L.li}`] = { x, y: L5Y + HH + 40, w: 2 * W + 40, page: L.book.id, fill: 'green', text: `${L.li + 1}. ${L.look.name}\n\n${L.look.note}` };
}
for (const id of Object.keys(R5.heads)) { const b = BOOKS.find((x) => x.id === id); notes[`${id}_r5Title`] = { x: 0, y: L5Y - 300, text: `${b.name}: round 5`, kind: 'title1', maxW: 3 * (2 * W + 40) + 2 * 160, page: id }; notes[`${id}_r5Head`] = { x: 0, y: L5Y - 200, w: 2 * W + 40, page: id, fill: 'blue', text: `After your notes\n\n${R5.heads[id]}` }; }
// ---- the final page: each book's chosen cover over its key screen ----
for (const L of finalLooks()) {
	const x = L.li * (W + 80), y = L.sid === 'Cover' ? 0 : HH + 260;
	put(L.file, L.html, { x, y, w: W, h: HH, title: `${L.look.rename || L.book.name} · final · ${L.sid === 'Cover' ? 'cover' : L.sid}`, page: 'final', is_interactive: true });
	if (L.sid !== 'Cover') notes[`final_${L.book.id}`] = { x, y: y + HH + 40, w: W, page: 'final', fill: 'teal', text: `${L.look.rename || L.book.name}: ${L.look.name}\n\n${L.look.note}` };
}
notes.final_title = { x: 0, y: -300, text: 'The final looks', kind: 'title1', maxW: 7 * (W + 80), page: 'final' };
notes.final_how = { x: 0, y: -200, w: 2 * W + 80, page: 'final', fill: 'blue', text: 'Chosen\n\nOne look per book: its cover above, its busiest page below. The colours, fonts and picture sizes are in tools/design/looks.json and LOOKS.md in the repo. Every banner here is a stand-in drawn in code; the drawing list says what to draw in the Atelier.' };
writeFileSync(OUT + '../looks.json', JSON.stringify(finalSpec(), null, 1));
for (const [id, text] of Object.entries(CHOSEN)) notes[`${id}_chosen`] = { x: 2 * W + 80, y: L2Y - 200, w: 2 * W + 40, page: id, fill: 'teal', text: `Chosen so far\n\n${text}` };
for (const [f, html] of Object.entries(files)) writeFileSync(OUT + f, html);
const pages = (live.pages || []).filter((p) => p.id !== 'final').map((p) => p.id === 'commonplace' ? { ...p, name: 'Taccuino (the Commonplace)' } : p); pages.splice(1, 0, { id: 'final', name: 'Final looks' });
const idx = { ...live, pages, launch: { view: 'canvas', page: 'final' }, boards, order, notes, noteOrder: Object.keys(notes) };
writeFileSync(OUT + 'canvas.json', JSON.stringify(idx, null, 1));
const gone = Object.keys(live.boards).filter((f) => !boards[f]);
writeFileSync(OUT + '../gone.json', JSON.stringify(gone));
console.log(order.length, 'artboards; removed:', gone.join(', '));
