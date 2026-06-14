# Firebase Task Manager — Complete Step-by-Step Guide (Steps 1–13)

A comprehensive walkthrough from Firebase project creation to a live, real-time task management app with Authentication, Firestore, Hosting, Analytics, and Remote Config. This guide covers everything from account setup through deployment.

---

## Step 1: Create a Firebase Project

### In the Firebase Console

1. Go to **https://console.firebase.google.com**
2. Click **"Create a project"** (or **"Add project"** if you have existing projects)
3. **Project name**: `task-manager-demo`
4. Accept the default settings (Google Analytics optional at this stage)
5. Click **"Create project"** — wait ~30 seconds for provisioning
6. Click **"Continue"** when ready

### What Just Happened

Firebase created a **GCP project** (the umbrella container), enabled the Firestore API, and provisioned Auth and Analytics services. Your project gets a unique ID like `task-manager-demo-c2d65` — keep this handy.

---

## Step 2: Install Firebase CLI

The CLI (`firebase-tools`) is your tool for managing everything: rules deployment, function deployment, local emulation, and hosting.

### On Windows (with Volta)

```cmd
volta install firebase-tools
firebase --version
```

If you see a version number (e.g., `13.1.0`), you're set.

If Volta is unfamiliar, see the troubleshooting section at the end of this guide.

### One-time setup

```cmd
firebase login
```

This opens your browser, asks for permission, and stores a persistent token so the CLI can act on your behalf. You only do this once per machine.

---

## Step 3: Create a React App

### Bootstrap with Create React App

```cmd
npx create-react-app task-manager
cd task-manager
npm install firebase
```

This creates a new React project in the `task-manager/` folder and installs the Firebase JavaScript SDK.

### Verify it works

```cmd
npm start
```

Your browser opens to `http://localhost:3000` and shows the React spinning logo. Leave this running — it auto-reloads on file changes.

---

## Step 4: Initialize Firebase in Your Project

With the CLI, initialize Firebase configuration files.

### From the project root

```cmd
firebase init
```

The CLI asks a series of questions:

- **"Are you ready to proceed?"** → Yes
- **"Which Firebase features do you want to set up?"** → select with Space:
  - ✅ **Firestore Database**
  - ✅ **Functions** 
  - ✅ **Hosting**
  - (Skip Storage — requires Blaze, we're deferring that)
- **"Please select an option"** → **Use an existing project** → pick `task-manager-demo` from the list
- **For Firestore rules file**: press Enter to accept default `firestore.rules`
- **For Firestore indexes**: press Enter to accept default `firestore.indexes.json`
- **For Functions code language**: **JavaScript**
- **For Hosting public directory**: **build** (not `public` — that's where static assets go; `build` is where React outputs after `npm run build`)
- **For SPA rewrites**: **Yes** (so all routes serve `index.html` for client-side routing)

### What was created

```
task-manager/
├── firebase.json                    (configuration for all Firebase services)
├── .firebaserc                      (project ID and alias)
├── firestore.rules                  (security rules — will be populated)
├── firestore.indexes.json           (composite index definitions)
├── functions/                       (Cloud Functions code)
│   ├── index.js
│   └── package.json
└── src/                             (your React app)
    ├── App.js
    ├── index.js
    └── ... (other boilerplate)
```

You're ready to start building.

---

## Step 5: Connect the React App to Firebase

The SDK needs to know which Firebase project to talk to. This happens via a config object from the Console.

### Get your config from Firebase Console

1. **Firebase Console** → your project (`task-manager-demo`)
2. ⚙ (gear icon) → **Project settings**
3. Scroll to **"Your apps"**
4. Click the **Web icon** (`</>`) — or if no web app listed, click **Add app**, enter a nickname (`task-manager-web`), and register
5. You'll see a code snippet with a `firebaseConfig` object — look for the **"Config"** tab if it's showing npm/CDN code
6. Copy the entire object:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...(long string)...",
  authDomain: "task-manager-demo-c2d65.firebaseapp.com",
  projectId: "task-manager-demo-c2d65",
  storageBucket: "task-manager-demo-c2d65.appspot.com",
  messagingSenderId: "1234567890123",
  appId: "1:1234567890123:web:abcdef1234567890abcd",
  measurementId: "G-XXXXXXXXXX"
};
```

### Paste into your app

Delete the old `src/App.js` (from Create React App), then create these files:

**`src/firebase.js`** (the single source of truth for Firebase initialization):

```js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { getAnalytics, isSupported as analyticsSupported } from "firebase/analytics";
import { getRemoteConfig } from "firebase/remote-config";

const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "task-manager-demo-c2d65.firebaseapp.com",
  projectId: "task-manager-demo-c2d65",
  storageBucket: "task-manager-demo-c2d65.appspot.com",
  messagingSenderId: "1234567890123",
  appId: "1:1234567890123:web:...",
  measurementId: "G-XXXXXXXXXX"
};

