import { read, write } from './data/format';
import type { Data } from './data/model';
import { newData } from './data/routine';
import type { Platform } from './platform/platform';

const FILE = 'workout';
/** What the app held before the last import, so the import can be undone. */
const BEFORE_IMPORT = 'before-import';

/** What the app held before it was reset, until a new start is chosen. */
const BEFORE_RESET = 'before-reset';

/** Where the data is kept between visits, and how it is replaced by a backup. */
export class DataFile {
  data: Data;

  constructor(private readonly platform: Platform) {
    this.data = this.open();
  }

  private open(): Data {
    const text = this.platform.load(FILE);
    if (text === null) return newData();
    try {
      return read(text);
    } catch {
      // Keep the unreadable data so it can be recovered, and start again.
      if (this.platform.save(`damaged-${Date.now()}`, text)) this.platform.remove(FILE);
      return newData();
    }
  }

  reload(): void {
    this.data = this.open();
  }

  save(): boolean {
    return this.platform.save(FILE, write(this.data));
  }

  /** Nothing was saved yet, so this is a new user. */
  isNew(): boolean {
    return this.platform.load(FILE) === null;
  }

  /** Puts a backup in the place of the data. False if there was no space. */
  replace(data: Data): boolean {
    if (!this.platform.save(BEFORE_IMPORT, write(this.data))) return false;
    return this.platform.save(FILE, write(data));
  }

  /** Makes this a new user again. False if there was no space to keep a copy, and then nothing changes. */
  reset(): boolean {
    if (!this.platform.save(BEFORE_RESET, write(this.data))) return false;
    this.platform.rest.stop();
    this.platform.remove(FILE);
    return true;
  }

  canUndoReset(): boolean {
    return this.platform.load(BEFORE_RESET) !== null;
  }

  undoReset(): boolean {
    const text = this.platform.load(BEFORE_RESET);
    if (text === null || !this.platform.save(FILE, text)) return false;
    this.platform.remove(BEFORE_RESET);
    return true;
  }

  /** Once a new start is saved, nothing from before the reset stays. */
  finishReset(): void {
    if (!this.canUndoReset()) return;
    this.platform.remove(BEFORE_RESET);
    this.platform.remove(BEFORE_IMPORT);
    this.platform.rest.reset();
  }

  canUndoReplace(): boolean {
    return this.platform.load(BEFORE_IMPORT) !== null;
  }

  undoReplace(): boolean {
    const text = this.platform.load(BEFORE_IMPORT);
    if (text === null || !this.platform.save(FILE, text)) return false;
    this.platform.remove(BEFORE_IMPORT);
    return true;
  }
}
