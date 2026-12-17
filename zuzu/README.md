# Zuzu on Knob1

Hold **Fn**, turn the upper dial to **Zuzu**, then release Fn. **Codex** brings back Pip. The same [local bridge](../bridge/README.md) follows either pet over USB or paired Bluetooth. Allow up to ten seconds for the first update when switching directly between pets.

![Simulated animation of all six states](Zuzu.gif)

Zuzu floats under a command prompt during work, waves at an unread reply, and jumps under a heart when a turn finishes. A ringed planet marks idle time. An error triggers a wobble and a red alert. After 30 seconds without a signal, Zuzu closes both eyes and shows Offline.

## Drawing and testing

The device uses only `app.py` and `manifest.json` in `apps/local.codex.zuzu`. The animation uses reusable LVGL rectangles at up to five frames per second. Incoming status messages change variables in memory. Neither the animation nor the live status handler writes to flash.

Edit the shapes in `build.py` or the animation in `runtime.txt`. From this folder, run the following commands to rebuild and test locally.

```sh
uv run build.py
uv run check.py
uv run preview.py
```

The build regenerates `app.py`. The checks compile it with a MicroPython Xtensa cross-compiler and reject slices that caused trouble on Knob1. The preview simulates 144 frames, checks the drawing bounds and exercises the timeout and error paths. The keyboard supplies its own font. These commands leave the keyboard untouched.
