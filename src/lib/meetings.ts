// Time-dependent meeting logic, shared by the homepage banner, the meetings
// table and the calendar. Nothing here relies on a hand-edited "status" flag:
// a meeting is "past" once it has finished (start time + 3 hours, UK time),
// the first meeting that has not finished is "next", and the rest are
// "upcoming". The same rule is re-run in the visitor's browser (see
// public/assets/js/main.js and the calendar page) so pages stay correct even
// between the daily rebuilds.

export function londonNow(): { iso: string; stamp: string } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date());
  const g = (t: string) => parts.find(p => p.type === t)!.value;
  const iso = `${g('year')}-${g('month')}-${g('day')}`;
  return { iso, stamp: `${iso}T${g('hour')}:${g('minute')}` };
}

const pad = (n: number) => String(n).padStart(2, '0');

// "YYYY-MM-DDTHH:MM" for when a meeting is treated as over.
export function meetingEndStamp(date: string, time: string, hours = 3): string {
  const [h, m] = (time || '19:00').split(':').map(Number);
  return h + hours > 23 ? `${date}T23:59` : `${date}T${pad(h + hours)}:${pad(m || 0)}`;
}

// ---- Regular meeting pattern -------------------------------------------------
// The council meets on a regular pattern (currently the 2nd Wednesday of each
// month at 19:00). That pattern lives in Site Settings > "Usual meeting venue
// and pattern". Every build adds the upcoming meetings that follow the pattern,
// for months that do not already have an entry in the Meetings list. So:
//   * nothing has to be typed in for an ordinary month;
//   * to move a date, change a time or use another venue, add that one meeting
//     in the Meetings list - it replaces the automatic one for that month;
//   * to cancel a month, add an entry for it and tick "No meeting this month".
// The site rebuilds three times a day, so a meeting drops off and the next one
// appears by itself once the date has passed.
export interface MeetingPattern {
  auto_schedule?: boolean | string;
  regular_weekday?: string | number; // 1 = Monday ... 5 = Friday
  regular_week?: string | number;    // 1 = first ... 4 = fourth
  regular_time?: string;             // "HH:MM"
}

export interface MeetingEntry {
  date: string;
  time: string;
  type_cy?: string;
  type_en?: string;
  location_cy?: string;
  location_en?: string;
  cancelled?: boolean;
  generated?: boolean;
}

// The date (YYYY-MM-DD) of the nth given weekday in a month. month is 1-12.
export function nthWeekdayOfMonth(year: number, month: number, weekday: number, nth: number): string {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const day = 1 + ((weekday - first + 7) % 7) + (nth - 1) * 7;
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function buildSchedule(
  explicit: MeetingEntry[],
  pattern: MeetingPattern,
  monthsAhead = 6
): MeetingEntry[] {
  const kept = explicit.filter(m => !m.cancelled);
  const auto = pattern.auto_schedule === undefined || pattern.auto_schedule === true || pattern.auto_schedule === 'true';
  if (!auto) return kept;

  const weekday = Number(pattern.regular_weekday ?? 3);
  const nth = Number(pattern.regular_week ?? 2);
  const time = pattern.regular_time || '19:00';
  const today = londonNow().iso;
  const [ty, tm] = today.split('-').map(Number);

  const out = [...kept];
  for (let i = 0; i <= monthsAhead; i++) {
    const idx = tm - 1 + i;
    const year = ty + Math.floor(idx / 12);
    const month = (idx % 12) + 1;
    const ym = `${year}-${pad(month)}`;
    // An entry for this month (including a cancelled one) replaces the automatic meeting.
    if (explicit.some(m => m.date.startsWith(ym))) continue;
    const date = nthWeekdayOfMonth(year, month, weekday, nth);
    if (date < today) continue;
    out.push({
      date, time,
      type_cy: 'Cyfarfod Cyffredin',
      type_en: 'Ordinary Meeting',
      generated: true
    });
  }
  return out;
}

export function computeStatuses<T extends { date: string; time: string }>(schedule: T[]) {
  const now = londonNow().stamp;
  let nextFound = false;
  return [...schedule]
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
    .map(m => {
      const end = meetingEndStamp(m.date, m.time);
      let status: 'past' | 'next' | 'upcoming';
      if (end < now) status = 'past';
      else if (!nextFound) { status = 'next'; nextFound = true; }
      else status = 'upcoming';
      return { ...m, end, status };
    });
}
