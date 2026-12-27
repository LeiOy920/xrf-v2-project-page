"""Rebuild the four compact homepage plots from the released lab bundles."""
import base64
import json
from pathlib import Path

assets = Path(__file__).resolve().parents[2] / "assets"

def read_js(name):
    source = (assets / name).read_text(encoding="utf-8")
    return json.loads(source.split("=", 1)[1].strip().rstrip(";"))

records = read_js("data/records.js")
traces = read_js("lab/test.js")
output = []
for room, action, device in [
        (1, 8, "Earbuds"), (2, 6, "Glasses"),
        (0, 4, "Right wrist"), (0, 5, "Right pocket")]:
    row = records[room]
    a = row["actions"][action]
    start, end = (round(a[key] * 10) for key in ("start", "end"))
    signal = base64.b64decode(traces[row["id"]][device])[start:end]
    assert len(signal) == end - start
    output.append(dict(id=row["id"], index=action, device=device, **a, data=list(signal)))
(assets / "data" / "previews.js").write_text(
    "window.XRF_PREVIEWS=" + json.dumps(output, separators=(",", ":")) + ";\n",
    encoding="utf-8")

