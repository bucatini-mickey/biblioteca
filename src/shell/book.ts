/** What the Library gives a book, and what a book is. A book draws its page (in cells, or as a sheet of real type) and keeps data; nothing else. */
import type { Grid } from '../core/pterm.ts';
import type { Store } from '../store/store.ts';
import type { Dialect } from '../core/widgets.ts';
import type { Sheet } from './leaf.ts';

export interface Host {
	store: Store;
	today(): Date;
	/** Open another page: 'shelf', or a book's id. */
	go(page: string): void;
	redraw(): void;
	/** Put a page of real type back to its top. */
	top?(): void;
	/** Take typing (call from a tap). While it is open `typing()` is what has been typed. */
	/** `exact`: what is typed is to be left alone (no correcting of a language the keyboard does not know). */
	ask(initial: string, done: (v: string | null) => void, exact?: boolean): void;
	typing(): string | null;
	finish(ok: boolean): void;
	/** Change what is being typed, from a button for a letter the keyboard lacks. */
	retype?(text: string): void;
	/** Take keys pressed on a laptop while nothing is being typed (for this drawing); say whether the key was used. */
	keys?(fn: (key: string) => boolean): void;
	/** Make cells a key that is held rather than tapped. */
	hold?(r: { x: number; y: number; w: number; h: number }, fn: (down: boolean) => void): void;
	/** Open a web page outside the Library (a new tab). */
	open?(url: string): void;
}

export interface Book {
	id: string;
	title: string;
	/** The dialect on screen now (a book may have more than one). */
	dialect(): Dialect;
	/** The book drawn in cells... */
	draw?(g: Grid, host: Host): void;
	/** ...or set in real type. `wide` is a laptop's window. */
	sheet?(host: Host, wide: boolean): Sheet;
	/** The fewest cells it can do with on a wide screen now (columns, rows): fewer cells, larger letters. */
	cells?(): [number, number] | null;
}
