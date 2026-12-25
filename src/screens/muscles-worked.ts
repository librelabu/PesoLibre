import type { Exercise } from '../data/model';
import { allRoles, listMuscles, MUSCLES, musclesOf, ROLES } from '../data/muscles';
import { NEW_NAME } from '../data/routine';
import { h, link, resultRow, text } from '../ui/dom';
import { askMuscles } from './muscles-dialog';

/** The muscles of an exercise, and whether they came from its name or from the user. */
export class MusclesWorked {
  readonly el = h('div', { class: 'muscles-worked', 'aria-live': 'polite' });

  constructor(
    private readonly e: Exercise,
    private readonly save: () => void,
  ) {
    this.draw();
  }

  /** Called on every letter that is typed in the name. */
  draw(): void {
    const { e } = this;
    const works = listMuscles(musclesOf(e));
    const rows = allRoles.flatMap((role) => {
      const names = works.filter(([, r]) => r === role).map(([m]) => MUSCLES[m]);
      return names.length > 0 ? [resultRow(ROLES[role].label, names.join(', '))] : [];
    });
    this.el.replaceChildren(...rows, text(this.origin(works.length > 0), 'note'), ...this.links(works.length > 0));
  }

  private get unnamed(): boolean {
    return this.e.name === NEW_NAME && !this.e.chosenMuscles;
  }

  private origin(any: boolean): string {
    if (this.unnamed) return 'Type the name first. The app fills in the muscles for most exercises.';
    if (this.e.chosenMuscles) return any ? 'You chose these muscles.' : "You chose none, so it isn't counted in your muscle progress.";
    return any ? 'Muscles filled in from the name.' : 'No match for this name yet. Keep typing, or choose the muscles yourself.';
  }

  private links(any: boolean): HTMLElement[] {
    if (this.unnamed) return [];
    const change = link(any ? 'Change muscles' : 'Choose muscles', () => askMuscles(this.e, () => this.changed()));
    const byName = link('Go by the name', () => {
      this.e.chosenMuscles = null;
      this.changed();
    });
    return [h('div', { class: 'row' }, change, this.e.chosenMuscles && byName)];
  }

  private changed(): void {
    this.save();
    this.draw();
  }
}
