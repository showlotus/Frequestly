This repo contains the client-side code for the Requestly app - a developer tool for intercepting, modifying, and debugging HTTP requests.

# Sub directories

## `app/` - React Web Application
The main React application that provides the UI for Requestly. This code runs in:
- Web browser (https://app.requestly.io)
- Desktop app (loaded inside Electron from `../requestly-desktop-app`)
- Browser extension popup/options pages

The app contains features for:
- Rule creation and management (Redirect, Modify Headers, Insert Scripts, etc.)
- API Client (Postman-like REST API testing)
- Mock Server
- Session Recording and playback
- Network Inspector
- Workspace and team management
- Billing and subscriptions

See `app/claude.md` for detailed breakdown of the app structure.

## `shared/` - Shared Types and Common Helpers
Common TypeScript types and utility functions used across the codebase. This includes:
- Core entity type definitions (Rules, Groups, Sessions, etc.)
- Shared helper functions
- Constants and enums

This code is shared between the app, browser extension, and other parts of the system.

## `browser-extension/` - Browser Extension Code
Browser extension implementation for Chrome, Firefox, Safari, Edge, and other browsers. Provides:
- Request interception using webRequest/declarativeNetRequest APIs
- Rule execution in the browser context
- Background service worker/script
- Content scripts for script injection
- Extension popup UI (loads React app from `app/`)
- Communication with the desktop app and web app

The extension shares the rule processor from `common/rule-processor`.

## `offline/` - Offline Embedded Build
Build scripts for running the full app inside the browser extension without a local server or hosted backend:
- `offline/build-embedded.sh` - builds shared packages, the app in embedded mode, and the extension, then copies the app into the extension `dist`
- `offline/prepare-extension-app.mjs` - injects the embedded bridge and cleans the extension HTML
- `offline/build.sh` / `offline/start.sh` - optional localhost development mode
- `offline/serve.mjs` - static fallback server for local development

The embedded mode is controlled by `APP_IN_EXTENSION` in the extension config (`browser-extension/config/configs/env/embedded.json`) and `VITE_APP_IN_EXTENSION=true` in `app/.env.embedded`. See `offline/README.md` for the full workflow.

## `common/rule-processor/` - Core Rule Processing Engine
The core rule execution engine that processes Requestly rules. This code is shared across:
- Browser extension (rule execution in browser)
- Desktop app (rule execution in proxy)
- Web app (rule preview and validation)

Contains the logic for:
- Evaluating rule conditions (URL matching, resource type, etc.)
- Applying rule modifications (redirects, header changes, response modifications, etc.)
- Rule prioritization and conflict resolution
- Performance-optimized rule matching

# Architecture Overview

Requestly follows a modular architecture:
```
┌─────────────────────────────────────────────────────────┐
│                    Web App (app/)                        │
│              React + Redux + Firebase                    │
│         (runs in browser, desktop, extension)            │
└─────────────────────────────────────────────────────────┘
                           │
                           │ uses
                           ▼
┌─────────────────────────────────────────────────────────┐
│              Shared Types (shared/)                      │
│              Common utilities and types                  │
└─────────────────────────────────────────────────────────┘
                           │
                           │ uses
                           ▼
┌─────────────────────────────────────────────────────────┐
│          Browser Extension (browser-extension/)          │
│           Uses webRequest/declarativeNetRequest          │
└─────────────────────────────────────────────────────────┘
                           │
                           │ uses
                           ▼
┌─────────────────────────────────────────────────────────┐
│         Rule Processor (common/rule-processor/)          │
│          Core rule matching and execution logic          │
│        (shared across extension, desktop, web)           │
└─────────────────────────────────────────────────────────┘
```

# External Dependencies

The upstream project integrates with sibling repositories that are not present in this fork:
- `../requestly-cloud/` - Firebase Cloud Functions backend (authentication, database, serverless functions)
- `../requestly-desktop-app/` - Electron desktop app wrapper (loads `app/` UI and runs proxy for interception)

The fork's primary target is the offline embedded extension build in `offline/`, which does not require those repositories or a hosted backend.