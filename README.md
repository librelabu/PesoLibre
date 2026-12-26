# PesoLibre

A workout tracker for the web, iPhone and Android. It has no account, no server and no trackers: everything stays on
the device.

## Get the app

**[Open PesoLibre in your browser](https://librelabu.github.io/PesoLibre/)** or
**[download it for Android](https://github.com/librelabu/PesoLibre/raw/main/android/PesoLibre.apk)**.

**iPhone:** open the link in Safari and choose Share, then Add to Home Screen. After that it also works offline. When a
new version is ready, the app shows an Update button.

**Android 8 or newer:**

1. Download `PesoLibre.apk` with the link above and open it.
2. If Android asks, allow your browser to install apps.
3. Tap Install. It needs no Google Play.

To update, download it again and install it over the old one. Your workouts stay. Don't uninstall the old one first,
because that deletes them.

The browser and the Android app each keep their own workouts. To move them, use the backup in Settings.

## Working on it

It is a web app in TypeScript with no libraries, and the Android app is a small wrapper around it.

    npm install
    npm start        # http://localhost:8000, builds again on every change
    npm run build    # checks the types and writes the finished app to dist/
    npm test         # needs a build, and once `npx playwright install chromium`

Keep it easy to change: one class for each screen, short functions, no calculations in the screens and no colours
outside `themes.ts`.

- `src/data/` is everything that is saved or calculated, always in kg. It knows nothing about the page. `format.ts` is
  the file format, including the older versions of it. `muscle-guide.ts` says which muscles an exercise works, with sources.
  `exercise-list.ts` has the names that are suggested, and `spelling.ts` reads short forms and typos.
- `src/screens/` has a class for each screen, and the dialogs and parts they are made of. `src/app.ts` moves between them.
  A new user starts at `welcome.ts`, and the plan it offers is in `src/data/plans.ts`.
- `src/ui/` has the buttons, cards, charts, dragging and themes the screens share. The looks are in `web/styles.css`.
- `src/platform/` is what differs between a browser and the Android app: saving, backup files, vibration and the rest timer.
- `web/` is copied as it is. `sw.js` makes it work offline.
- `android/` is the wrapper. `Bridge.java` is the other side of `src/platform/android.ts`, and `Rest.java` is the alarm.
- The app icon's colors are in `src/ui/icons.json`. After changing them, run `node scripts/icons.mjs`. A new color also needs
  an entry in `AndroidManifest.xml` and `AppIcon.java`.

## Publishing

Web and iPhone: every push to `main` runs the tests and publishes the app to GitHub Pages. `dist/` also works on any other
web host with HTTPS.

Android: run `npm run build`, then open `android/` in Android Studio or use `android/tools/build.sh`, which needs no SDK.
Sign with the same key as before and raise `versionCode` in `android/app/build.gradle`, or it won't install as an update.
Then replace `android/PesoLibre.apk`, which is what the download link above gives.

`tests/results-of-1.10.json.gz` holds results from the last version that was written in Java. `same-as-java.test.mjs`
checks that the calculations still agree with it.

Nunito is under the SIL Open Font License, see `web/fonts/OFL-1.1-Nunito.txt`.

## Your data

The app sends nothing anywhere: workouts are kept in the browser's storage, or in the app's own storage on Android.
