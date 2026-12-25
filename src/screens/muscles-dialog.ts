import type { Exercise } from '../data/model';
import { allMuscles, allRoles, MUSCLES, musclesOf, ROLES } from '../data/muscles';
import type { Muscle, Muscles } from '../data/muscles';
import { ask } from '../ui/dialog';
import { choices, h, pill } from '../ui/dom';

const same = (a: Muscles, b: Muscles): boolean => allMuscles.every((m) => a[m] === b[m]);

/** Lets the user say which muscles an exercise works. */
export function askMuscles(e: Exercise, changed: () => void): void {
  const chosen = { ...musclesOf(e) };

  function group(m: Muscle): HTMLElement {
    const el = h('div', { class: 'muscle' });
    const draw = (): void => {
      const roles = allRoles.map((role) => {
        const on = chosen[m] === role;
        const label = ROLES[role].label;
        return pill(
          label,
          on,
          () => {
            if (on) delete chosen[m];
            else chosen[m] = role;
            draw();
          },
          `${MUSCLES[m]}, ${label.toLowerCase()}`,
        );
      });
      el.replaceChildren(h('strong', {}, MUSCLES[m]), choices(...roles));
    };
    draw();
    return el;
  }

  ask({
    title: `Muscles for ${e.name}`,
    body: h('div', {}, ...allMuscles.map(group)),
    yes: 'Save',
    action: () => {
      // Saved without a change, it still goes by the name.
      if (e.chosenMuscles || !same(chosen, musclesOf(e))) e.chosenMuscles = chosen;
      changed();
    },
  });
}
