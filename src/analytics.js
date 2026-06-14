// src/analytics.js
// ----------------------------------------------------------------------
// Thin wrappers around logEvent() so the rest of the app doesn't need
// to import firebase/analytics directly, and so events stay consistent.
//
// View results in: Firebase Console -> Analytics -> Events
// (use "DebugView" during development for near-instant results --
//  enable it by running the app with ?firebase_debug or via the
//  Analytics Debug Extension)
// ----------------------------------------------------------------------

import { logEvent } from "firebase/analytics";
import { analytics } from "./firebase";

function safeLog(eventName, params) {
  // analytics can be null briefly while isSupported() resolves,
  // or null entirely in unsupported environments (e.g. SSR).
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
