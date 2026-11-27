# apps/mobile — Capacitor (Android) shell

The same web client wrapped for Android with Capacitor. The web build is
synced into `android/app/src/main/assets/public`.

## Build

```sh
pnpm install
cd apps/mobile
pnpm exec cap sync android
cd android && ./gradlew assembleDebug
```

The APK lands in `android/app/build/outputs/apk/debug/`. CI builds a debug APK
and attaches it to the release; it is debug-signed and not on Play Store.

## Limits

- A release build needs a signing keystore and a Play Console account.
- iOS is not built here: it needs macOS, Xcode and an Apple developer account.
