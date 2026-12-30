# Getting into Google Play and the App Store

## Links to paste
- Privacy: https://alone-grassroots.pages.dev/privacy
- Terms: https://alone-grassroots.pages.dev/terms
- Delete account: https://alone-grassroots.pages.dev/delete-account
- Child safety standards: https://alone-grassroots.pages.dev/child-safety

## Answers that must be true
- People can write to each other, share pictures and see roughly how near others are: say YES to user content, messaging and shared location.
- No ads. No tracking. No payments in the app. Encryption: only standard (exempt).
- Target age: 13 and over. Do not tick "made for children".
- Moderation: word filter, report and block on players, coaches, chats and pictures; a reported picture comes down at once.
- Data collected, linked to the person, not used for tracking: name, phone or email, pictures, messages and posts, user ID, approximate and precise location (only when used), age group, crash reports.
- Data is encrypted on the way. People can delete it inside the app.

## Note for the reviewers
Give a working test account (phone or email, and password) with an adult age, a team and a tennis post, plus a second account so they can see a match and a chat.
"Find a match" pairs people for sport. It is not dating, chat is never random or anonymous, and under-18s are left out.

## Before the first build
1. Apple Developer Program and Google Play Console accounts.
2. `eas login`, `eas init`, then `eas build --profile production --platform all`.
3. Firebase: turn on Apple sign-in, add the iPhone and Android apps (docs/LOGIN_SETUP.md).
4. Google Maps key for Android (optional). With a key: add `android.config.googleMaps.apiKey` and set EXPO_PUBLIC_ANDROID_MAPS=yes. Without one, Android opens the phone's own maps app.
5. A support email that somebody reads, shown in both stores.

## Checking reports
Firebase console > Firestore > safeguardingReports, opportunityReports.
Pictures: Cloudflare D1 > grassroots-pictures (see pictures-schema.sql).
