// Shared pieces for the screens: icons, the shell (tabs, banner, title, foot bar), and small components.
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const I = {
	lib: '<path d="M4 4v16M8 4v16M12 5l4 15M17 4h3v16h-3z"/>',
	toc: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
	prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', chev: '<path d="M9 6l6 6-6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
	search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', plus: '<path d="M12 5v14M5 12h14"/>',
	check: '<path d="M5 12l5 5 9-10"/>', more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
	clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', star: '<path d="M12 4l2.5 5 5.5.8-4 3.9.9 5.5L12 16.6 7.1 19.2 8 13.7 4 9.8l5.5-.8z"/>',
	mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', speak: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 010 6"/>',
	pen: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/>', back: '<path d="M10 6l-6 6 6 6M4 12h16"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
	flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 01-4 4H4"/>',
	tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
	sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
};
export const ico = (k, s = 22, c = 'currentColor', w = 1.8) => `<svg aria-hidden="true" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" style="flex: none">${I[k]}</svg>`;

export function H(t) {
	const lab = (x, extra = '') => `<div style="font-family: ${t.ui}; font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: ${t.ink2}; ${extra}">${esc(x)}</div>`;
	const h = {
		t, lab,
		sec: (x, right = '') => `<div style="display: flex; align-items: baseline; justify-content: space-between; margin-top: 4px">${lab(x)}${right ? `<span style="font-family: ${t.ui}; font-size: 13px; color: ${t.accent}">${esc(right)}</span>` : ''}</div>`,
		btn: (l, kind = 'ghost', icon = '') => `<button style="min-height: 44px; padding: 8px 16px; border-radius: ${t.radius}; font-family: ${t.ui}; font-size: 15px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; border: 1px solid ${kind === 'pri' ? t.accent : t.line}; background: ${kind === 'pri' ? t.accent : kind === 'soft' ? t.surface2 : 'transparent'}; color: ${kind === 'pri' ? t.onAccent : t.ink}">${icon ? ico(icon, 18) : ''}${esc(l)}</button>`,
		chips: (list, on = -1) => `<div style="display: flex; gap: 6px; flex-wrap: wrap">${list.map((c, i) => `<button aria-pressed="${i === on || (Array.isArray(on) && on.includes(i))}" style="min-height: 34px; padding: 4px 12px; border-radius: 999px; font-family: ${t.ui}; font-size: 14px; border: 1px solid ${(i === on || (Array.isArray(on) && on.includes(i))) ? t.accent : t.line}; background: ${(i === on || (Array.isArray(on) && on.includes(i))) ? t.accent : 'transparent'}; color: ${(i === on || (Array.isArray(on) && on.includes(i))) ? t.onAccent : t.ink}">${esc(c)}</button>`).join('')}</div>`,
		card: (inner, extra = '') => `<div style="background: ${t.surface}; border: 1px solid ${t.line}; border-radius: ${t.radius}; padding: 14px; display: flex; flex-direction: column; gap: 8px; ${extra}">${inner}</div>`,
		row: (main, sub = '', right = '', o = {}) => `<${o.href ? `a href="${o.href}"` : 'div'} style="display: flex; align-items: center; gap: 10px; padding: 11px 0; border-bottom: 1px solid ${t.line}; text-decoration: none; color: ${t.ink}">${o.dot ? `<span style="width: 10px; height: 10px; border-radius: 50%; background: ${o.dot}; flex: none"></span>` : ''}${o.lead || ''}<div style="flex: 1; min-width: 0"><div style="font-family: ${t.ui}; font-size: 16px; line-height: 1.3; ${o.strong ? 'font-weight: 600' : ''}">${esc(main)}</div>${sub ? `<div style="font-family: ${t.ui}; font-size: 13px; color: ${t.ink2}; line-height: 1.35">${esc(sub)}</div>` : ''}</div>${right ? `<span style="font-family: ${t.ui}; font-size: 13px; color: ${o.rc || t.ink2}; white-space: nowrap; ${o.pill ? `border: 1px solid ${o.rc || t.line}; border-radius: 999px; padding: 2px 8px` : ''}">${esc(right)}</span>` : ''}${o.href || o.chev ? ico('chev', 18, t.ink2) : ''}</${o.href ? 'a' : 'div'}>`,
		check: (l, on, meta = '', o = {}) => `<label style="display: flex; gap: 12px; align-items: center; min-height: 46px; border-bottom: 1px solid ${t.line}; font-family: ${t.ui}"><input type="checkbox"${on ? ' checked=""' : ''} style="width: 22px; height: 22px; accent-color: ${t.accent}; flex: none"><span style="flex: 1; font-size: 16px; ${on ? `color: ${t.ink2}; text-decoration: line-through` : ''}">${esc(l)}</span>${meta ? `<span style="font-size: 12px; color: ${o.mc || t.ink2}">${esc(meta)}</span>` : ''}</label>`,
		input: (ph, icon = '') => `<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; border: 1px solid ${t.line}; border-radius: ${t.radius}; background: ${t.surface}; color: ${t.ink2}">${icon ? ico(icon, 18) : ''}<input type="text" placeholder="${esc(ph)}" aria-label="${esc(ph)}" style="flex: 1; border: 0; background: transparent; font-family: ${t.ui}; font-size: 16px; color: ${t.ink}; min-height: 40px"></label>`,
		area: (ph, hgt = 90) => `<textarea aria-label="${esc(ph)}" placeholder="${esc(ph)}" style="height: ${hgt}px; padding: 10px 12px; border: 1px solid ${t.line}; border-radius: ${t.radius}; background: ${t.surface}; font-family: ${t.ui}; font-size: 15px; color: ${t.ink}; resize: none"></textarea>`,
		stats: (list) => `<div style="display: flex; gap: 8px">${list.map(([n, l, c]) => `<div style="flex: 1; background: ${t.surface}; border: 1px solid ${t.line}; border-radius: ${t.radius}; padding: 10px"><div style="font-family: ${t.title}; font-size: 24px; line-height: 1.1; color: ${c || t.accent}">${esc(n)}</div><div style="font-family: ${t.ui}; font-size: 12px; color: ${t.ink2}">${esc(l)}</div></div>`).join('')}</div>`,
		plate: (cap, hgt, extra = '') => `<div style="height: ${hgt}px; border: 1px dashed ${t.ink2}; display: flex; align-items: center; justify-content: center; text-align: center; padding: 6px; font-family: 'Courier Prime', monospace; font-size: 11px; color: ${t.ink2}; background: repeating-linear-gradient(0deg, transparent 0 7px, ${t.line}66 7px 8px), repeating-linear-gradient(90deg, transparent 0 7px, ${t.line}66 7px 8px); ${extra}">${esc(cap)}</div>`,
		bar: (p, c = t.accent) => `<div style="height: 6px; border-radius: 3px; background: ${t.surface2}"><div style="width: ${p}%; height: 100%; border-radius: 3px; background: ${c}"></div></div>`,
		p: (x, extra = '') => `<p style="margin: 0; font-family: ${t.ui}; font-size: 15px; line-height: 1.5; color: ${t.ink2}; ${extra}">${esc(x)}</p>`,
		pill: (x, c = t.accent) => `<span style="font-family: ${t.ui}; font-size: 12px; font-weight: 600; color: ${c}; border: 1px solid ${c}; border-radius: 999px; padding: 1px 8px; white-space: nowrap">${esc(x)}</span>`,
		col: (inner, gap = 10) => `<div style="display: flex; flex-direction: column; gap: ${gap}px">${inner}</div>`,
		rowf: (inner, gap = 8, extra = '') => `<div style="display: flex; gap: ${gap}px; align-items: center; flex-wrap: wrap; ${extra}">${inner}</div>`,
	};
	return h;
}

