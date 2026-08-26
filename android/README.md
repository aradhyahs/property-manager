# PropertyOS Android shell

A thin native WebView wrapper around the hosted app at
`https://propertyos-dashboard.abheemh.chatgpt.site/`. All UI and logic stay on
the server; this app just gives it an icon, a splash background, and normal
Android app behavior (hardware back button, pull-to-refresh, offline screen).

## Get the APK

Every push that touches `android/` runs
`.github/workflows/android-build.yml`, which assembles a debug APK and
uploads it as a build artifact named **propertyos-debug-apk**. Open the
workflow run under the repo's **Actions** tab and download it from there,
then install it on a device with "Install unknown apps" enabled for your
browser/file manager.

## Build locally

Requires Android Studio (or the command-line SDK) with SDK 35 installed.

```
cd android
./gradlew assembleDebug
```

The APK lands at `app/build/outputs/apk/debug/app-debug.apk`.

## Known limitation: Google Sign-In

Google blocks its OAuth consent screen inside embedded `WebView`s
("disallowed_useragent"). `MainActivity` detects navigation to
`accounts.google.com` and hands it off to the device's default browser so
sign-in itself works, but the browser and the in-app `WebView` keep separate
cookie jars — so a session started in the browser isn't automatically visible
back inside the app's `WebView`.

For a fully working, chromeless Google Sign-In flow, the proper long-term fix
is to switch this shell to a **Trusted Web Activity** (Chrome Custom Tabs)
instead of a raw `WebView`, backed by a `/.well-known/assetlinks.json` file
served from the Next.js app to prove domain ownership. That's a bigger change
to both this shell and the web app — happy to build it if Google Sign-In
needs to work seamlessly inside the app.
