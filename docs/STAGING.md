# Staging (test) vs production

| | Staging | Production |
|---|---|---|
| Firebase project | `grassroots-staging` | `alone-grassroots` |
| Who uses it | You and testers only | Real players |
| Data | Fake/test data, wipe any time | Real — never test here |
| Sign-in | Email/Password + Anonymous | Email/Password (+ Google/Apple once set up) |

## Run the app on staging

```
npm run start:staging
```

This reads `.env.staging` (safe to commit — web config keys are public). The screen-shell still looks the same; only the database changes.

EAS builds: the `development` and `preview` profiles in `eas.json` point at **staging**. The `production` profile uses your normal `.env` / EAS env values (**production**).

## Change the database rules

1. Edit `firestore.rules`.
2. Push — GitHub Actions runs the rules tests (`npm run test:rules`).
3. `npm run deploy:rules:staging` and try the app on staging.
4. When happy: `npm run deploy:rules:prod`.

(First time only: `npx firebase login`.)
