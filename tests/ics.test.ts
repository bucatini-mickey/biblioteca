import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appointments } from '../src/books/hours/ics.ts';

const ICS = [
	'BEGIN:VCALENDAR',
	'BEGIN:VEVENT', 'UID:a', 'DTSTART;TZID=Europe/London:20261208T093000', 'DTEND;TZID=Europe/London:20261208T103000',
	'SUMMARY:Supervisor meet', 'ing', 'DESCRIPTION:private notes that are not kept', 'END:VEVENT',
	'BEGIN:VEVENT', 'UID:b', 'DTSTART;VALUE=DATE:20261209', 'DTEND;VALUE=DATE:20261210', 'SUMMARY:Bins', 'END:VEVENT',
	'BEGIN:VEVENT', 'UID:c', 'DTSTART:20261201T180000', 'DTEND:20261201T190000', 'RRULE:FREQ=WEEKLY;BYDAY=TU,TH;COUNT=6',
	'EXDATE:20261210T180000', 'SUMMARY:Climbing\\, with Jack', 'END:VEVENT',
	'BEGIN:VEVENT', 'UID:d', 'DTSTART:20261208T120000', 'DTEND:20261208T130000', 'STATUS:CANCELLED', 'SUMMARY:Gone', 'END:VEVENT',
	'END:VCALENDAR'
].join('\r\n').replace('SUMMARY:Supervisor meet\r\ning', 'SUMMARY:Supervisor meet\r\n ing');

test('appointments: times and titles only, repeats opened out, skips and cancellations kept out', () => {
	const got = appointments(ICS, new Date(2026, 11, 8), new Date(2026, 11, 15));
	const brief = got.map((a) => `${a.start} ${a.title}${a.allDay ? ' (all day)' : ''}`);
	assert.deepEqual(brief, [
		'2026-12-08T09:30 Supervisor meeting',
		'2026-12-08T18:00 Climbing, with Jack',
		'2026-12-09T00:00 Bins (all day)',
		'2026-12-15T18:00 Climbing, with Jack'
	].filter((l) => l < '2026-12-15'));
	assert.ok(!JSON.stringify(got).includes('private'));
});
