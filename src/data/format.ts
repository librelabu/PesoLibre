/**
 * How the data looks in its file and in backups, including files that older versions wrote. The Android app before 2.0
 * used this same format, so its data opens as it is.
 */

import { doneCount, heavier, beats, point, UNKNOWN } from './model';
import type { Data, Day, Entry, Exercise, Session } from './model';
import { listMuscles, allMuscles, allRoles } from './muscles';
import type { Muscles } from './muscles';
import { past } from './records';

const VERSION = 3;

type Json = Record<string, unknown>;

export function write(data: Data, indent?: number): string {
  const { days, exercises, history, layout, icon, autoRest, reminders, remindAt, ...settings } = data;
  const file = {
    version: VERSION,
    ...settings,
    compact: layout !== 'comfortable',
    ...(layout === 'dense' && { dense: true }),
    ...(icon !== 'green' && { icon }),
    ...(!autoRest && { autoRest }),
    ...(!reminders && { reminders }),
    ...(remindAt !== 0 && { remindAt }),
    dayList: days,
    exercises: exercises.map(({ days: dayIds, prReps: prSets, chosenMuscles, timed, ...e }) => ({
      ...e,
      dayIds,
      prSets,
      ...(timed && { timed }),
      ...(chosenMuscles && { muscles: Object.fromEntries(listMuscles(chosenMuscles)) }),
    })),
    history,
  };
  return JSON.stringify(file, null, indent);
}

/** Fails if the text isn't complete, valid data. */
export function read(text: string): Data {
  const o = object(JSON.parse(text));
  const version = number(o.version);
  const files = list(o.exercises).map(object);
  const data: Data = {
    days: version < 3 ? [0, 1, 2].map(oldDay) : list(o.dayList).map(day),
    nextDayId: version < 3 ? 3 : number(o.nextDayId),
    nextId: number(o.nextId),
    day: number(o.day),
    startedAt: number(o.startedAt),
    pounds: o.pounds === true,
    theme: typeof o.theme === 'string' ? o.theme : 'system',
    icon: typeof o.icon === 'string' ? o.icon : 'green',
    layout: o.dense === true ? 'dense' : o.compact === true ? 'compact' : 'comfortable',
    autoRest: o.autoRest !== false,
    reminders: o.reminders !== false,
    remindAt: number(o.remindAt ?? 0),
    exercises: files.map((e) => exercise(e, version)),
    history: list(o.history).map(session),
  };
  files.forEach((file, i) => {
    const e = data.exercises[i];
    if (e.prFrom !== 0 && !('prSets' in file)) e.prReps = setsOfOldPr(data, e, number(file.prReps ?? UNKNOWN));
  });
  if (version < 2) joinKickbacks(data);
  check(data);
  return data;
}

function fail(): never {
  throw new Error('Not valid PesoLibre data');
}

function object(value: unknown): Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : fail();
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : fail();
}

function number(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fail();
}

function string(value: unknown): string {
  return typeof value === 'string' ? value : fail();
}

const numbers = (value: unknown): number[] => list(value).map(number);

const oldDay = (id: number): Day => ({ id, name: `Day ${id + 1}`, order: [] });

function day(value: unknown): Day {
  const o = object(value);
  return { id: number(o.id), name: string(o.name), order: numbers(o.order ?? []) };
}

function exercise(o: Json, version: number): Exercise {
  // Before version 3 there were three fixed days, one bit each.
  const mask = version < 3 ? number(o.days) : 0;
  const every = version < 3 ? mask === 0b111 : o.every === true;
  const reps = numbers(o.reps);
  const done = list(o.done);
  return {
    id: number(o.id),
    name: string(o.name),
    tag: string(o.tag),
    every,
    days: version >= 3 ? numbers(o.dayIds) : every ? [] : [0, 1, 2].filter((d) => mask & (1 << d)),
    timed: o.timed === true,
    weight: number(o.weight),
    reps,
    done: reps.map((_, i) => done[i] === true),
    startWeight: number(o.startWeight),
    startReps: numbers(o.startReps),
    prFrom: number(o.prFrom ?? 0),
    prWeight: number(o.prWeight ?? UNKNOWN),
    prReps: numbers(o.prSets ?? []),
    chosenMuscles: 'muscles' in o ? muscles(object(o.muscles)) : null,
  };
}

