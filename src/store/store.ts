/**
 * store.ts - what the books keep. A collection is one JSON file of records by id. Every record is stamped
 * with when it last changed, and a delete leaves a stamp behind, so two copies can always be joined without
 * losing the newer change or bringing a deleted thing back. No screen and no network here.
 */
export interface Rec {
	/** When this record last changed, in milliseconds. */
	at: number;
	/** Deleted: kept so a merge does not bring it back. */
	gone?: boolean;
	value?: unknown;
}
export type Collection = Record<string, Rec>;

/** Somewhere on this device that outlives the page. */
export interface Local {
	get(key: string): Promise<string | null>;
	set(key: string, value: string): Promise<void>;
}

export function memoryLocal(seed: Record<string, string> = {}): Local {
	const m = new Map(Object.entries(seed));
	return { get: async (k) => m.get(k) ?? null, set: async (k, v) => void m.set(k, v) };
}

/** Join two copies record by record: the later change wins; the same instant is settled the same way on every device. */
export function merge(a: Collection, b: Collection): Collection {
	const out: Collection = {};
	for (const id of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
		const x = a[id], y = b[id];
		if (!x || !y) out[id] = x ?? y;
		else if (x.at !== y.at) out[id] = x.at > y.at ? x : y;
		else out[id] = JSON.stringify(x) >= JSON.stringify(y) ? x : y;
	}
	return out;
}

/** The file's text: ids in order and one record to a line, so a change reads as a small diff. */
export function encode(c: Collection): string {
	const rows = Object.keys(c).sort().map((id) => `${JSON.stringify(id)}:${JSON.stringify(c[id])}`);
	return rows.length ? `{\n${rows.join(',\n')}\n}\n` : '{}\n';
}

export function decode(text: string | null): Collection {
	if (!text) return {};
	const v: unknown = JSON.parse(text);
	if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('not a collection');
	for (const r of Object.values(v)) if (!r || typeof (r as Rec).at !== 'number') throw new Error('not a collection');
	return v as Collection;
}

export class Store {
	private local: Local;
	private now: () => number;
	private cols = new Map<string, Collection>();
	/** Collections changed here and not yet sent. */
	dirty = new Set<string>();
	onChange: (name: string) => void = () => {};
	/** Why the last save to this device failed, if it did. */
	trouble = '';

	constructor(local: Local, now: () => number = Date.now) {
		this.local = local;
		this.now = now;
	}

	/** Read these collections from the device. Call before reading from them. */
	async open(names: string[]) {
		for (const name of names) this.cols.set(name, decode(await this.local.get(`col:${name}`)));
		for (const name of JSON.parse((await this.local.get('dirty')) ?? '[]') as string[]) this.dirty.add(name);
	}

	raw(name: string): Collection {
		return this.cols.get(name) ?? {};
	}

	/** The live records of a collection, id to value. */
	all<T>(name: string): Record<string, T> {
		const out: Record<string, T> = {};
		for (const [id, r] of Object.entries(this.raw(name))) if (!r.gone) out[id] = r.value as T;
		return out;
	}

	get<T>(name: string, id: string): T | undefined {
		const r = this.raw(name)[id];
		return r && !r.gone ? (r.value as T) : undefined;
	}

	put(name: string, id: string, value: unknown) {
		this.write(name, id, { at: this.stamp(name, id), value });
	}

	remove(name: string, id: string) {
		if (this.raw(name)[id]) this.write(name, id, { at: this.stamp(name, id), gone: true });
	}

	/** Never earlier than what it replaces, even if this device's clock is behind the one that wrote it. */
	private stamp(name: string, id: string): number {
		return Math.max(this.now(), (this.raw(name)[id]?.at ?? 0) + 1);
	}

	private write(name: string, id: string, rec: Rec) {
		this.cols.set(name, { ...this.raw(name), [id]: rec });
		this.dirty.add(name);
		void this.save(name);
		this.onChange(name);
	}

	/** Take in a copy from elsewhere; keeps anything newer written here meanwhile. */
	async absorb(name: string, theirs: Collection) {
		this.cols.set(name, merge(this.raw(name), theirs));
		await this.save(name);
	}

	async sent(name: string) {
		this.dirty.delete(name);
		await this.save(name);
	}

	private async save(name: string) {
		try {
			await this.local.set(`col:${name}`, encode(this.raw(name)));
			await this.local.set('dirty', JSON.stringify([...this.dirty]));
			this.trouble = '';
		} catch (e) {
			this.trouble = e instanceof Error ? e.message : String(e);
		}
	}
}
