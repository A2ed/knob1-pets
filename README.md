# knob1-pets

See what Codex is doing without leaving your editor. A pixel tabby types while Codex works. A tiny alien waves when a reply is waiting. Pick your companion with the upper dial on a Work Louder Knob1.

### [Pip](pip/README.md) · Select Codex
![Pip typing, waiting for review, celebrating, resting, reporting an error and offline](pip/Pip.gif)

### [Zuzu](zuzu/README.md) · Select Zuzu
![Zuzu in a flying saucer reacting to the same six states](zuzu/Zuzu.gif)

These are simulated previews. The keyboard draws each frame locally at up to 5 fps. The Mac sends a short status over USB or paired Bluetooth on changes and every ten seconds. Animation and status updates use RAM. Installation and dial changes write to device storage.

## Wireless updates on Mac

The [native Swift menu bar app](mac/README.md) supports Bluetooth and USB. We verified live Bluetooth updates on Zuzu. Click the paw to see the connection, refresh the status or pause updates. The app reads Codex activity directly. Run only one bridge at a time.

## Before you start

This experimental, unofficial project uses internal interfaces that may change. It has no affiliation with Work Louder or OpenAI. Both pets and live updates were tested on one keyboard. The packaged installer has been tested with a simulated device. Back up your settings before using it and keep USB connected during writes.

- Use an Apple silicon Mac, Node.js 26, Codex Desktop with local history, and Work Louder Input 1.2.0 installed at `/Applications/input.app`. The bridge loads Input’s existing ARM64 HID module. No npm install is needed.
- Connect one Knob1 over USB with firmware **0.6.0**. The installer refuses other versions. No firmware, Input app or third-party binaries are included.
- The bridge expects the [local database schema and paths](bridge/README.md) used by the tested Codex Desktop installation. Windows and Linux are untested. Bluetooth status support is experimental. Keep using USB for installation and removal.

## Install

Open Terminal in the extracted repository. Hold **Fn**, turn the upper dial to **Home**, and release Fn. Leave Home selected throughout installation. If the bridge is already installed, stop it first with `bash bridge/service.sh stop`.

Run either or both pet commands over USB, then choose one of the two options below.

```sh
node pets.cjs install pip
node pets.cjs install zuzu
```

### Option 1 · Native Mac app

With Xcode installed, run `bash mac/build.sh`. Move `mac/Knob1 Pets.app` to Applications and open it. For wireless use, pair the keyboard in macOS and switch to Bluetooth. If access is denied, follow the [Input Monitoring instructions](mac/README.md). The permission covers keyboard input. The app filters for widget reports. Node and Input are only needed for the installer with this option.

### Option 2 · Node login service

```sh
bash bridge/service.sh install
bash bridge/service.sh status
```

### Check your pet

Select **Codex** or **Zuzu** with Fn and the upper dial. Allow ten seconds for the first update. Ask Codex a question and watch for Working, then Done. Review means a recent unread reply. It does not detect approval prompts.

The installer saves the original dial list under `backups/` before each change, checks uploaded files byte for byte and preserves other entries. It refuses to overwrite differing pet files. If a transfer fails, check the USB connection and widget list before retrying. A disconnected device can prevent automatic recovery. The backup covers the dial list only.

## Privacy and troubleshooting

The Node login service reads local turn metadata and read receipts in read-only mode. It sends only the state and routing data to the keyboard. It does not query conversation text or use the network. Input may log USB responses. The service starts at login and keeps a single local status snapshot.

If Offline persists, check the paw menu in the Mac app. For the Node bridge, run `bash bridge/service.sh status`. Check the connection and selected pet. On Bluetooth, check for `HID access denied` in the service status. A metadata error may mean the Codex schema changed. An HID error may mean Input moved or its HID module changed. See the [bridge guide](bridge/README.md) for state timing, paths and service controls.

## Remove from the dial

Connect over USB and select Home first. Quit the native app if running. Skip the service command if you use only the native app. Skip either disable command to keep that pet.

```sh
bash bridge/service.sh stop
node pets.cjs disable pip
node pets.cjs disable zuzu
```

Run `bash bridge/service.sh uninstall` to remove the Mac service or `bash bridge/service.sh start` to resume it. Disabling leaves the widget files on the keyboard so they can be re-enabled without rewriting the artwork.

## Make a pet

Start with [Zuzu’s drawing guide](zuzu/README.md). Copy a pet folder, choose a unique bundle ID and display name in its manifest, then add the ID to `pets.cjs` and `bridge/keyboard.cjs`, and add its display name to the bundle mapping in `mac/Core.swift`. Draw with the rectangle descriptions in `build.py`, keep the status handler in `runtime.txt`, and regenerate `app.py`. Keep each file sent to the keyboard within 3,072 bytes. Test your new routing and all six poses before trying hardware.

Run the offline device simulations and sprite checks from the repository root. The first uv run may download development dependencies. These tests do not open USB or read your chat history.

```sh
node --test bridge/test.cjs pets.test.cjs
for pet in pip zuzu; do
  uv run "$pet/build.py"
  uv run "$pet/check.py"
  uv run "$pet/preview.py"
done
```

Contributions are welcome. Include a preview and say which hardware you tested. Keep local backups, device logs and vendor files out of pull requests.

[MIT license](LICENSE)
