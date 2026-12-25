import type { Data, Exercise } from '../data/model';
import { UNKNOWN } from '../data/model';
import { best, last } from '../data/records';
import { setDone } from '../data/routine';
import { parseWeight, showNumber, showSets, showWeight, stepWeight, unit } from '../data/units';
import { ask } from '../ui/dialog';
import { h, iconButton, link, numberField, text, toast } from '../ui/dom';
import { countedIn, pr } from '../ui/words';

/** What a card needs from the workout it is in. */
export interface CardHost {
  readonly data: Data;
  /** The set whose reps are being adjusted, on whichever card it is. */
  active: { exercise: number; set: number } | null;
  /** A set was ticked or unticked. */
  setTicked(e: Exercise, set: number): void;
  cardChanged(card: ExerciseCard): void;
  openExercise(id: number): void;
}

/** An exercise in the workout in progress: its weight, its target and a button for every set. */
export class ExerciseCard {
  readonly el: HTMLElement;

  constructor(
    private readonly host: CardHost,
    private readonly e: Exercise,
  ) {
    this.el = h('div', { class: 'card exercise', 'data-exercise': e.id });
    this.draw();
  }

  draw(): void {
    const { active } = this.host;
    const adjusting = active?.exercise === this.e.id && active.set < this.e.reps.length ? active.set : null;
    this.el.replaceChildren(
      this.nameAndWeight(),
      this.target(),
      h('div', { class: 'choices sets' }, ...this.e.reps.map((_, i) => this.setButton(i, adjusting === i))),
      ...(adjusting === null ? [] : [this.repsRow(adjusting)]),
    );
  }

  private get counts(): string {
    return countedIn(this.e.timed);
  }

  showsReps(): boolean {
    return this.el.querySelector('.reps') !== null;
  }

  private nameAndWeight(): HTMLElement {
    const { e } = this;
    const says = `${e.name}. ${this.lastText()}. ${this.prText()}. Open details`;
    const weight = e.weight < 0 ? `Set ${unit()}` : showWeight(e.weight);
    return h(
      'div',
      { class: 'row name-and-weight' },
      h('button', { class: 'name', type: 'button', 'aria-label': says, onclick: () => this.host.openExercise(e.id) }, e.name),
      h(
        'div',
        { class: 'row stepper' },
        iconButton('minus', 'Less weight', () => this.step(-1)),
        h('button', { class: 'weight', type: 'button', 'aria-label': `Weight ${weight}. Type a weight`, onclick: () => this.askWeight() }, weight),
        iconButton('plus', 'More weight', () => this.step(1)),
      ),
    );
  }

  private lastText(): string {
    const { e } = this;
    const entry = last(this.host.data, e.id);
    if (entry) return `Last ${showSets(entry.weight, entry.reps, e.timed)}`;
    return e.startReps.length > 0 ? `Start ${showSets(e.startWeight, e.startReps, e.timed)}` : 'No history yet';
  }

  private prText(): string {
    const record = best(this.host.data, this.e);
    return record ? pr(record, this.e.timed) : '';
  }

  /** Last time on the left and the PR on the right. */
  private target(): HTMLElement {
    return h('div', { class: 'target' }, h('span', {}, this.lastText()), h('strong', {}, this.prText()));
  }

  private setButton(set: number, open: boolean): HTMLElement {
    const { e, host } = this;
    const done = e.done[set];
    const reps = e.reps[set] === UNKNOWN ? '\u2013' : String(e.reps[set]);
    const says = `Set ${set + 1}, ${reps} ${this.counts}, ${done ? 'done' : 'not done'}`;
    const tap = (): void => {
      if (!done) {
        setDone(host.data, e, set, true, Date.now());
        host.setTicked(e, set);
      }
      host.active = open ? null : { exercise: e.id, set };
      host.cardChanged(this);
    };
    return h('button', { class: done ? 'set done' : 'set', type: 'button', 'aria-label': says, onclick: tap }, e.timed ? `${reps} s` : reps);
  }

  private repsRow(set: number): HTMLElement {
    const step = this.e.timed ? 5 : 1;
    return h(
      'div',
      { class: 'row reps' },
      h('div', { class: 'if-fits sub' }, h('span', {}, `Set ${set + 1} ${this.counts}`)),
      iconButton('minus', `Fewer ${this.counts}`, () => this.stepReps(set, -step)),
      h('strong', { class: 'count' }, String(this.e.reps[set])),
      iconButton('plus', `More ${this.counts}`, () => this.stepReps(set, step)),
      link('Undo', () => {
        setDone(this.host.data, this.e, set, false, 0);
        this.host.setTicked(this.e, set);
        this.host.active = null;
        this.host.cardChanged(this);
      }),
    );
  }

  private step(direction: 1 | -1): void {
    this.e.weight = stepWeight(this.e.weight, direction);
    this.host.cardChanged(this);
  }

  private stepReps(set: number, by: number): void {
    this.e.reps[set] = Math.max(0, this.e.reps[set] + by);
    this.host.cardChanged(this);
  }

  private askWeight(): void {
    const before = this.e.weight < 0 ? '' : showNumber(this.e.weight);
    const input = numberField(`Weight in ${unit()}`, before, 'decimal');
    ask({
      title: `${this.e.name}, ${unit()}`,
      body: h('div', {}, input, text('Enter 0 for bodyweight, shown as BW.', 'note above')),
      yes: 'Set weight',
      action: () => {
        // Not edited: keep the exact weight and not the rounded one on screen.
        if (input.value === before && before !== '') return;
        const kg = parseWeight(input.value);
        if (kg === null) return toast("That isn't a weight. Nothing changed.");
        this.e.weight = kg;
        this.host.cardChanged(this);
      },
    });
  }
}
