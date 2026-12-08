/**
 * ics.ts - the day's appointments from a calendar's private iCal address (Google Calendar: Settings, the
 * calendar, "Secret address in iCal format"). Only what the Book of Hours shows is kept: when, and a title.
 * No descriptions, places, guests or messages. Repeating events are opened out over the window asked for
 * (daily, weekly on given days, monthly, yearly; with an end, a count or skipped dates).
 */

export interface Appt { start: string; end: string; title: string; allDay: boolean }

interface Raw { [k: string]: { value: string; params: string } }

/** Lines folded by the format (a space or tab at the start continues the line before). */
function unfold(text: string): string[] {
	return text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
}

/** A DATE or DATE-TIME as a local Date; times ending in Z are UTC; a TZID is taken as the device's own. */
function stamp(v: string): { d: Date; allDay: boolean } | null {
	const m = v.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/);
	if (!m) return null;
	const [, y, mo, da, h, mi, se, z] = m;
	if (h === undefined) return { d: new Date(+y, +mo - 1, +da), allDay: true };
	const d = z ? new Date(Date.UTC(+y, +mo - 1, +da, +h, +mi, +(se ?? 0))) : new Date(+y, +mo - 1, +da, +h, +mi, +(se ?? 0));
	return { d, allDay: false };
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function clean(t: string): string {
	return t.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Busy';
}

/** Every appointment that touches [from, to), soonest first. */
export function appointments(text: string, from: Date, to: Date): Appt[] {
	const out: Appt[] = [];
	const events: Raw[] = [];
	const moved = new Map<string, Set<number>>();
	let cur: Raw | null = null;
	for (const line of unfold(text)) {
		if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
		if (line === 'END:VEVENT') { if (cur) events.push(cur); cur = null; continue; }
		if (!cur) continue;
		const at = line.indexOf(':');
		if (at < 0) continue;
		const head = line.slice(0, at), [name, ...params] = head.split(';');
		const value = line.slice(at + 1);
		if (name === 'EXDATE' && cur.EXDATE) cur.EXDATE.value += ',' + value;
		else cur[name] = { value, params: params.join(';') };
	}
	// a changed occurrence of a repeating event comes as its own event with RECURRENCE-ID: the original is skipped
	for (const e of events) {
		if (!e['RECURRENCE-ID'] || !e.UID) continue;
		const when = stamp(e['RECURRENCE-ID'].value);
		if (when) (moved.get(e.UID.value) ?? moved.set(e.UID.value, new Set()).get(e.UID.value)!).add(when.d.getTime());
	}
	for (const e of events) {
		if (e.STATUS?.value === 'CANCELLED' || !e.DTSTART) continue;
		const s = stamp(e.DTSTART.value);
		if (!s) continue;
		const end = e.DTEND ? stamp(e.DTEND.value) : null;
		const length = end ? end.d.getTime() - s.d.getTime() : s.allDay ? 86400000 : 3600000;
		const title = clean(e.SUMMARY?.value ?? '');
		const skip = new Set<number>([...(e.EXDATE?.value.split(',').map((v) => stamp(v)?.d.getTime() ?? 0) ?? []), ...(e.UID && !e['RECURRENCE-ID'] ? moved.get(e.UID.value) ?? [] : [])]);
		const put = (d: Date) => {
			if (skip.has(d.getTime())) return;
			const e2 = new Date(d.getTime() + length);
			if (e2 <= from || d >= to) return;
			out.push({ start: iso(d), end: iso(e2), title, allDay: s.allDay });
		};
		const rule = e.RRULE?.value;
		if (!rule) { put(s.d); continue; }
		const r = Object.fromEntries(rule.split(';').map((kv) => kv.split('=')));
		const every = Math.max(1, Number(r.INTERVAL ?? 1));
		const until = r.UNTIL ? stamp(r.UNTIL)?.d.getTime() ?? Infinity : Infinity;
		let left = r.COUNT ? Number(r.COUNT) : Infinity;
		const byday: number[] = r.BYDAY ? r.BYDAY.split(',').map((x: string) => DAYS.indexOf(x.slice(-2))).filter((x: number) => x >= 0) : [];
		const step = (d: Date, n: number) => {
			const x = new Date(d);
			if (r.FREQ === 'DAILY') x.setDate(x.getDate() + n);
			else if (r.FREQ === 'WEEKLY') x.setDate(x.getDate() + 7 * n);
			else if (r.FREQ === 'MONTHLY') x.setMonth(x.getMonth() + n);
			else if (r.FREQ === 'YEARLY') x.setFullYear(x.getFullYear() + n);
			else return null;
			return x;
		};
		// walk the occurrences in order from the first, stopping at the window's end, the count or the end date
		for (let n = 0, d: Date | null = s.d; d && n < 2000 && left > 0; n++) {
			const batch: Date[] = [];
			if (r.FREQ === 'WEEKLY' && byday.length) {
				const week = new Date(d);
				week.setDate(week.getDate() - week.getDay());
				for (const wd of byday.sort()) {
					const x = new Date(week);
					x.setDate(x.getDate() + wd);
					x.setHours(s.d.getHours(), s.d.getMinutes(), s.d.getSeconds());
					if (x >= s.d) batch.push(x);
				}
			} else batch.push(d);
			for (const x of batch) {
				if (x.getTime() > until || left <= 0) { left = 0; break; }
				left--;
				put(x);
			}
			if (d >= to) break;
			d = step(s.d, (n + 1) * every);
		}
	}
	return out.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}
