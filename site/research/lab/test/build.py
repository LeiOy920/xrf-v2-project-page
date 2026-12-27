"""Build the offline 10 Hz XRF V2 display traces from a private test-data cache."""
from argparse import ArgumentParser
from base64 import b64encode, b64decode
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path

import h5py
import numpy as np

# Original XRF V2 loader order. XRFv2 Plus has a different indexing scheme.
DEVICES = {"Right wrist": 2, "Right pocket": 4, "Glasses": 0, "Left wrist": 1, "Left pocket": 3}
SOURCE_HZ = {"imu": 50, "wifi": 50, "airpods": 25}
ORDER = ["Wi-Fi CSI", *DEVICES, "Earbuds"]
INDEX_SHA = "1184c8ed62317e0844d5248d7188f0323a2ca1bcf82ff89455767b76dd016c60"


def trace(samples, hz, seconds):
    data = samples.reshape(seconds * hz, -1)
    data = data[:, np.isfinite(data).all(axis=0)]
    width = data.shape[1]
    if not width:
        raise ValueError("No complete input channels")
    if hz == 50:
        windows = data.reshape(seconds * 10, 5, width)
        variances = windows.var(axis=1, ddof=0)
    elif hz == 25:
        # Each 200 ms block contains five observations. Its first 100 ms
        # contains observations at 0, 40 and 80 ms and its second at 120 and 160 ms.
        windows = data.reshape(seconds * 5, 5, width)
        variances = np.empty((seconds * 10, width))
        variances[::2] = windows[:, :3].var(axis=1, ddof=0)
        variances[1::2] = windows[:, 3:].var(axis=1, ddof=0)
    else:
        raise ValueError("Unexpected input rate")
    spread = np.sqrt(variances.mean(axis=1))
    lo, hi = np.percentile(spread, [1, 99])
    if hi <= lo or not np.isfinite(spread).all():
        raise ValueError("No usable dynamic range")
    values = np.sqrt(np.clip((spread - lo) / (hi - lo), 0, 1))
    encoded = b64encode(np.rint(values * 255).astype("uint8").tobytes()).decode("ascii")
    if len(b64decode(encoded, validate=True)) != 10 * seconds:
        raise ValueError("Incorrect output length")
    return encoded, width


def read_file(path, mod, seconds, segments, reference):
    rate = SOURCE_HZ[mod]
    count = seconds * rate
    with h5py.File(path, "r") as data:
        labels = data["label"][:]
        if labels.shape != (len(segments), 4):
            raise ValueError("Inconsistent number of action intervals")
        if "duration" in data and int(data["duration"][()]) != seconds:
            raise ValueError("Inconsistent duration")
        if mod == "imu":
            if data["data"].shape != (5, count, 6) or not np.array_equal(labels[:, 2:], segments):
                raise ValueError("IMU labels or dimensions disagree with annotation index")
            streams = {name: data["data"][idx, :, :3] for name, idx in DEVICES.items()}
        else:
            if reference is not None and not np.array_equal(reference[:, :2], labels[:, :2]):
                raise ValueError("Action IDs disagree with IMU labels")
            # Do not render traces that would be misaligned by a full 100 ms bin.
            offset_ms = np.max(np.abs(segments * 20 - labels[:, 2:] * (1000 // rate)))
            if offset_ms >= 100:
                raise ValueError(f"Maximum boundary discrepancy {int(offset_ms)} ms")
            if mod == "wifi":
                if data["amp"].shape != (count, 3, 3, 30):
                    raise ValueError("Unexpected Wi-Fi dimensions")
                streams = {"Wi-Fi CSI": data["amp"][:]}
            else:
                if data["data"].shape != (count, 9):
                    raise ValueError("Unexpected earbud dimensions")
                streams = {"Earbuds": data["data"][:, 3:6]}
    return labels, streams


def build(cache, output, manifest=None):
    index = (cache / "imu_annotations.json").read_bytes()
    if sha256(index).hexdigest() != INDEX_SHA:
        raise ValueError("Unexpected test annotation file")
    entries = json.loads(index)["database"]
    records, problems, widths = {}, [], []
    total, counts, loaded = 0, Counter(), Counter()
    for filename, entry in entries.items():
        if entry["subset"] != "test":
            continue
        key = Path(filename).stem
        segments = np.array([a["segment"] for a in entry["annotations"]])
        seconds, remainder = divmod(int(segments[-1, 1]) + 1, 50)
        if remainder or segments[0, 0] or not np.array_equal(segments[1:, 0], segments[:-1, 1]):
            raise ValueError(f"Unexpected annotation grid for {key}")
        total += seconds
        streams, reference = {}, None
        for mod, rate in SOURCE_HZ.items():
            path = cache / f"{mod}_{filename}"
            if not path.is_file():
                continue
            loaded[mod] += 1
            try:
                labels, inputs = read_file(path, mod, seconds, segments, reference)
                if mod == "imu":
                    reference = labels
            except (ValueError, OSError, KeyError) as err:
                problems.append(f"{path.name}: {err}")
                continue
            for name, samples in inputs.items():
                try:
                    result, width = trace(samples, rate, seconds)
                    if mod == "wifi":
                        widths.append(width)
                    elif width != 3:
                        raise ValueError("Incomplete acceleration axes")
                    streams[name] = result
                    counts[name] += 1
                except ValueError as err:
                    problems.append(f"{path.name} / {name}: {err}")
        records[key] = {name: streams[name] for name in ORDER if name in streams}
    if len(records) != 171 or total != 11808:
        raise ValueError("Unexpected test split")
    packed = json.dumps(records, separators=(",", ":"), allow_nan=False)
    result = "window.XRF_TRACES=" + packed + ";\n"
    tmp = output.with_suffix(".tmp")
    tmp.write_text(result, encoding="utf-8")
    tmp.replace(output)
    summary = {
        "recordings": len(records), "seconds": total, "input_files": dict(loaded),
        "coverage": {name: counts[name] for name in ORDER},
        "unavailable": {name: len(records) - counts[name] for name in ORDER},
        "minimum_csi_channels": min(widths) if widths else None,
        "maximum_csi_channels": max(widths) if widths else None,
        "issues": problems, "sha256": sha256(result.encode("utf-8")).hexdigest(),
    }
    if manifest:
        manifest.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=Path("raw"))
    parser.add_argument("--output", type=Path, default=Path("traces.js"))
    parser.add_argument("--manifest", type=Path, help="Optional coverage and validation summary")
    options = parser.parse_args()
    build(options.cache, options.output, options.manifest)
