#!/usr/bin/env bash
# Machine checks for every push: typecheck and unit tests. Pins Node from .node-version.
set -euo pipefail
cd "$(dirname "$0")/.."
if command -v fnm >/dev/null 2>&1; then
  eval "$(fnm env --shell bash)"
  fnm use --install-if-missing --silent-if-unchanged "$(cat .node-version)" >/dev/null
fi
echo "node $(node -v)"
[ -d node_modules ] || npm ci --no-audit --no-fund
echo "== typecheck"; npx tsc --noEmit --pretty false
echo "== unit tests"; node --test tests/
echo "verify: PASS"