export const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);

export const remoteConfig = getRemoteConfig(app);
remoteConfig.settings.minimumFetchIntervalMillis = 3600000;
remoteConfig.defaultConfig = {
  welcome_message: "Welcome to your Task Manager!",
};

export let analytics = null;
analyticsSupported().then((supported) => {
  if (supported) {
    analytics = getAnalytics(app);
  }
});
```

---

## Step 6: Firebase Authentication (Email/Password)

### Enable Auth in Console

1. **Firebase Console** → **Build → Authentication → Get started**
2. Click **Sign-in method** tab
3. Click **Email/Password**
4. Toggle **Enable**, then **Save**

### Create Auth Context (React Context wrapper)

**`src/contexts/AuthContext.jsx`**:

```js
import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { auth } from "../firebase";

const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  function signup(email, password) {
    return createUserWithEmailAndPassword(auth, email, password);
  }

  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  function logout() {
    return signOut(auth);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value = { currentUser, signup, login, logout };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
```

### Create Login Component

**`src/components/Login.jsx`**:

```js
import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState("");
  const { login, signup } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      if (isSignup) {
        await signup(email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ maxWidth: 360, margin: "60px auto" }}>
      <h2>{isSignup ? "Create account" : "Log in"}</h2>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 10 }}>
          <label>Email</label>
          <input
            type="email"
            value={email}
            required
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: "100%", padding: 8 }}
          />
        </div>

        <div style={{ marginBottom: 10 }}>
          <label>Password</label>
          <input
            type="password"
            value={password}
            required
            minLength={6}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: "100%", padding: 8 }}
          />
        </div>

        <button type="submit" style={{ width: "100%", padding: 10 }}>
          {isSignup ? "Sign up" : "Log in"}
        </button>
      </form>

      <p style={{ marginTop: 12 }}>
        {isSignup ? "Already have an account?" : "Need an account?"}{" "}
        <button onClick={() => setIsSignup(!isSignup)}>
          {isSignup ? "Log in" : "Sign up"}
        </button>
      </p>
    </div>
  );
}
```

---

## Step 7: Firestore Database (CRUD)

### Enable Firestore in Console

1. **Firebase Console** → **Build → Firestore Database → Create database**
2. Choose region (e.g., `asia-south1` for India)
3. **Start in production mode** — we'll deploy proper rules

### Create Task Components

**`src/components/TaskList.jsx`** (the main CRUD component):

```js
import React, { useEffect, useState } from "react";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import TaskItem from "./TaskItem";
import { logTaskCreated } from "../analytics";

