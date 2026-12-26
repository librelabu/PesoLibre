/** Lets a card be slid to the left, to reveal the buttons behind it. */

import { h } from './dom';
import type { Action } from './dom';

/** A finger that moves this far sideways is sliding. */
const SLOP = 10;

/** The slide that shows its buttons now. There is only ever one. */
let open: Slide | null = null;

export function closeSlide(): void {
  open?.move(0);
  open = null;
}

/** One of the buttons behind a card. */
export const slideButton = (label: string, action: Action, deletes = false): HTMLElement =>
  h('button', { class: deletes ? 'solid delete' : 'solid', type: 'button', onclick: action }, label);

/** Puts the buttons behind the right side of a card. */
export function slidable(card: HTMLElement, ...buttons: HTMLElement[]): HTMLElement {
  return new Slide(card, buttons).el;
}

class Slide {
  readonly el: HTMLElement;
  private readonly behind: HTMLElement;
  /** Where the finger went down, while it is. */
  private start: { x: number; y: number; shift: number } | null = null;
  private sliding = false;
  /** What the finger did was meant for the slide, and not for what is on the card. */
  private handled = false;
  private shift = 0;

  constructor(
    private readonly card: HTMLElement,
    buttons: HTMLElement[],
  ) {
    this.behind = h('div', { class: 'behind' }, ...buttons);
    this.el = h('div', { class: 'slide' }, this.behind, card);
    this.el.addEventListener('pointerdown', (e) => this.down(e));
    this.el.addEventListener('pointermove', (e) => this.follow(e));
    this.el.addEventListener('pointerup', (e) => this.up(this.card.contains(e.target as Node)));
    this.el.addEventListener('pointercancel', () => this.up(false));
    // Letting go after sliding must not tap the card, and a tap on an open one only closes it.
    this.el.addEventListener('click', (e) => this.click(e), { capture: true });
  }

  move(shift: number): void {
    this.shift = shift;
    this.card.style.transform = shift === 0 ? '' : `translateX(${shift}px)`;
    this.behind.classList.toggle('shown', shift !== 0);
  }

  private down(e: PointerEvent): void {
    if (!e.isPrimary || e.button !== 0) return;
    this.sliding = false;
    this.handled = false;
    if (open && open !== this) closeSlide();
    this.start = { x: e.clientX, y: e.clientY, shift: this.shift };
  }

  private follow(e: PointerEvent): void {
    // The card may have been picked up to move it instead.
    if (!this.start || this.el.classList.contains('dragged')) return;
    const x = e.clientX - this.start.x;
    if (!this.sliding) {
      if (Math.abs(x) < SLOP || Math.abs(x) < Math.abs(e.clientY - this.start.y)) return;
      this.sliding = true;
      this.el.setPointerCapture(e.pointerId);
      this.card.classList.add('sliding');
    }
    this.move(Math.max(-this.width(), Math.min(0, this.start.shift + x)));
  }

  private up(onCard: boolean): void {
    const { start } = this;
    this.start = null;
    this.card.classList.remove('sliding');
    if (!start) return;
    if (!this.sliding) {
      this.handled = open === this && onCard;
      if (this.handled) closeSlide();
      return;
    }
    this.handled = true;
    // Far enough in the direction it was going.
    const went = this.shift - start.shift;
    const show = went < 0 ? went < -this.width() / 4 : start.shift < 0 && went < this.width() / 4;
    this.move(show ? -this.width() : 0);
    open = show ? this : null;
  }

  private width(): number {
    return this.behind.offsetWidth;
  }

  private click(e: Event): void {
    if (!this.handled) return;
    e.stopPropagation();
    e.preventDefault();
    this.handled = false;
  }
}
