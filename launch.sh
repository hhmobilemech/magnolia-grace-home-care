#!/usr/bin/env bash
set -eu

project_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
port="${1:-8092}"

echo "Magnolia Grace Home Care preview: http://localhost:$port"
python3 -m http.server "$port" --directory "$project_dir"
