# Browser Extension (MV3)

This is based on Chrome Manifest V3.

## Install dependencies

```sh
npm install
```

## Build

The recommended way to build the self-contained embedded extension is from the repository root:

```sh
bash build.sh
```

The output is written to `browser-extension/mv3/dist`. Load it from [chrome://extensions](chrome://extensions) with Developer mode enabled and choose **Load unpacked**.

## Local development

### Configuration

```sh
BROWSER=chrome ENV=local npm run config
```

### Run on Chrome

```sh
npm run build
```

### Build in watch mode

To build automatically on doing changes in source files (Watch mode):

```sh
npm run watch
```

Open another terminal instance, navigate to `browser-extension/common` and run: `npm run watch`.

## Release

Releases are published by pushing a version tag (for example `v26.12.15`). The GitHub Actions workflow builds the embedded extension and publishes `requestly_v<version>.crx` to the GitHub Release.
