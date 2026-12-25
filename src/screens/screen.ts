import type { App } from '../app';
import type { Data } from '../data/model';
import { h, iconButton } from '../ui/dom';

/** One full screen of the app. It is drawn again on every change, and kept so it remembers its place. */
export abstract class Screen {
  /** The main screens have tabs. Ones opened from them don't. */
  readonly hasTabs: boolean = true;
  /** How far down it was scrolled when it was last shown. */
  protected place = 0;
  /** The scrolling part. */
  protected list: HTMLElement = h('main');

  constructor(protected readonly app: App) {}

  protected get data(): Data {
    return this.app.data;
  }

  /** The header, then the list, then anything that stays below it. */
  abstract draw(): Node[];

  /** Called once it is on the page and has a size. */
  shown(): void {
    this.list.scrollTop = this.place;
  }

  leave(): void {
    this.place = this.list.scrollTop;
  }

  canGoBack(): boolean {
    return true;
  }

  back(): boolean {
    this.app.go(this.app.picker);
    return true;
  }

  /** The title of a main screen, with the name of the app above it. */
  protected mainHeader(title: string, extra?: Node): HTMLElement {
    return h(
      'header',
      {},
      h('div', { class: 'wordmark' }, 'pesolibre.'),
      h('div', { class: 'title' }, h('h1', {}, title), extra),
    );
  }

  /** The title of a screen that was opened from another one. */
  protected backHeader(title: string, extra?: Node): HTMLElement {
    return h(
      'header',
      {},
      h(
        'div',
        { class: 'title with-back' },
        iconButton('back', 'Back', () => this.app.back()),
        h('h1', {}, title),
        extra,
      ),
    );
  }

  protected drawList(...children: (Node | null | false)[]): HTMLElement {
    this.list = h('main', {}, ...children);
    return this.list;
  }

  /** Saves a change and shows it. */
  protected changed(): void {
    this.app.save();
    this.app.refresh();
  }
}
