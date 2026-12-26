import type { Exercise } from '../data/model';
import { label, setEvery } from '../data/routine';
import { checkRow, choices, h, heading, saveBar, solid, text } from '../ui/dom';
import { Screen } from './screen';

/** Which exercises are part of every day. */
export class EveryDayScreen extends Screen {
  readonly hasTabs = false;
  private from: Screen = this;
  /** Shown first. They don't move while boxes are ticked. */
  private first = new Set<number>();
  /** The days an exercise was on before it was ticked here, for when it is unticked again. */
  private before = new Map<number, number[]>();

  /** Going back leads to the screen it was opened from. */
  open(from: Screen): void {
    this.from = from;
    this.place = 0;
    this.first = new Set(this.data.exercises.filter((e) => e.every).map((e) => e.id));
    this.before.clear();
  }

  back(): boolean {
    this.app.go(this.from);
    return true;
  }

  draw(): Node[] {
    const isFirst = (e: Exercise): boolean => this.first.has(e.id);
    const { exercises } = this.data;
    const sorted = [...exercises.filter(isFirst), ...exercises.filter((e) => !isFirst(e))];
    return [
      this.backHeader('Every day exercises'),
      this.drawList(
        text('Ticked exercises are part of all your days, also ones you add later.', 'hint'),
        choices(solid('Add new exercise', () => this.first.add(this.app.newExercise('every').id))),
        heading('Do every day'),
        h(
          'div',
          { class: 'card rows' },
          ...sorted.map((e) => checkRow(label(this.data, e), e.every, () => this.toggle(e))),
          sorted.length === 0 && text('Nothing to choose from yet.', 'sub'),
        ),
        text('If you untick one, it stays on your days until you take it off each of them.', 'note below'),
      ),
      saveBar('Save changes', () => this.back()),
    ];
  }

  private toggle(e: Exercise): void {
    if (!e.every) this.before.set(e.id, e.days);
    setEvery(this.data, e, !e.every);
    if (!e.every) e.days = this.before.get(e.id) ?? e.days;
    this.changed();
  }
}
