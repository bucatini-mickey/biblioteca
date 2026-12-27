/**
 * sheet.ts - a page made of real elements: proper type, lists that scroll, text boxes a phone understands, and
 * the books' pixel pictures set among them. A book returns a tree of `el(...)`; `patch` makes the page match it,
 * changing only what differs, so a box being typed in keeps its keyboard. The tree needs no browser, so a page
 * can be drawn and read back in a test.
 */
export type Kid = Node_ | string | number | false | null | undefined | Kid[];
type Handler = (ev: Event) => void;
export type Props = Record<string, string | number | boolean | undefined | Handler>;
export interface Picture { key: string; w: number; h: number; k: number; palette: readonly string[]; draw: (p: Easel) => void }
export interface Node_ { tag: string; props: Props; kids: (Node_ | string)[]; picture?: Picture }
/** Anything a drawing can be made on: a pixel at a time, in the palette's inks. */
export interface Easel { set(px: number, py: number, ink: number): void }

const flat = (kids: Kid[]): (Node_ | string)[] => kids.flat(Infinity as 1).filter((k) => k !== false && k !== null && k !== undefined && k !== '').map((k) => (typeof k === 'number' ? String(k) : k as Node_ | string));

/** An element. `props`: attributes; `onClick` and the like; `class`; `value` for a box. A `key` keeps one row's element its own. */
export const el = (tag: string, props: Props | null, ...kids: Kid[]): Node_ => ({ tag, props: props ?? {}, kids: flat(kids) });

/** A button: `on` for one chosen out of several (or switched on). */
export const press = (cls: string, tap: () => void, props: Props | null, ...kids: Kid[]) => el('button', { type: 'button', class: cls, onClick: tap, ...props }, ...kids);
export const choice = (label: string, on: boolean, tap: () => void, cls = 'chip') => press(cls, tap, { 'aria-pressed': on ? 'true' : 'false' }, label);

/** A pixel picture, `k` page pixels to one of its own. `key` says what it shows: it is drawn again only when that changes. */
export const picture = (key: string, w: number, h: number, k: number, palette: readonly string[], alt: string, draw: (p: Easel) => void, cls = 'pic'): Node_ => ({
	tag: 'canvas', kids: [], picture: { key, w, h, k, palette, draw },
	props: { class: cls, ...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': 'true' }) }
});

/** What a page says, for a test. */
export const words = (n: Node_ | string): string => (typeof n === 'string' ? n : n.kids.map(words).join(' ')).replace(/\s+/g, ' ').trim();
export function all(n: Node_, want: (n: Node_) => boolean): Node_[] {
	return [...(want(n) ? [n] : []), ...n.kids.flatMap((k) => (typeof k === 'string' ? [] : all(k, want)))];
}
/** Press what is labelled so (its words, or its aria-label), as a finger would. */
export function pressed(n: Node_, label: string) {
	const it = all(n, (x) => !!x.props.onClick && (words(x) === label || x.props['aria-label'] === label))[0] ?? all(n, (x) => !!x.props.onClick && words(x).includes(label))[0];
	if (!it) throw new Error(`nothing to press called ${label}`);
	(it.props.onClick as Handler)({} as Event);
}

// ---- onto the page --------------------------------------------------------------------------------

interface Live { node: Node_; heard: Map<string, Handler>; listening: Set<string> }
const live = new WeakMap<Element, Live>();

function paint(canvas: HTMLCanvasElement, pic: Picture) {
	const dpr = devicePixelRatio || 1, k = Math.max(1, Math.round(pic.k * dpr)) / dpr;
	canvas.style.width = `${pic.w * k}px`;
	canvas.style.height = `${pic.h * k}px`;
	const mark = `${pic.key}|${pic.w}x${pic.h}`;
	if (canvas.dataset.shows === mark) return;
	canvas.dataset.shows = mark;
	canvas.width = pic.w;
	canvas.height = pic.h;
	const ctx = canvas.getContext('2d')!, img = ctx.createImageData(pic.w, pic.h);
	const rgb = pic.palette.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
	pic.draw({
		set(px, py, ink) {
			const x = Math.round(px), y = Math.round(py), c = rgb[ink];
			if (!c || x < 0 || y < 0 || x >= pic.w || y >= pic.h) return;
			const o = (y * pic.w + x) * 4;
			img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
		}
	});
	ctx.putImageData(img, 0, 0);
}

function dress(e: HTMLElement, was: Props, now: Props, mine: Live) {
	for (const name of Object.keys(was)) if (!(name in now) && !name.startsWith('on') && name !== 'key' && name !== 'value') e.removeAttribute(name);
	mine.heard.clear();
	for (const [name, v] of Object.entries(now)) {
		if (typeof v === 'function') {
			const ev = name.slice(2).toLowerCase();
			mine.heard.set(ev, v);
			if (!mine.listening.has(ev)) { mine.listening.add(ev); e.addEventListener(ev, (x) => mine.heard.get(ev)?.(x)); }
		} else if (name === 'key') continue;
		else if (name === 'value') { const box = e as HTMLInputElement; if (box.value !== String(v ?? '')) box.value = String(v ?? ''); }
		else if (name === 'checked') (e as HTMLInputElement).checked = !!v;
		else if (v === false || v === undefined) e.removeAttribute(name);
		else if (was[name] !== v) e.setAttribute(name, v === true ? '' : String(v));
	}
}

function make(n: Node_ | string): Node {
	if (typeof n === 'string') return document.createTextNode(n);
	const e = document.createElement(n.tag), mine: Live = { node: n, heard: new Map(), listening: new Set() };
	live.set(e, mine);
	patch(e, n.kids);
	dress(e, {}, n.props, mine);
	if (n.picture) paint(e as HTMLCanvasElement, n.picture);
	return e;
}

/** Make `host` hold just these. */
export function patch(host: Element, kids: (Node_ | string)[]) {
	const keyed = new Map<string, Element>();
	for (const c of host.children) { const key = live.get(c)?.node.props.key; if (key !== undefined) keyed.set(String(key), c); }
	kids.forEach((n, i) => {
		let at: ChildNode | null = host.childNodes[i] ?? null;
		if (typeof n === 'string') {
			if (at?.nodeType === 3) { if (at.nodeValue !== n) at.nodeValue = n; } else host.insertBefore(make(n), at);
			return;
		}
		const key = n.props.key === undefined ? undefined : String(n.props.key);
		const own = key === undefined ? undefined : keyed.get(key);
		if (own && own !== at) { host.insertBefore(own, at); at = own; }
		const mine = at instanceof Element ? live.get(at) : undefined;
		if (!mine || mine.node.tag !== n.tag || mine.node.props.key !== n.props.key) { host.insertBefore(make(n), at); return; }
		const e = at as HTMLElement, was = mine.node;
		mine.node = n;
		patch(e, n.kids);
		dress(e, was.props, n.props, mine);
		if (n.picture) paint(e as HTMLCanvasElement, n.picture);
	});
	while (host.childNodes.length > kids.length) host.lastChild!.remove();
}
