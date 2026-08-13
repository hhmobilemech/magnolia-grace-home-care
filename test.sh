#!/usr/bin/env bash
set -eu

project_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
cd "$project_dir"
node --test --test-reporter=spec tests/site.test.js tests/care-guide.test.js tests/intro.test.js tests/living-botanical.test.js tests/intake.test.js
