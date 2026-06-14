// public/firebase-messaging-sw.template.js
// ----------------------------------------------------------------------
// SOURCE FILE — do not edit firebase-messaging-sw.js directly.
// Run `npm run generate-sw` (or npm start / npm run build) to regenerate
// firebase-messaging-sw.js from this template + your .env values.
//
// Service workers cannot use the CRA bundler or process.env, so config
// is injected at build time by scripts/generate-sw.js.
// ----------------------------------------------------------------------

importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "%%REACT_APP_FIREBASE_API_KEY%%",
  authDomain: "%%REACT_APP_FIREBASE_AUTH_DOMAIN%%",
  projectId: "%%REACT_APP_FIREBASE_PROJECT_ID%%",
  storageBucket: "%%REACT_APP_FIREBASE_STORAGE_BUCKET%%",
  messagingSenderId: "%%REACT_APP_FIREBASE_MESSAGING_SENDER_ID%%",
  appId: "%%REACT_APP_FIREBASE_APP_ID%%",
  measurementId: "%%REACT_APP_FIREBASE_MEASUREMENT_ID%%",
});

const messaging = firebase.messaging();

// Customize the notification that's shown when a push arrives
// while the app is in the background.
messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification || {};
  self.registration.showNotification(title || "Task Manager", {
    body: body || "You have a new notification.",
    icon: "/logo192.png",
  });
});
