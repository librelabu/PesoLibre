import { h, link } from './dom';
import type { Action } from './dom';

interface Question {
  title: string;
  /** A message, or fields. The first field gets the keyboard. */
  body: string | HTMLElement;
  yes: string;
  no?: string;
  /** The answer deletes something, so its button is red. */
  deletes?: boolean;
  action: Action;
}

let open: HTMLDialogElement | null = null;

/** Asks before acting. Tapping outside is a no. */
export function ask({ title, body, yes, no = 'Cancel', deletes = false, action }: Question): void {
  closeDialog();
  const form = h(
    'form',
    {},
    h('h2', {}, title),
    h('div', { class: 'dialog-body' }, body),
    h('div', { class: 'dialog-buttons' }, link(no, closeDialog), h('button', { class: deletes ? 'solid delete' : 'link', type: 'submit' }, yes)),
  );
  const dialog = h('dialog', { 'aria-label': title }, form);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    closeDialog();
    action();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeDialog();
  });
  dialog.addEventListener('close', () => {
    if (open === dialog) open = null;
    dialog.remove();
  });
  document.body.append(dialog);
  open = dialog;
  dialog.showModal();
  const field = form.querySelector('input');
  if (field) field.focus();
  else form.querySelector<HTMLElement>('[type=submit]')?.focus({ preventScroll: true });
}

/** False if there was none. */
export function closeDialog(): boolean {
  if (!open) return false;
  open.close();
  open = null;
  return true;
}
