/** New versions of the web app. The service worker downloads one in the background, and it waits until the user is ready. */

import type { Updates } from './platform';

/** An app on a home screen can stay open for days, so it also looks when the user comes back to it. */
const LOOK_AGAIN_MS = 60 * 60 * 1000;

export class WebUpdates implements Updates {
  private registration: ServiceWorkerRegistration | null = null;
  private waiting: ServiceWorker | null = null;
  private looked = Date.now();
  private tell: () => void = () => {};

  get ready(): boolean {
    return this.waiting !== null;
  }

  onReady(tell: () => void): void {
    this.tell = tell;
  }

  async start(): Promise<void> {
    const registration = await navigator.serviceWorker.register('./sw.js');
    this.registration = registration;
    this.found(registration.waiting);
    registration.addEventListener('updatefound', () => void this.download());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && Date.now() - this.looked > LOOK_AGAIN_MS) this.look().catch(() => {});
    });
  }

  /** Fails without a connection. */
  async look(): Promise<boolean> {
    if (!this.registration) throw new Error('Not started');
    await this.registration.update();
    this.looked = Date.now();
    await this.download();
    return this.ready;
  }

  /** Waits until the version that is on its way is complete. */
  private async download(): Promise<void> {
    const worker = this.registration?.installing;
    if (worker) {
      await new Promise<void>((resolve) => {
        worker.addEventListener('statechange', () => worker.state !== 'installing' && resolve());
      });
    }
    this.found(this.registration?.waiting ?? null);
  }

  private found(worker: ServiceWorker | null): void {
    // On the very first visit there is nothing to replace.
    if (!worker || !navigator.serviceWorker.controller || worker === this.waiting) return;
    this.waiting = worker;
    this.tell();
  }

  /** Starts again in the new version. */
  install(): void {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    this.waiting?.postMessage('install');
  }
}
