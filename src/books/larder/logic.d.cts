/** Types for logic.cjs, which is the old cookbook's logic carried over unchanged. */
export interface Stock { name: string; qty: number; unit: string; exact?: boolean; expires?: string; since?: string; public?: boolean }
export interface Recipe {
	id: string; title: string; native?: string; ch: string; serves?: string; time?: string; cost?: string;
	uses: Record<string, number>; ingredients: string[]; method: string[]; why?: string; swaps?: string; note?: string; draft?: boolean;
}
declare const logic: {
	KNOWN: Record<string, { name: string; unit: string }>;
	parseQuick(text: string): { key: string; name: string; qty: number; unit: string | null } | null;
	displayName(key: string, typed?: string): string;
	canonKey(name: string): string;
	fmtQty(q: number): string;
	daysLeft(it: Stock, today?: Date): number | null;
	adjustQty(q: number, delta: number): number;
	dayStr(d: Date): string;
	useItUp(pantry: Record<string, Stock>, recipes: Recipe[], today?: Date): { recipes: { id: string; score: number }[] };
	mergeRecipes(seed: Recipe[], edits: Record<string, unknown>): Recipe[];
	cookedChanges(pantry: Record<string, Stock>, recipe: Recipe): { key: string; name: string; unit: string; from: number; to: number }[];
};
export default logic;
