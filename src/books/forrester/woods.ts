/**
 * woods.ts - Sylva's whole trees and its woods: each tree of the guide drawn as it stands (its shape, the
 * cone of an alder, the dome of a beech, the oak's spread, the birch's light crown, the pine's high flat top,
 * the many stems of a hazel), small drawings for the lists, and the kinds of British woodland, each with
 * what it is, its trees and the fungi to look for there.
 */
import type { Easel } from '../../core/sheet.ts';
import { Plate } from '../../core/tiles.ts';
import { I, shape, limb, noise } from './art.ts';
import { fungus } from './forms.ts';

type Inks = [light: number, mid: number, dark: number];
type Kind = 'cone' | 'spire' | 'dome' | 'spread' | 'airy' | 'shrub' | 'pine';
const GREEN: Inks = [I.leafLight, I.leaf, I.leafDark];
const DARK: Inks = [I.leaf, I.leafDark, I.leafDark];
const LARCH: Inks = [I.leafLight, I.leafLight, I.leaf];
const WILLOW: Inks = [I.buff, I.leafLight, I.leaf];
const PALE_BARK: Inks = [I.white, I.cream, I.buff];
const BARK: Inks = [I.tan, I.brown, I.shadow];

const HABIT: Record<string, { kind: Kind; crown: Inks; bark?: Inks; wide?: number }> = {
	alder: { kind: 'cone', crown: DARK, wide: 0.75 },
	ash: { kind: 'dome', crown: GREEN, wide: 0.85 },
	'common-beech': { kind: 'dome', crown: GREEN, wide: 1 },
	elder: { kind: 'shrub', crown: GREEN, wide: 0.85 },
	'english-oak': { kind: 'spread', crown: GREEN, wide: 1 },
	'european-larch': { kind: 'cone', crown: LARCH, wide: 0.6 },
	'goat-willow': { kind: 'shrub', crown: WILLOW, wide: 0.95 },
	hazel: { kind: 'shrub', crown: GREEN, wide: 1 },
	hornbeam: { kind: 'dome', crown: DARK, wide: 0.85 },
	'norway-spruce': { kind: 'spire', crown: DARK, wide: 0.5 },
	'scots-pine': { kind: 'pine', crown: DARK, bark: [I.glint, I.orange, I.brown], wide: 0.8 },
	'silver-birch': { kind: 'airy', crown: GREEN, bark: PALE_BARK, wide: 0.55 },
	'small-leaved-lime': { kind: 'dome', crown: GREEN, wide: 0.75 },
	'sweet-chestnut': { kind: 'dome', crown: [I.leafLight, I.leaf, I.leafDark], wide: 1 },
	sycamore: { kind: 'dome', crown: GREEN, wide: 0.95 }
};

