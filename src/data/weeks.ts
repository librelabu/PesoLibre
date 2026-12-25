import type { Session } from './model';

const DAY_MS = 86_400_000;

/** 1 for Monday to 7 for Sunday, as the phone's language has it. */
function firstDayOfWeek(): number {
  type WeekInfo = { firstDay: number };
  const locale = new Intl.Locale(navigator.language) as Intl.Locale & { weekInfo?: WeekInfo; getWeekInfo?: () => WeekInfo };
  return (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1;
}

/** Counts weeks since some fixed one. Uses the calendar day, so changes of the clock don't matter. */
function weekNumber(time: number, firstDay: number): number {
  const d = new Date(time);
  const day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;
  // 1 January 1970 was a Thursday, day 4.
  return Math.floor((day + 4 - firstDay) / 7);
}

/** Workouts in each of the last weeks, ending with this one. */
export function workoutsPerWeek(history: Session[], weeks: number): number[] {
  const first = firstDayOfWeek();
  const thisWeek = weekNumber(Date.now(), first);
  const counts = new Array<number>(weeks).fill(0);
  for (const s of history) {
    const at = weeks - 1 - (thisWeek - weekNumber(s.time, first));
    if (at >= 0 && at < weeks) counts[at]++;
  }
  return counts;
}
