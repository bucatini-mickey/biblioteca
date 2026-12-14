import { writeFileSync, mkdirSync } from 'node:fs';
import { BOOKS } from './books.mjs';
import { SPRITES } from '../../src/books/reel/sprites.ts';

const OUT = new URL('../../out/flow-canvas/project/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function sprite(id, px) {
	const s = SPRITES[id];
	let r = '';
	s.rows.forEach((row, y) => {
		let x = 0;
		while (x < row.length) {
			const c = row[x];
			if (c === '.') { x++; continue; }
			let e = x; while (e < row.length && row[e] === c) e++;
			r += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${s.pal[parseInt(c, 36)]}"></rect>`;
			x = e;
		}
	});
	return `<svg aria-hidden="true" viewBox="0 0 ${s.w} ${s.h}" width="${s.w * px}" height="${s.h * px}" shape-rendering="crispEdges" style="display: block">${r}</svg>`;
}

function blocks(list, t, dark) {
	const lab = (x) => `<div style="font-family: ${t.label}; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: ${t.accent}; font-weight: 700; margin-top: 6px">${esc(x)}</div>`;
	const btn = ([l, p]) => `<button style="min-height: 44px; padding: 8px 16px; border-radius: 3px; font: inherit; font-size: 15px; cursor: pointer; border: 1px solid ${p ? t.accent : t.rule}; background: ${p ? t.accent : 'transparent'}; color: ${p ? t.onAccent : t.ink}; font-weight: ${p ? 600 : 400}">${esc(l)}</button>`;
	const chip = (l, on) => `<button aria-pressed="${on}" style="min-height: 36px; padding: 4px 12px; border-radius: 999px; font: inherit; font-size: 14px; border: 1px solid ${on ? t.accent : t.rule}; background: ${on ? t.accent : 'transparent'}; color: ${on ? t.onAccent : t.ink}">${esc(l)}</button>`;
	return list.map((b) => {
		if (b.label) return lab(b.label);
		if (b.p) return `<p style="margin: 0; color: ${t.ink2}">${esc(b.p)}</p>`;
		if (b.stats) return `<div style="display: flex; gap: 10px">${b.stats.map(([n, l]) => `<div style="flex: 1; border: 1px solid ${t.rule}; padding: 8px 10px; border-radius: 3px"><div style="font-family: ${t.title}; font-size: 24px; line-height: 1.1; color: ${t.accent}">${esc(n)}</div><div style="font-size: 13px; color: ${t.ink2}; line-height: 1.25">${esc(l)}</div></div>`).join('')}</div>`;
		if (b.rows) return `<div style="display: flex; flex-direction: column">${b.rows.map(([a, m, k]) => `<div style="display: flex; align-items: baseline; gap: 8px; padding: 9px 0; border-bottom: 1px solid ${t.rule}"><div style="flex: 1; min-width: 0"><div style="font-size: 17px; line-height: 1.25">${esc(a)}</div><div style="font-size: 13px; color: ${t.ink2}; font-style: italic">${esc(m)}</div></div>${k ? `<div style="font-family: ${t.label}; font-size: 12px; letter-spacing: .06em; color: ${b.danger ? t.danger : t.accent}; ${b.danger ? `border: 2px solid ${t.danger}; padding: 0 5px; font-weight: 700` : ''}">${esc(k)}</div>` : ''}</div>`).join('')}</div>`;
		if (b.chips) return `<div style="display: flex; flex-wrap: wrap; gap: 6px">${b.chips.map((c, i) => chip(c, i === b.on)).join('')}</div>`;
		if (b.btns) return `<div style="display: flex; flex-wrap: wrap; gap: 8px">${b.btns.map(btn).join('')}</div>`;
		if (b.plate) return `<div style="height: ${b.h}px; border: 1px dashed ${t.ink2}; border-radius: 2px; display: flex; align-items: center; justify-content: center; text-align: center; padding: 8px; font-family: ${t.label}; font-size: 12px; color: ${t.ink2}; background: repeating-linear-gradient(0deg, transparent 0 7px, ${t.rule}55 7px 8px), repeating-linear-gradient(90deg, transparent 0 7px, ${t.rule}55 7px 8px)">${esc(b.plate)}</div>`;
		if (b.sprite) return `<div style="display: flex; justify-content: center; background: #4a4436; border: 1px solid ${t.accent}; outline: 1px solid ${t.accent}; outline-offset: 3px; padding: 8px; margin: 4px">${sprite(b.sprite, b.small ? 2 : 3)}</div>`;
		if (b.card) { const [h, body, bs] = b.card; return `<div style="border: 1px solid ${t.rule}; background: ${t.paper2}; padding: 14px 16px; border-radius: 3px; display: flex; flex-direction: column; gap: 8px"><div style="font-family: ${t.title}; font-size: 20px; line-height: 1.2">${esc(h)}</div><div style="font-size: 15px; color: ${t.ink2}">${esc(body)}</div><div style="display: flex; flex-wrap: wrap; gap: 6px">${bs.map(btn).join('')}</div></div>`; }
		if (b.field) return `<label style="display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: ${t.ink2}">${esc(b.field[0])}<input type="text" placeholder="${esc(b.field[1])}" style="min-height: 44px; padding: 8px 10px; font: inherit; font-size: 16px; color: ${t.ink}; background: ${t.paper}; border: 1px solid ${t.rule}; border-radius: 3px"></label>`;
		if (b.area) return `<textarea aria-label="Note" placeholder="${esc(b.area)}" style="height: 300px; padding: 10px; font: inherit; font-size: 17px; line-height: 28px; color: ${t.ink}; border: 0; border-left: 2px double ${t.accent}; background: repeating-linear-gradient(transparent 0 27px, ${t.rule} 27px 28px); resize: none"></textarea>`;
		if (b.bars) return `<div style="display: flex; flex-direction: column; gap: 8px">${b.bars.map(([l, p]) => `<div style="display: flex; align-items: center; gap: 10px"><div style="width: 92px; font-size: 14px">${esc(l)}</div><div style="flex: 1; height: 12px; border: 1px solid ${t.ink2}"><div style="width: ${p}%; height: 100%; background: ${t.ink}"></div></div><div style="font-family: ${t.label}; font-size: 12px; width: 34px; text-align: right">${p}%</div></div>`).join('')}</div>`;
		if (b.checks) return `<div style="display: flex; flex-direction: column">${b.checks.map(([l, on]) => `<label style="display: flex; gap: 10px; align-items: center; min-height: 40px; font-size: 16px"><input type="checkbox"${on ? ' checked=""' : ''} style="width: 20px; height: 20px; accent-color: ${t.accent}">${esc(l)}</label>`).join('')}</div>`;
		if (b.facts) return `<div style="display: flex; flex-direction: column; gap: 6px">${b.facts.map(([k, v]) => `<div><div style="font-family: ${t.label}; font-size: 12px; color: ${t.ink2}">${esc(k)}</div><div style="font-size: 16px">${esc(v)}</div></div>`).join('')}</div>`;
		if (b.warn) return `<div style="border: 1px solid ${t.danger}; color: ${t.ink}; padding: 8px 12px; font-size: 15px; background: rgba(146,36,26,.06)">${esc(b.warn)}</div>`;
		if (b.grid) return `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">${b.grid.map((g) => `<div style="display: flex; flex-direction: column; gap: 4px"><div style="height: 76px; border: 1px dashed ${t.ink2}; display: flex; align-items: center; justify-content: center; font-family: ${t.label}; font-size: 11px; color: ${t.ink2}">32×40 tree</div><div style="font-size: 14px">${esc(g)}</div></div>`).join('')}</div>`;
		if (b.quote) return `<div style="text-align: center; padding: 8px 4px"><div style="font-style: italic; font-size: 20px">${esc(b.quote[0])}</div><div style="font-size: 13px; color: ${t.ink2}">${esc(b.quote[1])}</div></div>`;
		if (b.pair) return `<div style="display: flex; gap: 10px">${b.pair.map((p) => `<div style="flex: 1; height: 150px; border: 1px dashed ${t.ink2}; display: flex; align-items: flex-end; justify-content: center; padding: 6px; font-family: ${t.label}; font-size: 12px; color: ${t.ink2}">${p} · 8-bit 40×48</div>`).join('')}</div>`;
		if (b.big) return `<div style="text-align: center; font-family: ${t.title}; font-size: 64px; line-height: 1; color: ${t.accent}">${esc(b.big)}</div>`;
		if (b.toc) return `<div style="display: flex; flex-direction: column">${b.toc.map(([a, m, n]) => `<div style="display: flex; align-items: baseline; gap: 6px; padding: 8px 0"><span style="font-size: 18px">${esc(a)}</span><span style="font-size: 13px; color: ${t.ink2}; font-style: italic">${esc(m)}</span><span style="flex: 1; border-bottom: 1px dotted ${t.ink2}; transform: translateY(-4px)"></span><span style="color: ${t.ink2}">${n}</span></div>`).join('')}</div>`;
		if (b.boxes) return `<div style="display: flex; gap: 4px; align-items: flex-end; height: 48px">${b.boxes.map((n, i) => `<div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px"><div style="width: 100%; height: ${Math.max(3, n)}px; background: ${i ? t.accent : t.red}"></div><div style="font-family: ${t.label}; font-size: 11px; color: ${t.ink2}">${n}</div></div>`).join('')}</div>`;
		throw new Error('block ' + JSON.stringify(b));
	}).join('\n');
}

