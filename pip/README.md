# Pip for the Knob1

Select **Codex** using Fn and the upper dial. The local bridge sends the current state when it detects the widget and refreshes it at ten-second intervals. The widget draws at up to five frames per second. It reuses rectangular LVGL objects instead of allocating a canvas. Motion does not involve file writes.

![Preview of six states](Pip.gif)

The preview simulates LVGL positioning. The font on the device may differ.

- Working shows typing paws and a laptop.
- Review shows an envelope for a recent unread reply.
- Done shows a jumping cat and a heart.
- Idle shows a moon and closed eyes.
- Error shows a shaking cat and an alert symbol.
- Offline appears when no message has arrived for 30 seconds.

## Files

The device uses `app.py` and `manifest.json`. Edit the shapes in `build.py` or the drawing logic in `runtime.txt`. Run these from this folder to rebuild and test locally.

```sh
uv run build.py
uv run check.py
uv run preview.py
```

The first command regenerates app.py. The second compiles it with MicroPython's Xtensa cross-compiler. The third uses simulated display objects to check 144 frames, screen bounds, and the heartbeat timeout. None of the commands accesses the keyboard.

The `pip.ready` method registers after the first successful paint. Like the status handler, it does not send a reply. An ASCII cat with a short message is the fallback if painting fails. Switch to Home before updating files. The [bridge guide](../bridge/README.md) covers login and service controls.
