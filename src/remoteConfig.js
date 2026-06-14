// src/remoteConfig.js
// ----------------------------------------------------------------------
// Remote Config demo: lets you toggle features / change copy without
// redeploying the app.
//
// Setup in Console:
//   Firebase Console -> Engage -> Remote Config -> Create configuration
//     - Parameter key: welcome_message (String) default: "Welcome!"
//   Click "Publish changes".
//
// Defaults are also set locally in firebase.js (remoteConfig.defaultConfig)
// so the app works even before the first fetch completes / offline.
// ----------------------------------------------------------------------

import { fetchAndActivate, getValue } from "firebase/remote-config";
import { remoteConfig } from "./firebase";

// Call this once on app startup. It fetches the latest values from
// the server (respecting minimumFetchIntervalMillis) and activates them.
export async function initRemoteConfig() {
  try {
    await fetchAndActivate(remoteConfig);
  } catch (err) {
    console.warn("Remote Config fetch failed, using defaults:", err.message);
  }
}

export function getWelcomeMessage() {
  return getValue(remoteConfig, "welcome_message").asString();
}