const file = (b, s) => `${b.id[0].toUpperCase() + b.id.slice(1)}-${s}.dc.html`;
const darkT = (t) => ({ ...t, desk: '#0b0c10', paper: '#16181f', paper2: '#20232c', ink: '#e7dfcc', ink2: '#b3ab98', rule: '#3a3d48', accent: '#d9b35c', onAccent: '#16181f' });

function screen(b, s) {
	const t = s.dark ? darkT(b.t) : b.t;
	const cur = s.tab || s.id;
	const tabs = b.tabs.map((x) => {
		const on = x === cur;
		return `<a href="${file(b, x)}"${on ? ' aria-current="page"' : ''} style="flex: 1; display: flex; align-items: center; justify-content: center; min-height: 48px; text-decoration: none; font-family: ${t.label}; font-size: 13px; letter-spacing: .04em; color: ${on ? t.accent : t.ink2}; border-top: 2px solid ${on ? t.accent : 'transparent'}">${esc(x)}</a>`;
	}).join('');
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(b.name)}: ${esc(s.id)}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${b.fonts}&amp;display=swap">
<style>
body{margin:0}
a{color:${t.accent}}a:hover{color:${t.ink}}
</style>
</helmet>
<div style="width: 390px; height: 844px; box-sizing: border-box; background: ${t.desk}; color: ${t.ink}; font-family: ${t.body}; display: flex; flex-direction: column; overflow: hidden">
<div style="display: flex; align-items: center; gap: 8px; padding: 10px 14px; min-height: 52px; box-sizing: border-box">
<a href="Main.dc.html" style="text-decoration: none; font-size: 15px; color: ${t.ink}; min-height: 44px; display: flex; align-items: center">‹ Library</a>
<div style="flex: 1; text-align: center; font-family: ${t.title}; font-size: 18px; color: ${t.ink}">${esc(b.name)}</div>
<div style="width: 60px"></div>
</div>
<div style="flex: 1; min-height: 0; margin: 0 10px; background: ${t.paper}; border-radius: 2px 6px 6px 2px; box-shadow: 0 1px 2px rgba(0,0,0,.18), inset 10px 0 14px -12px rgba(0,0,0,.3); padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; overflow: hidden">
<div style="display: flex; justify-content: space-between; font-family: ${t.label}; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: ${t.accent}; border-bottom: 1px solid ${t.rule}; padding-bottom: 6px">${esc(s.rh)}</div>
<div>
<h1 style="margin: 0; font-family: ${t.title}; font-weight: 400; font-size: 32px; line-height: 1.1; color: ${t.ink}">${esc(s.h1)}</h1>
${s.lede ? `<p style="margin: 4px 0 0; font-size: 15px; line-height: 1.4; color: ${t.ink2}">${esc(s.lede)}</p>` : ''}
</div>
${blocks(s.blocks, t)}
</div>
<nav style="display: flex; padding: 4px 10px 14px; background: ${t.desk}">${tabs}</nav>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
}

