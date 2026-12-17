# Getting Started

This repository contains the modules that make up Requestly:

- UI application (`app/`)
- Browser extension (`browser-extension/`)
- Shared code (`shared/`) and rule processor (`common/rule-processor/`)

### Requirements

Please make sure that Node.js >= 18.18.0 and npm >= 8.0.0 are installed.

#### Windows Users

If you're using Windows and encounter issues while cloning this repository (due to long file paths), run this command first:

```sh
git config --system core.longpaths true
```

## Offline Embedded Build

Build the web app in embedded mode together with the browser extension (no local server required):

```sh
bash build.sh
```

Then load `browser-extension/mv3/dist` in `chrome://extensions` with Developer mode enabled. Click **Open dashboard** in the extension popup.

See [offline/README.md](./offline/README.md) for the full build flow, usage, and known limitations.

## Release

Push a `v*` tag (for example `v26.12.15`) to trigger the GitHub Actions workflow, which builds the embedded extension as `requestly_v<version>.crx` and `requestly_v<version>.zip` and publishes them to a GitHub Release. Use the `.zip` with **Load unpacked** (or drag it onto `chrome://extensions`); the `.crx` cannot be installed directly because Chrome requires a Web Store publisher proof.

## Develop individual modules

### UI application:

👉 Follow [README](./app/README.md).

### Browser extension:

👉 Follow [README](./browser-extension/README.md).

### Rule processor:

👉 Follow [README](./common/rule-processor/README.md).
