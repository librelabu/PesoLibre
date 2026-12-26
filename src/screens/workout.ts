import type { App } from '../app';
import type { Data, Exercise } from '../data/model';
import { doneCount, onDay, sum } from '../data/model';
import { newBests } from '../data/records';
import { anyDone, currentDay, dayName, deleteExercise, finish, group, reorder } from '../data/routine';
import { ask } from '../ui/dialog';
import { bar, heading, link, setBar, solid, text, toast } from '../ui/dom';
import { draggable } from '../ui/drag';
import { slidable, slideButton } from '../ui/slide';
import { date } from '../ui/words';
import { ExerciseCard } from './exercise-card';
import type { CardHost } from './exercise-card';
import { RestBar } from './rest-bar';
import { Screen } from './screen';

/** A workout left open this long was probably forgotten. */
const FORGOTTEN_MS = 8 * 60 * 60 * 1000;

/** The workout in progress. */
export class WorkoutScreen extends Screen {
  private readonly rest = new RestBar(this.app.platform.rest);
  private readonly host: CardHost = cardHost(
    this.app,
    (e, set) => this.setTicked(e, set),
    (card) => this.cardChanged(card),
  );
  /** The set that started the rest. */
  private restAfter: { e: Exercise; set: number } | null = null;
  private cards: ExerciseCard[] = [];
  private progressText = text('', 'progress');
  private progressBar = bar(0, 'top');
  private logButton = solid('', () => {});

  /** Starts from the top, for another day. */
  reset(): void {
    this.host.active = null;
    this.place = 0;
  }

  resume(): void {
    this.rest.update();
  }

  leave(): void {
    super.leave();
    this.rest.pause();
  }

  draw(): Node[] {
    const day = currentDay(this.data);
    this.cards = [];
    this.progressText = text('', 'progress');
    this.progressBar = bar(0, 'top');
    this.logButton = solid(`Log ${day.name}`, () => this.confirmLog());
    this.logButton.classList.add('log');
    const add = (): Exercise => this.app.newExercise(day);
    const list = this.drawList();
    const empty = this.setsLeft().total === 0;
    list.append(
      ...this.firstSteps(empty),
      ...this.section(list, 'Every day', true),
      ...this.section(list, day.name, false),
      ...(empty ? [] : [this.logButton]),
      empty ? solid('Add exercise', add) : link('Add exercise', add),
      link('Edit day', () => this.app.openDay(day)),
      ...(empty ? [] : [text('Hold and drag an exercise to move it. Slide it left to delete it.', 'note center')]),
    );
    this.rest.update();
    this.updateProgress();
    return [this.backHeader(day.name, this.progressText), this.progressBar, list, this.rest.el];
  }

  /** Shows a new user how it works, until their first workout is logged. */
  private firstSteps(empty: boolean): HTMLElement[] {
    if (empty) return [text('This day is empty. Add your first exercise.', 'hint')];
    if (this.data.history.length > 0) return [];
    return [
      text('Set your weight, then tap each set when you finish it. After that you can change its reps.', 'hint'),
    ];
  }

  shown(): void {
    fitTargets(this.list);
    super.shown();
  }

  private section(list: HTMLElement, name: string, every: boolean): HTMLElement[] {
    const exercises = group(this.data, this.data.day, every);
    if (exercises.length === 0) return [];
    const cards = exercises.map((e) => new ExerciseCard(this.host, e));
    this.cards.push(...cards);
    const elements = cards.map((c, i) => slidable(c.el, slideButton('Delete', () => this.remove(exercises[i]), true)));
    draggable(list, elements, {
      feel: (picked) => this.app.platform.feel(picked),
      moved: (from, to) => {
        reorder(this.data, this.data.day, every, from, to);
        this.changed();
      },
    });
    return [heading(name), ...elements];
  }

  private remove(e: Exercise): void {
    const elsewhere = e.every || e.days.length > 1;
    this.app.undoable(`${e.name} deleted${elsewhere ? ' from all your days' : ''}.`, () => {
      deleteExercise(this.data, e);
      this.app.refresh();
    });
  }

  /** Draws a card again after a change, and closes the reps row if it was open on another one. */
  private cardChanged(changed: ExerciseCard): void {
    this.app.save();
    for (const card of this.cards) if (card === changed || card.showsReps()) card.draw();
    this.updateProgress();
  }

  /** Starts a rest after a set, unless it was the last one. Unticking the same set stops it again. */
  private setTicked(e: Exercise, set: number): void {
    const { rest } = this.app.platform;
    if (!e.done[set]) {
      if (this.restAfter?.e === e && this.restAfter.set === set) this.stopRest();
      return;
    }
    if (!this.data.autoRest) return;
    const { done, total } = this.setsLeft();
    if (done === total) return this.stopRest();
    rest.start(rest.seconds * 1000);
    this.restAfter = { e, set };
    this.rest.update();
  }

  private stopRest(): void {
    this.app.platform.rest.stop();
    this.restAfter = null;
    this.rest.update();
  }

  // ---- Logging ----

  private setsLeft(): { done: number; total: number } {
    const today: Exercise[] = this.data.exercises.filter((e) => onDay(e, this.data.day));
    return { done: sum(today.map(doneCount)), total: sum(today.map((e) => e.reps.length)) };
  }

  private updateProgress(): void {
    const { done, total } = this.setsLeft();
    this.progressText.textContent = `${done} of ${total} sets`;
    setBar(this.progressBar, total === 0 ? 0 : done / total);
    this.logButton.classList.toggle('faint', !anyDone(this.data));
  }

  private confirmLog(): void {
    if (!anyDone(this.data)) return toast("Tap a set when you've done it.");
    const { done, total } = this.setsLeft();
    if (done === total) return this.log();
    ask({
      title: `Log with ${total - done} sets left?`,
      body: 'Only the sets you ticked are logged.',
      yes: 'Log it',
      no: 'Keep going',
      action: () => this.log(),
    });
  }

  askAboutForgotten(): void {
    const { startedAt } = this.data;
    if (startedAt === 0 || Date.now() - startedAt < FORGOTTEN_MS) return;
    ask({
      title: 'Log your last workout?',
      body: `The workout from ${date(startedAt)} was never logged.`,
      yes: 'Log it',
      no: 'Keep going',
      action: () => this.log(),
    });
  }

  private log(): void {
    const session = finish(this.data);
    this.stopRest();
    this.app.save();
    this.host.active = null;
    this.app.picker.startAtTop();
    this.app.go(this.app.picker);
    const bests = newBests(this.data).map((e) => e.name);
    toast(`${dayName(this.data, session)} logged.${bests.length > 0 ? ` New PR: ${bests.join(', ')}` : ''}`);
  }
}

function cardHost(app: App, setTicked: CardHost['setTicked'], cardChanged: CardHost['cardChanged']): CardHost {
  return {
    get data(): Data {
      return app.data;
    },
    active: null,
    setTicked,
    cardChanged,
    openExercise: (id) => app.openExercise(id),
  };
}

/**
 * Finds the largest text that fits every last result and PR on one line. When it would be too small to read, they get a
 * line each instead.
 */
function fitTargets(list: HTMLElement): void {
  const targets = [...list.querySelectorAll<HTMLElement>('.target')];
  const fits = (): boolean => targets.every((t) => t.scrollWidth <= t.clientWidth);
  list.classList.remove('stacked');
  for (let size = 15; size >= 12; size -= 0.5) {
    list.style.setProperty('--target', `${size / 16}rem`);
    if (fits()) return;
  }
  list.style.removeProperty('--target');
  list.classList.add('stacked');
}
