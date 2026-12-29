#!/bin/sh
# Puts the Blood compiler in ./.blood for the GitHub build on a Mac or on Linux, after checking that it is the file we expect.
set -eu
version=0.0.26
case "$(uname)" in
  Darwin) name=macos-arm64 sha256=d057a989731a975d68da322a5cee546b72dff5a0553ae9a7df0bf3cdbe2bf028 sum="shasum -a 256" ;;
  *) name=linux-x86_64 sha256=48d8559540831112ae35d5699db990eec5176566eee8e3ac29505fd34e62c1e6 sum=sha256sum
     sudo apt-get install -yq clang-18 lld-18 llvm-18 > /dev/null ;;
esac
file="$(mktemp -d)/blood.tar.gz"
curl -fsSL "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-$name.tar.gz" -o "$file"
echo "$sha256  $file" | $sum -c -
mkdir -p .blood && tar xzf "$file" -C .blood
bin="$PWD/.blood"
if [ -n "${GITHUB_PATH:-}" ]; then echo "$bin" >> "$GITHUB_PATH"; fi
"$bin/blood" --version
