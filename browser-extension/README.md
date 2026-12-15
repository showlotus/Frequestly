# Browser Extension

This sub-project consists of following components:
- Node version >= 18.18.0
- [Extension on Manifest V3](./mv3/README.md)
- [Common code between above two versions](./common/README.md)
- [Configurations - browser, environment](./config/README.md)

## Install

To install all components, run the repository root install script:

```sh
sh install.sh
```

## Build

Build the self-contained embedded extension from the repository root:

```sh
bash build.sh
```

The output is written to `browser-extension/mv3/dist`.

## Run

Follow READMEs of individual components for further guidance.