export default function TaskList() {
  const { currentUser, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const q = query(
      collection(db, "tasks"),
      where("userId", "==", currentUser.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setTasks(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setError("");
      },
      (err) => {
        setError(`Read failed: ${err.message}`);
      }
    );

    return unsubscribe;
  }, [currentUser.uid]);

  async function handleAddTask(e) {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      await addDoc(collection(db, "tasks"), {
        userId: currentUser.uid,
        title: title.trim(),
        completed: false,
        createdAt: serverTimestamp(),
      });

      logTaskCreated(title.trim());

      setTitle("");
      setError("");
    } catch (err) {
      setError(`Write failed: ${err.message}`);
    }
  }

  async function handleToggle(task) {
    try {
      await updateDoc(doc(db, "tasks", task.id), {
        completed: !task.completed,
      });
    } catch (err) {
      setError(`Update failed: ${err.message}`);
    }
  }

  async function handleDelete(task) {
    try {
      await deleteDoc(doc(db, "tasks", task.id));
    } catch (err) {
      setError(`Delete failed: ${err.message}`);
    }
  }

  return (
    <div style={{ maxWidth: 480, margin: "40px auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h2>My Tasks</h2>
        <button onClick={logout}>Log out</button>
      </div>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <form onSubmit={handleAddTask} style={{ display: "flex", gap: 8 }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New task..."
          style={{ flex: 1, padding: 8 }}
        />
        <button type="submit">Add</button>
      </form>

      <ul style={{ listStyle: "none", padding: 0, marginTop: 16 }}>
        {tasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            onToggle={handleToggle}
            onDelete={handleDelete}
          />
        ))}
      </ul>

      {tasks.length === 0 && <p>No tasks yet. Add one above.</p>}
    </div>
  );
}
```

**`src/components/TaskItem.jsx`**:

```js
import React from "react";

export default function TaskItem({ task, onToggle, onDelete }) {
  return (
    <li style={{ display: "flex", alignItems: "center", gap: 8, padding: 6 }}>
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task)}
      />

      <span
        style={{
          flex: 1,
          textDecoration: task.completed ? "line-through" : "none",
        }}
      >
        {task.title}
      </span>

      <button onClick={() => onDelete(task)}>Delete</button>
    </li>
  );
}
```

### Set up Security Rules

**`firestore.rules`** (replace the placeholder):

```
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    match /tasks/{taskId} {
      allow read, update, delete: if request.auth != null
                                   && request.auth.uid == resource.data.userId;

      allow create: if request.auth != null
                     && request.auth.uid == request.resource.data.userId
                     && request.resource.data.title is string
                     && request.resource.data.completed is bool;
    }

    match /users/{uid}/fcmTokens/{tokenId} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

Deploy these rules:

```cmd
firebase deploy --only firestore:rules
```

### Create and deploy composite index

**`firestore.indexes.json`**:

```json
{
  "indexes": [
    {
      "collectionGroup": "tasks",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "userId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

Deploy:

```cmd
firebase deploy --only firestore:indexes
```

---

## Step 8: Cloud Functions (Server-Side Logic)

> **Note:** Cloud Functions require the **Blaze (pay-as-you-go) plan**. Blaze's free tier (2M invocations/month) covers this demo entirely. You can test locally via the Emulator Suite (Step 13) with zero billing.

### Update `functions/index.js`

```js
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

// Firestore trigger: new task created -> send notification
exports.onTaskCreated = onDocumentCreated("tasks/{taskId}", async (event) => {
  const task = event.data.data();
  const { userId, title } = task;

  const tokensSnap = await db
    .collection("users")
    .doc(userId)
    .collection("fcmTokens")
    .get();

  if (tokensSnap.empty) {
    logger.info(`No FCM tokens for user ${userId}`);
    return;
  }

  const tokens = tokensSnap.docs.map((d) => d.id);

  const response = await messaging.sendEachForMulticast({
    notification: { title: "New task added", body: title },
    tokens,
  });

  logger.info(`Sent: ${response.successCount} succeeded, ${response.failureCount} failed`);

  // Clean up dead tokens
  response.responses.forEach((resp, idx) => {
    if (!resp.success) {
      const code = resp.error && resp.error.code;
      if (
        code === "messaging/invalid-registration-token" ||
        code === "messaging/registration-token-not-registered"
      ) {
        db.collection("users")
          .doc(userId)
          .collection("fcmTokens")
          .doc(tokens[idx])
          .delete()
          .catch(() => {});
      }
    }
  });
});

