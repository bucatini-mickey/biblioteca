// Rosemary only. Copies the next two weeks of a calendar into the private Library data, for the Book of Hours.
//   node tools/calendar.mjs            write Library-data/calendar.json, show what would be sent
//   node tools/calendar.mjs --push     and commit and push it (only when something changed)
// The calendar's private iCal address is read from data/calendar-url.txt (never in git, never printed).
// Only start times, end times and titles are kept: no descriptions, places, guests or messages.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { appointments } = await import(pathToFileURL(join(root, 'src/books/hours/ics.ts')).href);
const urlFile = join(root, 'data/calendar-url.txt');
const repo = join(root, '../Library-data');
if (!existsSync(urlFile)) { console.log('No data/calendar-url.txt yet: paste the calendar\'s secret iCal address into it.'); process.exit(1); }
const url = readFileSync(urlFile, 'utf8').trim();
if (!/^https:\/\/calendar\.google\.com\/calendar\/ical\/.+\.ics$/.test(url)) { console.log('data/calendar-url.txt does not hold a Google Calendar iCal address.'); process.exit(1); }

const git = (...a) => execFileSync('git', ['-C', repo, ...a], { env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }, stdio: 'pipe' }).toString();
if (process.argv.includes('--push')) git('pull', '--ff-only');

const res = await fetch(url);
if (!res.ok) { console.log(`The calendar answered ${res.status}.`); process.exit(1); }
const now = new Date(), from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1), to = new Date(from.getTime() + 16 * 86400000);
const events = appointments(await res.text(), from, to);

const file = join(repo, 'calendar.json');
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const same = JSON.stringify(old.week?.value?.events ?? null) === JSON.stringify(events);
console.log(`${events.length} appointments from ${from.toDateString()} for 16 days${same ? ', unchanged' : ''}.`);
if (same) process.exit(0);
writeFileSync(file, JSON.stringify({ week: { at: Date.now(), value: { fetched: Date.now(), events } } }));
if (!process.argv.includes('--push')) process.exit(0);
git('add', 'calendar.json');
git('commit', '-m', 'calendar: the next two weeks');
git('push');
console.log('Pushed.');
