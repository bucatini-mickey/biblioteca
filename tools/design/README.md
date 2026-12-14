# Design tools

- `atelier.html`: the Pixel Atelier, published as an artifact (https://claude.ai/artifact/96UpwyY9SxQC3Vv2JTnDda). Drawings live in its database (`drawings/<id>`: name, project, target path, w, h, pal, frames of rows, `.` transparent, `0-9a-zA-Z` palette indices), so a session can read them and write `art/*.png`. Briefs for new drawings go in `briefs/<id>` (name, project, w, h, target, brief).
- `flow-canvas.mjs` + `flow-books.mjs`: build the "Biblioteca flows" design canvas (https://claude.ai/artifact/FLVthWckdgLG8bp9yTmpsY), a phone artboard per screen of each book, from the spec in `flow-books.mjs`. `node tools/design/flow-canvas.mjs` writes `out/flow-canvas/project/`. The canvas may since have been edited by hand: read it before regenerating over it.
