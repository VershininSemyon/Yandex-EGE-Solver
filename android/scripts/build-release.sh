#!/usr/bin/env bash
set -euo pipefail
ANDROID_PROJECT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_ROOT="$(cd -- "$ANDROID_PROJECT/.." && pwd)"
cd "$ANDROID_PROJECT"
if [[ ! -f .signing/release.properties || ! -f .signing/release.jks ]]; then
    echo 'Отсутствует ключ release. Выполните python3 scripts/init-signing.py и сохраните резервную копию .signing.' >&2
    exit 1
fi
# Dependencies are shared with the existing frontend renderer. No CDN at runtime.
"$REPO_ROOT/frontend/node_modules/.bin/vite" build --config reader/vite.config.mjs
cp reader/index.html app/src/main/assets/reader/index.html
./gradlew --no-daemon :app:testDebugUnitTest :app:lintRelease :app:assembleRelease
APK="app/build/outputs/apk/release/app-release.apk"
[[ -s "$APK" ]] || { echo 'Release APK не найден' >&2; exit 1; }
# Stage on the destination filesystem so a failed build never replaces the APK.
cp "$APK" "$REPO_ROOT/frontend/public/.ege-solver.apk.tmp"
mv "$REPO_ROOT/frontend/public/.ege-solver.apk.tmp" "$REPO_ROOT/frontend/public/ege-solver.apk"
python3 - <<'PY'
import hashlib, json
from pathlib import Path
root = Path.cwd().parent
props = dict(line.split('=', 1) for line in Path('version.properties').read_text().splitlines() if '=' in line)
apk = root / 'frontend/public/ege-solver.apk'
(root / 'frontend/public/android-version.json').write_text(json.dumps({'versionCode': int(props['code']), 'versionName': props['name'], 'sha256': hashlib.sha256(apk.read_bytes()).hexdigest(), 'url': '/ege-solver.apk'}, indent=2) + '\n')
print(f"APK {props['name']} ({props['code']}): {apk}")
PY
