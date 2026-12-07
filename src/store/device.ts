/** device.ts - the browser's own database, falling back to memory where a page may not keep anything. */
import { memoryLocal, type Local } from './store.ts';

export async function deviceLocal(dbName = 'biblioteca'): Promise<{ local: Local; kept: boolean }> {
	try {
		const db = await new Promise<IDBDatabase>((ok, no) => {
			const open = indexedDB.open(dbName, 1);
			open.onupgradeneeded = () => open.result.createObjectStore('kv');
			open.onsuccess = () => ok(open.result);
			open.onerror = () => no(open.error);
		});
		const ask = <T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest) => new Promise<T>((ok, no) => {
			const t = db.transaction('kv', mode);
			const req = run(t.objectStore('kv'));
			t.oncomplete = () => ok(req.result as T);
			t.onerror = t.onabort = () => no(t.error);
		});
		return {
			kept: true,
			local: {
				get: async (k) => (await ask<string | undefined>('readonly', (s) => s.get(k))) ?? null,
				set: async (k, v) => void (await ask('readwrite', (s) => (v ? s.put(v, k) : s.delete(k))))
			}
		};
	} catch {
		return { kept: false, local: memoryLocal() };
	}
}
