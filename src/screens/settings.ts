import { AFTER_BACKUP, remindIn } from '../data/backup-reminder';
import { read } from '../data/format';
import type { Data, Layout } from '../data/model';
import { lastSession } from '../data/routine';
import { ALERT } from '../platform/platform';
import { findIcon, iconPicture, ICONS } from '../ui/app-icon';
import type { Icon } from '../ui/app-icon';
import { ask } from '../ui/dialog';
import { card, choices, deleteButton, h, link, pill, plain, text, toast } from '../ui/dom';
import { THEMES } from '../ui/themes';
import type { Theme } from '../ui/themes';
import { date, workouts } from '../ui/words';
import { saveBackup } from './backup';
import { Screen } from './screen';
import { aboutVersion } from './update';

export class SettingsScreen extends Screen {
  draw(): Node[] {
    return [
      this.mainHeader('Settings'),
      this.drawList(this.units(), this.restTimer(), this.backup(), this.layout(), this.themes(), this.icons(), aboutVersion(this.app), this.dangerZone()),
    ];
  }

  /** Changes a setting and shows it everywhere. */
  private set(part: Partial<Data>): void {
    Object.assign(this.data, part);
    this.app.applySettings();
    this.changed();
  }

  private units(): HTMLElement {
    const { pounds } = this.data;
    return card(
      h('h3', {}, 'Weight unit'),
      choices(
        pill('Kilograms', !pounds, () => this.set({ pounds: false })),
        pill('Pounds', pounds, () => this.set({ pounds: true })),
      ),
      text(
        `Switching converts every weight you've logged. The + and \u2212 buttons move by ${pounds ? '5 lb' : '2.5 kg'}.`,
        'note',
      ),
    );
  }

  private restTimer(): HTMLElement {
    const { rest } = this.app.platform;
    const { autoRest } = this.data;
    const choice = (label: string, alert: number): HTMLElement =>
      pill(label, rest.alert === alert, () => {
        rest.setAlert(alert);
        this.app.refresh();
      });
    return card(
      h('h3', {}, 'Start the rest timer'),
      choices(
        pill('After each set', autoRest, () => this.set({ autoRest: true })),
        pill('Myself', !autoRest, () => this.set({ autoRest: false })),
      ),
      h('h3', { class: 'next' }, 'When rest is over'),
      h(
        'div',
        { class: 'grid two' },
        choice('Sound', ALERT.SOUND),
        choice('Vibrate', ALERT.VIBRATE),
        choice('Both', ALERT.BOTH),
        choice('Silent', ALERT.SILENT),
      ),
      text(
        rest.inBackground
          ? 'You get a notification either way.'
          : 'Keep the app open while you rest. The screen stays on, and iPhones can only play the sound.',
        'note',
      ),
    );
  }

  private layout(): HTMLElement {
    const choice = (label: string, layout: Layout): HTMLElement =>
      pill(label, this.data.layout === layout, () => this.set({ layout }));
    return card(
      h('h3', {}, 'Layout'),
      h(
        'div',
        { class: 'grid two' },
        choice('Comfortable', 'comfortable'),
        choice('Compact', 'compact'),
        h('div', { class: 'wide' }, choice('Extra compact', 'dense')),
      ),
    );
  }

  private themes(): HTMLElement {
    const system = !THEMES.some((t) => t.id === this.data.theme);
    return card(
      h('h3', {}, 'Theme'),
      h(
        'div',
        { class: 'grid two' },
        h('div', { class: 'wide' }, pill('Match my phone', system, () => this.set({ theme: 'system' }))),
        ...THEMES.map((t) => this.themeChoice(t)),
      ),
    );
  }

  /** A theme's button, drawn in its own colours. */
  private themeChoice({ id, name, colors }: Theme): HTMLElement {
    const el = h(
      'button',
      {
        class: 'theme',
        type: 'button',
        'aria-label': `${name} theme`,
        'aria-pressed': String(this.data.theme === id),
        onclick: () => this.set({ theme: id }),
      },
      name,
      h('span', {}, ...[colors.ui, colors.accent, colors.sub].map(dot)),
    );
    el.style.background = colors.paper;
    el.style.color = colors.ink;
    return el;
  }

