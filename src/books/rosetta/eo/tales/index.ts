/** The graded stories and dialogues of the Esperanto course, in the order of its units (two to each). */
import { FIRST } from './first.ts';
import { SECOND } from './second.ts';
import { THIRD } from './third.ts';
import type { Tale } from './types.ts';

export type { Ask, Tale, TaleLine } from './types.ts';
export const TALES: Tale[] = [...FIRST, ...SECOND, ...THIRD];
