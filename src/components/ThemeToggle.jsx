// src/components/ThemeToggle.jsx

import React from "react";
import { useTheme } from "../contexts/ThemeContext";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  if (theme === "terminal") {
    return (
      <button
        className="theme-toggle theme-toggle--terminal"
        onClick={toggleTheme}
        title="Switch to SaaS Mode"
      >
        [ ◑ SAAS MODE ]
      </button>
    );
  }

  return (
    <button
      className="theme-toggle theme-toggle--saas"
      onClick={toggleTheme}
      title="Switch to Terminal Mode"
    >
      <span style={{ fontSize: 14 }}>⌨</span>
      Terminal
    </button>
  );
}
