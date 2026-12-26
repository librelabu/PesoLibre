import type { Exercise, Session } from '../data/model';
import { sum } from '../data/model';
import { best, points } from '../data/records';
import { dayName, isTimed, label } from '../data/routine';
import { showSets } from '../data/units';
import { workoutsPerWeek } from '../data/weeks';
import { resultLine, sparkline, weekBars } from '../ui/charts';
import { ask } from '../ui/dialog';
import { card, deleteIcon, h, heading, link, openRow, resultRow, row, text } from '../ui/dom';
import { date, pr, weightNow, workouts } from '../ui/words';
import { MuscleSection } from './muscle-section';
import { Screen } from './screen';

/** How far back the chart of workouts per week goes. */
const WEEKS = 8;
/** Workouts to list at first, and to add each time. Drawing years of them at once is slow. */
export const PAGE = 15;

/** What was done so far: how often, for which muscles, how heavy, and every workout. */
export class HistoryScreen extends Screen {
  private listed = PAGE;
  private readonly muscles = new MuscleSection(this.app);

  draw(): Node[] {
    const { history, exercises } = this.data;
    const latest = history.slice(-this.listed).reverse();
    return [
      this.mainHeader('History'),
      this.drawList(
        this.activity(),
        ...this.muscles.draw(),
        heading('Weights'),
        h('div', { class: 'card rows' }, ...exercises.map((e) => this.weightRow(e))),
        heading('Workouts'),
        history.length === 0 && text('Workouts you log will show up here.', 'sub'),
        ...latest.map((s) => this.workoutCard(s)),
        history.length > this.listed &&
          link('Show older workouts', () => {
            this.listed += PAGE;
            this.app.refresh();
          }),
      ),
    ];
  }

  private activity(): HTMLElement {
    const { history, days } = this.data;
    const weeks = workoutsPerWeek(history, WEEKS);
    const fact = (name: string, n: number): HTMLElement =>
      h('div', {}, text(name, 'note'), h('strong', {}, workouts(n)));
    // Some people do each day more than once a week.
    const now = weeks[WEEKS - 1];
    const aim = now > days.length ? 'workouts this week' : `of ${days.length} workouts this week`;
    return card(
      h(
        'div',
        { class: 'headline' },
        h('strong', { class: 'huge' }, String(now)),
        h('span', { class: 'sub' }, aim),
      ),
      weekBars(weeks, days.length),
      h('div', { class: 'facts' }, fact(`Last ${WEEKS} weeks`, sum(weeks)), fact('All time', history.length)),
    );
  }

  private weightRow(e: Exercise): HTMLElement {
    const record = best(this.data, e);
    const now = weightNow(e.weight);
    const past = points(this.data, e.id);
    const name = label(this.data, e);
    return openRow(
      [name, now, record ? pr(record, e.timed) : ''].join('. '),
      () => this.app.openExercise(e.id),
      h('div', { class: 'name' }, h('strong', { class: 'exercise-name' }, name), text(now, 'note'), record && text(pr(record, e.timed), 'note')),
      past.length > 1 && record && sparkline(resultLine(past, record, e.timed)),
    );
  }

  private workoutCard(s: Session): HTMLElement {
    const title = `${date(s.time)}  ·  ${dayName(this.data, s)}`;
    return h(
      'div',
      { class: 'card workout' },
      row(
        h('strong', { class: 'name' }, title),
        link('Edit', () => this.app.openPastWorkout(s)),
        deleteIcon('Delete workout', () => this.confirmDelete(s)),
      ),
      ...s.entries.map((e) => resultRow(e.name, showSets(e.weight, e.reps, isTimed(this.data, e)))),
    );
  }

  private confirmDelete(s: Session): void {
    ask({
      title: 'Delete this workout?',
      body: `${date(s.time)}, ${dayName(this.data, s)}. Any PR set in it goes too.`,
      yes: 'Delete',
      deletes: true,
      action: () =>
        this.app.undoable('Workout deleted.', () => {
          this.data.history = this.data.history.filter((x) => x !== s);
          this.app.refresh();
        }),
    });
  }
}
