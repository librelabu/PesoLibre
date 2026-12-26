import type { App } from '../app';
import type { Day } from '../data/model';
import { anyDone, deleteDay } from '../data/routine';
import { ask } from '../ui/dialog';
import { toast } from '../ui/dom';

/** Deletes a day and shows the ones that are left. The user can undo it for a moment. */
export function removeDay(app: App, day: Day): void {
  if (!canDelete(app, day)) return;
  app.undoable(`${day.name} deleted.`, () => {
    deleteDay(app.data, day);
    app.go(app.picker);
  });
}

/** Asks before deleting a day. */
export function confirmDeleteDay(app: App, day: Day): void {
  if (!canDelete(app, day)) return;
  ask({
    title: `Delete ${day.name}?`,
    body: 'Your past workouts, PRs and exercises stay. You can put its exercises on another day.',
    yes: 'Delete',
    deletes: true,
    action: () => removeDay(app, day),
  });
}

/** Says why when it can't be deleted. */
function canDelete({ data }: App, day: Day): boolean {
  const only = data.days.length === 1;
  const busy = anyDone(data) && data.day === day.id;
  if (only) toast('This is your only day. Add another one first.');
  else if (busy) toast('Log this workout first, or untick its sets.');
  return !only && !busy;
}
