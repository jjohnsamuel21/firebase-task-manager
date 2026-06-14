// src/components/Login.jsx

import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";

function useTypewriter(text, speed = 45) {
  const [displayed, setDisplayed] = useState("");
  useEffect(() => {
    setDisplayed("");
    let i = 0;
    const id = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return displayed;
}

export default function Login() {
  const { theme } = useTheme();
  const { login, signup } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const systemLine = useTypewriter(
    isSignup ? "INIT NEW USER SESSION..." : "AWAITING CREDENTIALS...",
    40
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isSignup) {
        await signup(email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function toggleMode() {
    setIsSignup(!isSignup);
    setError("");
  }

  /* ── SaaS render ──────────────────────────────────────────────── */
  if (theme === "saas") {
    return (
      <div className="saas-login-wrapper">
        <div className="saas-login-card">

          <div className="saas-badge" style={{ marginBottom: 28 }}>
            <span className="saas-badge-dot" />
            <span>Task Manager</span>
          </div>

          <h1 className="saas-display" style={{ marginBottom: 8 }}>
            {isSignup ? (
              <>Create your<br /><span className="saas-gradient-word">workspace.</span></>
            ) : (
              <>Welcome<br /><span className="saas-gradient-word">back.</span></>
            )}
          </h1>
          <p className="saas-subtext" style={{ marginBottom: 32 }}>
            {isSignup
              ? "Start organizing your work in seconds."
              : "Sign in to continue your workflow."}
          </p>

          {error && (
            <div className="saas-error-box" style={{ marginBottom: 20 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label className="saas-label" htmlFor="saas-email">
                Email address
              </label>
              <input
                id="saas-email"
                className="saas-input"
                type="email"
                value={email}
                required
                autoComplete="email"
                placeholder="you@example.com"
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label className="saas-label" htmlFor="saas-password">
                Password
              </label>
              <input
                id="saas-password"
                className="saas-input"
                type="password"
                value={password}
                required
                minLength={6}
                autoComplete={isSignup ? "new-password" : "current-password"}
                placeholder="••••••••"
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              className="saas-btn-primary saas-btn-primary--full"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                "Processing..."
              ) : (
                <>
                  {isSignup ? "Create Account" : "Sign In"}
                  <span className="saas-btn-arrow">→</span>
                </>
              )}
            </button>
          </form>

          <div className="saas-divider" />

          <p className="saas-switch-text">
            {isSignup ? "Already have an account? " : "Don't have an account? "}
            <button className="saas-link-btn" type="button" onClick={toggleMode}>
              {isSignup ? "Sign in" : "Sign up free"}
            </button>
          </p>

        </div>
      </div>
    );
  }

  /* ── Terminal render ──────────────────────────────────────────── */
  return (
    <div className="term-login-wrapper">
      <div className="term-pane term-pane--login">

        <div className="term-pane-header">
          <div className="term-pane-header-title">
            <span>TASK-MGR</span>
            <span className="term-pane-header-sep">::</span>
            <span>AUTH-SYS v1.0.0</span>
          </div>
          <span style={{ opacity: 0.5, fontSize: 10 }}>
            {isSignup ? "MODE:CREATE" : "MODE:AUTH"}
          </span>
        </div>

        <div className="term-pane-body">

          <div className="term-login-header">
            <p className="term-system-info">
              {"// system: online  // auth: firebase.google.com"}
            </p>
            <p className="term-login-typewriter">
              &gt; {systemLine}
              <span className="term-cursor" />
            </p>
          </div>

          {error && (
            <div className="term-notice term-notice--err" style={{ marginBottom: 16 }}>
              [ERR] {error}
            </div>
          )}

          <p className="term-section-label">
            {"// "}{isSignup ? "create new account" : "sign in to continue"}
          </p>

          <form onSubmit={handleSubmit}>
            <div className="term-input-row">
              <label className="term-field-label" htmlFor="term-email">
                EMAIL....&gt;
              </label>
              <input
                id="term-email"
                className="term-input"
                type="email"
                value={email}
                required
                autoComplete="email"
                placeholder="user@domain.com"
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="term-input-row" style={{ marginBottom: 0 }}>
              <label className="term-field-label" htmlFor="term-password">
                PASSWORD.&gt;
              </label>
              <input
                id="term-password"
                className="term-input"
                type="password"
                value={password}
                required
                minLength={6}
                autoComplete={isSignup ? "new-password" : "current-password"}
                placeholder="••••••••"
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="term-form-actions">
              <button
                className="term-btn term-btn--full"
                type="submit"
                disabled={loading}
              >
                <span className="term-btn-label">
                  {loading
                    ? "[ PROCESSING... ]"
                    : isSignup
                    ? "[ CREATE ACCOUNT ]"
                    : "[ AUTHENTICATE ]"}
                </span>
              </button>
            </div>
          </form>

          <div className="term-hr">{"─".repeat(42)}</div>

          <div className="term-switch-row">
            <span className="term-muted" style={{ fontSize: 12 }}>
              {"// "}{isSignup ? "already registered?" : "no account yet?"}
            </span>
            <button
              className="term-btn term-btn--ghost term-btn--sm"
              type="button"
              onClick={toggleMode}
            >
              {isSignup ? "[ /LOGIN ]" : "[ /SIGNUP ]"}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