  private icons(): HTMLElement {
    const chosen = findIcon(this.data.icon);
    return card(
      h('h3', {}, 'App icon'),
      h(
        'div',
        { class: this.app.platform.roundIcons ? 'grid four round-icons' : 'grid four' },
        ...ICONS.map((icon) => this.iconChoice(icon, icon === chosen)),
      ),
      text(this.app.platform.iconNote(), 'note'),
    );
  }

  private iconChoice(icon: Icon, chosen: boolean): HTMLElement {
    const picture = h('img', { src: iconPicture(icon), alt: '' });
    picture.style.borderColor = icon.ring;
    const says = { 'aria-label': `${icon.name} icon`, 'aria-pressed': String(chosen) };
    return h('button', { class: 'app-icon', type: 'button', ...says, onclick: () => this.set({ icon: icon.id }) }, picture);
  }

  // ---- Backup ----

  private backup(): HTMLElement {
    const { reminders } = this.data;
    return card(
      h('h3', {}, 'Backup'),
      text('Keep a copy of your exercises, history and PRs, or bring one in from another phone.', 'note'),
      choices(
        plain('Save backup', () => void saveBackup(this.app)),
        plain('Import backup', () => void this.importBackup()),
      ),
      text('Remind me to save one', 'note above'),
      choices(
        pill('Every few weeks', reminders, () => this.set({ reminders: true })),
        pill('Never', !reminders, () => this.set({ reminders: false })),
      ),
      this.app.file.canUndoReplace() && link('Undo last import', () => this.confirmUndo()),
    );
  }

  private async importBackup(): Promise<void> {
    const text = await this.app.platform.importFile();
    if (text === null) return;
    try {
      this.confirmImport(read(text));
    } catch {
      toast("That file isn't a PesoLibre backup. Nothing changed.");
    }
  }

  private confirmImport(backup: Data): void {
    const last = lastSession(backup);
    const found = workouts(backup.history.length) + (last ? `, the latest from ${date(last.time)}` : '');
    ask({
      title: 'Replace with this backup?',
      body:
        `The backup has ${found}. It takes the place of the ${workouts(this.data.history.length)} and the exercises in ` +
        'the app now. You can undo this in Settings.',
      yes: 'Import',
      action: () => {
        remindIn(backup, AFTER_BACKUP, Date.now());
        if (!this.app.file.replace(backup)) return toast("There isn't enough space to import. Nothing changed.");
        this.reload(`Imported ${workouts(backup.history.length)}.`);
      },
    });
  }

  private confirmUndo(): void {
    ask({
      title: 'Undo the last import?',
      body: 'This brings back what the app had before it. Anything you logged since is lost.',
      yes: 'Undo import',
      action: () => {
        if (this.app.file.undoReplace()) this.reload('Import undone.');
        else toast("The import couldn't be undone.");
      },
    });
  }

  // ---- Danger zone ----

  private dangerZone(): HTMLElement {
    const box = card(
      h('h3', {}, 'Danger zone'),
      text('Deletes your routine, history, PRs and settings from this device, and starts again like new.', 'note'),
      deleteButton('Reset PesoLibre', () => this.confirmReset()),
    );
    box.classList.add('danger-zone');
    return box;
  }

  private confirmReset(): void {
    const { history } = this.data;
    ask({
      title: 'Delete everything and start again?',
      body:
        `This deletes your routine, your settings and ${history.length > 0 ? `all ${workouts(history.length)}` : 'your PRs'}. ` +
        'Save a backup first if you may want them later. You can undo it on the next screen, until you choose a new start.',
      yes: 'Delete everything',
      deletes: true,
      action: () => {
        if (!this.app.file.reset()) return toast("There isn't enough space to reset safely. Nothing changed.");
        this.reload('Everything was reset.');
      },
    });
  }

  private reload(message: string): void {
    this.place = 0;
    this.list.scrollTop = 0;
    this.app.reload();
    toast(message);
  }
}

function dot(color: string): HTMLElement {
  const el = h('i');
  el.style.background = color;
  return el;
}
