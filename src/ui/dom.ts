/** The building blocks every screen is made of. Their looks are in web/styles.css. */

type Child = Node | string | null | false | undefined;
type Props = { [name: string]: string | number | boolean | EventListener | undefined };

/** Makes an element. Props starting with "on" listen to an event, and the others are attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (typeof value === 'function') el.addEventListener(name.slice(2), value);
    else el.setAttribute(name, value === true ? '' : String(value));
  }
  append(el, children);
  return el;
}

export function append(el: Element, children: Child[]): void {
  for (const c of children) if (c) el.append(c);
}

const SVG = 'http://www.w3.org/2000/svg';

export function svg(tag: string, props: Record<string, string | number>, ...children: (Node | string)[]): SVGElement {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(props)) el.setAttribute(name, String(value));
  el.append(...children);
  return el;
}

const ICONS = {
  back: 'M14.5,5.5l-6.5,6.5l6.5,6.5',
  forward: 'M9.5,6l6,6l-6,6',
  check: 'M5,12.5l4.5,4.5l9.5,-10',
  up: 'M6,14.5l6,-6l6,6',
  down: 'M6,9.5l6,6l6,-6',
  trash: 'M4.5,7h15M9.5,7v-2.5h5v2.5M6.5,7l1,13h9l1,-13M10.2,11v5M13.8,11v5',
  minus: 'M6,12h12',
  plus: 'M6,12h12M12,6v12',
  today: 'M9,12h6M7,6.5v11M17,6.5v11M4,9v6M20,9v6',
  history: 'M4,4v16h16M8.5,16v-4M13,16v-9M17.5,16v-6',
  settings: 'M4,7h9M17,7h3M4,17h3M11,17h9M15,5v4M9,15v4',
} as const;

export type IconName = keyof typeof ICONS;

export const icon = (name: IconName): SVGElement =>
  svg('svg', { viewBox: '0 0 24 24', class: `icon ${name}`, 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] }));

export type Action = () => void;

export const text = (value: string, style = ''): HTMLElement => h('div', { class: style }, value);

export const row = (...children: Child[]): HTMLElement => h('div', { class: 'row' }, ...children);

export const card = (...children: Child[]): HTMLElement => h('div', { class: 'card' }, ...children);

export const heading = (name: string): HTMLElement => h('h2', {}, name);

/** Quiet text button. */
export const link = (label: string, action: Action): HTMLButtonElement =>
  h('button', { class: 'link', type: 'button', onclick: action }, label);

/** The one main action of a screen or a dialog. */
export const solid = (label: string, action: Action, says?: string): HTMLButtonElement =>
  h('button', { class: 'solid', type: 'button', onclick: action, 'aria-label': says }, label);

/** A choice that is on or off. */
export const pill = (label: string, on: boolean, action: Action, says?: string): HTMLButtonElement =>
  h('button', { class: 'pill', type: 'button', onclick: action, 'aria-pressed': String(on), 'aria-label': says }, label);

/** A button next to others that isn't a choice. */
export const plain = (label: string, action: Action): HTMLButtonElement =>
  h('button', { class: 'pill', type: 'button', onclick: action }, label);

/** A red button for what can't easily be brought back. */
export const deleteButton = (label: string, action: Action): HTMLButtonElement =>
  h('button', { class: 'pill delete', type: 'button', onclick: action }, label);

export const iconButton = (name: IconName, says: string, action: Action): HTMLButtonElement =>
  h('button', { class: 'round', type: 'button', onclick: action, 'aria-label': says }, icon(name));

export function deleteIcon(says: string, action: Action): HTMLButtonElement {
  const button = iconButton('trash', says, action);
  button.classList.add('delete');
  return button;
}

/** Buttons of the same width next to each other. */
export const choices = (...buttons: Child[]): HTMLElement => h('div', { class: 'choices' }, ...buttons);

/** A card where each row opens something. */
export function openRow(says: string, action: Action, ...children: Child[]): HTMLElement {
  return h('button', { class: 'open-row', type: 'button', onclick: action, 'aria-label': says }, ...children);
}

/** A row in a card that can be ticked. */
export const checkRow = (label: string, on: boolean, toggle: Action): HTMLElement =>
  h(
    'button',
    { class: 'open-row check', type: 'button', role: 'checkbox', 'aria-checked': String(on), onclick: toggle },
    h('span', {}, label),
    h('span', { class: 'box' }, icon('check')),
  );

/** Something on the left and its value on the right. */
export const resultRow = (left: string, right: string): HTMLElement =>
  h('div', { class: 'result' }, h('span', {}, left), h('span', { class: 'sub' }, right));

/** A thin bar. The share goes from 0 to 1. */
export function bar(share: number, style = ''): HTMLElement {
  const fill = h('i');
  const el = h('div', { class: `bar ${style}`, 'aria-hidden': 'true' }, fill);
  setBar(el, share);
  return el;
}

export function setBar(el: HTMLElement, share: number): void {
  const fill = el.firstElementChild as HTMLElement;
  fill.style.width = `${Math.max(0, Math.min(1, share)) * 100}%`;
  fill.hidden = share <= 0;
}

/** Saves the name on every change, but never an empty one. */
export function nameField(says: string, value: string, save: (name: string) => void): HTMLInputElement {
  const input = h('input', { 'aria-label': says, value, autocapitalize: 'sentences', autocomplete: 'off', maxlength: 80 });
  input.addEventListener('input', () => {
    const typed = input.value.trim();
    if (typed) save(typed);
  });
  return input;
}

export function numberField(says: string, value: string, mode: 'decimal' | 'numeric'): HTMLInputElement {
  const input = h('input', { 'aria-label': says, value, inputmode: mode, autocomplete: 'off', maxlength: 8 });
  input.addEventListener('focus', () => input.select());
  return input;
}

let toastTimer = 0;

/** A bar below the list with the way out. Everything is saved already, but this makes that clear. */
export const saveBar = (label: string, action: Action): HTMLElement => h('footer', { class: 'save-bar' }, solid(label, action));

/** A short message at the bottom that goes away by itself. */
export function toast(message: string, millis = 3000): void {
  const el = document.getElementById('toast') as HTMLElement;
  el.textContent = message;
  // Above whatever is below the list, such as the tabs or the rest timer.
  const list = document.querySelector('main');
  if (list) document.body.style.setProperty('--below-list', `${window.innerHeight - list.getBoundingClientRect().bottom}px`);
  el.classList.add('shown');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(hideToast, millis);
}

export const hideToast = (): void => document.getElementById('toast')?.classList.remove('shown');
