#!/usr/bin/env node
// scripts/generate-sw.js
// Reads .env and substitutes %%VAR%% placeholders in the SW template.

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const envPath = path.join(root, ".env");
const templatePath = path.join(root, "public", "firebase-messaging-sw.template.js");
const outputPath = path.join(root, "public", "firebase-messaging-sw.js");

if (!fs.existsSync(envPath)) {
  console.error("ERROR: .env not found. Copy .env.example to .env and fill in values.");
  process.exit(1);
}

// Parse .env manually — no external deps needed.
const env = {};
fs.readFileSync(envPath, "utf8")
  .split("\n")
  .forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const eq = trimmed.indexOf("=");
    if (eq === -1) return;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    env[key] = value;
  });

const template = fs.readFileSync(templatePath, "utf8");

const output = template.replace(/%%(\w+)%%/g, (_, key) => {
  if (!(key in env)) {
    console.error(`ERROR: Missing env var: ${key}`);
    process.exit(1);
  }
  return env[key];
});

fs.writeFileSync(outputPath, output, "utf8");
console.log("Generated public/firebase-messaging-sw.js from .env");
