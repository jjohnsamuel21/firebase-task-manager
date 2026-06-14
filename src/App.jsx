// src/App.jsx
// Wires together: Auth, ThemeContext, Firestore (via TaskList),
// FCM, Remote Config, and Analytics.

import React, { useEffect, useState } from "react";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Login from "./components/Login";
import TaskList from "./components/TaskList";
import ThemeToggle from "./components/ThemeToggle";
// import {
//   requestNotificationPermission,
//   listenForForegroundMessages,
// } from "./notifications";
import { initRemoteConfig, getWelcomeMessage } from "./remoteConfig";
import { logPageView } from "./analytics";

function AppContent() {
  const { currentUser } = useAuth();
  const { theme } = useTheme();
  const [welcomeMsg, setWelcomeMsg] = useState("");
  // const [notice, setNotice] = useState("");

  useEffect(() => {
    initRemoteConfig().then(() => setWelcomeMsg(getWelcomeMessage()));
  }, []);

  useEffect(() => {
    logPageView(currentUser ? "TaskList" : "Login");
  }, [currentUser]);

  // useEffect(() => {
  //   if (!currentUser) return;
  //   requestNotificationPermission(currentUser.uid).catch((err) =>
  //     console.warn("FCM setup skipped:", err.message)
  //   );
  //   listenForForegroundMessages((payload) => {
  //     const { title, body } = payload.notification || {};
  //     setNotice(`${title}: ${body}`);
  //   });
  // }, [currentUser]);

  return (
    <>
      {welcomeMsg && (
        <div className={theme === "saas" ? "saas-sys-banner" : "term-notice term-notice--ok"}>
          {theme === "saas" ? welcomeMsg : `[SYS] ${welcomeMsg}`}
        </div>
      )}

      {/* {notice && (
        <div className={theme === "saas" ? "saas-notif-banner" : "term-notice term-notice--msg term-notice--fixed"}>
          {theme === "saas" ? `🔔 ${notice}` : `[MSG] ${notice}`}
        </div>
      )} */}

      {currentUser ? <TaskList /> : <Login />}

      <ThemeToggle />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
