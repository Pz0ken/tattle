#!/bin/sh
# Puts the Blood compiler in ./.blood for the GitHub build on a Mac, after checking that it is the file we expect.
set -eu
version=0.0.26
sha256=d057a989731a975d68da322a5cee546b72dff5a0553ae9a7df0bf3cdbe2bf028
file="$(mktemp -d)/blood.tar.gz"
curl -fsSL "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-macos-arm64.tar.gz" -o "$file"
echo "$sha256  $file" | shasum -a 256 -c -
mkdir -p .blood && tar xzf "$file" -C .blood
bin="$PWD/.blood"
if [ -n "${GITHUB_PATH:-}" ]; then echo "$bin" >> "$GITHUB_PATH"; fi
"$bin/blood" --version
clang --version | head -1
