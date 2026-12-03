# Login setup: Google + Sign in with Apple (free)

The app code is done. These steps are in your own accounts, so only you can do them.
Nothing here costs money, except the Apple Developer Program ($99/year), which you
need anyway to publish on the App Store.

## 1. Give the app its IDs (once)
In `app.json` add (choose your own reverse-domain name, it can't change later):
```json
"ios":     { "bundleIdentifier": "zw.grassroots.app", ... },
"android": { "package": "zw.grassroots.app", ... }
```

## 2. Firebase console → Authentication → Sign-in method
- Enable **Google**. Open it and copy the **Web client ID** (Web SDK configuration).
- Enable **Apple** (no extra fields needed for iPhone-only sign-in).
- Authentication → Settings → **Authorized domains**: add your Cloudflare Pages domain.

## 3. Firebase console → Project settings → Your apps
- Add an **iOS app** with the bundle ID from step 1. Download `GoogleService-Info.plist`;
  inside it copy `CLIENT_ID` and `REVERSED_CLIENT_ID`.
- Add an **Android app** with the package from step 1. Add your **SHA-1** fingerprint
  (run `eas credentials` → Android → it shows the SHA-1).

## 4. Put the values in `.env.local`
```
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=xxxx.apps.googleusercontent.com   # from step 2
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=yyyy.apps.googleusercontent.com   # CLIENT_ID
EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME=com.googleusercontent.apps.yyyy  # REVERSED_CLIENT_ID
```

## 5. Apple Developer account
Certificates, IDs & Profiles → Identifiers → your bundle ID → tick **Sign In with Apple**.
(EAS can do this for you during the first build.)

## 6. Build a development app (Expo Go can't do Google sign-in)
```
npm install -g eas-cli
eas login
eas build --profile development --platform ios      # or android
```
Install it on the phone, then run `npx expo start --dev-client`.

## How it behaves
- Google and Apple buttons appear on Sign in / Create account only when they can work
  (Apple: iPhone only; Google: dev/store builds and the web).
- A guest who signs in keeps everything they did (the guest account is upgraded).
- Phone/email + password still works as a fallback.
- More → **Delete my account** removes the login and profile (Apple rule 5.1.1(v)).
  Teams the person created are kept for their teammates.

## Later: WhatsApp code login
Meta's authentication messages to Zimbabwe are about $0.004 each (~$4 per 1,000 logins).
Needs a Meta Business account, a WhatsApp Business number and a small Firebase
Cloud Function (Blaze pay-as-you-go plan) that sends the code and returns a Firebase
custom token. The app side can reuse `signInWithProvider`.
