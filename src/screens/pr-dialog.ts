import type { Data, Exercise } from '../data/model';
import { nextBest, resetBest } from '../data/records';
import { parseWeight, showNumber, unit } from '../data/units';
import { ask } from '../ui/dialog';
import { h, numberField, text, toast } from '../ui/dom';
import { countedIn } from '../ui/words';

/** Asks for the real PR: a weight and the reps of every set, filled in with the likely one. */
export function askPr(data: Data, e: Exercise, changed: () => void): void {
  const likely = nextBest(data, e);
  if (!likely) return;
  const counts = countedIn(e.timed);
  const before = showNumber(likely.weight);
  const weight = numberField('PR weight', before, 'decimal');
  const sets = Array.from({ length: Math.max(e.reps.length, likely.reps.length) }, (_, i) =>
    numberField(`Set ${i + 1} ${counts}`, String(likely.reps[i] ?? ''), 'numeric'),
  );
  const body = h(
    'div',
    {},
    text('Enter your real best. Workouts you log from now on can still beat it.', 'sub'),
    text(`Weight, ${unit()}`, 'field-name'),
    weight,
    text(e.timed ? 'Seconds in each set' : 'Reps in each set', 'field-name'),
    h('div', { class: 'choices' }, ...sets),
  );
  const reset = (): void => {
    const reps = sets.map((s) => parseInt(s.value, 10)).filter((n) => n > 0 && n < 1000);
    // Not edited: keep the exact weight and not the rounded one on screen.
    const kg = weight.value === before ? likely.weight : parseWeight(weight.value);
    if (kg === null || reps.length === 0) return toast(`A PR needs a weight and ${counts}. Nothing changed.`);
    resetBest(data, e, kg, reps, Date.now());
    changed();
  };
  ask({ title: `Reset PR for ${e.name}`, body, yes: 'Reset PR', action: reset });
}