// Scheduled function: daily reminder at 8am IST
exports.dailyTaskReminder = onSchedule(
  { schedule: "0 8 * * *", timeZone: "Asia/Kolkata" },
  async () => {
    const usersSnap = await db.collection("users").get();

    for (const userDoc of usersSnap.docs) {
      const incompleteSnap = await db
        .collection("tasks")
        .where("userId", "==", userDoc.id)
        .where("completed", "==", false)
        .get();

      if (incompleteSnap.empty) continue;

      const tokensSnap = await userDoc.ref.collection("fcmTokens").get();
      if (tokensSnap.empty) continue;

      const tokens = tokensSnap.docs.map((d) => d.id);

      await messaging.sendEachForMulticast({
        notification: {
          title: "Daily reminder",
          body: `You have ${incompleteSnap.size} task(s) left.`,
        },
        tokens,
      });
    }

    logger.info("Daily task reminder complete");
  }
);

// Callable function: mark all tasks complete
exports.markAllTasksComplete = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Must be logged in");
  }

  const uid = request.auth.uid;

  const snap = await db
    .collection("tasks")
    .where("userId", "==", uid)
    .where("completed", "==", false)
    .get();

  const batch = db.batch();
  snap.docs.forEach((d) => batch.update(d.ref, { completed: true }));
  await batch.commit();

  return { updated: snap.size };
});
```

### Update `functions/package.json`

```json
{
  "name": "functions",
  "description": "Cloud Functions for task-manager-demo",
  "main": "index.js",
  "engines": { "node": "20" },
  "dependencies": {
    "firebase-admin": "^12.1.0",
    "firebase-functions": "^5.0.0"
  },
  "private": true
}
```

### Deploy (when ready for Blaze)

```cmd
cd functions
npm install
cd ..
firebase deploy --only functions
```

---

## Step 9: Cloud Messaging (Push Notifications)

> **Depends on Step 8 (Cloud Functions)** to send pushes. Requires Blaze plan.

### Get VAPID Key

1. **Firebase Console** → **⚙ Project settings → Cloud Messaging tab**
2. Under **"Web configuration"**, click **"Generate key pair"** under "Web Push certificates"
3. Copy the long key string

### Create notifications module

**`src/notifications.js`**:

```js
import { getMessaging, getToken, onMessage, isSupported } from "firebase/messaging";
import { doc, setDoc } from "firebase/firestore";
import { app, db } from "./firebase";

const VAPID_KEY = "YOUR_VAPID_KEY_HERE";

export async function requestNotificationPermission(uid) {
  const supported = await isSupported();
  if (!supported) {
    console.warn("FCM not supported");
    return null;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    console.warn("Permission denied");
    return null;
  }

  const messaging = getMessaging(app);
  const token = await getToken(messaging, { vapidKey: VAPID_KEY });

  await setDoc(doc(db, "users", uid, "fcmTokens", token), {
    token,
    createdAt: new Date(),
  });

  return token;
}

export async function listenForForegroundMessages(onMessageReceived) {
  const supported = await isSupported();
  if (!supported) return;

  const messaging = getMessaging(app);
  onMessage(messaging, (payload) => {
    onMessageReceived(payload);
  });
}
```

### Create service worker

**`public/firebase-messaging-sw.js`**:

```js
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "YOUR_API_KEY",
  authDomain: "task-manager-demo-c2d65.firebaseapp.com",
  projectId: "task-manager-demo-c2d65",
  storageBucket: "task-manager-demo-c2d65.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification || {};
  self.registration.showNotification(title || "Task Manager", {
    body: body || "You have a new notification",
    icon: "/logo192.png",
  });
});
```

---

## Step 10: Firebase Hosting

### Build your app

```cmd
npm run build
```

This creates a `build/` folder with your production React app.

### Deploy

```cmd
firebase deploy --only hosting
```

The CLI prints your live URL: `https://task-manager-demo-c2d65.web.app`

