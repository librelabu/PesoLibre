import { DataFile } from './data-file';
import { read, write } from './data/format';
import { UNKNOWN } from './data/model';
import type { Data, Day, Exercise, Session } from './data/model';
import type { Muscle } from './data/muscles';
import { addExercise, anyDone, NEW_NAME } from './data/routine';
import { usePounds } from './data/units';
import type { Platform } from './platform/platform';
import { DayScreen } from './screens/day';
import { EveryDayScreen } from './screens/every-day';
import { ExerciseScreen } from './screens/exercise';
import { HistoryScreen } from './screens/history';
import { MuscleScreen } from './screens/muscle';
import { PastWorkoutScreen } from './screens/past-workout';
import { PickerScreen } from './screens/picker';
import type { Screen } from './screens/screen';
import { SettingsScreen } from './screens/settings';
import { WelcomeScreen } from './screens/welcome';
import { WorkoutScreen } from './screens/workout';
import { findIcon } from './ui/app-icon';
import { closeDialog } from './ui/dialog';
import { closeSlide } from './ui/slide';
import { hideUndo, offerUndo } from './ui/undo';
import { h, icon, toast } from './ui/dom';
import type { IconName } from './ui/dom';
import { findTheme, wearTheme } from './ui/themes';

/** Holds the data and moves between the screens. Each screen draws itself. */
export class App {
  readonly file: DataFile;
  private readonly root = document.getElementById('app') as HTMLElement;

  readonly welcome = new WelcomeScreen(this);
  readonly picker = new PickerScreen(this);
  readonly day = new DayScreen(this);
  readonly pastWorkout = new PastWorkoutScreen(this);
  readonly everyDay = new EveryDayScreen(this);
  readonly workout = new WorkoutScreen(this);
  readonly history = new HistoryScreen(this);
  readonly muscle = new MuscleScreen(this);
  readonly exercise = new ExerciseScreen(this);
  readonly settings = new SettingsScreen(this);
  private screen: Screen = this.picker;

  constructor(readonly platform: Platform) {
    this.file = new DataFile(platform);
  }

  get data(): Data {
    return this.file.data;
  }

  start(): void {
    if (this.file.isNew()) this.screen = this.welcome;
    else if (this.data.startedAt !== 0) this.screen = this.workout;
    this.applySettings();
    this.platform.onBack(
      () => this.back(),
      () => this.screen.canGoBack(),
    );
    document.addEventListener('click', (e) => {
      if ((e.target as Element).closest('button')) this.platform.feel(false);
    });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.applySettings());
    // The app is open in another tab too, and something changed there.
    window.addEventListener('storage', () => this.reload());
    // The countdown stands still while the page is hidden.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.screen === this.workout) this.workout.resume();
    });
    this.platform.updates?.onReady(() => {
      // Not in the middle of a workout.
      if (this.screen === this.picker || this.screen === this.settings) this.refresh();
    });
    this.show();
    this.workout.askAboutForgotten();
  }

  /** Writes the data after a change. */
  save(): void {
    hideUndo();
    if (!this.file.save()) toast("There's no space left to save this.");
  }

  /** Makes a change that the user can take back for a moment, until something else changes. */
  undoable(message: string, change: () => void): void {
    const before = write(this.data);
    const from = this.screen;
    change();
    this.save();
    offerUndo(message, () => {
      this.file.data = read(before);
      this.save();
      if (this.screen === from) this.refresh();
      else this.go(from);
      toast('Undone.');
    });
  }

  /** Starts again with the data as it was saved. */
  reload(): void {
    hideUndo();
    this.file.reload();
    this.screen = this.data.startedAt !== 0 && this.screen === this.workout ? this.workout : this.topScreen();
    this.applySettings();
    this.show();
  }

  private topScreen(): Screen {
    if (this.file.isNew()) return this.welcome;
    return this.screen.hasTabs && this.screen !== this.workout ? this.screen : this.picker;
  }

  applySettings(): void {
    usePounds(this.data.pounds);
    document.body.classList.toggle('compact', this.data.layout !== 'comfortable');
    document.body.classList.toggle('dense', this.data.layout === 'dense');
    const theme = findTheme(this.data.theme, this.platform.phoneIsDark());
    wearTheme(theme);
    this.platform.showTheme(theme);
    this.platform.showIcon(findIcon(this.data.icon).id);
  }

  // ---- Moving between screens ----

  go(screen: Screen): void {
    // Opening another day or exercise from the same screen starts at its own place.
    if (screen !== this.screen) {
      this.screen.leave();
      hideUndo();
    }
    this.screen = screen;
    this.show();
  }

  /** Draws the current screen again without losing the place in it. */
  refresh(): void {
    this.screen.leave();
    this.show();
  }

  /** Goes one step back. False when there is nowhere to go, which leaves the app. */
  back(): boolean {
    return closeDialog() || this.screen.back();
  }

  openExercise(id: number): void {
    this.exercise.open(id, this.screen);
    this.go(this.exercise);
  }

  /** Adds an exercise to a day, or to every day, and opens it to give it a name. */
  newExercise(day: Day | 'every'): Exercise {
    const e = addExercise(this.data, NEW_NAME, [UNKNOWN, UNKNOWN, UNKNOWN]);
    if (day === 'every') e.every = true;
    else e.days = [day.id];
    this.save();
    this.openExercise(e.id);
    return e;
  }

  openMuscle(muscle: Muscle): void {
    this.muscle.open(muscle);
    this.go(this.muscle);
  }

  openPastWorkout(session: Session): void {
    this.pastWorkout.open(session);
    this.go(this.pastWorkout);
  }

  openDay(day: Day, isNew = false): void {
    const inWorkout = this.screen === this.workout;
    this.day.open(day.id, inWorkout ? this.workout : this.picker, isNew);
    this.picker.editing = !inWorkout;
    this.go(this.day);
  }

  openEveryDay(): void {
    this.everyDay.open(this.screen);
    this.go(this.everyDay);
  }

  startWorkout(day: Day): void {
    this.data.day = day.id;
    this.save();
    this.workout.reset();
    this.go(this.workout);
  }

  private show(): void {
    const { screen } = this;
    closeSlide();
    this.root.replaceChildren(...screen.draw(), ...(screen.hasTabs ? [this.tabs()] : []));
    screen.shown();
    this.platform.screenChanged();
  }

  private tabs(): HTMLElement {
    const tab = (label: string, name: IconName, on: boolean, screen: () => Screen): HTMLElement =>
      h(
        'button',
        { class: 'tab', type: 'button', 'aria-current': on ? 'page' : undefined, onclick: () => this.go(screen()) },
        icon(name),
        label,
      );
    const today = this.screen === this.picker || this.screen === this.workout;
    return h(
      'nav',
      {},
      tab('Today', 'today', today, () => (anyDone(this.data) ? this.workout : this.picker)),
      tab('History', 'history', this.screen === this.history, () => this.history),
      tab('Settings', 'settings', this.screen === this.settings, () => this.settings),
    );
  }
}
