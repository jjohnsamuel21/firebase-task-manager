// src/notifications.js
// ----------------------------------------------------------------------
// Firebase Cloud Messaging (web push) demo.
//
// Setup in Console:
//   1. Project settings -> Cloud Messaging tab
//   2. Under "Web configuration" -> "Web Push certificates"
//      -> click "Generate key pair" -> copy the key as VAPID_KEY below.
//
// Flow:
//   1. requestNotificationPermission() asks the browser for permission
//      and gets an FCM "registration token" for this browser/device.
//   2. We save that token on the user's Firestore doc.
//   3. A Cloud Function (see functions/index.js) sends a push message
//      to that token whenever a new task is created.
//   4. onForegroundMessage() handles messages that arrive while the
//      tab is open and focused. Background messages (tab closed /
//      not focused) are handled by public/firebase-messaging-sw.js.
// ----------------------------------------------------------------------

import { getMessaging, getToken, onMessage, isSupported } from "firebase/messaging";
import { doc, setDoc } from "firebase/firestore";
import { app, db } from "./firebase";

// Paste the "Web Push certificate" key pair value from the
// Cloud Messaging tab of Project settings.
const VAPID_KEY = process.env.REACT_APP_FCM_VAPID_KEY;

export async function requestNotificationPermission(uid) {
  const supported = await isSupported();
  if (!supported) {
    console.warn("FCM is not supported in this browser.");
    return null;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    console.warn("Notification permission denied.");
    return null;
  }

  const messaging = getMessaging(app);
  const token = await getToken(messaging, { vapidKey: VAPID_KEY });

  // Save the token so the Cloud Function knows where to send pushes.
  // We use the token itself as part of the doc id to support multiple
  // devices per user.
  await setDoc(doc(db, "users", uid, "fcmTokens", token), {
    token,
    createdAt: new Date(),
  });

  return token;
}

// Call this once, e.g. in App.jsx, to handle messages that arrive
// while the app tab is open and in focus.
export async function listenForForegroundMessages(onMessageReceived) {
  const supported = await isSupported();
  if (!supported) return;

  const messaging = getMessaging(app);
  onMessage(messaging, (payload) => {
    onMessageReceived(payload);
  });
}
