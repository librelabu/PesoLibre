import { AFTER_BACKUP, remindIn } from '../data/backup-reminder';
import type { Data } from '../data/model';
import { useFullBodyPlan } from '../data/plans';
import { read } from '../data/format';
import { card, choices, h, heading, icon, link, openRow, pill, text, toast } from '../ui/dom';
import type { Action } from '../ui/dom';
import { workouts } from '../ui/words';
import { Screen } from './screen';

/** The first thing a new user sees: how do they want to start? Nothing is saved until they choose. */
export class WelcomeScreen extends Screen {
  readonly hasTabs = false;

  canGoBack(): boolean {
    return false;
  }

  back(): boolean {
    return false;
  }

  draw(): Node[] {
    const { pounds } = this.data;
    const unit = (label: string, value: boolean): HTMLElement =>
      pill(label, pounds === value, () => {
        this.data.pounds = value;
        this.app.applySettings();
        this.app.refresh();
      });
    return [
      this.mainHeader('Welcome'),
      this.drawList(
        text('Log your sets, see what you lifted last time and keep track of your PRs.', 'hint'),
        card(h('h3', {}, 'Weight unit'), choices(unit('Kilograms', false), unit('Pounds', true))),
        heading('How do you want to start?'),
        h(
          'div',
          { class: 'card rows' },
          choice('Use a ready-made plan', 'Three full-body days. You add your weights and can change anything.', () => this.usePlan()),
          choice('Build my own', 'Start with an empty day and add your exercises.', () => this.buildOwn()),
          choice('Import a backup', 'Bring your routine and history from another device.', () => void this.importBackup()),
        ),
        this.app.file.canUndoReset() && link('Undo the reset', () => this.undoReset()),
        text('No account needed. Everything stays on this device.', 'note center'),
      ),
    ];
  }

  private save(): void {
    this.app.save();
    if (!this.app.file.isNew()) this.app.file.finishReset();
  }

  private undoReset(): void {
    if (!this.app.file.undoReset()) return toast("The reset couldn't be undone.");
    this.app.reload();
    toast('Everything is back.');
  }

  private usePlan(): void {
    useFullBodyPlan(this.data);
    this.save();
    this.app.go(this.app.picker);
  }

  private buildOwn(): void {
    this.save();
    this.app.startWorkout(this.data.days[0]);
  }

  private async importBackup(): Promise<void> {
    const file = await this.app.platform.importFile();
    if (file === null) return;
    let backup: Data;
    try {
      backup = read(file);
    } catch {
      return toast("That file isn't a PesoLibre backup. Nothing changed.");
    }
    remindIn(backup, AFTER_BACKUP, Date.now());
    this.app.file.data = backup;
    this.save();
    this.app.reload();
    toast(`Imported ${workouts(backup.history.length)}.`);
  }
}

const choice = (title: string, about: string, action: Action): HTMLElement =>
  openRow(`${title}. ${about}`, action, h('div', { class: 'name' }, h('strong', {}, title), text(about, 'note')), icon('forward'));
