## Steps

### Generate Release builds

- Switch to repository root
- Run command: `bash build.sh`
- Run `cd browser-extension/mv3 && node scripts/createCrx.js` to package the embedded extension as `builds/requestly_v<version>.crx` and `builds/requestly_v<version>.zip`

### Automated release

- Push a version tag (for example `git tag -a v26.12.15 -m "Release v26.12.15" && git push origin v26.12.15`)
- The GitHub Actions workflow builds the embedded extension, packages the CRX and unpacked ZIP, creates the GitHub Release, and updates the changelog.

### Post Release

- The workflow commits the changelog and version updates to the default branch automatically.