// ---- the Library: the shelf (entry) ----
function shelf() {
	const spines = BOOKS.map((b, i) => `<a href="${file(b, b.screens[0].id)}" style="width: 38px; height: ${250 - (i % 3) * 18}px; background: ${b.t.spine}; color: ${b.t.spineInk}; text-decoration: none; display: flex; align-items: center; justify-content: center; border-radius: 2px 2px 0 0; box-shadow: inset 3px 0 0 rgba(255,255,255,.08), inset -3px 0 0 rgba(0,0,0,.25)"><span style="writing-mode: vertical-rl; transform: rotate(180deg); font-family: 'Cormorant Garamond', serif; font-size: 17px; font-weight: 600; letter-spacing: .04em; white-space: nowrap">${esc(b.name)}</span></a>`).join('');
	const list = BOOKS.map((b) => `<a href="${file(b, b.screens[0].id)}" style="display: flex; align-items: baseline; gap: 8px; padding: 8px 0; border-bottom: 1px solid #c9b896; text-decoration: none; color: #2a2118"><span style="width: 12px; height: 12px; background: ${b.t.spine}; flex: none; transform: translateY(1px)"></span><span style="font-size: 18px; font-weight: 600">${esc(b.name)}</span><span style="font-size: 14px; color: #5e4f3c; font-style: italic; flex: 1">${esc(b.sub)}</span></a>`).join('');
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The Library: shelf</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&amp;family=Courier+Prime&amp;display=swap">
<style>
body{margin:0}
a{color:#7a4a1c}a:hover{color:#2a2118}
</style>
</helmet>
<div style="width: 390px; height: 844px; box-sizing: border-box; background: #e9dcc1; color: #2a2118; font-family: 'Cormorant Garamond', serif; display: flex; flex-direction: column; padding: 22px 18px; gap: 14px; overflow: hidden">
<div style="display: flex; align-items: center; justify-content: space-between">
<h1 style="margin: 0; font-size: 34px; font-weight: 600">Biblioteca</h1>
<button aria-label="Lantern: log in" style="width: 44px; height: 44px; border: 1px solid #c9b896; background: #f5ecd8; border-radius: 3px; font-family: 'Courier Prime', monospace; font-size: 12px; color: #7a4a1c">lamp</button>
</div>
<div style="background: #5a3a22; padding: 14px 12px 0; border-radius: 3px; box-shadow: inset 0 -10px 0 #3f2816">
<div style="height: 60px; margin-bottom: 8px; border: 1px dashed #c9a46a; display: flex; align-items: center; justify-content: center; font-family: 'Courier Prime', monospace; font-size: 12px; color: #e6cf9f">Almond blossom + lantern · 8-bit plate, 96×16</div>
<div style="display: flex; align-items: flex-end; gap: 4px; padding-bottom: 10px">${spines}</div>
</div>
<div style="display: flex; flex-direction: column">${list}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
}

// ---- the Kit: every book's tokens and faces side by side, and a blank template ----
function kit() {
	const cards = BOOKS.map((b) => {
		const t = b.t;
		const sw = ['desk', 'paper', 'ink', 'ink2', 'rule', 'accent', 'spine'].map((k) => `<div style="display: flex; flex-direction: column; gap: 2px; align-items: center"><div style="width: 34px; height: 34px; background: ${t[k]}; border: 1px solid rgba(0,0,0,.15)"></div><div style="font-family: 'Courier Prime', monospace; font-size: 10px; color: #4a4a4a">${k}</div></div>`).join('');
		return `<div style="background: ${t.paper}; color: ${t.ink}; border: 1px solid ${t.rule}; padding: 18px 20px; display: flex; flex-direction: column; gap: 10px">
<div style="font-family: ${t.label}; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: ${t.accent}">${esc(b.sub)}</div>
<div style="font-family: ${t.title}; font-size: 34px; line-height: 1.05">${esc(b.name)}</div>
<div style="font-family: ${t.body}; font-size: 17px; line-height: 1.4; color: ${t.ink2}">Body text sits here in the book’s own face, with a <span style="color: ${t.accent}">rubric accent</span> for what matters.</div>
<div style="display: flex; gap: 6px; flex-wrap: wrap; background: #ffffff; padding: 6px">${sw}</div>
<div style="font-size: 13px; color: ${t.ink2}; font-style: italic">${esc(b.public)}</div>
</div>`;
	}).join('\n');
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The kit: every book's look</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${[...new Set(BOOKS.flatMap((b) => b.fonts.split('&')))].join('&amp;')}&amp;family=Cormorant+Garamond:wght@600&amp;display=swap">
<style>
body{margin:0}
</style>
</helmet>
<div style="box-sizing: border-box; background: #e4dccb; color: #2a2118; padding: 48px; display: flex; flex-direction: column; gap: 24px; font-family: 'Cormorant Garamond', serif">
<div style="max-width: 70rem">
<h1 style="margin: 0; font-size: 48px; font-weight: 600">One shell, seven dialects</h1>
<p style="margin: 6px 0 0; font-size: 19px; color: #5a4a36">Every book shares the leaf on a desk, the top bar back to the Library, the running head and the tabs along the foot. Each changes only its colours, its three faces and its 8-bit plates.</p>
</div>
<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px">
${cards}
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1440,"height":1180}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
}

