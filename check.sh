#!/usr/bin/env bash
set -euo pipefail
export PATH="$PATH:$(go env GOPATH)/bin"
[ -f wails.json ] || { echo "Run this from the project folder"; exit 1; }

[ -f app_test.go ] || unzip -o ~/Downloads/orutu-step2.zip -d .

echo "== 1/4 Frontend checks"
(cd frontend && npm ci && npm run typecheck && npm test)

echo "== 2/4 Build the app"
wails build

echo "== 3/4 Go tests"
go test ./...

echo "== 4/4 Commit and push"
git add -A
git diff --cached --quiet || git commit -m "Add type checking, first tests and CI builds"
git push
echo "ALL CHECKS PASSED"
