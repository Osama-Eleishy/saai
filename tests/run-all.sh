#!/usr/bin/env bash
# Runs the whole suite. Needs Node 18+ and Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
set -euo pipefail
cd "$(dirname "$0")/.."
node tests/syntax-check.js
node tests/run.js "$@"
