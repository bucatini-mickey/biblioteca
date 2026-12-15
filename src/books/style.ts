// Made by tools/design/make-banners.mjs from the final looks (tools/design/looks.json); do not edit by hand.
/** A book's look: its page, ink and accent (the book's dialect must use these), and its binding for the shelf. */
export interface Style { name: string; look: string; bg: string; ink: string; dim: string; accent: string; cloth: string; clothInk: string; gilt: string; binding: 'cloth' | 'leather' }

export const STYLE: Record<string, Style> = {
	dispatch: { name: "The Dispatch", look: "Sumi, new stones", bg: '#f6f3ec', ink: '#1f1d1a', dim: '#5a554b', accent: '#b8371f', cloth: '#1f1d1a', clothInk: '#f4efe3', gilt: '#e9dcc0', binding: 'cloth' },
	forrester: { name: "Sylva", look: "Herbarium, new plate", bg: '#ece6d2', ink: '#2a241a', dim: '#5d5443', accent: '#5b4a2a', cloth: '#3a4a2c', clothInk: '#efe6c8', gilt: '#d8bd72', binding: 'cloth' },
	hours: { name: "Horarium", look: "Breviary, oxblood morocco", bg: '#fbf8f1', ink: '#161412', dim: '#5a544c', accent: '#b4261c', cloth: '#5a1a1a', clothInk: '#f3e3cc', gilt: '#e2bf6e', binding: 'leather' },
	larder: { name: "Cellarium", look: "Cellar + sage", bg: '#faf5ea', ink: '#2b2118', dim: '#5f5040', accent: '#3d6b4f', cloth: '#6b3a1f', clothInk: '#f3e6cf', gilt: '#e9c99a', binding: 'cloth' },
	notes: { name: "Taccuino", look: "Taccuino", bg: '#f7f2e6', ink: '#2a2620', dim: '#5a5246', accent: '#a8322a', cloth: '#3b3a5a', clothInk: '#ece2c8', gilt: '#e9dcc0', binding: 'cloth' },
	reel: { name: "Reel Ledger", look: "Silence, Worm’s Head, red sun", bg: '#ecebe7', ink: '#141414', dim: '#5e5e5a', accent: '#3d4f5c', cloth: '#1b1d1f', clothInk: '#ecebe7', gilt: '#ecebe7', binding: 'cloth' },
	rosetta: { name: "Rosetta", look: "Phrasebook", bg: '#fbf7f0', ink: '#1e1b18', dim: '#5e5750', accent: '#b8322a', cloth: '#b8322a', clothInk: '#fff7e8', gilt: '#fff7e8', binding: 'cloth' },
};
