/**
 * leaf.ts - what the books set in real type share: the way out at the top, the sections along the foot, and the
 * plain rules of the page (a finger's room for anything to press, one column on a phone, a readable width beyond).
 * Each book brings its own typefaces and colours in its own `css`.
 */
import { el, press, type Kid, type Node_ } from '../core/sheet.ts';

/** `at` says which page this is: when it changes the page starts at its top again. */
export interface Sheet { css: string; at: string; ground: string; body: Node_ }

const CHEVRON = () => el('span', { class: 'chev', 'aria-hidden': 'true' });
export const top = (back: string, tap: () => void, ...right: Kid[]) => el('header', { class: 'top' }, press('back', tap, null, CHEVRON(), back), el('div', { class: 'right' }, ...right));
export const foot = (items: { label: string; on: boolean; n?: number; tap: () => void }[]) =>
	el('nav', { class: 'foot', 'aria-label': 'Sections' }, items.map((it) => press('tab', it.tap, it.on ? { 'aria-current': 'page' } : null, it.label, it.n ? el('span', { class: 'n' }, it.n) : null)));

/** Something typed and not yet sent, kept on this device through a closed page or a restarted app. Where the device keeps nothing (a private window), it lasts as long as the page. */
const typed = new Map<string, string>();
export const draft = {
	get(id: string): string { let was = typed.get(id); if (was === undefined) { try { was = localStorage.getItem(`draft:${id}`) ?? ''; } catch { was = ''; } typed.set(id, was); } return was; },
	set(id: string, text: string) { typed.set(id, text); try { if (text) localStorage.setItem(`draft:${id}`, text); else localStorage.removeItem(`draft:${id}`); } catch { /* held above */ } }
};

export const BASE = `
.sheet{position:fixed;inset:0;display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;font-size:16px;line-height:1.45;-webkit-text-size-adjust:100%;overflow-wrap:anywhere}
.sheet *{box-sizing:border-box}
.sheet h1,.sheet h2,.sheet h3,.sheet p,.sheet ul,.sheet ol,.sheet dl,.sheet dd,.sheet fieldset{margin:0;padding:0;border:0}
.sheet ul,.sheet ol{list-style:none}
.sheet button{font:inherit;color:inherit;background:none;border:0;border-radius:0;padding:0;margin:0;text-align:inherit;min-height:44px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.sheet textarea,.sheet input,.sheet select{font:inherit;color:inherit;border-radius:0;margin:0}
.sheet textarea{display:block;width:100%;resize:none}
.sheet :focus-visible{outline:3px solid currentColor;outline-offset:2px}
.sheet textarea:focus,.sheet input[type=text]:focus{outline:2px solid currentColor;outline-offset:-1px}
.sheet .page{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.sheet .in{width:100%;max-width:560px;margin:0 auto;padding:0 20px 32px}
.sheet .top{display:flex;align-items:center;justify-content:space-between;gap:12px;height:52px;width:100%;max-width:560px;margin:0 auto;padding:0 20px;font-size:15px;flex:none}
.sheet .back{display:flex;align-items:center;gap:6px;padding-right:12px}
.sheet .top .right{display:flex;gap:16px;align-items:center;font-weight:600}
.sheet .chev{width:9px;height:9px;border-left:1.8px solid;border-bottom:1.8px solid;transform:rotate(45deg);margin:0 2px 0 3px}
.sheet .foot{flex:none;display:flex;height:64px;padding:0 8px max(0px,env(safe-area-inset-bottom));justify-content:center}
.sheet .tab{flex:1 1 auto;max-width:132px;display:flex;align-items:center;justify-content:center;gap:6px;height:64px;border-top:3px solid transparent;margin-top:-1px;font-weight:500;white-space:nowrap}
.sheet .tab[aria-current]{border-top-color:currentColor;font-weight:600}
.sheet .tab .n{font-size:12px;font-weight:600}
.sheet .pic{display:block;image-rendering:pixelated;flex:none}
.sheet .row{display:flex;flex-wrap:wrap;gap:8px}
.sheet .bar{flex:none;width:100%;max-width:560px;margin:0 auto;padding:12px 20px 14px;display:flex;gap:12px}
.sheet .big{flex:1;min-height:52px;text-align:center;font-weight:600;font-size:17px}
.sheet .say{white-space:pre-wrap}
.sheet .hid{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (min-width:800px){.sheet .wide{max-width:1040px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 64px;align-items:start}.sheet .wide-top{max-width:1040px}}
`;