/** Leaves out muscles this version doesn't know. Until version 2.2 the arms were one group. */
function muscles(o: Json): Muscles {
  const out: Muscles = {};
  for (const m of allMuscles) {
    const role = allRoles.find((r) => r === (o[m] ?? (m === 'BICEPS' || m === 'TRICEPS' ? o.ARMS : undefined)));
    if (role) out[m] = role;
  }
  return out;
}

function session(value: unknown): Session {
  const o = object(value);
  const id = number(o.day);
  return {
    time: number(o.time),
    day: id,
    dayName: typeof o.dayName === 'string' ? o.dayName : `Day ${id + 1}`,
    entries: list(o.entries).map(entry),
  };
}

function entry(value: unknown): Entry {
  const o = object(value);
  const e: Entry = { id: number(o.id), name: string(o.name), weight: number(o.weight), reps: numbers(o.reps) };
  return o.timed === true ? { ...e, timed: true } : e;
}

const validWeight = (w: number): boolean => w === UNKNOWN || (w >= 0 && w < 100_000);

/** Rejects values that the screens could not show. */
function check(data: Data): void {
  const dayIds = data.days.map((d) => d.id);
  const ids = data.exercises.map((e) => e.id);
  const ok =
    new Set(dayIds).size === dayIds.length &&
    new Set(ids).size === ids.length &&
    dayIds.includes(data.day) &&
    data.days.every((d) => d.id < data.nextDayId && d.name.trim() !== '') &&
    data.exercises.every(
      (e) =>
        e.id < data.nextId &&
        e.reps.length > 0 &&
        e.days.every((d) => dayIds.includes(d)) &&
        [e.weight, e.startWeight, e.prWeight].every(validWeight),
    ) &&
    data.history.every((s) => s.entries.every((e) => validWeight(e.weight)));
  if (!ok) fail();
}

/** Until version 1.5 a PR set by hand kept one number of reps. Finds all the sets it came from. */
function setsOfOldPr(data: Data, e: Exercise, reps: number): number[] {
  let pr = point(0, e.prWeight, []);
  for (const p of past(data, e)) {
    const same = !heavier(p, pr) && !heavier(pr, p);
    if (same && p.time < e.prFrom && beats(p, pr)) pr = p;
  }
  return pr.reps.length > 0 || reps <= 0 ? pr.reps : [reps];
}

/** Version 1 kept Day 1 and Day 3 kickback apart. They are one exercise. */
function joinKickbacks(data: Data): void {
  const one = data.exercises.find((e) => e.tag === 'KB');
  const three = data.exercises.find((e) => e.tag === 'kb');
  if (!one || !three) return;
  let latest = three;
  for (const e of data.history.flatMap((s) => s.entries)) {
    if (e.id === one.id) latest = one;
    if (e.id === three.id) {
      latest = three;
      e.id = one.id;
    }
  }
  if (doneCount(one) > 0) latest = one;
  if (doneCount(three) > 0) latest = three;
  one.days = [...new Set([...one.days, ...three.days])].sort((a, b) => a - b);
  one.weight = latest.weight;
  one.reps = latest.reps;
  one.done = latest.done;
  if (three.startWeight > one.startWeight) {
    one.startWeight = three.startWeight;
    one.startReps = three.startReps;
  }
  data.exercises.splice(data.exercises.indexOf(three), 1);
  // Keep Day 3 in its usual order, with split squats first.
  const at = data.exercises.indexOf(one);
  if (data.exercises[at + 1]?.tag === 'BSS') data.exercises.splice(at, 2, data.exercises[at + 1], one);
}
