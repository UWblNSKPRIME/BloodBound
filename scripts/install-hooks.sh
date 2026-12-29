#!/bin/sh
set -e
root="$(git rev-parse --show-toplevel)"
git -C "$root" config core.hooksPath .githooks
chmod +x "$root/.githooks/pre-commit" 2>/dev/null || true
echo "installed: core.hooksPath=.githooks (pre-commit runs scripts/check-workflow.mjs)"