/** One tree as it stands, its foot on the ground line at the bottom of the box. */
export function treeForm(p: Easel, left: number, top: number, w: number, h: number, id: string) {
	const t = HABIT[id] ?? { kind: 'dome', crown: GREEN };
	const bark = t.bark ?? BARK, crown = t.crown, seed = id.length * 7 + id.charCodeAt(0);
	const foot = top + h - 2, x = left + w / 2;
	const H = h - 3, W = Math.min(w * 0.96, H * 0.95 * (t.wide ?? 0.9));
	const lump = (i: number, j: number, s: number) => noise(Math.floor(i / s) + seed, Math.floor(j / s)) * 0.16 + noise(Math.floor(i / (s * 2.3)), Math.floor(j / (s * 2.3)) + seed) * 0.12;
	const s = Math.max(2, Math.round(H / 48));
	// the ground it stands on
	for (let i = -W * 0.55; i <= W * 0.55; i++) p.set(x + i, foot + 1, I.leafDark);
	const paint = (inside: (i: number, j: number) => boolean, cx: number, cy: number, rx: number, ry: number) =>
		shape(p, cx - rx - 3, cy - ry - 3, cx + rx + 3, cy + ry + 3, inside, (i, j) => {
			// lit from the upper left, broken into small clumps of leaf
			const clump = noise(Math.floor(i / 3) + seed, Math.floor(j / 3)) + noise(Math.floor(i / 7), Math.floor(j / 6) + seed) * 0.8;
			const lit = -((i - cx) / rx) * 0.6 - ((j - cy) / ry) * 0.8 + (clump - 0.9) * 0.9;
			return lit > 0.55 ? crown[0] : lit > -0.35 ? crown[1] : crown[2];
		});
	const blob = (cx: number, cy: number, rx: number, ry: number) => (i: number, j: number) => {
		const d = ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2;
		return d <= 1 - lump(i, j, s) * 1.4;
	};
	if (t.kind === 'cone' || t.kind === 'spire') {
		const apex = foot - H, base = foot - H * (t.kind === 'spire' ? 0.08 : 0.16), half = W / 2;
		limb(p, x, foot, x, foot - H * 0.3, Math.max(2, W * 0.07), 1.5, bark[1], bark[0], bark[2]);
		const inside = (i: number, j: number) => {
			if (j < apex || j > base) return false;
			const f = (j - apex) / (base - apex), tier = t.kind === 'spire' ? 0.82 + 0.18 * ((f * 9) % 1) : 1;
			return Math.abs(i - x) <= half * f * tier * (0.92 + lump(i, j, s) * 0.5);
		};
		paint(inside, x, (apex + base) / 2, half, (base - apex) / 2);
		return;
	}
	if (t.kind === 'pine') {
		// a tall bare stem, then a few flat-topped clumps held out on limbs
		const crownTop = foot - H, crownFoot = foot - H * 0.55;
		limb(p, x, foot, x + W * 0.04, crownTop + H * 0.1, Math.max(2, W * 0.08), Math.max(1, W * 0.04), bark[1], bark[0], bark[2]);
		const clumps: [number, number, number, number][] = [[x + W * 0.02, crownTop + H * 0.1, W * 0.32, H * 0.1], [x - W * 0.26, crownTop + H * 0.24, W * 0.24, H * 0.08], [x + W * 0.28, crownTop + H * 0.3, W * 0.22, H * 0.08], [x - W * 0.08, crownFoot - H * 0.06, W * 0.18, H * 0.06]];
		for (const [cx, cy] of clumps) limb(p, x + W * 0.03, cy + H * 0.05, cx, cy + H * 0.03, Math.max(1, W * 0.03), 1, bark[1], bark[0], bark[2]);
		for (const [cx, cy, rx, ry] of clumps) paint(blob(cx, cy, rx, ry), cx, cy, rx, ry);
		return;
	}
	if (t.kind === 'shrub') {
		// many stems from the ground, a broad low crown over them
		const cy = foot - H * 0.55, rx = W / 2, ry = H * 0.42;
		for (const lean of [-0.3, -0.12, 0.05, 0.2, 0.34]) limb(p, x + lean * W * 0.15, foot, x + lean * W * 0.75, cy, Math.max(1.5, W * 0.035), 1, bark[1], bark[0], bark[2]);
		paint(blob(x, cy, rx, ry), x, cy, rx, ry);
		return;
	}
	if (t.kind === 'airy') {
		// the birch: a white stem to the top, a narrow crown with light through it
		const cy = foot - H * 0.6, rx = W / 2, ry = H * 0.4;
		const inside = (i: number, j: number) => blob(x, cy, rx, ry)(i, j) && noise(Math.floor(i / (s + 1)), Math.floor(j / (s + 1)) + seed) > 0.28;
		paint(inside, x, cy, rx, ry);
		limb(p, x, foot, x + 1, foot - H * 0.92, Math.max(2, W * 0.1), 1, bark[1], bark[0], bark[2]);
		for (let j = foot - H * 0.85; j < foot - 3; j += Math.max(3, H / 14)) p.set(x - 1 + (noise(j, 3) > 0.5 ? 1 : 0), j, I.shadow);
		return;
	}
	// dome and spread: a short bole, limbs, and a crown in clumps
	const spread = t.kind === 'spread';
	const cy = foot - H * (spread ? 0.62 : 0.6), rx = W / 2, ry = H * (spread ? 0.36 : 0.4);
	const bole = Math.max(2, W * 0.1);
	limb(p, x, foot, x, cy + ry * 0.4, bole, bole * 0.7, bark[1], bark[0], bark[2]);
	for (const side of [-1, 1]) limb(p, x, cy + ry * 0.45, x + side * rx * 0.5, cy + ry * 0.1, bole * 0.55, 1, bark[1], bark[0], bark[2]);
	if (spread) {
		const parts: [number, number, number, number][] = [[x - rx * 0.5, cy + ry * 0.1, rx * 0.55, ry * 0.7], [x + rx * 0.45, cy + ry * 0.05, rx * 0.58, ry * 0.75], [x, cy - ry * 0.3, rx * 0.62, ry * 0.75]];
		for (const [px, py, prx, pry] of parts) paint(blob(px, py, prx, pry), px, py, prx, pry);
	} else paint(blob(x, cy, rx, ry), x, cy, rx, ry);
}

