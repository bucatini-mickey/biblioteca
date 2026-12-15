// node tools/design/make-banners.mjs   writes src/books/style.ts (each book's look: page, ink, accent, cloth,
// gilt, binding; the one definition the books and the shelf follow) and src/books/banners.ts: each book's final-look banner (96 x 24 pixels)
// as a small palette and two letters per pixel ('..' is clear). Redraw them in the Atelier and replace these later.
import { writeFileSync } from 'node:fs';
import { FINAL, finalSpec } from './flow-looks3.mjs';
import { ART2 } from './flow-looks2.mjs';

const KEYS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const spec = finalSpec();
let out = '// Made by tools/design/make-banners.mjs from the final looks; do not edit by hand.\n' +
	'export interface Banner { pal: string[]; rows: string[]; device: number }\n\nexport const BANNERS: Record<string, Banner> = {\n';
FINAL.forEach(([id, L], i) => {
	const t = spec[i].tokens;
	const art = ART2[L.art]({ bg: t.bg, surface: t.surface, ink: t.ink, ink2: t.ink2, line: t.line, accent: t.accent, accent2: t.accent2 || t.accent });
	const pal = [];
	const rows = art.map((r) => r.map((c) => { if (!c) return '..'; let k = pal.indexOf(c); if (k < 0) { k = pal.length; pal.push(c); } return KEYS[Math.floor(k / 62)] + KEYS[k % 62]; }).join(''));
	if (pal.length > 62 * 62) throw new Error(`${id}: ${pal.length} colours`);
	out += `\t${id}: {\n\t\tdevice: ${L.devX ?? 10},\n\t\tpal: ${JSON.stringify(pal)},\n\t\trows: [\n${rows.map((r) => `\t\t\t'${r}'`).join(',\n')}\n\t\t]\n\t},\n`;
});
writeFileSync(new URL('../../src/books/banners.ts', import.meta.url), out + '};\n');
console.log('wrote src/books/banners.ts');

// the app's ids for the canvas's books
const APP = { dispatch: 'dispatch', sylva: 'forrester', horarium: 'hours', cellarium: 'larder', commonplace: 'notes', reel: 'reel', rosetta: 'rosetta' };
let st = '// Made by tools/design/make-banners.mjs from the final looks (tools/design/looks.json); do not edit by hand.\n' +
	'/** A book\'s look: its page, ink and accent (the book\'s dialect must use these), and its binding for the shelf. */\n' +
	'export interface Style { name: string; look: string; bg: string; ink: string; dim: string; accent: string; cloth: string; clothInk: string; gilt: string; binding: \'cloth\' | \'leather\' }\n\n' +
	'export const STYLE: Record<string, Style> = {\n';
for (const b of spec) {
	const t = b.tokens;
	st += `\t${APP[b.id]}: { name: ${JSON.stringify(b.name)}, look: ${JSON.stringify(b.look)}, bg: '${t.bg}', ink: '${t.ink}', dim: '${t.ink2}', accent: '${t.accent}', cloth: '${t.cloth}', clothInk: '${t.clothInk}', gilt: '${t.gilt}', binding: '${t.binding ?? 'cloth'}' },\n`;
}
writeFileSync(new URL('../../src/books/style.ts', import.meta.url), st + '};\n');
console.log('wrote src/books/style.ts');
