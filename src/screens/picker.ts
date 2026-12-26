import type { Day } from '../data/model';
import { addDay, anyDone, dayName, duplicateDay, group, lastSession, moveDay, nextDay } from '../data/routine';
import { deleteIcon, h, heading, icon, iconButton, link, openRow, text } from '../ui/dom';
import { draggable } from '../ui/drag';
import { slidable, slideButton } from '../ui/slide';
import { ago } from '../ui/words';
import { backupReminder } from './backup';
import { confirmDeleteDay, removeDay } from './delete-day';
import { Screen } from './screen';
import { updateReady } from './update';

/** The first screen: which day is it? Also where days are put in order. */
export class PickerScreen extends Screen {
  /** Changing the days instead of picking one. */
  editing = false;

  canGoBack(): boolean {
    return this.editing;
  }

  back(): boolean {
    if (!this.editing) return false;
    this.edit(false);
    return true;
  }

  private edit(on: boolean): void {
    this.editing = on;
    this.app.refresh();
  }

  startAtTop(): void {
    this.place = 0;
  }

  draw(): Node[] {
    const title = this.editing ? 'Edit your days' : 'Pick your day';
    const cards = this.data.days.map((d) =>
      slidable(
        this.dayCard(d),
        slideButton('Edit', () => this.app.openDay(d)),
        slideButton('Duplicate', () => this.duplicate(d)),
        slideButton('Delete', () => removeDay(this.app, d), true),
      ),
    );
    const list = this.drawList(
      text(this.hint(), 'hint'),
      !this.editing && updateReady(this.app),
      !this.editing && !anyDone(this.data) && backupReminder(this.app),
      ...cards,
      link('Add day', () => {
        const day = addDay(this.data);
        this.app.save();
        this.app.openDay(day, true);
      }),
      heading('Every day'),
      this.everyDayCard(),
    );
    draggable(list, cards, {
      feel: (picked) => this.app.platform.feel(picked),
      moved: (from, to) => this.move(from, to),
    });
    return [this.mainHeader(title, link(this.editing ? 'Done' : 'Edit', () => this.edit(!this.editing))), list];
  }

  private hint(): string {
    if (this.editing) return 'Tap a day to rename it or choose its exercises. Hold and drag to move it. Slide it left to duplicate or delete it.';
    const last = lastSession(this.data);
    return last ? `Last time was ${dayName(this.data, last)}, ${ago(last.time)}.` : 'Ready when you are.';
  }

  private status(day: Day): string {
    if (this.editing) return '';
    if (anyDone(this.data)) return this.data.day === day.id ? 'In progress' : '';
    return lastSession(this.data) && nextDay(this.data) === day.id ? 'Up next' : '';
  }

  private dayCard(day: Day): HTMLElement {
    const status = this.status(day);
    const names = group(this.data, day.id, false).map((e) => e.name);
    if (names.length === 0) names.push('Every day exercises only');
    const at = this.data.days.indexOf(day);
    return h(
      'div',
      { class: `card day${status ? ' marked' : ''}` },
      !this.editing && h('div', { class: 'badge', 'aria-hidden': 'true' }, badge(day.name)),
      h(
        'button',
        {
          class: 'cover about',
          type: 'button',
          'aria-label': `${day.name}. ${names.join(', ')}. ${status}`,
          onclick: () => (this.editing ? this.app.openDay(day) : this.app.startWorkout(day)),
        },
        h('div', { class: 'row' }, h('strong', {}, day.name), status !== '' && h('span', { class: 'tag' }, status)),
        h('div', { class: 'names' }, ...names.map((n) => h('span', {}, n))),
      ),
      ...(this.editing
        ? [
            iconButton('up', `Move ${day.name} up`, () => this.move(at, at - 1)),
            iconButton('down', `Move ${day.name} down`, () => this.move(at, at + 1)),
            deleteIcon(`Delete ${day.name}`, () => confirmDeleteDay(this.app, day)),
          ]
        : [icon('forward')]),
    );
  }

  private everyDayCard(): HTMLElement {
    const names = this.data.exercises.filter((e) => e.every).map((e) => e.name);
    const shown = names.length > 0 ? `${names.join(', ')}.` : 'No exercises that you do every day.';
    return h(
      'div',
      { class: 'card rows' },
      openRow(
        `Edit every day exercises. ${shown}`,
        () => this.app.openEveryDay(),
        h('span', { class: 'name small' }, shown),
        h('span', { class: 'tag' }, 'Edit'),
      ),
    );
  }

  private duplicate(day: Day): void {
    this.app.undoable(`${day.name} duplicated.`, () => {
      duplicateDay(this.data, day);
      this.app.refresh();
    });
  }

  private move(from: number, to: number): void {
    moveDay(this.data, from, to);
    this.changed();
  }
}

/** "3" for "Day 3", otherwise the first letter. */
const badge = (name: string): string => /^Day (\d{1,2})$/.exec(name)?.[1] ?? [...name][0].toUpperCase();
