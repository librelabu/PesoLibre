import { EXERCISES, VARIANTS } from './exercise-list';
import { guessMuscles } from './muscle-guide';
import { allMuscles, MUSCLES } from './muscles';
import { fit, spelledOut, TYPO } from './spelling';

const MOST = 8;

/** Exercises with a name like this, best first. */
function byName(text: string): string[] {
  const spelled = spelledOut(text);
  const found: { name: string; score: number }[] = [];
  for (const name of EXERCISES) {
    const scores = [fit(text, name), fit(spelled, name)].filter((n) => n !== null);
    if (scores.length > 0) found.push({ name, score: Math.min(...scores) });
  }
  // The sort keeps the order of the list for equal scores.
  found.sort((a, b) => a.score - b.score);
  // Only look past typos when nothing fits as it was typed.
  const clean = found.filter((f) => f.score < TYPO);
  return (clean.length > 0 ? clean : found).map((f) => f.name);
}

/** Puts "Kettlebell" before what fits the rest of "kettlebell hip thr". */
function byVariant(text: string): string[] {
  const variant = VARIANTS.find((v) => text.startsWith(`${v.toLowerCase()} `));
  if (!variant) return [];
  const rest = text.slice(variant.length).trim();
  if (rest.length < 2) return [];
  const plain = byName(rest).filter((name) => !VARIANTS.some((v) => name.toLowerCase().includes(v.toLowerCase())));
  return [...plain, ...byVariant(rest)].map((name) => `${variant} ${name[0].toLowerCase()}${name.slice(1)}`);
}

/** Someone who types "glutes" gets exercises for them. */
function byMuscle(text: string): string[] {
  const muscles = allMuscles.filter((m) => {
    const label = MUSCLES[m].toLowerCase();
    return label === text || label.split(' ').includes(text);
  });
  const mains = (name: string): number => Object.values(guessMuscles(name)).filter((role) => role === 'MAIN').length;
  // The ones that are mostly for this muscle come first.
  return EXERCISES.filter((name) => muscles.some((m) => guessMuscles(name)[m] === 'MAIN')).sort((a, b) => mains(a) - mains(b));
}

/** Exercises that the user may be typing the name of. Empty once it is one of them. */
export function suggest(typed: string): string[] {
  const text = typed.trim().toLowerCase();
  if (text.length < 2 || EXERCISES.some((name) => name.toLowerCase() === text)) return [];
  const listed = [...new Set([...byMuscle(text), ...byName(text)])];
  const found = listed.length > 0 ? listed : byVariant(text);
  if (found.some((name) => name.toLowerCase() === text)) return [];
  // A typo in the first letters of a word is too short to tell, so go by the words before it for now.
  const before = /^(.+)\s\S{1,3}$/.exec(text)?.[1];
  return (found.length === 0 && before ? byName(before) : found).slice(0, MOST);
}
