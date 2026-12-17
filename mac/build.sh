#!/bin/bash
set -eu
cd "$(dirname "$0")"
app="${1:-$PWD/Knob1 Pets.app}"
mkdir -p "$app/Contents/MacOS"
swiftc -O -module-cache-path "${TMPDIR:-/tmp}/knobpets-swift-cache" Core.swift main.swift -o "$app/Contents/MacOS/Knob1Pets"
cp Info.plist "$app/Contents/"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
