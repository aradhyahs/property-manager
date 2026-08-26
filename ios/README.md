# PropertyOS iOS shell

A thin SwiftUI/WKWebView wrapper around the hosted app at
`https://propertyos-dashboard.abheemh.chatgpt.site/`. All UI and logic stay on
the server; this app just gives it an icon, a splash background, and normal
iOS app behavior (offline screen, loading indicator).

WKWebView is not subject to Google's embedded-WebView OAuth block the way
Android's WebView is, so Google Sign-In is allowed to run inline with no
special handling.

## Build and run

Requires a Mac with Xcode 15+.

```
open ios/PropertyOSShell/PropertyOSShell.xcodeproj
```

Pick a Simulator or your own device as the run destination and hit Run. To
run on a physical iPhone you'll need to set a Development Team under
**Signing & Capabilities** (a free personal Apple ID team works for running
on your own device for 7 days at a time; a paid Apple Developer Program
membership is required for TestFlight or the App Store).

## CI

`.github/workflows/ios-build.yml` builds the app for the iOS Simulator on
every push touching `ios/` — this only proves the project compiles. It does
not (and cannot, without paid Apple signing credentials) produce an
installable `.ipa`. Building a real device/TestFlight build has to happen
from Xcode (or `xcodebuild -exportArchive`) on your own Mac with your own
signing certificate.
