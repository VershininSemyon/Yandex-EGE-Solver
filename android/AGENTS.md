# Android workflow

- This folder is the Kotlin / Jetpack Compose client. Keep using the existing
  Render API; do not add automatic submission or Chrome extension integration.
- After any mobile source, renderer, resource or dependency change, run from
  the repository root: `android/scripts/build-release.sh`.
- The build must pass tests and lint and replace `frontend/public/ege-solver.apk`.
  Keep `frontend/public/android-version.json` consistent with the artifact.
- Before distributing a new version, increase `code` in `version.properties`.
  Keep applicationId and release signing identity unchanged for updates.
- Never commit or print credentials from `.signing/`. If an established release
  identity is missing, restore it from backup rather than generating another.
- Keep the reader libraries packaged locally and Shkolkovo reading surfaces light.
