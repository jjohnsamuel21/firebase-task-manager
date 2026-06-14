// src/firebase.js
// ----------------------------------------------------------------------
// Central Firebase initialization. Every other file imports from here.
// ----------------------------------------------------------------------

import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { getAnalytics, isSupported as analyticsSupported } from "firebase/analytics";
import { getRemoteConfig } from "firebase/remote-config";

// ----------------------------------------------------------------------
// 1. Config loaded from .env (see .env.example for required keys).
//    Source values from: Firebase Console -> Project settings -> General
//    -> Your apps -> Web app -> SDK setup and configuration
// ----------------------------------------------------------------------
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID,
};

// ----------------------------------------------------------------------
// 2. Initialize the core app once
// ----------------------------------------------------------------------
export const app = initializeApp(firebaseConfig);

// ----------------------------------------------------------------------
// 3. Initialize each product you need
// ----------------------------------------------------------------------
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app); // default region us-central1

// Remote Config: set how often to allow re-fetching (1 hour here; 0 for dev)
export const remoteConfig = getRemoteConfig(app);
remoteConfig.settings.minimumFetchIntervalMillis = 3600000; // 1 hour
remoteConfig.defaultConfig = {
  welcome_message: "Welcome to your Task Manager!",
};

// Analytics only works in a real browser (not SSR, not in some test envs),
// so we guard it with isSupported().
export let analytics = null;
analyticsSupported().then((supported) => {
  if (supported) {
    analytics = getAnalytics(app);
  }
});

// NOTE: Firebase Cloud Messaging (FCM) is initialized lazily inside
// src/notifications.js because getMessaging() throws in browsers/contexts
// that don't support the Notifications API (and during SSR).
