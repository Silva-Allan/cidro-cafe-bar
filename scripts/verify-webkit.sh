#!/bin/sh
# Roda scripts/verify-webkit.mjs no contêiner oficial do Playwright (o WebKit só instala
# nativamente em Ubuntu/Debian). Usa podman, ou docker se não houver podman.
set -e
V=$(node -p "require('./node_modules/@playwright/test/package.json').version")
if command -v podman >/dev/null 2>&1; then E=podman; else E=docker; fi
exec "$E" run --rm -v "$PWD":/work:z -w /work "mcr.microsoft.com/playwright:v$V-noble" node scripts/verify-webkit.mjs
