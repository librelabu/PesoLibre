import type { Rest } from '../platform/platform';
import { bar, h, iconButton, setBar, solid, text } from '../ui/dom';
import { clock } from '../ui/words';

const STEP = 15;

/** The rest timer at the bottom of a workout. */
export class RestBar {
  readonly el = h('footer', { class: 'rest' });
  private time = text('', 'clock');
  private share = bar(1);
  private timer = 0;

  constructor(private readonly rest: Rest) {}

  /** Stops redrawing. The countdown itself goes on. */
  pause(): void {
    clearTimeout(this.timer);
  }

  /** Shows the countdown, or the usual rest length when none is running. */
  update(): void {
    this.pause();
    const { rest } = this;
    const running = rest.left() > 0;
    this.time = text(clock(running ? rest.left() : rest.seconds * 1000), running ? 'clock running' : 'clock');
    this.share = bar(rest.share());
    const toggle = (): void => {
      if (rest.left() > 0) rest.stop();
      else rest.start(rest.seconds * 1000);
      this.update();
    };
    const buttons = h(
      'div',
      { class: 'row' },
      h('strong', { class: 'if-fits' }, h('span', {}, 'Rest')),
      iconButton('minus', '15 seconds less', () => this.change(-STEP)),
      this.time,
      iconButton('plus', '15 seconds more', () => this.change(STEP)),
      solid(running ? 'Stop' : 'Start', toggle, running ? 'Stop rest timer' : 'Start rest timer'),
    );
    this.el.replaceChildren(buttons, ...(running ? [this.share] : []));
    if (running) this.tick();
  }

  private tick(): void {
    const left = this.rest.left();
    if (left === 0) return this.update();
    this.time.textContent = clock(left);
    setBar(this.share, this.rest.share());
    this.timer = window.setTimeout(() => this.tick(), ((left - 1) % 1000) + 1);
  }

  /** Changes the running countdown, or the usual rest length when none is running. */
  private change(seconds: number): void {
    const { rest } = this;
    const left = rest.left();
    if (left === 0) rest.setSeconds(rest.seconds + seconds);
    else if (left + seconds * 1000 <= 0) rest.stop();
    else rest.start(left + seconds * 1000);
    this.update();
  }
}
