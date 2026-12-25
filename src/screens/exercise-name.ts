import type { Exercise } from '../data/model';
import { guessMuscles } from '../data/muscle-guide';
import { listMuscles, MUSCLES } from '../data/muscles';
import { NEW_NAME } from '../data/routine';
import { suggest } from '../data/suggestions';
import { h, nameField, text } from '../ui/dom';

/** The field for an exercise's name, with known exercises to pick from while typing. */
export function exerciseName(e: Exercise, changed: () => void): HTMLElement[] {
  const options = h('div', { class: 'suggestions', role: 'group', 'aria-label': 'Suggestions' });

  const save = (name: string): void => {
    e.name = name;
    changed();
  };
  const pick = (name: string): void => {
    field.value = name;
    options.replaceChildren();
    save(name);
    field.blur();
  };
  const option = (name: string): HTMLElement => {
    const muscles = listMuscles(guessMuscles(name)).map(([m]) => MUSCLES[m]).join(', ');
    return h(
      'button',
      { type: 'button', 'aria-label': `${name}. ${muscles}`, onclick: () => pick(name) },
      h('strong', {}, name),
      text(muscles, 'note'),
    );
  };

  const field = nameField('Exercise name', e.name === NEW_NAME ? '' : e.name, save);
  field.placeholder = 'For example, Hip thrust';
  field.addEventListener('input', () => options.replaceChildren(...suggest(field.value).map(option)));
  field.addEventListener('keydown', (key) => {
    if (key.key !== 'Enter') return;
    options.replaceChildren();
    field.blur();
  });
  return [text('Name', 'note'), field, options];
}
