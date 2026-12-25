import type { App } from '../app';
import { MUSCLES } from '../data/muscles';
import type { Muscle } from '../data/muscles';
import { sum } from '../data/model';
import { progress, setsInRoutine, setsSince, unsorted, workedMuscles } from '../data/muscle-stats';
import { bar, card, choices, h, heading, openRow, pill, row, text } from '../ui/dom';
import { progressLine, sparkline } from '../ui/charts';
import { percent, sets } from '../ui/words';

const WEEKS = 4;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** The part of History about muscles: how each one progresses, and how the sets are split between them. */
export class MuscleSection {
  /** Shows the sets of the routine instead of the ones that were done. */
  private routine = false;

  constructor(private readonly app: App) {}

  draw(): HTMLElement[] {
    const muscles = workedMuscles(this.app.data);
    return [
      ...(muscles.length > 0 ? [heading('Muscle progress'), this.progress(muscles)] : []),
      heading('Muscle focus'),
      this.focus(),
    ];
  }

  private progress(muscles: Muscle[]): HTMLElement {
    const gains = muscles.map((m) => progress(this.app.data, m));
    // One scale for all, so a steeper line really is faster progress.
    const all = gains.flat().map((g) => g.value);
    const scale = all.length > 0 ? [Math.min(...all), Math.max(...all)] : [];
    const rows = muscles.map((m, i) => {
      const known = gains[i].length > 1;
      const now = known ? percent(gains[i][gains[i].length - 1].value) : 'Not enough yet';
      return openRow(
        `${MUSCLES[m]}. ${now}`,
        () => this.app.openMuscle(m),
        h('strong', { class: 'name' }, MUSCLES[m]),
        known && sparkline(progressLine(gains[i], scale)),
        h('span', { class: known ? 'figure' : 'note' }, now),
      );
    });
    return h('div', { class: 'card rows' }, ...rows);
  }

  private focus(): HTMLElement {
    const { data } = this.app;
    const split = this.routine ? setsInRoutine(data) : setsSince(data, Date.now() - WEEKS * WEEK_MS);
    const ordered = [...split].sort((a, b) => b[1] - a[1]);
    const total = sum(ordered.map(([, n]) => n));
    return card(
      choices(
        pill(`Last ${WEEKS} weeks`, !this.routine, () => this.show(false)),
        pill('Your routine', this.routine, () => this.show(true)),
      ),
      ...ordered.map(([m, n]) =>
        h(
          'div',
          { class: 'focus' },
          row(h('strong', { class: 'name' }, MUSCLES[m]), text(`${sets(n)}  ·  ${Math.round((100 * n) / total)}%`, 'sub')),
          bar(n / ordered[0][1], 'thick'),
        ),
      ),
      text(this.note(ordered.length === 0), 'note above'),
    );
  }

  private note(empty: boolean): string {
    const parts: string[] = [];
    if (empty) {
      parts.push(this.routine ? 'Your routine has no exercises with muscles set.' : 'No sets logged in this time.');
    } else {
      if (this.routine) parts.push('If you do each day once.');
      parts.push('A set counts fully for a main muscle and half for a supporting one.');
    }
    for (const e of unsorted(this.app.data)) parts.push(`${e.name} has no muscles set.`);
    return parts.join(' ');
  }

  private show(routine: boolean): void {
    this.routine = routine;
    this.app.refresh();
  }
}