// The whole screen. kind: cover | contents | app.
export function frame(b, s, nav, body) {
	const t = b.t, pre = `${b.file}-`;
	const footBtn = (href, icon, label, on) => `<a href="${href}" aria-label="${label}" style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-width: 56px; min-height: 48px; text-decoration: none; font-family: ${t.ui}; font-size: 11px; color: ${on ? t.footOn : t.footInk}">${ico(icon, 22)}<span>${label}</span></a>`;
	const foot = `<nav aria-label="Book" style="display: flex; align-items: center; justify-content: space-between; padding: 4px 10px 12px; background: ${t.foot}; border-top: 1px solid ${t.footLine}; flex: none">
${footBtn('Main.dc.html', 'lib', 'Library', false)}
${footBtn(pre + 'Contents.dc.html', 'toc', 'Contents', s.id === 'Contents')}
<div style="display: flex; align-items: center; gap: 4px">
<a href="${nav.prev}" aria-label="Previous page" style="display: flex; align-items: center; justify-content: center; width: 48px; height: 44px; border-radius: 22px; border: 1px solid ${t.footLine}; color: ${t.footInk}">${ico('prev', 20)}</a>
<span style="font-family: ${t.ui}; font-size: 12px; color: ${t.footInk}; min-width: 40px; text-align: center">${nav.n} / ${nav.of}</span>
<a href="${nav.next}" aria-label="Next page" style="display: flex; align-items: center; justify-content: center; width: 48px; height: 44px; border-radius: 22px; border: 1px solid ${t.footLine}; color: ${t.footInk}">${ico('next', 20)}</a>
</div>
</nav>`;
	let main;
	if (s.kind === 'cover') main = body;
	else if (s.kind === 'contents') main = body;
	else {
		const tabs = s.tabs ? `<div role="tablist" style="display: flex; gap: 4px; padding: 10px 12px 0; overflow: hidden; flex: none">${s.tabs.map(([l, href]) => { const on = l === s.tab; return `<a role="tab" aria-selected="${on}" href="${href ? pre + href + '.dc.html' : '#'}" style="flex: 1; text-align: center; padding: 8px 6px; min-height: 36px; box-sizing: border-box; border-radius: ${t.radius}; text-decoration: none; font-family: ${t.ui}; font-size: 14px; font-weight: 600; white-space: nowrap; background: ${on ? t.tabOn : 'transparent'}; color: ${on ? t.tabOnInk : t.ink2}">${esc(l)}</a>`; }).join('')}</div>` : '';
		const banner = s.banner === false ? '' : (s.bannerHtml || `<div style="margin: 10px 12px 0; flex: none">${H(t).plate(s.banner || `Banner · 8-bit, 96×24`, s.bh || 76, `border-radius: ${t.radius}`)}</div>`);
		const head = `<div style="padding: 12px 16px 4px; flex: none">${s.kicker ? `<div style="font-family: ${t.ui}; font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: ${t.accent}">${esc(s.kicker)}</div>` : ''}<h1 style="margin: 2px 0 0; font-family: ${t.title}; font-weight: ${t.titleW || 400}; font-size: ${s.h1size || 30}px; line-height: 1.08; color: ${t.ink}">${esc(s.h1)}</h1>${s.sub ? `<p style="margin: 4px 0 0; font-family: ${t.ui}; font-size: 14px; line-height: 1.4; color: ${t.ink2}">${esc(s.sub)}</p>` : ''}</div>`;
		main = `${tabs}${banner}${head}<div style="flex: 1; min-height: 0; overflow: hidden; position: relative; padding: 8px 16px 0; display: flex; flex-direction: column; gap: 10px">${body}${s.noFade ? '' : `<div aria-hidden="true" style="position: absolute; left: 0; right: 0; bottom: 0; height: 36px; background: linear-gradient(transparent, ${t.bg})"></div>`}</div>`;
	}
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(b.name)}: ${esc(s.title || s.id)}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${b.fonts.replace(/&/g, '&amp;')}&amp;family=Inter:wght@400;500;600;700&amp;family=Courier+Prime&amp;display=swap">
<style>
body{margin:0}
a{color:${t.accent}}a:hover{color:${t.ink}}
</style>
</helmet>
<div style="width: 390px; height: 844px; box-sizing: border-box; background: ${s.kind === 'cover' ? (t.clothCss || t.cloth) : s.kind === 'contents' ? t.desk : t.bg}; color: ${t.ink}; display: flex; flex-direction: column; overflow: hidden">
${main}
${foot}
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

