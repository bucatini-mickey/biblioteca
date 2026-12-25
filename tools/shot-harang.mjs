// The Harang layer driven for real: its pages for each design and a drill answered by taps, at phone and laptop
// sizes, into dist/shots/harang-*.png.   node tools/shot-harang.mjs   (after npm run build; needs playwright)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'dist/shots');
mkdirSync(out, { recursive: true });
const url = `${pathToFileURL(join(root, 'dist/preview.html')).href}#rosetta`;

const browser = await chromium.launch();
const problems = [];
for (const [width, height, dpr] of [[390, 780, 2], [1280, 800, 1]]) {
	const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: width < 800, hasTouch: false });
	page.on('pageerror', (e) => problems.push(String(e)));
	await page.goto(url);
	await page.waitForTimeout(800);
	const tap = async (label, quiet = false) => {
		const at = await page.evaluate((l) => window.library.where(l), label);
		if (!at) { if (!quiet) problems.push(`${width}: no "${label}"`); return false; }
		await page.mouse.click(at.x, at.y);
		await page.waitForTimeout(150);
		return true;
	};
	const shot = (name) => page.screenshot({ path: join(out, `harang-${name}-${width}.png`) });
	const asking = () => page.evaluate(() => window.rosetta.asking());

	await tap('Esperanto');
	await shot('off-today');
	await tap('Settings');
	await shot('off-settings');
	await tap('Harang letters');
	await tap('On');
	await shot('setup');
	const seen = new Set();
	/** One drill, answered right except every seventh, with a picture of each sort of question. */
	const drill = async (tag) => {
		for (let n = 0; n < 90; n++) {
			const q = await asking();
			if (!q) return;
			const t = q.task, key = `${tag}-${q.kind}`;
			const first = !seen.has(key);
			if (first) { seen.add(key); await shot(key); }
			if (q.kind === 'meet') { await tap('Next'); continue; }
			const wrong = n % 7 === 5;
			if (q.kind === 'type') { await page.keyboard.insertText(wrong ? `${t.w}n` : t.w); await tap('Check'); }
			else if (q.kind === 'spell') {
				const tiles = [...t.tiles].sort((a, b) => b.length - a.length);
				let rest = t.w;
				while (rest) { const c = tiles.find((x) => rest.startsWith(x)); if (!c) break; await tap(`tile:${c}`); rest = rest.slice(c.length); }
				await tap('Check');
			} else {
				const want = t.t ?? t.w;
				await tap(`option:${wrong ? t.options.find((o) => o !== want) : want}`);
			}
			if (!(await asking())?.shown) { problems.push(`${width}: ${q.kind} not marked`); return; }
			const after = `${key}-told${wrong ? '-wrong' : ''}`;
			if (!seen.has(after)) { seen.add(after); await shot(after); }
			await page.waitForTimeout(380);
			await tap('Next');
		}
	};
	for (const [design, pairs] of [['Blocks', false], ['Voĉo', false], ['Ŝtupoj', false]]) {
		const tag = design === 'Blocks' ? 'bloko' : design === 'Voĉo' ? 'vocho' : 'stupoj';
		await tap('Setup', true);
		await tap(design);
		if (design === 'Blocks') await tap(pairs ? 'Joined' : 'Apart');
		await tap('Learn');
		await shot(`${tag}-home`);
		await tap('Meet the first letters');
		await drill(tag);
		await shot(`${tag}-done`);
		await tap('Another');
		await drill(tag);
		await tap('Done');
		await tap('Letters');
		await shot(`${tag}-letters`);
		await tap('Explore');
		await shot(`${tag}-word`);
	}
	await tap('Setup');
	await tap('Blocks');
	await tap('Joined');
	await tap('Compare');
	await shot('compare');
	await tap('Harang look up');
	await page.keyboard.insertText('malsanulejo');
	await page.keyboard.press('Enter');
	await page.waitForTimeout(200);
	await tap('Harang look up');
	await page.keyboard.insertText('instruistino');
	await page.keyboard.press('Enter');
	await page.waitForTimeout(200);
	await shot('compare-instruistino');
	await tap('Explore');
	for (const d of ['Blocks', 'Voĉo', 'Ŝtupoj']) { await tap(d); await shot(`word-${d === 'Blocks' ? 'bloko' : d === 'Voĉo' ? 'vocho' : 'stupoj'}-long`); }
	await tap('< Today');
	await shot('on-today');
	// a real lesson, with Harang beside it
	await tap('Begin');
	const kinds = new Set();
	for (let n = 0; n < 45; n++) {
		const q = await asking();
		if (!q) break;
		if (!kinds.has(q.kind)) { kinds.add(q.kind); await shot(`lesson-${q.kind}`); }
		if (q.kind === 'meet' || q.kind === 'tell') { await tap('Next'); continue; }
		if (q.kind === 'say') { await tap('Said it'); continue; }
		if (q.kind === 'choose') await tap(q.task.right);
		else await tap("Don't know");
		if (!kinds.has(`told-${q.kind}`)) { kinds.add(`told-${q.kind}`); await shot(`lesson-told-${q.kind}`); }
		await page.waitForTimeout(380);
		await tap('Next');
	}
	await page.close();
}
await browser.close();
console.log(problems.length ? `PROBLEMS:\n${[...new Set(problems)].join('\n')}` : 'no problems');
