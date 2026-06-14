// src/components/TaskItem.jsx

import React from "react";
import { useTheme } from "../contexts/ThemeContext";

export default function TaskItem({ task, index, onToggle, onDelete }) {
  const { theme } = useTheme();

  /* ── SaaS render ──────────────────────────────────────────────── */
  if (theme === "saas") {
    return (
      <div className={`saas-task-row${task.completed ? " saas-task-row--done" : ""}`}>
        <button
          className="saas-check-btn"
          onClick={() => onToggle(task)}
          aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
        >
          {task.completed && <span className="saas-check-mark">✓</span>}
        </button>

        <span
          className={`saas-task-label${task.completed ? " saas-task-label--done" : ""}`}
          title={task.title}
        >
          {task.title}
        </span>

        <button
          className="saas-del-btn"
          onClick={() => onDelete(task)}
          aria-label="Delete task"
        >
          ×
        </button>
      </div>
    );
  }

  /* ── Terminal render ──────────────────────────────────────────── */
  return (
    <li className={`term-task-item${task.completed ? " term-task-item--done" : ""}`}>
      <button
        className="term-checkbox"
        onClick={() => onToggle(task)}
        aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
      >
        {task.completed ? "[x]" : "[ ]"}
      </button>

      <span className="term-task-index">
        {String(index + 1).padStart(3, "0")}
      </span>

      <span className="term-task-title" title={task.title}>
        {task.title}
      </span>

      <button
        className="term-btn term-btn--danger term-btn--xs"
        onClick={() => onDelete(task)}
        aria-label="Delete task"
      >
        [RM]
      </button>
    </li>
  );
}
