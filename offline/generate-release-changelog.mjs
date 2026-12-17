#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const runGit = (gitArgs) => {
  return execFileSync("git", gitArgs, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
};

const resolveTag = () => {
  const argTag = getArg("--tag");
  if (argTag) {
    return argTag;
  }

  if (process.env.GITHUB_REF_NAME) {
    return process.env.GITHUB_REF_NAME;
  }

  return runGit(["describe", "--tags", "--abbrev=0", "--match", "v*"]);
};

const tag = resolveTag();
const version = getArg("--version", tag.replace(/^v/, ""));

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`Invalid version "${version}" (expected x.y.z)`);
  process.exit(1);
}

const getPreviousTag = () => {
  try {
    return runGit(["describe", "--tags", "--abbrev=0", "--match", "v*", `${tag}^`]);
  } catch {
    return null;
  }
};

const NOISE_COMMIT_PATTERNS = [/^docs\(changelog\):/i, /^chore\(release\):/i, /^Requestly v\d+\.\d+\.\d+ released$/i];

const previousTag = getPreviousTag();
const range = previousTag ? `${previousTag}..${tag}` : tag;

const logs = runGit(["log", "--no-merges", "--pretty=format:%s", range])
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line.length > 0)
  .filter((line) => !NOISE_COMMIT_PATTERNS.some((pattern) => pattern.test(line)));

const generateReleaseNotes = (notesPath) => {
  const changes = logs.length ? logs.map((log) => `- ${log}`).join("\n") : "- No user-facing changes in this release.";

  const previousLine = previousTag ? `\n**Previous tag:** \`${previousTag}\`\n` : "";
  const installGuide = `## Installation

Use \`requestly_v${version}.zip\` (recommended):

1. Download the zip file.
2. Open \`chrome://extensions\` and enable **Developer mode**.
3. Drag the zip onto the page, or unzip it and click **Load unpacked** selecting the folder containing \`manifest.json\`.

The \`.crx\` file requires a Chrome Web Store publisher proof and cannot be installed from a direct download.

`;
  const body = `## What's Changed\n\n${changes}\n${previousLine}${installGuide}`;

  fs.mkdirSync(path.dirname(notesPath), { recursive: true });
  fs.writeFileSync(notesPath, body);
  console.log(`Generated release notes: ${notesPath}`);
};

const updateChangeLogs = (changelogPath) => {
  if (!fs.existsSync(changelogPath)) {
    console.error(`Changelog file not found: ${changelogPath}`);
    process.exit(1);
  }

  let source = fs.readFileSync(changelogPath, "utf8");
  const escapedVersion = version.replace(/\./g, "\\.");
  if (new RegExp(`version:\\s*"${escapedVersion}"`).test(source)) {
    console.log(`Version ${version} already exists in ${changelogPath}; skipping insert`);
    return;
  }

  const anchor = `  {\n    version: VERSION_NEXT,\n    logs: [],\n  },`;
  const anchorIndex = source.indexOf(anchor);
  if (anchorIndex === -1) {
    console.error("Could not find VERSION_NEXT block in changeLogs.ts");
    process.exit(1);
  }

  const logsLines = logs.map((log) => `      ${JSON.stringify(log)},`).join("\n");
  const logsBlock = logsLines ? `[\n${logsLines}\n    ]` : "[]";
  const entry = `\n  {\n    version: ${JSON.stringify(version)},\n    logs: ${logsBlock},\n  },`;

  const insertPosition = anchorIndex + anchor.length;
  source = source.slice(0, insertPosition) + entry + source.slice(insertPosition);

  fs.writeFileSync(changelogPath, source);
  console.log(`Inserted changelog entry for v${version} into ${changelogPath}`);
};

const notesPath = path.resolve(process.cwd(), getArg("--notes", path.join(root, "release-notes.md")));
const changelogArg = getArg("--changelog");
const changelogPath = changelogArg
  ? path.resolve(process.cwd(), changelogArg)
  : path.join(root, "app/src/views/features/Updates/changeLogs.ts");

generateReleaseNotes(notesPath);
updateChangeLogs(changelogPath);
