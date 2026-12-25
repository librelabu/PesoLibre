import type { App } from '../app';
import type { Day } from '../data/model';
import { anyDone, deleteDay } from '../data/routine';
import { ask } from '../ui/dialog';
import { toast } from '../ui/dom';

/** Asks before deleting a day, then shows the days that are left. */
export function confirmDeleteDay(app: App, day: Day): void {
  const { data } = app;
  if (data.days.length === 1) return toast('This is your only day. Add another one first.');
  if (anyDone(data) && data.day === day.id) return toast('Log this workout first, or untick its sets.');
  ask({
    title: `Delete ${day.name}?`,
    body: 'Your past workouts, PRs and exercises stay. You can put its exercises on another day.',
    yes: 'Delete',
    deletes: true,
    action: () => {
      deleteDay(data, day);
      app.save();
      app.go(app.picker);
    },
  });
}
