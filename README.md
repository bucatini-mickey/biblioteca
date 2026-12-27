# biblioteca

## Android app and widgets

`android/` wraps the Library's own files (`npm run build`, then `gradle assembleDebug` in `android/`) in a small Android app with home-screen widgets: one per book (Dispatch, Horarium, Rosetta, Cellarium, Film Atlas) and one with every book. The Library works out what each widget shows (`src/shell/glance.ts`) and hands it over whenever its data changes, so the widgets are as fresh as the last time the app was open. The `android` workflow builds the APK on every push; from `main` it replaces the `android` release, where the phone downloads `Library.apk`. The app keeps its own storage, so it asks for the GitHub key once, like a new browser.

`voice/` holds Rosetta's recorded Esperanto: every phrase the course says, in two of [Piper's Polish voices](https://huggingface.co/rhasspy/piper-voices) (gosia and mc_speech, both trained on CC0 recordings) handed Esperanto's own sounds. After changing the course or the conversations, make it again with `node tools/voice-list.mjs > list.json` and `python tools/make-voice.py list.json <voices> voice`; until then a new line is read by the device's own voice.
