import type { Day, Exercise } from '../data/model';
import { currentDay, duplicateDay, findDay, label, toggleDay } from '../data/routine';
import { card, choices, deleteButton, h, heading, icon, nameField, plain, solid, text, toast } from '../ui/dom';
import { confirmDeleteDay } from './delete-day';
import { Screen } from './screen';

/** One day of the routine: its name and which exercises are on it. */
export class DayScreen extends Screen {
  readonly hasTabs = false;
  private id = 0;
  private from: Screen = this;

  /** Going back leads to the screen it was opened from. */
  open(id: number, from: Screen): void {
    this.id = id;
    this.from = from;
    this.place = 0;
  }

  back(): boolean {
    this.app.go(this.from);
    return true;
  }

  draw(): Node[] {
    const day = findDay(this.data, this.id) ?? currentDay(this.data);
    const exercises = this.data.exercises.filter((e) => !e.every);
    return [
      this.backHeader('Edit day'),
      this.drawList(
        card(
          text('Name', 'note'),
          nameField('Day name', day.name, (name) => {
            day.name = name;
            this.app.save();
          }),
        ),
        heading('Exercises on this day'),
        choices(solid('Add new exercise', () => this.app.newExercise(day))),
        h(
          'div',
          { class: 'card rows' },
          ...exercises.map((e) => this.choice(e, day)),
          exercises.length === 0 && text('Nothing to choose from yet.', 'sub'),
        ),
        this.data.exercises.some((e) => e.every) &&
          text('Your every-session exercises are always included.', 'note below'),
        choices(
          plain('Duplicate', () => this.duplicate(day)),
          deleteButton('Delete day', () => confirmDeleteDay(this.app, day)),
        ),
      ),
    ];
  }

  private choice(e: Exercise, day: Day): HTMLElement {
    const on = e.days.includes(day.id);
    const toggle = (): void => {
      toggleDay(e, day.id);
      this.changed();
    };
    return h(
      'button',
      { class: 'open-row check', type: 'button', role: 'checkbox', 'aria-checked': String(on), onclick: toggle },
      h('span', {}, label(this.data, e)),
      h('span', { class: 'box' }, icon('check')),
    );
  }

  private duplicate(day: Day): void {
    const copy = duplicateDay(this.data, day);
    this.app.save();
    this.app.openDay(copy);
    toast(`Copied to ${copy.name}.`);
  }
}