/**
 * A drawing made big and set down small: everything a drawing marks at (x, y) lands at the matching place in
 * a box `k` times smaller, so the list's little pictures are the large drawings in miniature.
 */
function small(p: Easel, left: number, top: number, k: number): Easel {
	return { set: (x: number, y: number, ink: number) => p.set(left + Math.floor((x - left) / k), top + Math.floor((y - top) / k), ink) };
}
/** The small picture for a list: a fungus's form or a tree's shape, in a box w by h pixels. */
export function thumb(p: Easel, left: number, top: number, w: number, h: number, what: { fungus?: string; tree?: string }) {
	const k = 3, q = small(p, left, top, k);
	if (what.fungus) fungus(q, left, top, w * k, h * k, what.fungus);
	else if (what.tree) treeForm(q, left, top, w * k, h * k, what.tree);
}

/** A grove: a wood's trees side by side, larger at the front, on one ground. */
export function grove(p: Easel, left: number, top: number, w: number, h: number, ids: string[]) {
	const n = Math.max(1, ids.length), each = w / n;
	ids.forEach((id, i) => {
		const tall = h * (0.78 + 0.22 * noise(i, id.length));
		treeForm(p, left + i * each - each * 0.1, top + h - tall, each * 1.2, tall, id);
	});
	for (let i = 0; i < w; i++) for (let j = 0; j < 3; j++) p.set(left + i, top + h - 1 + j, j ? I.leafDark : I.leaf);
}

export interface Wood { id: string; name: string; what: string; know: string; trees: string[]; others?: string; fungi: string[] }

