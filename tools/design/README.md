# Design tools

- `atelier.html`: the Pixel Atelier, published as an artifact (https://claude.ai/artifact/96UpwyY9SxQC3Vv2JTnDda). Drawings live in its database (`drawings/<id>`: name, project, target path, w, h, pal, frames of rows, `.` transparent, `0-9a-zA-Z` palette indices), so a session can read them and write `art/*.png`. Briefs for new drawings go in `briefs/<id>` (name, project, w, h, target, brief).
- `flow-canvas.mjs` + `flow-books.mjs`: build the "Biblioteca flows" design canvas (https://claude.ai/artifact/FLVthWckdgLG8bp9yTmpsY), a phone artboard per screen of each book, from the spec in `flow-books.mjs`. `node tools/design/flow-canvas.mjs <live canvas.json>` merges with the live index and writes `out/flow-canvas/project/`. The canvas may since have been edited by hand: read it before regenerating over it.
- `flow-looks.mjs`: three example looks per book (palette, fonts, a procedural 96×24 pixel banner and a cover device cut from it), placed as a second row on each book page of the canvas: cover + one key screen per look.
- `flow-looks2.mjs`: round two of the looks after the first notes (a third row on each page): better banners for the kept looks, new directions for Horarium and Rosetta, A+B mixes for Cellarium, and two new names for the Commonplace.
- `flow-looks3.mjs`: round three (a fourth row): leather bindings for the Horarium Breviary, cover names for the Commonplace, a less-Hollywood Reel; and the "Chosen so far" note on every book page.
  Rounds four and five (Mumbles shore, Worm's Head with the red sun) are in the same file, as are `FINAL`, `finalLooks()` (the **Final looks** page, now the canvas launch page) and `finalSpec()`, which writes `looks.json`.
- `make-banners.mjs`: writes `src/books/banners.ts`, the final looks' banners for the app.
- `LOOKS.md` + `looks.json`: the chosen look for each book (fonts, colour tokens, cover lines, what to draw in the Atelier). The Commonplace is shown as **Taccuino**.
