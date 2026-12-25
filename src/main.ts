import { App } from './app';
import { androidPlatform } from './platform/android';
import { browserPlatform } from './platform/browser';

const bridge = window.PesoLibreAndroid;

// Chrome 87 and Safari 15.4 are the oldest that show it well.
const modern = typeof document.body.replaceChildren === 'function';
if (modern) new App(bridge ? androidPlatform(bridge) : browserPlatform()).start();
else document.body.textContent = `Please update ${bridge ? 'Android System WebView' : 'your browser'} to use PesoLibre.`;

// Makes it work offline. The Android app has all its files inside.
if (!bridge && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js');
