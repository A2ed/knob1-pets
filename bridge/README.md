# Codex status for Knob1

The bridge runs locally as the macOS login service `local.codex.knob-status`. Hold Fn and turn the upper dial to choose Codex (Pip) or Zuzu. Home and Timer remain available. The bridge never changes the selected screen or writes keyboard files.

## Display

| Label | Meaning |
|---|---|
| Working | At least one recent Codex Desktop user chat has a turn in progress. |
| Done | The most recent turn completed within 20 seconds and no other turn is active. |
| Review | A completed reply remains unread, up to 10 minutes after completion. This does not detect approval prompts. |
| Error | The most recent turn failed within 60 seconds. A tool failure inside a running turn does not count. |
| Idle | No qualifying activity. Interrupted turns do not trigger Done. |
| Offline | The widget has received no status for 30 seconds. Check the connection and the service. |

The bridge checks local metadata once per second. Working takes precedence over completed turns. It ignores archived threads, agents, and threads with no updates for 30 minutes. Status changes are sent when detected. Every 10 seconds the bridge refreshes the status if either pet is selected. It looks up the selected pet’s process before sending each update. It checks again after four seconds if disconnected or on another screen. Only one Knob1 should be attached.

## Controls

Open Terminal in the folder containing this README. The service runs independently from a private installed copy.

- `bash service.sh status` shows the service and its last status snapshot. Check the timestamp. A sent message confirms an HID write, not a display acknowledgement.
- `bash service.sh stop` stops it until login or manual start.
- `bash service.sh start` starts the stopped service.
- `bash service.sh install` installs or refreshes the service from this folder.
- `bash service.sh uninstall` removes this service and its installed copy. The keyboard widgets stay installed.
- `node --test test.cjs` runs offline tests using temporary databases and simulated USB and Bluetooth reports.

## Compatibility and privacy

Tested with an Apple silicon Mac, Node 26, Work Louder Input 1.2.0 in /Applications, Knob1 firmware 0.6.0 over USB, and the local.codex.status widget. The bridge also supports local.codex.zuzu. Uses Input's bundled HID library. No npm install, network connection or API key is required. The bridge reads lifecycle fields and read receipts from Codex's state_5.sqlite and thread_history_1.sqlite in read-only mode. It does not select message text, tool arguments, titles or file paths. Only a state label and routing information go to the keyboard.

The service stores one status snapshot in ~/Library/Application Support/KnobCodexBridge/status.json. Input may log unmatched request IDs because it also sees replies to the bridge’s USB queries. The bridge uses internal database and device interfaces that may change in future updates. If the status shows metadata unavailable or HID unavailable after an upgrade, check the database names and Input library path. The service definition is ~/Library/LaunchAgents/local.codex.knob-status.plist.

## Bluetooth status updates

Pair the keyboard in macOS and select a pet. The bridge recognizes numbered Knob1 profiles such as `knob1 #1` with the same vendor and product IDs as USB. Only one matching interface may be present. Widget installation and removal still require USB.

On Bluetooth the vendor channel shares a device path with the keyboard. The bridge ignores unrelated reports and never records keystrokes. If the login service shows `HID access denied`, the Mac has refused access even if a foreground test worked. Input Monitoring is a broad permission. Granting it to a general Node executable can affect other scripts using that executable. USB remains available without granting that permission.
