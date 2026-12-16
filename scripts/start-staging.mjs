// Start Expo against the staging Firebase project (test data only).
// Values in .env.staging override .env.local for this run.
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";

const env = { ...process.env };
for (const line of readFileSync(".env.staging", "utf8").split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (match) env[match[1]] = match[2];
}
console.log(`Using Firebase project: ${env.EXPO_PUBLIC_FIREBASE_PROJECT_ID} (staging)`);
const child = spawn("npx", ["expo", "start", "-c", ...process.argv.slice(2)], {
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});
child.on("exit", (code) => process.exit(code ?? 0));
