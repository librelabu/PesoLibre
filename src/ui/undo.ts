import { h, hideToast, toast } from './dom';
import type { Action } from './dom';

const SHOWN_MS = 6000;

let button: HTMLElement | null = null;
let timer = 0;

/** Says what happened, with a button at the bottom right to take it back. It goes away by itself. */
export function offerUndo(message: string, undo: Action): void {
  hideUndo();
  toast(message, SHOWN_MS);
  const act = (): void => {
    hideUndo();
    undo();
  };
  button = h('button', { class: 'solid undo', type: 'button', onclick: act }, 'Undo');
  document.body.append(button);
  document.body.classList.add('can-undo');
  timer = window.setTimeout(hideUndo, SHOWN_MS);
}

export function hideUndo(): void {
  if (!button) return;
  clearTimeout(timer);
  hideToast();
  button.remove();
  button = null;
  document.body.classList.remove('can-undo');
}
