# Knob1 Pets for macOS

The paw in the menu bar shows the selected pet, transport, Codex activity and last successful send. A filled paw means the latest status was sent. The keyboard does not acknowledge individual frames. Pause stops further polling until resumed. The pet will show Offline after 30 seconds without updates.

## Local build

With Xcode installed, run `bash build.sh` in this directory. Copy the resulting Knob1 Pets.app to Applications before opening it. This build is ad hoc signed. Rebuilding may require new permission. Install the keyboard widgets over USB first. Stop the Node bridge before using the app and avoid running both at login.

Bluetooth shares the Knob1 keyboard interface. If macOS denies access, allow only Knob1 Pets under System Settings → Privacy & Security → Input Monitoring and reopen it. The permission is broad. The callback filters for report 6 and the widget channel, discarding other reports. Activity queries use read-only SQLite with no message text. Only connection diagnostics and login status are saved in app preferences.

The app tries the macOS login item API from Launch at Login. If a separate LaunchAgent opens the app at login, leave that menu option off. The checkbox reports only the built-in registration.

## Test without a keyboard

```sh
swiftc Core.swift tests/main.swift -o "$TMPDIR/test-knob1-pets"
"$TMPDIR/test-knob1-pets"
```
