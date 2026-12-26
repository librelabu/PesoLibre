import type { Entry, Session } from '../data/model';
import { UNKNOWN } from '../data/model';
import { addPastSet, correctReps, correctWeight, removeEntry, removePastSet } from '../data/past-workouts';
import { dayName, isTimed, MAX_SETS } from '../data/routine';
import { parseWeight, showNumber, unit } from '../data/units';
import { ask } from '../ui/dialog';
import { deleteIcon, h, link, numberField, row, saveBar, text, toast } from '../ui/dom';
import { countedIn, date } from '../ui/words';
import { Screen } from './screen';

const MAX_REPS = 9999;

/** Corrects a finished workout. */
export class PastWorkoutScreen extends Screen {
  readonly hasTabs = false;
  private time = 0;

  open(session: Session): void {
    this.time = session.time;
    this.place = 0;
  }

  back(): boolean {
    this.app.go(this.app.history);
    return true;
  }

  /** A number that is still being typed is kept too. */
  leave(): void {
    (document.activeElement as HTMLElement | null)?.blur();
    super.leave();
  }

  draw(): Node[] {
    const session = this.data.history.find((s) => s.time === this.time);
    if (!session) return [this.backHeader('Edit workout'), this.drawList(text('This workout was deleted.', 'hint'))];
    return [
      this.backHeader('Edit workout'),
      this.drawList(
        text(`${date(session.time)}, ${dayName(this.data, session)}. Your PRs and charts follow what you change.`, 'hint'),
        ...session.entries.map((entry) => this.entryCard(session, entry)),
      ),
      saveBar('Save changes', () => this.back()),
    ];
  }

  private entryCard(session: Session, entry: Entry): HTMLElement {
    const { name, reps } = entry;
    return h(
      'div',
      { class: 'card past' },
      row(
        h('strong', { class: 'name exercise-name' }, name),
        deleteIcon(`Delete ${name} from this workout`, () => this.confirmRemove(session, entry)),
      ),
      field(`Weight in ${unit()}`, this.weightField(entry)),
      text(isTimed(this.data, entry) ? 'Seconds of each set' : 'Reps of each set', 'note'),
      h('div', { class: 'grid three-even' }, ...reps.map((_, set) => this.repsField(entry, set))),
      row(
        reps.length < MAX_SETS && link('Add set', () => this.change(() => addPastSet(entry))),
        reps.length > 1 && link('Remove last set', () => this.change(() => removePastSet(entry))),
      ),
    );
  }

  private change(action: () => void): void {
    // First keep what is being typed, because drawing again would lose it.
    (document.activeElement as HTMLElement | null)?.blur();
    action();
    this.changed();
  }

  private weightField(entry: Entry): HTMLInputElement {
    const shown = (): string => (entry.weight === UNKNOWN ? '' : showNumber(entry.weight));
    const input = numberField(`${entry.name}, weight in ${unit()}`, shown(), 'decimal');
    input.addEventListener('change', () => {
      const kg = parseWeight(input.value);
      if (kg === null) toast("That isn't a weight. Nothing changed.");
      // Not edited: keep the exact weight and not the rounded one on screen.
      else if (input.value !== shown()) correctWeight(this.data, entry, kg);
      this.app.save();
      input.value = shown();
    });
    return input;
  }

  private repsField(entry: Entry, set: number): HTMLInputElement {
    const counts = countedIn(isTimed(this.data, entry));
    const shown = (): string => (entry.reps[set] === UNKNOWN ? '' : String(entry.reps[set]));
    const input = numberField(`${entry.name}, set ${set + 1}, ${counts}`, shown(), 'numeric');
    input.addEventListener('change', () => {
      const typed = input.value.trim();
      if (!/^\d+$/.test(typed)) toast(`That isn't a number of ${counts}. Nothing changed.`);
      else correctReps(this.data, entry, set, Math.min(Number(typed), MAX_REPS));
      this.app.save();
      input.value = shown();
    });
    return input;
  }

  private confirmRemove(session: Session, entry: Entry): void {
    if (session.entries.length === 1) return toast('This is its only exercise. Delete the workout in History instead.');
    ask({
      title: `Delete ${entry.name} from this workout?`,
      body: 'Your other workouts and your routine stay as they are.',
      yes: 'Delete',
      deletes: true,
      action: () =>
        this.app.undoable(`${entry.name} deleted from this workout.`, () => {
          removeEntry(session, entry);
          this.app.refresh();
        }),
    });
  }
}

const field = (label: string, input: HTMLElement): HTMLElement => h('label', { class: 'field' }, text(label, 'note'), input);
