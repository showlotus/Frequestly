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

## Offline Embedded Build (Recommended)

Build the web app in embedded mode together with the browser extension (no local server required):

```sh
bash offline/build-embedded.sh
```

Then load `browser-extension/mv3/dist` in `chrome://extensions` with Developer mode enabled. Click **Open app** in the extension popup.

See [offline/README.md](./offline/README.md) for the full build flow, usage, and known limitations.

## Local Development Mode (Optional)

### Install

```sh
sh install.sh local
```

### Build

```sh
sh build.sh
```

### Test

```sh
sh test.sh
```

### Run the app from localhost

```sh
bash offline/build.sh
bash offline/start.sh
```

Then open http://localhost:3000.

## Develop individual modules

### UI application:

👉 Follow [README](./app/README.md).

### Browser extension:

👉 Follow [README](./browser-extension/README.md).

### Rule processor:

👉 Follow [README](./common/rule-processor/README.md).
