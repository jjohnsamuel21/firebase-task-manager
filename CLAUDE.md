# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```cmd
npm start                                    # dev server at localhost:3000
npm run build                                # production build -> build/
npm test                                     # run tests (watch mode)
npm test -- --watchAll=false                 # run tests once

firebase emulators:start                     # local Auth/Firestore/Functions/Hosting at localhost:4000
firebase deploy --only hosting,firestore     # deploy without Functions (Spark plan, no billing)
firebase deploy                              # deploy everything (requires Blaze plan)
firebase deploy --only firestore:rules       # push security rule changes
firebase deploy --only firestore:indexes     # push composite index changes

cd functions && npm install                  # install Cloud Functions deps (separate package.json)
firebase functions:log                       # tail production function logs
```

## Architecture

**Single-page React app** (CRA, React 19) backed entirely by Firebase. No backend server — all persistence and server logic go through Firebase SDKs and Cloud Functions.

### Firebase initialization

`src/firebase.js` is the single entry point for all Firebase products. Every other file imports `auth`, `db`, `functions`, `remoteConfig`, and `analytics` from there. FCM (`getMessaging`) is intentionally lazy-initialized in `src/notifications.js` because it throws in unsupported environments.

### Auth flow

`src/contexts/AuthContext.jsx` wraps Firebase Auth in a React context. Components call `useAuth()` to get `currentUser`, `login()`, `signup()`, `logout()`. `App.jsx` wraps everything in `<AuthProvider>`, which blocks rendering until `onAuthStateChanged` fires once (avoids flash of wrong screen).

### Data model

Firestore collection `tasks`:
```
tasks/{taskId}
  userId:    string     // owner uid — used in security rules
  title:     string
  completed: boolean
  createdAt: Timestamp
```

FCM tokens stored at `users/{uid}/fcmTokens/{token}`.

Security rules (`firestore.rules`) enforce `userId == request.auth.uid` for all task reads/writes. The `where("userId") + orderBy("createdAt")` query requires a composite index defined in `firestore.indexes.json`.

### Cloud Functions (`functions/index.js`)

Three patterns using Functions v2 + Admin SDK:
- `onTaskCreated` — Firestore trigger; sends FCM push to all user devices when a task doc is created
- `dailyTaskReminder` — scheduled cron (8am IST) sending incomplete-task count via FCM
- `markAllTasksComplete` — callable function (`onCall`) invokable from the client with auth context auto-verified

Functions have their own `functions/package.json` — always `cd functions && npm install` after touching that file.

### FCM (push notifications)

`src/notifications.js` handles the client side: permission request, token acquisition, saving token to Firestore, foreground message listener. Background messages (tab closed) handled by `public/firebase-messaging-sw.js`, which hardcodes `firebaseConfig` (service workers can't import from the bundler).

`VAPID_KEY` in `src/notifications.js` must match the Web Push certificate from Firebase Console → Project settings → Cloud Messaging → Web Push certificates.

### Analytics & Remote Config

`src/analytics.js` — named wrappers around `logEvent()`. Called from `TaskList.jsx` and `App.jsx`.

`src/remoteConfig.js` — `initRemoteConfig()` fetches + activates on load. `minimumFetchIntervalMillis` is 1 hour in production; set to `0` in `src/firebase.js` during local testing to see changes immediately.

### Emulator setup

To point the React app at local emulators instead of production, add to `src/firebase.js` after the export lines:

```js
import { connectAuthEmulator } from "firebase/auth";
import { connectFirestoreEmulator } from "firebase/firestore";
import { connectFunctionsEmulator } from "firebase/functions";

if (process.env.NODE_ENV === "development") {
  connectAuthEmulator(auth, "127.0.0.1", 9099);
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
}
```

## Known constraints

- **Cloud Storage is intentionally excluded** — requires Blaze plan. See `CONCEPTS.md` Section 5 if adding it back.
- **Cloud Functions require Blaze** — use `firebase emulators:start` to test Functions locally without billing.
- FCM permission prompts require HTTPS or `localhost`; they will not work on plain HTTP.
- Analytics dashboards take ~24 hours to populate; use DebugView for immediate feedback during dev.
