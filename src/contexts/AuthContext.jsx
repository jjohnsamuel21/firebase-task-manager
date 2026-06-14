// src/contexts/AuthContext.jsx
// ----------------------------------------------------------------------
// Wraps Firebase Auth in a React context so any component can do
// `const { currentUser, login, logout } = useAuth()`.
// ----------------------------------------------------------------------

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { auth } from "../firebase";

const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // signup() creates a new user with email/password
  function signup(email, password) {
    return createUserWithEmailAndPassword(auth, email, password);
  }

  // login() signs an existing user in
  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  // logout() signs the current user out
  function logout() {
    return signOut(auth);
  }

  // onAuthStateChanged fires once on load, then again any time
  // the user logs in/out, or their token refreshes.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return unsubscribe; // cleanup on unmount
  }, []);

  const value = {
    currentUser,
    signup,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
