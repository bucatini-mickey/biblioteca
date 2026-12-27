# Final looks

Chosen in the Claude Design canvas (page **Final looks**: https://claude.ai/artifact/FLVthWckdgLG8bp9yTmpsY). `looks.json` holds the same data for code. Regenerate with `node tools/design/flow-canvas.mjs <canvas.json>`.

Book-like styling is only for the cover and contents; inside pages use `bg`, `surface`, `ink`, `accent` and the `ui` font.

| Book | Look | Fonts (Google) | Cover cloth / gilt | Accent |
|---|---|---|---|---|
| The Dispatch | Sumi, new stones | 'Shippori Mincho' + 'Inter' | `#1f1d1a` / `#e9dcc0` | `#b8371f` |
| Sylva | Herbarium, new plate | 'IM Fell DW Pica' + 'Crimson Pro' | `#3a4a2c` / `#d8bd72` | `#5b4a2a` |
| Horarium | Breviary, oxblood morocco (leather) | 'EB Garamond' | `#5a1a1a` / `#e2bf6e` | `#b4261c` |
| Cellarium | Cellar + sage | 'Fraunces' + 'Inter' | `#6b3a1f` / `#e9c99a` | `#3d6b4f` + `#a4532a` |
| Taccuino | Taccuino | 'IM Fell English' + 'Inter' | `#3b3a5a` / `#e9dcc0` | `#a8322a` |
| Film Atlas | Silence, Worm’s Head, red sun | 'Instrument Serif' + 'Inter' | `#1b1d1f` / `#ecebe7` | `#3d4f5c` + `#9a2a22` |
| Rosetta | Phrasebook | 'Source Serif 4' + 'Inter' | `#b8322a` / `#fff7e8` | `#b8322a` + `#f2c14e` |

## Notes per book

### The Dispatch

Same look as A. Shading, moss and raked rings in the banner; the cover device is the big stone.

To draw in the Atelier: a 96x24 banner (`stones` is the placeholder), with the 24x24 cover device cut from x=10. Stones in raked gravel, moss; cover device is the big stone.

### Sylva

Same look as A, with a proper forest-floor banner. This is the level of drawing to aim for in the Atelier.

To draw in the Atelier: a 96x24 banner (`fungi` is the placeholder), with the 24x24 cover device cut from x=10. Forest floor with fungi; also one plate per species page (the level of drawing to aim for).

### Horarium

Deep red goatskin with gold: echoes the red rubrics inside.

To draw in the Atelier: a 96x24 banner (`breviary` is the placeholder), with the 24x24 cover device cut from x=2. Breviary: open book, red rubrics; gold tooling on the leather cover.

### Cellarium

A’s warm paper and Fraunces, B’s sage green for actions, copper kept for accents.

To draw in the Atelier: a 96x24 banner (`shelf` is the placeholder), with the 24x24 cover device cut from x=12. Larder shelf of jars and crocks; jars, spices and dishes from many cuisines as recipe icons.

### Taccuino

Italian for a small notebook. Homely, and pairs with Biblioteca.

Cover: *A pocket notebook*, Lists, plans and notes, a page to each.

To draw in the Atelier: a 96x24 banner (`agenda` is the placeholder), with the 24x24 cover device cut from x=6. Open agenda with ribbon; small icons for each list type.

### Film Atlas

The same, with the one colour Silence allows: a low red sun and its glow. Still black and white everywhere else.

To draw in the Atelier: a 96x24 banner (`wormRed` is the placeholder), with the 24x24 cover device cut from x=49. Worm’s Head at sunset: black and white, a low red sun and its glint, reeds in front. Small posters for the sample films.

### Rosetta

A pocket phrasebook: red cloth, white pages, speech bubbles in several scripts. Source Serif. Friendly and practical.

To draw in the Atelier: a 96x24 banner (`bubbles` is the placeholder), with the 24x24 cover device cut from x=4. Speech bubbles in several scripts; a flag-free badge per language.

## Renames and content

- The Commonplace is now **Taccuino** on screen. Files, ids and data keys stay `commonplace`.
- Reel sample films lean European and Japanese: Sátántangó, Marketa Lazarová, Seven Samurai, Persona, Alice, Kuroneko, Valerie and Her Week of Wonders, Onibaba.

## In the app

Five books are set in real type, as pages of elements over the grid (`src/core/sheet.ts` makes the page, `src/shell/leaf.ts` holds what they share); the pictures stay pixel art, set among the words. The typefaces are in `src/type`, all under the Open Font License, and are served with the app. The shelf, the Film Atlas and Rosetta still draw in cells.

| Book | Look | Type |
|---|---|---|
| The Dispatch | Sumi: washi paper, one black ink, vermilion counts; a raked garden whose stones are the projects that wait most | Shippori Mincho, Inter |
| Cellarium | Ledger: a kitchen account book, sage and copper; the jar shelf over the pantry | Fraunces, Inter |
| Sylva | Herbarium: ruled plates on rag paper; "In the woods" a dark field card in large plain letters | IM Fell DW Pica, Crimson Pro; Schibsted Grotesk |
| Horarium | Ordo: the present hour across the page in rubric red; Sit by night | Bodoni Moda, Inter |
| Taccuino | Index tabs: one stream of notes, a coloured tab for each chapter | Newsreader, Inter |

- Each book's palette is retuned to its look: light pages everywhere now (Cellarium, Sylva, Reel and Rosetta were dark). The Horarium's Sit leaf keeps its night.
- `node tools/design/make-banners.mjs` writes `src/books/banners.ts` from the final looks; `src/books/banner.ts` draws one at the largest whole size that fits, dithered between the two nearest inks.
- Where the banner goes: the Cellarium's pantry (the jar shelf), Reel (Worm's Head is the home's banner until the credit under it is tapped; then the old turn of film scenes), Rosetta (the speech bubbles in place of the stone on the hall).
- One style definition: `make-banners.mjs` also writes `src/books/style.ts` (page, ink, secondary ink, accent, cloth, gilt and binding for each book). The shelf binds each of these books in its cloth (gold gilt in the case's own gold, cream and silver as they are; the Horarium's morocco with a grain), and `tests/style.test.ts` fails if a book's palette drifts from it. To change a look: edit it in the canvas generator, run `make-banners.mjs`, then match the book's palette until the test passes.
- Grimoire, Broadside and Torpor have no final look yet, so their spines still follow the tansu's painting.

## The Library's case

The shelf is a study case (`study()` in `src/shell/shelf.ts`), dressed one of two ways (`Dress`). Both use the same palette slots, so the spines and pages are drawn the same in either.

**Tansu** (the default, palette `TANSU`): dark keyaki wood.

- **Cornice:** the name in gold leaf, with a vermilion seal.
- **Shelves:** the back panels painted as Van Gogh's Almond Blossom: blue-green strokes, a dark branch, white flowers and red buds, kept high so they show over the books.
- **Lamp:** a paper lantern (andon) in its niche. It is still the lock (out, lit, low).
- **Picture:** Worm's Head at sunset in colour, in black lacquer with a gold edge. It is the Reel banner's drawing, with a blue-to-gold sky, red sun, blue sea and green headland and cliff.
- **Drawers:** tansu drawers with iron corner plates and ring pulls. Paper tags are the buttons.

**Walnut** (`?look=walnut`, palette `STUDY`):

- **Cornice:** the name gilt between brass hairlines.
- **Shelves:** dark grained walnut.
- **Lamp:** the oil lamp.
- **Picture:** a sepia print of Worm's Head with the red sun.
- **Drawers:** card-catalogue drawers with brass-framed cards.

Keys and data, and a book not yet written, are cream pages in whichever case is in use (`ledger()`). Palette slots 10-12 carry the Sylva, Dispatch and Taccuino cloths from `style.ts`, so those spines bind true. The painted tansus stay available with `?look=blossom` (or kirifuri, springtime, cardplayers, rouen), and the old watercolour tansu and oak case with `?look=giverny`.
