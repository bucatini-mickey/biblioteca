# biblioteca

## Android app and widgets

`android/` wraps the Library's own files (`npm run build`, then `gradle assembleDebug` in `android/`) in a small Android app with home-screen widgets: one per book (Dispatch, Horarium, Rosetta, Cellarium, Reel Ledger) and one with every book. The Library works out what each widget shows (`src/shell/glance.ts`) and hands it over whenever its data changes, so the widgets are as fresh as the last time the app was open. The `android` workflow builds the APK on every push; from `main` it replaces the `android` release, where the phone downloads `Library.apk`. The app keeps its own storage, so it asks for the GitHub key once, like a new browser.
