import type { Day, Exercise } from '../data/model';
import { anyDone, currentDay, deleteDay, duplicateDay, findDay, label, toggleDay } from '../data/routine';
import { ask } from '../ui/dialog';
import { card, choices, deleteButton, h, heading, icon, nameField, plain, text, toast } from '../ui/dom';
import { Screen } from './screen';

/** One day of the routine: its name and which exercises are on it. */
export class DayScreen extends Screen {
  readonly hasTabs = false;
  private id = 0;

  open(id: number): void {
    this.id = id;
    this.place = 0;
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
        h(
          'div',
          { class: 'card rows' },
          ...exercises.map((e) => this.choice(e, day)),
          exercises.length === 0 && text('Nothing to choose from yet.', 'sub'),
        ),
        text(
          'Your every-session exercises are always included. To add a brand new exercise, open the day and tap Add exercise.',
          'note below',
        ),
        choices(
          plain('Duplicate', () => this.duplicate(day)),
          deleteButton('Delete day', () => this.confirmDelete(day)),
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

  private confirmDelete(day: Day): void {
    if (this.data.days.length === 1) return toast('Keep at least one day.');
    if (anyDone(this.data) && this.data.day === day.id) return toast('Log the workout in progress first.');
    ask({
      title: `Delete ${day.name}?`,
      body: 'Your past workouts, PRs and exercises stay. You can put its exercises on another day.',
      yes: 'Delete',
      deletes: true,
      action: () => {
        deleteDay(this.data, day);
        this.app.save();
        this.app.go(this.app.picker);
      },
    });
  }
}
