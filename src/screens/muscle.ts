import type { Exercise } from '../data/model';
import { gain, progress } from '../data/muscle-stats';
import { allRoles, MUSCLES, musclesOf } from '../data/muscles';
import type { Muscle, Role } from '../data/muscles';
import { label } from '../data/routine';
import { lineChart, progressLine } from '../ui/charts';
import { card, h, heading, openRow, text } from '../ui/dom';
import { date, percent, weightNow } from '../ui/words';
import { Screen } from './screen';

/** One muscle group: its progress and the exercises behind it. */
export class MuscleScreen extends Screen {
  readonly hasTabs = false;
  private muscle: Muscle = 'GLUTES';

  open(muscle: Muscle): void {
    this.muscle = muscle;
    this.place = 0;
  }

  back(): boolean {
    this.app.go(this.app.history);
    return true;
  }

  draw(): Node[] {
    return [
      this.backHeader(MUSCLES[this.muscle]),
      this.drawList(this.progress(), ...allRoles.flatMap((role) => this.exercises(role))),
    ];
  }

  private progress(): HTMLElement {
    const gains = progress(this.data, this.muscle);
    if (gains.length < 2) {
      return card(text('Your progress shows up here after two workouts with these exercises.', 'sub'));
    }
    const now = percent(gains[gains.length - 1].value);
    return card(
      h('strong', { class: 'huge' }, now),
      text(`since ${date(gains[0].time)}`, 'sub'),
      lineChart(progressLine(gains), `Progress over time, now ${now}`),
      text(
        'An estimate from the weight and reps of the exercises below. Ones where this muscle only supports count half.',
        'note above',
      ),
    );
  }

  private exercises(role: Role): HTMLElement[] {
    const found = this.data.exercises.filter((e) => musclesOf(e)[this.muscle] === role);
    if (found.length === 0) return [];
    return [
      heading(role === 'MAIN' ? 'Main muscle in' : 'Supporting muscle in'),
      h('div', { class: 'card rows' }, ...found.map((e) => this.exerciseRow(e))),
    ];
  }

  private exerciseRow(e: Exercise): HTMLElement {
    const now = weightNow(e.weight);
    const gained = gain(this.data, e);
    const change = gained === null ? '' : percent(gained);
    const name = label(this.data, e);
    return openRow(
      `${name}. ${now}. ${change}`,
      () => this.app.openExercise(e.id),
      h('div', { class: 'name' }, h('strong', { class: 'exercise-name' }, name), text(now, 'note')),
      h('span', { class: 'figure' }, change),
    );
  }
}