function template() {
	const b = { id: 'template', name: '[Book name]', tabs: ['[Tab 1]', '[Tab 2]', '[Tab 3]'], fonts: 'family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Courier+Prime',
		t: { desk: '#d6cdb9', paper: '#f4eee0', paper2: '#e9e1cd', ink: '#2a2118', ink2: '#55493a', rule: '#d3c7ad', accent: '#7a4a1c', onAccent: '#fff7ea', title: "'Cormorant Garamond', serif", body: "'Cormorant Garamond', serif", label: "'Courier Prime', monospace" } };
	const s = { id: '[Tab 1]', rh: '[Chapter]', h1: '[Screen heading]', lede: '[One line on what this screen is for]', blocks: [
		{ label: '[Section]' }, { rows: [['[Row]', '[detail]', '[mark]'], ['[Row]', '[detail]', ''], ['[Row]', '[detail]', '']] },
		{ plate: '[8-bit plate · w×h]', h: 100 }, { chips: ['[Choice]', '[Choice]', '[Choice]'], on: 0 }, { btns: [['[Main action]', 1], ['[Other]', 0]] }] };
	return screen(b, s).replace(/href="Template-[^"]+"/g, 'href="Template.dc.html"').replace('<title>[Book name]: [Tab 1]</title>', '<title>Screen template</title>');
}

