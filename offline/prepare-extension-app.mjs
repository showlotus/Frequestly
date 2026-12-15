import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appBuild = path.join(root, "app", "build");
const extensionDist = path.join(root, "browser-extension", "mv3", "dist");

if (!fs.existsSync(path.join(appBuild, "index.html"))) {
  console.error("app/build/index.html not found. Build the app first.");
  process.exit(1);
}

if (!fs.existsSync(path.join(extensionDist, "manifest.json"))) {
  console.error("browser-extension/mv3/dist/manifest.json not found. Build the extension first.");
  process.exit(1);
}

fs.cpSync(appBuild, extensionDist, {
  recursive: true,
  filter: (source) => path.basename(source) !== "manifest.json",
});

const indexPath = path.join(extensionDist, "index.html");
let html = fs.readFileSync(indexPath, "utf8");

html = html.replace(/\s*<link rel="manifest" href="\/manifest\.json" \/>/g, "");
html = html.replace(/\s*<script[^>]*src="https:\/\/accounts\.google\.com\/gsi\/client"[^>]*><\/script>/g, "");

if (!html.includes('src="/app-embedded.js"')) {
  html = html.replace(
    /(\s*<script type="module")/,
    '\n    <script src="/app-embedded.js"></script>$1'
  );
}

fs.writeFileSync(indexPath, html);

const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/g)];
if (inlineScripts.length > 0) {
  console.error("Inline scripts remain in extension index.html:");
  inlineScripts.forEach((match) => console.error(match[0].slice(0, 120)));
  process.exit(1);
}

const requiredFiles = ["index.html", "app-embedded.js", "manifest.json"];
for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(extensionDist, file))) {
    console.error("Missing extension app artifact: " + file);
    process.exit(1);
  }
}

const assetsDir = path.join(extensionDist, "assets");
if (!fs.existsSync(assetsDir) || !fs.readdirSync(assetsDir).some((file) => file.endsWith(".js"))) {
  console.error("Missing extension app assets in dist/assets");
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(path.join(extensionDist, "manifest.json"), "utf8"));
if (!manifest.options_ui || manifest.options_ui.page !== "index.html") {
  console.error("manifest.options_ui.page must be index.html");
  process.exit(1);
}

console.log("Extension app prepared:");
console.log("  " + path.join(extensionDist, "index.html"));
console.log("  " + path.join(extensionDist, "app-embedded.js"));
