// src/components/TaskList.jsx
// Firestore CRUD: create/read(realtime)/update/delete
//
// Data model (collection "tasks"):
// { userId, title, completed, createdAt }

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
import { useTheme } from "../contexts/ThemeContext";
import TaskItem from "./TaskItem";
import { logTaskCreated } from "../analytics";

function buildAsciiBar(completed, total, width = 24) {
  if (total === 0) return "[" + "·".repeat(width) + "]";
  const filled = Math.round((completed / total) * width);
  return "[" + "|".repeat(filled) + "·".repeat(width - filled) + "]";
}

export default function TaskList() {
  const { currentUser, logout } = useAuth();
  const { theme } = useTheme();
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");

  useEffect(() => {
    const q = query(
      collection(db, "tasks"),
      where("userId", "==", currentUser.uid),
      orderBy("createdAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsubscribe;
  }, [currentUser.uid]);

  async function handleAddTask(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await addDoc(collection(db, "tasks"), {
      userId: currentUser.uid,
      title: title.trim(),
      completed: false,
      createdAt: serverTimestamp(),
    });
    logTaskCreated(title.trim());
    setTitle("");
  }

  async function handleToggle(task) {
    await updateDoc(doc(db, "tasks", task.id), {
      completed: !task.completed,
    });
  }

  async function handleDelete(task) {
    await deleteDoc(doc(db, "tasks", task.id));
  }

  const completedCount = tasks.filter((t) => t.completed).length;
  const pendingCount = tasks.length - completedCount;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  /* ── SaaS render ──────────────────────────────────────────────── */
  if (theme === "saas") {
    return (
      <div className="saas-dashboard-wrapper">

        {/* Sticky top bar */}
        <header className="saas-topbar">
          <div className="saas-topbar-inner">
            <div className="saas-badge saas-badge--sm">
              <span className="saas-badge-dot saas-badge-dot--pulse" />
              <span>Task Manager</span>
            </div>
            <button className="saas-btn-ghost" onClick={logout}>
              Log out
            </button>
          </div>
        </header>

        <main className="saas-main">

          {/* Page title */}
          <h1 className="saas-display saas-display--md saas-page-title">
            My <span className="saas-gradient-word">Tasks</span>
          </h1>
          <p className="saas-user-line">{currentUser.email}</p>

          {/* Add task */}
          <form onSubmit={handleAddTask} className="saas-add-form">
            <input
              className="saas-add-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              autoComplete="off"
              spellCheck={false}
            />
            <button className="saas-btn-primary" type="submit">
              + Add
            </button>
          </form>

          {/* Progress bar */}
          {tasks.length > 0 && (
            <div className="saas-progress-block">
              <div className="saas-progress-row">
                <span className="saas-progress-label">
                  {completedCount} of {tasks.length} complete &nbsp;·&nbsp; {pendingCount} pending
                </span>
                <span className="saas-progress-pct">{pct}%</span>
              </div>
              <div className="saas-progress-track">
                <div
                  className="saas-progress-fill"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          {/* Task list */}
          {tasks.length === 0 ? (
            <div className="saas-empty">
              <p>No tasks yet — add one above to get started.</p>
            </div>
          ) : (
            <div className="saas-task-stack">
              {tasks.map((task, i) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  index={i}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}

        </main>
      </div>
    );
  }

  /* ── Terminal render ──────────────────────────────────────────── */
  return (
    <div className="term-dashboard-wrapper">
      <div className="term-pane term-pane--dashboard">

        {/* Title bar */}
        <div className="term-pane-header">
          <div className="term-pane-header-title">
            <span>TASK-MGR</span>
            <span className="term-pane-header-sep">{"//"}</span>
            <span className="term-pane-header-email">{currentUser.email}</span>
          </div>
          <button
            className="term-btn term-btn--sm term-btn--on-green"
            onClick={logout}
          >
            [LOGOUT]
          </button>
        </div>

        {/* Add task */}
        <div className="term-pane-section">
          <p className="term-section-label">&gt; ADD TASK</p>
          <form
            onSubmit={handleAddTask}
            className="term-input-row"
            style={{ marginBottom: 0 }}
          >
            <span className="term-prompt-char">$</span>
            <input
              className="term-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="describe your task..."
              autoComplete="off"
              spellCheck={false}
            />
            <button className="term-btn term-btn--sm" type="submit">
              [ ADD ]
            </button>
          </form>
        </div>

        {/* Divider */}
        <div className="term-pane-divider">{"─".repeat(80)}</div>

        {/* Task list */}
        <div
          className="term-pane-section"
          style={{ paddingTop: 8, paddingBottom: 8 }}
        >
          {tasks.length === 0 ? (
            <p className="term-empty-state">
              {"// no tasks found. add one above."}
            </p>
          ) : (
            <ul className="term-task-list">
              {tasks.map((task, i) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  index={i}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Footer progress */}
        {tasks.length > 0 && (
          <div className="term-pane-footer">
            <div className="term-progress">
              <span className="term-progress-bar">
                {buildAsciiBar(completedCount, tasks.length)}
              </span>
              <span className="term-progress-stats">
                {completedCount}/{tasks.length} COMPLETE &nbsp;·&nbsp; {pendingCount} PENDING
              </span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