Open it in your browser — your app is now live.

---

## Step 11: Analytics

Analytics is enabled automatically if you ticked the box during project creation. Events from `src/analytics.js` are collected passively.

**`src/analytics.js`**:

```js
import { logEvent } from "firebase/analytics";
import { analytics } from "./firebase";

function safeLog(eventName, params) {
  if (!analytics) return;
  logEvent(analytics, eventName, params);
}

export function logLogin(method = "password") {
  safeLog("login", { method });
}

export function logSignup(method = "password") {
  safeLog("sign_up", { method });
}

export function logTaskCreated(title) {
  safeLog("task_created", { title });
}

export function logTaskCompleted(title) {
  safeLog("task_completed", { title });
}

export function logPageView(pageName) {
  safeLog("page_view", { page_title: pageName });
}
```

View events in **Console → Analytics → Events** (24-hour delay for dashboards).

---

## Step 12: Remote Config

### Set up in Console

1. **Firebase Console** → **Engage → Remote Config → Create configuration**
2. Add parameter:
   - Key: `welcome_message`
   - Type: String
   - Default: `Welcome to your Task Manager!`
3. Click **Publish changes**

### Create Remote Config module

**`src/remoteConfig.js`**:

```js
import { fetchAndActivate, getValue } from "firebase/remote-config";
import { remoteConfig } from "./firebase";

export async function initRemoteConfig() {
  try {
    await fetchAndActivate(remoteConfig);
  } catch (err) {
    console.warn("Remote Config fetch failed:", err.message);
  }
}

export function getWelcomeMessage() {
  return getValue(remoteConfig, "welcome_message").asString();
}
```

---

## Step 13: Deploy Everything & Emulator Suite

### Deploy to production

```cmd
npm run build
firebase deploy
```

This deploys Hosting, Firestore rules/indexes, and Functions (if on Blaze).

### Run locally with Emulator Suite (no Blaze needed)

```cmd
firebase emulators:start
```

Add to `src/firebase.js` (after the `export const ...` lines):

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

Then `npm start` — your app talks to the local emulators instead of production. Test everything for free, with zero billing.

---

## Troubleshooting

### "Not in a Firebase app directory (could not locate firebase.json)"

You're in the wrong folder, or `firebase init` wasn't run. Run it now:

```cmd
firebase init
```

### "Missing or insufficient permissions" (Firestore)

Your Security Rules reject the request. Check:
1. Is `request.auth.uid` populated? (Log in first!)
2. Does the rule's `userId` match `request.auth.uid`?
3. Have you deployed the rules? (`firebase deploy --only firestore:rules`)

### "The query requires an index"

First time running a compound query (e.g., `where(userId) + orderBy(createdAt)`), Firestore builds the index. It takes ~1–3 minutes. Just wait and reload.

### Volta not working after restart

Run `volta setup` again, then close and reopen your terminal.

### "Functions deploy fails with billing error"

Cloud Functions (2nd gen) require Blaze. Either upgrade, or use `firebase emulators:start` to test locally.

---

## Summary

You now have:

✅ **Authentication** — email/password signup and login  
✅ **Real-time Database** — Firestore with live sync  
✅ **Authorization** — Security Rules  
✅ **Live Deployment** — Hosting with a real URL  
✅ **Event Tracking** — Analytics  
✅ **Feature Flags** — Remote Config  

⏳ **Waiting for Blaze** — Cloud Functions, Cloud Messaging (all code is ready; just needs deployment)

You've built a complete, real-world app using Firebase's Backend-as-a-Service model. Everything from here is scaling, optimization, and adding features — the architecture is solid.

---

## Next Steps

- Read **CONCEPTS.md** to understand *why* each piece exists
- Read **README.md** for a summary of what you learned
- Read **GUIDE.md** for the shorter step-by-step
- When ready for Blaze: deploy Cloud Functions and FCM to see real push notifications
- Explore the **Firestore Rules Playground** in the Console to test rule logic before deploying