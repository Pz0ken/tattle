#!/bin/sh
# Builds ./tattle for every Mac: one file with a version for Apple chips and one for Intel chips.
set -eu
export BLOOD_CPU=generic MACOSX_DEPLOYMENT_TARGET=14.4
blood build tattle.main --target macos-arm64 -o tattle-arm64 --release
blood build tattle.main --target macos-x64 -o tattle-x64 --release
lipo -create tattle-arm64 tattle-x64 -output tattle
rm tattle-arm64 tattle-x64
codesign --force --sign - tattle
lipo -info tattle