// A book's cover: cloth, a gilt double frame, the title.
export function cover(b, sub, line) {
	const t = b.t;
	return `<div style="flex: 1; padding: 22px; display: flex">
<div style="flex: 1; border: 1px solid ${t.gilt}; outline: 1px solid ${t.gilt}; outline-offset: 6px; margin: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 14px; padding: 28px 18px; color: ${t.clothInk}">
<div style="font-family: ${t.ui}; font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: ${t.gilt}">${esc(b.coverLine || line)}</div>
<div style="font-family: ${t.coverFont || t.title}; font-size: ${b.coverSize || 64}px; line-height: 1; color: ${t.gilt}">${esc(b.name)}</div>
<div style="width: 64px; border-top: 1px solid ${t.gilt}"></div>
<div style="font-family: ${t.bookBody}; font-style: italic; font-size: 19px; max-width: 16rem">${esc(b.coverSub || sub)}</div>
${b.deviceHtml || H(t).plate('Cover device · 8-bit, 48×48', 120, `width: 140px; border-color: ${t.gilt}; color: ${t.gilt}; background: transparent`)}
<a href="${b.file}-Contents.dc.html" style="margin-top: 8px; min-height: 48px; display: inline-flex; align-items: center; padding: 0 26px; border: 1px solid ${t.gilt}; color: ${t.gilt}; text-decoration: none; font-family: ${t.ui}; font-size: 14px; letter-spacing: .14em; text-transform: uppercase">Open</a>
</div>
</div>`;
}

