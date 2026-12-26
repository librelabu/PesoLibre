import type { App } from '../app';
import { card, choices, h, plain, solid, text, toast } from '../ui/dom';

/** A card that offers the new version, once it is there. */
export function updateReady(app: App): HTMLElement | null {
  const { updates } = app.platform;
  if (!updates?.ready) return null;
  return card(
    h('h3', {}, 'A new version is ready'),
    text('It takes a second, and your workouts stay as they are.', 'note'),
    choices(solid('Update', () => updates.install())),
  );
}

/** The version in Settings, with a way to look for a newer one where the app can do that itself. */
export function aboutVersion(app: App): HTMLElement {
  const { updates } = app.platform;
  const look = async (): Promise<void> => {
    toast('Looking for a new version.');
    try {
      const found = await updates?.look();
      if (!found) toast('You have the latest version.');
      else app.refresh();
    } catch {
      toast("Couldn't look for updates. Check your connection.");
    }
  };
  return (
    updateReady(app) ??
    card(
      h('h3', {}, 'About'),
      text(`PesoLibre ${APP_VERSION}`, 'note'),
      updates && choices(plain('Check for updates', () => void look())),
    )
  );
}
