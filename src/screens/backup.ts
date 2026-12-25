import type { App } from '../app';
import { AFTER_BACKUP, AFTER_LATER, remindIn, shouldRemind } from '../data/backup-reminder';
import { write } from '../data/format';
import { card, choices, h, link, plain, solid, text, toast } from '../ui/dom';

/** Lets the user keep a file with everything in it. */
export async function saveBackup(app: App): Promise<void> {
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  const saved = await app.platform.exportFile(`pesolibre-backup-${today}.json`, write(app.data, 2));
  if (saved === null) return;
  if (!saved) return toast("The backup wasn't saved. Try another folder.");
  remindAgain(app, AFTER_BACKUP);
  toast('Backup saved.');
}

function remindAgain(app: App, days: number): void {
  remindIn(app.data, days, Date.now());
  app.save();
  app.refresh();
}

/** A card that asks for a backup, once in a while. */
export function backupReminder(app: App): HTMLElement | null {
  if (!shouldRemind(app.data, Date.now())) return null;
  return card(
    h('h3', {}, 'Save a backup?'),
    text('Your workouts are only on this device. With a backup you can get them back if you lose it.', 'note'),
    choices(
      plain('Later', () => remindAgain(app, AFTER_LATER)),
      solid('Save backup', () => void saveBackup(app)),
    ),
    link("Don't remind me again", () => {
      app.data.reminders = false;
      app.save();
      app.refresh();
      toast('You can turn reminders on again in Settings.');
    }),
  );
}
