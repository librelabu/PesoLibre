import type { Day, Exercise } from '../data/model';
import { currentDay, duplicateDay, findDay, label, toggleDay } from '../data/routine';
import { card, checkRow, choices, deleteButton, h, heading, link, nameField, plain, saveBar, solid, text, toast } from '../ui/dom';
import { confirmDeleteDay } from './delete-day';
import { Screen } from './screen';

/** One day of the routine: its name and which exercises are on it. */
export class DayScreen extends Screen {
  readonly hasTabs = false;
  private id = 0;
  private from: Screen = this;
  private isNew = false;

  /** Going back leads to the screen it was opened from. */
  open(id: number, from: Screen, isNew = false): void {
    this.id = id;
    this.isNew = isNew;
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
      this.backHeader(this.isNew ? 'New day' : 'Edit day'),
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
        text('Your every day exercises are always included.', 'note below'),
        link('Edit every day exercises', () => this.app.openEveryDay()),
        choices(
          plain('Duplicate', () => this.duplicate(day)),
          deleteButton('Delete day', () => confirmDeleteDay(this.app, day)),
        ),
      ),
      saveBar(this.isNew ? 'Save day' : 'Save changes', () => this.back()),
    ];
  }

  private choice(e: Exercise, day: Day): HTMLElement {
    return checkRow(label(this.data, e), e.days.includes(day.id), () => {
      toggleDay(e, day.id);
      this.changed();
    });
  }

  private duplicate(day: Day): void {
    const copy = duplicateDay(this.data, day);
    this.app.save();
    this.app.openDay(copy);
    toast(`Copied to ${copy.name}.`);
  }
}
