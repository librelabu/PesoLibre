import { App } from './app';
import { androidPlatform } from './platform/android';
import { browserPlatform } from './platform/browser';
import { WebUpdates } from './platform/web-updates';

const bridge = window.PesoLibreAndroid;

// Makes it work offline and keeps it up to date. The Android app has all its files inside.
const updates = !bridge && 'serviceWorker' in navigator ? new WebUpdates() : null;

// Chrome 87 and Safari 15.4 are the oldest that show it well.
const modern = typeof document.body.replaceChildren === 'function';
if (modern) new App(bridge ? androidPlatform(bridge) : browserPlatform(updates)).start();
else document.body.textContent = `Please update ${bridge ? 'Android System WebView' : 'your browser'} to use PesoLibre.`;

updates?.start().catch(() => {
  // Not over HTTPS, or blocked. The app works, but only with a connection.
});