// ---- write the files and the index ----
const boards = {}, order = [], notes = {}, pages = [{ id: 'library', name: 'Library & kit' }];
const W = 390, H = 844, GAP = 80;
writeFileSync(OUT + 'Main.dc.html', shelf());
boards['Main.dc.html'] = { x: 0, y: 0, w: W, h: H, title: 'The shelf', page: 'library', is_interactive: true }; order.push('Main.dc.html');
writeFileSync(OUT + 'Template.dc.html', template());
boards['Template.dc.html'] = { x: W + GAP, y: 0, w: W, h: H, title: 'Screen template (duplicate me)', page: 'library' }; order.push('Template.dc.html');
writeFileSync(OUT + 'Kit.dc.html', kit());
boards['Kit.dc.html'] = { x: 2 * (W + GAP), y: 0, w: 1440, h: 1180, title: 'The kit', page: 'library' }; order.push('Kit.dc.html');
notes.libTitle = { x: 0, y: -300, text: 'Library & kit', kind: 'title1', maxW: 2240, page: 'library' };
notes.libHow = { x: 0, y: H + 40, w: 390, page: 'library', text: 'How to use this canvas\n\nOne page per book (pages menu). Each screen is a phone artboard; the tabs and ‹ Library are live links, so Play walks the flow.\n\nUnder each screen: what it does and where taps go. Retype anything in place; duplicate the template for new screens.\n\nDashed boxes are 8-bit plates for you to draw in Pixel Atelier, at the size written.' };
notes.libShelf = { x: W + GAP, y: H + 40, w: 390, page: 'library', fill: 'blue', text: 'Open questions for the shell\n\n• Tabs along the foot, or a contents page per book?\n• Spread two leaves on a laptop (as Cellarium and Horarium do now)?\n• Keep the lantern as the lock?' };

for (const b of BOOKS) {
	pages.push({ id: b.id, name: b.name });
	b.screens.forEach((s, i) => {
		const f = file(b, s.id);
		writeFileSync(OUT + f, screen(b, s));
		boards[f] = { x: i * (W + GAP), y: 0, w: W, h: H, title: `${b.name} · ${s.id}`, page: b.id, is_interactive: true };
		order.push(f);
		notes[`${b.id}_${s.id}`] = { x: i * (W + GAP), y: H + 40, w: 390, page: b.id, text: `Does: ${s.does}\n\nTaps → ${s.taps}` };
	});
	const n = b.screens.length;
	notes[`${b.id}_title`] = { x: 0, y: -300, text: `${b.name}: the flow`, kind: 'title1', maxW: n * (W + GAP) - GAP, page: b.id };
	notes[`${b.id}_public`] = { x: n * (W + GAP), y: 0, w: 360, page: b.id, fill: 'green', text: `Public version?\n\n${b.public}\n\n(Change this to what you want shown and hidden.)` };
	notes[`${b.id}_q`] = { x: n * (W + GAP), y: 560, w: 360, page: b.id, fill: 'pink', text: 'Missing screens? Better order? Note them here, or duplicate a screen beside the one it follows.' };
}
const idx = { v: 3, createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z') }, title: 'Biblioteca flows', launch: { view: 'canvas', page: 'library' }, pages, boards, order, notes, designSystems: [] };
writeFileSync(OUT + 'canvas.json', JSON.stringify(idx, null, 1));
console.log(order.length, 'artboards');
