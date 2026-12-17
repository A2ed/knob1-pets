# /// script
# dependencies = ["mpy-cross>=1.26,<1.27"]
# ///
"""Check the compact widget source with MicroPython's Xtensa compiler."""
import ast
import subprocess
import tempfile
from pathlib import Path

source = Path(__file__).with_name("app.py")
tree = ast.parse(source.read_text())
for node in ast.walk(tree):
    if isinstance(node, ast.Slice):
        raise SyntaxError(f"Knob1 compatibility: avoid slices at line {node.lineno}")
assert source.stat().st_size <= 3072
subprocess.run(["mpy-cross", "--version"], check=True)
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["mpy-cross", "-X", "heapsize=32000", "-march=xtensawin",
                    "-o", str(Path(tmp) / "zuzu.mpy"), str(source)], check=True)
print("PASS: compiled the single-file widget with a 32,000-byte test heap.")
