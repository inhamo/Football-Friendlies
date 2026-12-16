# Firebase App Check — status: not switched on (on purpose)

App Check makes Firebase reject requests that don't come from the real app.

Why it's not on yet:
- On Android it needs **Play Integrity**, which only works through the native
  `@react-native-firebase/app-check` library. This app uses the Firebase **JS** SDK,
  which has no Play Integrity support.
- Turning on enforcement now would block every Android user.

What protects the data meanwhile: Firestore rules (sign-in required, owner checks,
size/type limits, closed collections) — tested in CI on every push.

When to do it (≈1–2 days of work): after launch, switch Firebase to
`@react-native-firebase/*` (needs a dev-client/EAS build, which we already use),
add App Check with Play Integrity (Android) and App Attest (iOS) and reCAPTCHA
Enterprise (web), watch the metrics in "monitor" mode for a week, then enforce.
