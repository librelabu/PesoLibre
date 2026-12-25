/** Reads what people type for an exercise: short forms, small typos and words that are written apart or together. */

import { EXERCISES } from './exercise-list';

const SHORT_FORMS = new Map([
  ['bb', 'barbell'],
  ['bi', 'biceps'],
  ['bis', 'biceps'],
  ['bp', 'bench press'],
  ['bss', 'bulgarian split squat'],
  ['cgbp', 'close grip bench press'],
  ['db', 'dumbbell'],
  ['dl', 'deadlift'],
  ['ext', 'extension'],
  ['ghr', 'glute ham raise'],
  ['ham', 'hamstring'],
  ['hams', 'hamstring'],
  ['hspu', 'handstand push up'],
  ['ht', 'hip thrust'],
  ['kb', 'kettlebell'],
  ['lp', 'leg press'],
  ['ohp', 'overhead press'],
  ['rdl', 'romanian deadlift'],
  ['rdls', 'romanian deadlift'],
  ['sldl', 'stiff leg deadlift'],
  ['tri', 'triceps'],
  ['tris', 'triceps'],
]);

/** Real words that aren't in the list, and that would otherwise be taken for a typo of one that is. */
const OTHER_WORDS =
  'abduction abductor abductors adduction adductor adductors abs back ball band bands bent bicep calves chair chins ' +
  'clamshells delts dips farmers flies flye flyes frog glutes grip hamstrings high legs lift lunges lying machine neck over pause paused plate press ' +
  'presses pressdown pump quad quads raises ring rings rope rower rowing rows running shoulders side skip step swings tricep ' +
  'twist walk walks wide wrist';

const wordsOf = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

const KNOWN = new Set([...EXERCISES.flatMap(wordsOf), ...wordsOf(OTHER_WORDS)]);

/** How many typos a word of this length may have. In short words, one letter makes another word. */
const allowed = (length: number): number => (length < 4 ? 0 : length < 8 ? 1 : 2);

/** The fewest letters to add, drop, change or swap with the next one to turn a into b. */
export function typos(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      row[j] = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1);
    }
    rows.push(row);
  }
  return rows[a.length][b.length];
}

function correct(word: string): string {
  if (KNOWN.has(word) || allowed(word.length) === 0) return word;
  let best = word;
  let fewest = allowed(word.length) + 1;
  for (const known of KNOWN) {
    if (known.length < 4 || Math.abs(known.length - word.length) >= fewest) continue;
    const n = typos(word, known);
    if (n < fewest) [best, fewest] = [known, n];
  }
  return best;
}

/** "DB sqaut" becomes "dumbbell squat". */
export const spelledOut = (name: string): string =>
  wordsOf(name)
    .map((word) => SHORT_FORMS.get(word) ?? correct(word))
    .join(' ');

/** Added to the score of a match that needs a typo to be true. */
export const TYPO = 10;

/** How far a typed word is from a real one: 0 the same, 1 the start of it, more with typos. Null if it's another word. */
function distance(typed: string, word: string): number | null {
  if (typed === word) return 0;
  if (word.startsWith(typed)) return 1;
  // Still typing: compare with as much of the word as there is.
  const most = allowed(typed.length);
  const starts = [word.slice(0, typed.length), word.slice(0, typed.length + 1)];
  return most > 0 && starts.some((start) => typos(typed, start) <= most) ? TYPO : null;
}

/** How well a typed name fits an exercise. Lower is better, and null is not at all. */
export function fit(typed: string, exercise: string): number | null {
  const wanted = wordsOf(typed);
  const words = wordsOf(exercise);
  if (wanted.length === 0) return null;
  // Written as one word or as two, such as "pullup" and "dead lift".
  if (words.join('').startsWith(wanted.join(''))) return words.length * 0.1;
  let total = 0;
  for (const word of wanted) {
    const found = words.map((w) => distance(word, w)).filter((n) => n !== null);
    if (found.length === 0) return null;
    total += Math.min(...found);
  }
  // An exercise that starts with the same word is more likely, and so is one with little left to type.
  return 1 + total + (distance(wanted[0], words[0]) === null ? 0.5 : 0) + words.length * 0.1;
}