// The contents: a leaf of the book with a heading and its chapters.
export function contents(b, chapters, intro) {
	const t = b.t;
	const rows = chapters.map(([name, note, file, n], i) => `<a href="${b.file}-${file}.dc.html" style="display: flex; align-items: baseline; gap: 6px; padding: 9px 0; text-decoration: none; color: ${t.paperInk}"><span style="font-family: ${t.bookBody}; font-size: 13px; color: ${t.paperInk2}; width: 26px">${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i]}</span><span style="display: flex; flex-direction: column"><span style="font-family: ${t.bookTitle}; font-size: 21px; line-height: 1.15">${esc(name)}</span>${note ? `<span style="font-family: ${t.bookBody}; font-style: italic; font-size: 14px; color: ${t.paperInk2}">${esc(note)}</span>` : ''}</span><span style="flex: 1; border-bottom: 1px dotted ${t.paperInk2}; transform: translateY(-5px); min-width: 12px"></span><span style="font-family: ${t.bookBody}; font-size: 15px; color: ${t.paperInk2}">${n}</span></a>`).join('');
	return `<div style="flex: 1; min-height: 0; padding: 14px 12px 12px; display: flex">
<div style="flex: 1; background: ${t.paper}; border-radius: 2px 6px 6px 2px; box-shadow: 0 1px 2px rgba(0,0,0,.2), 0 12px 28px -14px rgba(0,0,0,.45), inset 10px 0 14px -12px rgba(0,0,0,.3); padding: 26px 24px; display: flex; flex-direction: column; gap: 6px; overflow: hidden">
<div style="font-family: ${t.ui}; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: ${t.accentBook || t.accent}; border-bottom: 1px solid ${t.paperLine}; padding-bottom: 6px">${esc(b.name)}</div>
<h1 style="margin: 14px 0 2px; font-family: ${t.bookTitle}; font-weight: 400; font-size: 38px; line-height: 1.05; color: ${t.paperInk}; text-align: center">Contents</h1>
<p style="margin: 0 0 10px; font-family: ${t.bookBody}; font-style: italic; font-size: 15px; color: ${t.paperInk2}; text-align: center">${esc(intro)}</p>
${rows}
</div>
</div>`;
}
