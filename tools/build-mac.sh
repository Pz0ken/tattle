#!/bin/sh
# Builds ./tattle for every Mac: one file with a version for Apple chips and one for Intel chips.
# Works on a Mac and on Linux. On Linux it needs LLVM 18, and links against the lists of names in tools/mac-sdk.
set -eu
export BLOOD_CPU=generic MACOSX_DEPLOYMENT_TARGET=14.4
lipo=lipo
if [ "$(uname)" = Linux ]; then
  llvm=/usr/lib/llvm-18/bin; lipo=$llvm/llvm-lipo
  export BLOOD_CC="$PWD/.blood/cc" BLOOD_MACOSX_SDK="$PWD/tools/mac-sdk" SDKROOT="$PWD/tools/mac-sdk" PATH="$llvm:$PATH"
  printf '#!/bin/sh\nexec %s/clang -fuse-ld=lld -Wl,-adhoc_codesign "$@"\n' "$llvm" > .blood/cc; chmod +x .blood/cc
fi
blood build tattle.main --target macos-arm64 -o tattle-arm64 --release
blood build tattle.main --target macos-x64 -o tattle-x64 --release
$lipo -create tattle-arm64 tattle-x64 -output tattle
rm tattle-arm64 tattle-x64
if [ "$(uname)" = Darwin ]; then codesign --force --sign - tattle; fi
$lipo -info tattle
