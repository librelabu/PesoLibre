/** Lets the cards of a list be held and dragged to a new place. */

const HOLD_MS = 400;
/** A finger that moves further than this before the hold is scrolling. */
const SLOP = 10;
/** Near the top or bottom of the screen, the list scrolls along. */
const EDGE = 64;

interface Hooks {
  /** The card was picked up, or went past another one. */
  feel: (picked: boolean) => void;
  moved: (from: number, to: number) => void;
}

/** The cards must be next to each other in the scrolling element, in order. */
export function draggable(scroll: HTMLElement, cards: HTMLElement[], hooks: Hooks): void {
  if (cards.length < 2) return;
  cards.forEach((card, from) => {
    card.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) hold(e, e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    card.addEventListener('mousedown', (e) => {
      if (e.button === 0) hold(e, e.clientX, e.clientY);
    });

    function hold(start: Event, startX: number, startY: number): void {
      // Holding + or − doesn't pick up its card.
      if ((start.target as Element).closest('.round, input')) return;
      let drag: Drag | null = null;
      const timer = window.setTimeout(() => {
        drag = new Drag(scroll, cards, from, startY, hooks);
      }, HOLD_MS);

      const move = (e: TouchEvent | MouseEvent): void => {
        const at = 'touches' in e ? e.touches[0] : e;
        if (drag) {
          if (e.cancelable) e.preventDefault();
          drag.follow(at.clientY);
        } else if (Math.hypot(at.clientX - startX, at.clientY - startY) > SLOP) {
          stop(false);
        }
      };
      const up = (): void => stop(true);
      const cancel = (): void => stop(false);
      const stop = (drop: boolean): void => {
        clearTimeout(timer);
        for (const [name, listener] of listeners) document.removeEventListener(name, listener);
        if (!drag) return;
        ignoreNextClick();
        drag.end(drop);
      };
      const listeners = [
        ['touchmove', move],
        ['mousemove', move],
        ['touchend', up],
        ['mouseup', up],
        ['touchcancel', cancel],
      ] as [string, EventListener][];
      for (const [name, listener] of listeners) document.addEventListener(name, listener, { passive: false });
    }
  });
}

/** Letting go of a card must not also tap it. */
function ignoreNextClick(): void {
  const ignore = (e: Event): void => {
    e.stopPropagation();
    e.preventDefault();
  };
  document.addEventListener('click', ignore, { capture: true, once: true });
  setTimeout(() => document.removeEventListener('click', ignore, { capture: true }), 100);
}

class Drag {
  private to: number;
  private frame = 0;
  private readonly card: HTMLElement;
  private readonly tops: number[];
  private readonly heights: number[];
  /** Where in the card the finger is holding it. */
  private readonly grip: number;

  constructor(
    private readonly scroll: HTMLElement,
    private readonly cards: HTMLElement[],
    private readonly from: number,
    private touchY: number,
    private readonly hooks: Hooks,
  ) {
    this.to = from;
    this.card = cards[from];
    this.tops = cards.map((c) => c.offsetTop);
    this.heights = cards.map((c) => c.offsetHeight);
    this.grip = this.inList(touchY) - this.tops[from];
    this.card.classList.add('dragged');
    for (const c of cards) if (c !== this.card) c.classList.add('making-room');
    hooks.feel(true);
  }

  private inList(y: number): number {
    return y - this.scroll.getBoundingClientRect().top + this.scroll.scrollTop;
  }

  follow(y: number): void {
    this.touchY = y;
    const end = this.tops.length - 1;
    const height = this.heights[this.from];
    const lowest = this.tops[end] + this.heights[end] - height;
    const top = Math.max(this.tops[0], Math.min(this.inList(y) - this.grip, lowest));
    this.card.style.transform = `translateY(${top - this.tops[this.from]}px)`;

    const middle = (i: number): number => this.tops[i] + this.heights[i] / 2;
    let target = this.from;
    for (let i = this.from - 1; i >= 0; i--) if (top < middle(i)) target = i;
    for (let i = this.from + 1; i <= end; i++) if (top + height > middle(i)) target = i;
    if (target !== this.to) {
      this.to = target;
      this.hooks.feel(false);
      this.makeRoom();
    }
    cancelAnimationFrame(this.frame);
    if (this.edgeSpeed() !== 0) this.frame = requestAnimationFrame(() => this.scrollAlong());
  }

  private makeRoom(): void {
    // The height the card takes up, with the gap next to it.
    const { from, to, tops, heights } = this;
    const slot = from + 1 < tops.length ? tops[from + 1] - tops[from] : tops[from] + heights[from] - tops[from - 1] - heights[from - 1];
    this.cards.forEach((c, i) => {
      if (i === from) return;
      const shift = i > from && i <= to ? -slot : i < from && i >= to ? slot : 0;
      c.style.transform = shift ? `translateY(${shift}px)` : '';
    });
  }

  private edgeSpeed(): number {
    const area = this.scroll.getBoundingClientRect();
    if (this.touchY < area.top + EDGE) return (this.touchY - area.top - EDGE) / 6;
    if (this.touchY > area.bottom - EDGE) return (this.touchY - area.bottom + EDGE) / 6;
    return 0;
  }

  private scrollAlong(): void {
    const before = this.scroll.scrollTop;
    this.scroll.scrollTop += this.edgeSpeed();
    if (this.scroll.scrollTop !== before) this.follow(this.touchY);
  }

  end(drop: boolean): void {
    cancelAnimationFrame(this.frame);
    for (const c of this.cards) {
      c.classList.remove('dragged', 'making-room');
      c.style.transform = '';
    }
    if (drop && this.to !== this.from) this.hooks.moved(this.from, this.to);
  }
}
