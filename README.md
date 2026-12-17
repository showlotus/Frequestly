# Requestly HTTP Interceptor (Fork)

**Offline, self-contained Requestly browser extension: the full HTTP interception and debugging UI embedded inside the extension, with no local server or hosted backend required.**

Requestly is an open-source HTTP interception and traffic debugging tool. This repository is a fork of [requestly/requestly](https://github.com/requestly/requestly) focused on running the full app embedded inside the browser extension without a local server or hosted backend. Rules are stored locally in `chrome.storage`.

## Contents

- Browser Extension (`browser-extension/`)
- Web App UI (`app/`)
- Shared Types and Helpers (`shared/`)
- Core Rule Processor (`common/rule-processor/`)
- Offline Embedded Build (`offline/`)

## Requirements

- Node.js >= 18.18.0
- npm >= 8.0.0
- Chromium-based browser (Chrome or Edge) for loading the unpacked extension

## Offline Embedded Build (Recommended)

```bash
bash build.sh
```

The script builds the web app in embedded mode, builds the browser extension, and copies the app into the extension `dist` directory. The first run requires network access to install dependencies.

1. Open `chrome://extensions` (or `edge://extensions`) and enable Developer mode.
2. Choose **Load unpacked** and select `browser-extension/mv3/dist`.
3. Click **Open dashboard** in the extension popup (or open the extension options page).

The app then runs from `chrome-extension://<extension-id>/index.html` with no local server required. See [offline/README.md](./offline/README.md) for details, known limitations, and the verification checklist.

## Project Structure

- [Browser Extension](./browser-extension)
- [UI Application](./app)
- [Getting Started](./getting-started.md)
- [Contributing](./CONTRIBUTING.md)
- [Upstream Repository](https://github.com/requestly/requestly)

## License

Requestly is licensed under the GNU AGPLv3, except for the `ee/` directory which is covered by [ee/LICENSE](./ee/LICENSE). See [LICENSE](./LICENSE) for details.
