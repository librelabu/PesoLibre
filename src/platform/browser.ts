/** A phone or computer browser, or the app on an iPhone's home screen. */

import { h } from '../ui/dom';
import type { Theme } from '../ui/themes';
import { BrowserRest } from './browser-rest';
import type { Platform } from './platform';

const PREFIX = 'pesolibre-';

function save(name: string, text: string): boolean {
  try {
    localStorage.setItem(PREFIX + name, text);
    return true;
  } catch {
    return false;
  }
}

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const a = h('a', { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** An app on an iPhone's home screen can't download, but it can share to Files. */
async function share(file: File): Promise<boolean | null> {
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (e) {
    return (e as Error).name === 'AbortError' ? null : false;
  }
}

const isApple = (): boolean => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

function pickFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', hidden: true });
    const done = (text: string | null): void => {
      input.remove();
      resolve(text);
    };
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (file) file.text().then(done, () => done(''));
      else done(null);
    });
    input.addEventListener('cancel', () => done(null));
    document.body.append(input);
    input.click();
  });
}

export function browserPlatform(): Platform {
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let canGoBack: () => boolean = () => false;
  // Ask the browser not to clear the data when space runs low.
  void navigator.storage?.persist?.();
  return {
    rest: new BrowserRest(),
    load: (name) => localStorage.getItem(PREFIX + name),
    save,
    remove: (name) => localStorage.removeItem(PREFIX + name),
    feel: (strong) => void navigator.vibrate?.(strong ? 25 : 8),
    phoneIsDark: () => dark.matches,
    showTheme({ colors }: Theme) {
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', colors.bg);
    },
    async exportFile(name, text) {
      const file = new File([text], name, { type: 'application/json' });
      if (isApple() && navigator.canShare?.({ files: [file] })) return share(file);
      download(file);
      return true;
    },
    importFile: pickFile,
    /** Keeps one extra step in the browser's history while there is a screen to go back to. */
    onBack(back, can) {
      canGoBack = can;
      window.addEventListener('popstate', () => {
        if (canGoBack()) back();
        this.screenChanged();
      });
    },
    screenChanged() {
      const inside = history.state === 'inside';
      if (canGoBack() && !inside) history.pushState('inside', '');
      else if (!canGoBack() && inside) history.back();
    },
  };
}
