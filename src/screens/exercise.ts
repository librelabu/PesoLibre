import type { Exercise } from '../data/model';
import { best, points } from '../data/records';
import { deleteExercise, findExercise, label, moveExercise, NEW_NAME, setCount, setEvery, setTimed, toggleDay } from '../data/routine';
import { showSets, showWeight } from '../data/units';
import { lineChart, onlyReps, resultLine } from '../ui/charts';
import { ask } from '../ui/dialog';
import { bar, card, choices, deleteButton, h, heading, iconButton, link, pill, resultRow, row, saveBar, text, toast } from '../ui/dom';
import { countedIn, date, pr } from '../ui/words';
import { exerciseName } from './exercise-name';
import { PAGE } from './history';
import { MusclesWorked } from './muscles-worked';
import { askPr } from './pr-dialog';
import { Screen } from './screen';

/** One exercise: its progress, its past workouts and its settings. */
export class ExerciseScreen extends Screen {
  readonly hasTabs = false;
  private id = 0;
  /** Where Back leads. */
  private origin: Screen | null = null;
  /** How many past workouts are listed. */
  private listed = PAGE;
  /** Set until a new exercise was shown once, to put the cursor in its name. */
  private naming = false;

  open(id: number, origin: Screen): void {
    this.id = id;
    this.origin = origin;
    this.listed = PAGE;
    this.place = 0;
    this.naming = findExercise(this.data, id)?.name === NEW_NAME;
  }

  shown(): void {
    super.shown();
    if (this.naming) this.list.querySelector('input')?.focus();
    this.naming = false;
  }

  back(): boolean {
    this.app.go(this.origin ?? this.app.picker);
    return true;
  }

  draw(): Node[] {
    const e = findExercise(this.data, this.id) ?? this.data.exercises[0];
    const toEdit = (): void => this.list.scrollTo({ top: this.list.scrollHeight, behavior: 'smooth' });
    const muscles = new MusclesWorked(e, () => this.app.save());
    // With nothing to look back on yet, naming it and setting it up comes first.
    if (!best(this.data, e) && points(this.data, e.id).length === 0) {
      return [
        this.header(e),
        this.drawList(card(...this.name(e, muscles), muscles.el), heading('Sets and days'), this.edit(e)),
        saveBar('Save exercise', () => this.back()),
      ];
    }
    const past = [heading('Past workouts'), this.pastWorkouts(e)];
    return [
      this.header(e, link('Edit', toEdit)),
      this.drawList(
        this.progress(e),
        heading('Muscles worked'),
        card(muscles.el),
        ...past,
        heading('Edit exercise'),
        this.edit(e, ...this.name(e, muscles)),
      ),
    ];
  }

  private header(e: Exercise, extra?: Node): HTMLElement {
    const el = this.backHeader(label(this.data, e), extra);
    el.querySelector('h1')?.classList.add('exercise-name');
    return el;
  }

  private progress(e: Exercise): HTMLElement {
    const record = best(this.data, e);
    const past = points(this.data, e.id);
    let now = e.weight < 0 ? 'No working weight yet' : e.weight === 0 ? 'Bodyweight' : `Working weight ${showWeight(e.weight)}`;
    if (record && e.weight >= 0 && e.weight < record.weight) {
      now += `, ${showWeight(record.weight - e.weight)} below your PR`;
    }
    return card(
      h('strong', { class: 'record' }, record ? pr(record, e.timed) : 'No PR yet'),
      text(now, 'sub'),
      record && record.weight > 0 && e.weight >= 0 && bar(e.weight / record.weight, 'above'),
      record &&
        link('Reset PR', () =>
          askPr(this.data, e, () => this.changed()),
        ),
      record &&
        past.length > 0 &&
        lineChart(
          resultLine(past, record, e.timed),
          `${onlyReps(past, record) ? `Total ${countedIn(e.timed)}` : 'Weight'} over time. The same numbers are listed under past workouts.`,
        ),
    );
  }

  private pastWorkouts(e: Exercise): HTMLElement {
    const results = this.data.history
      .flatMap((s) => s.entries.filter((x) => x.id === e.id).map((x) => ({ time: s.time, entry: x })))
      .reverse();
    const all = results.length <= this.listed;
    const start = e.startReps.length > 0;
    return card(
      ...results.slice(0, this.listed).map((r) => resultRow(date(r.time), showSets(r.entry.weight, r.entry.reps, e.timed))),
      all && start && resultRow('Starting point', showSets(e.startWeight, e.startReps, e.timed)),
      all && !start && results.length === 0 && text('Nothing yet.', 'sub'),
      !all &&
        link('Show older workouts', () => {
          this.listed += PAGE;
          this.app.refresh();
        }),
    );
  }

  // ---- Settings of the exercise ----

  /** The muscles follow what is typed. */
  private name(e: Exercise, muscles: MusclesWorked): HTMLElement[] {
    return exerciseName(e, () => {
      this.app.save();
      muscles.draw();
    });
  }

  private edit(e: Exercise, ...name: HTMLElement[]): HTMLElement {
    return card(
      ...name,
      this.counting(e),
      this.sets(e),
      text('Do it on', 'note'),
      this.days(e),
      row(
        link('Move up', () => this.move(e, -1)),
        link('Move down', () => this.move(e, 1)),
      ),
      deleteButton('Delete exercise', () => this.confirmDelete(e)),
    );
  }

  /** Reps, or seconds for something that is held. */
  private counting(e: Exercise): HTMLElement {
    const choice = (label: string, timed: boolean): HTMLElement =>
      pill(label, e.timed === timed, () => {
        if (e.timed === timed) return;
        setTimed(this.data, e, timed);
        this.changed();
      });
    return h('div', { class: 'counting' }, text('Count each set in', 'note'), choices(choice('Reps', false), choice('Seconds', true)));
  }

  private sets(e: Exercise): HTMLElement {
    const change = (by: number) => (): void => {
      setCount(this.data, e, e.reps.length + by);
      this.changed();
    };
    return h(
      'div',
      { class: 'row sets-count' },
      h('span', { class: 'name' }, 'Sets'),
      iconButton('minus', 'Fewer sets', change(-1)),
      h('strong', { class: 'count' }, String(e.reps.length)),
      iconButton('plus', 'More sets', change(1)),
    );
  }

  private days(e: Exercise): HTMLElement {
    const every = pill('Every day', e.every, () => {
      setEvery(this.data, e, !e.every);
      this.changed();
    });
    const single = this.data.days.map((d) =>
      pill(d.name, e.days.includes(d.id), () => {
        toggleDay(e, d.id);
        this.changed();
      }),
    );
    return h('div', { class: 'grid three' }, every, ...(e.every ? [] : single));
  }

  private move(e: Exercise, step: number): void {
    const moved = moveExercise(this.data, e, this.data.day, step);
    if (moved) {
      this.app.save();
      toast(step < 0 ? 'Moved up' : 'Moved down');
    } else {
      toast(step < 0 ? 'Already first' : 'Already last');
    }
  }

  private confirmDelete(e: Exercise): void {
    ask({
      title: `Delete ${e.name}?`,
      body: 'It leaves your routine. Finished workouts keep their record of it.',
      yes: 'Delete',
      deletes: true,
      action: () =>
        this.app.undoable(`${e.name} deleted.`, () => {
          deleteExercise(this.data, e);
          this.back();
        }),
    });
  }
}