/** The kinds of woodland in Britain, as the Woodland Trust and the forestry bodies describe them. */
export const WOODS: Wood[] = [
	{ id: 'ancient', name: 'Ancient woodland', trees: ['english-oak', 'hazel', 'small-leaved-lime', 'common-beech'], fungi: ['chicken-of-the-woods', 'beefsteak', 'hen-of-the-woods', 'lions-mane'],
		what: 'Land wooded without a break since at least 1600 in England and Wales (1750 in Scotland). Not necessarily old trees: old ground, its soil, plants and fungi undisturbed for centuries.',
		know: 'Bluebell, wood anemone, ramsons, dog\'s mercury and wood sorrel on the floor; old boundary banks and ditches; small-leaved lime and wild service tree.' },
	{ id: 'oak-lowland', name: 'Lowland oak wood', trees: ['english-oak', 'hazel', 'ash', 'hornbeam'], others: 'field maple, hawthorn, holly', fungi: ['cep', 'chanterelle', 'death-cap', 'panther-cap', 'chicken-of-the-woods', 'beefsteak'],
		what: 'The commonest wood of the English lowlands: oak standards over hazel, often once coppiced, on clays and loams.',
		know: 'Broad oaks with a shrub layer beneath; bramble, bluebell and honeysuckle; rides and glades where it was worked.' },
	{ id: 'oak-upland', name: 'Atlantic oak wood', trees: ['english-oak', 'silver-birch', 'hazel'], others: 'sessile oak, rowan, holly', fungi: ['chanterelle', 'hedgehog', 'cep'],
		what: 'Temperate rainforest: sessile oak and birch on the steep, wet, acid western slopes of Wales, Cumbria, Devon and the Highlands.',
		know: 'Mosses, liverworts, lichens and ferns on every trunk and boulder; short gnarled oaks; little grows tall.' },
	{ id: 'beech', name: 'Beech wood', trees: ['common-beech', 'english-oak', 'silver-birch'], others: 'yew, whitebeam on chalk', fungi: ['cep', 'death-cap', 'hedgehog', 'oyster', 'deadly-webcap'],
		what: 'Beech on chalk or limestone (the Chilterns, the Downs, the Cotswolds) or on well-drained acid sands.',
		know: 'Deep shade, a floor of leaf litter and little else; smooth grey trunks; on chalk, orchids in the gaps.' },
	{ id: 'ash', name: 'Ash wood', trees: ['ash', 'hazel', 'sycamore'], others: 'field maple, wych elm', fungi: ['jelly-ear', 'oyster', 'common-inkcap'],
		what: 'Ash on lime-rich soils, in the limestone dales and on chalk scarps; light and airy, with a rich floor.',
		know: 'Late leaves and an open canopy; dog\'s mercury, ramsons, cowslip and early-purple orchid. Ash dieback is thinning it.' },
	{ id: 'birch', name: 'Birch wood', trees: ['silver-birch', 'scots-pine', 'goat-willow'], others: 'downy birch, rowan', fungi: ['fly-agaric', 'brown-rollrim', 'chanterelle', 'false-chanterelle'],
		what: 'A pioneer wood: birch that springs up on heaths, moors and cleared ground, light and short-lived, often turning to oak in time.',
		know: 'White stems and light through the crowns; heather, bilberry and bracken beneath; fly agaric in autumn.' },
	{ id: 'wet', name: 'Wet woodland', trees: ['alder', 'goat-willow', 'silver-birch'], others: 'grey willow, downy birch', fungi: ['jelly-ear', 'oyster', 'funeral-bell'],
		what: 'Alder, willow and birch on waterlogged ground: river banks, springs, fens and the edges of lakes (carr).',
		know: 'Tussocks of sedge, standing water, yellow flag and marsh marigold; trees leaning and fallen, much deadwood.' },
	{ id: 'pinewood', name: 'Caledonian pinewood', trees: ['scots-pine', 'silver-birch'], others: 'juniper, rowan, aspen', fungi: ['chanterelle', 'cep', 'hedgehog', 'false-chanterelle', 'fly-agaric'],
		what: 'The native pinewood of the Scottish Highlands: Scots pine of many ages, birch and juniper, the last of the great wood that once covered them.',
		know: 'Old pines with plated orange bark and flat tops; heather and blaeberry; capercaillie, crossbill and red squirrel.' },
	{ id: 'plantation', name: 'Conifer plantation', trees: ['norway-spruce', 'european-larch', 'scots-pine'], others: 'Sitka spruce, Douglas fir, lodgepole pine', fungi: ['false-chanterelle', 'fly-agaric', 'angels-wings'],
		what: 'Conifers planted in rows for timber, mostly since the 1920s; felled and replanted in blocks.',
		know: 'Straight lines, one age of tree, a dark floor of needles; firebreaks and forest roads. Some is now being returned to native wood.' },
	{ id: 'pasture', name: 'Wood pasture and parkland', trees: ['english-oak', 'common-beech', 'sweet-chestnut'], others: 'hawthorn, pollarded beech', fungi: ['beefsteak', 'chicken-of-the-woods', 'hen-of-the-woods', 'field-mushroom', 'parasol', 'giant-puffball'],
		what: 'Big trees standing apart in grazed grass: old deer parks, commons and forests in the old sense. The home of veteran trees.',
		know: 'Wide-crowned and pollarded trees, hollow trunks, a browse line where deer and stock reach; fungi of heartwood rot.' },
	{ id: 'coppice', name: 'Coppice', trees: ['hazel', 'sweet-chestnut', 'hornbeam', 'english-oak'], others: 'ash, alder, willow', fungi: ['jelly-ear', 'chanterelle', 'oyster'],
		what: 'Trees cut to the ground every seven to twenty-five years and left to grow again from the stool as many stems; often with oak standards left to grow on.',
		know: 'Clumps of straight stems from one base, cut in compartments of different ages; flowers flushing in the newly cut ones.' },
	{ id: 'edge', name: 'Hedgerow and woodland edge', trees: ['elder', 'hazel', 'goat-willow'], others: 'hawthorn, blackthorn, field maple, dog rose', fungi: ['jelly-ear', 'shaggy-inkcap', 'parasol', 'giant-puffball', 'field-mushroom'],
		what: 'The scrub and shrubs where wood meets field, and the hedges that carry the wood across the farm.',
		know: 'Thorny shrubs, nettles and brambles, elder by the badger setts; field fungi in the grass alongside.' }
];
