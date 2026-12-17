#!/bin/bash
set -euo pipefail
umask 077
label=local.codex.knob-status
base="$HOME/Library/Application Support/KnobCodexBridge"
plist="$HOME/Library/LaunchAgents/$label.plist"
domain="gui/$(id -u)"
src="$(cd "$(dirname "$0")" && pwd)"
stop() {
  if launchctl print "$domain/$label" >/dev/null 2>&1; then
    launchctl bootout "$domain/$label"
  fi
}
case "${1:-status}" in
  install)
    node_path="$(command -v node)"
    "$node_path" -e 'require("node:sqlite")'
    if [[ -e "$plist" ]] && ! grep -Fq "$base/bridge.cjs" "$plist"; then
      echo "An unrelated service already uses this label." >&2
      exit 1
    fi
    mkdir -p "$base" "$HOME/Library/LaunchAgents"
    stop
    for file in activity.cjs keyboard.cjs bridge.cjs; do
      install -m 600 "$src/$file" "$base/$file"
    done
    cat > "$plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key>
  <array><string>$node_path</string><string>$base/bridge.cjs</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>15</integer>
  <key>ProcessType</key><string>Background</string>
</dict>
</plist>
EOF
    plutil -lint "$plist"
    launchctl bootstrap "$domain" "$plist"
    ;;
  status)
    launchctl print "$domain/$label" | grep -E 'state =|pid =|last exit code' || echo "Stopped"
    if [[ -f "$base/status.json" ]]; then cat "$base/status.json"; fi
    ;;
  stop) stop ;;
  start) launchctl bootstrap "$domain" "$plist" ;;
  uninstall)
    grep -Fq "$base/bridge.cjs" "$plist" || exit 1
    stop
    rm -f "$plist"
    for file in activity.cjs keyboard.cjs bridge.cjs status.json status.json.tmp; do
      rm -f "$base/$file"
    done
    rmdir "$base" 2>/dev/null || true
    ;;
  *) echo "Usage: bash service.sh [install|status|stop|start|uninstall]" >&2; exit 2 ;;
esac
