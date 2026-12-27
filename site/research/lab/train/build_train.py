"""Read original XRF V2 training IMUs, preserve the cue grid and build 10 Hz traces."""
import argparse
from base64 import b64encode
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path

import h5py
import numpy as np

from fetch_train import read_index

# Original XRF V2 loader order. The later XRFv2 Plus release uses different indices.
POSITIONS = {"Right wrist": 2, "Right pocket": 4, "Glasses": 0, "Left wrist": 1, "Left pocket": 3}
CLASS_SHA = "5ffabe6b2af6dfb0a8685679b7c14f6e692610b5f2a458052bce22fd431a9d1c"
TEST_SHA = "1184c8ed62317e0844d5248d7188f0323a2ca1bcf82ff89455767b76dd016c60"


def load_labels(catalog):
    info = json.loads((catalog / "info.json").read_text(encoding="utf-8"))["segment_info"]
    table = {k: info[k] for k in ("id2action","new_mapping")}
    if sha256(json.dumps(table, sort_keys=True).encode()).hexdigest() != CLASS_SHA:
        raise ValueError("Unexpected action mapping in info.json")
    return {int(k): table["id2action"][str(v)] for k, v in table["new_mapping"].items()}


def read_annotation(source, labels, subset):
    seconds = int(source["duration"][()])
    data = source["data"]
    rows = source["label"][:]
    if data.shape != (5, seconds*50, 6):
        raise ValueError(f"Unexpected IMU dimensions in {source.filename}")
    if rows.ndim != 2 or rows.shape[1] != 4 or not np.issubdtype(rows.dtype, np.integer):
        raise ValueError(f"Unexpected action table in {source.filename}")
    if (rows[0, 2] != 0 or rows[-1, 3] != 50*seconds-1 or np.any(rows[:, 2] >= rows[:, 3])
            or not np.array_equal(rows[1:, 2], rows[:-1, 3])):
        raise ValueError(f"Unexpected annotation grid in {source.filename}")
    # The official JSON describes the transposed data as (frames, positions, axes).
    annotations = [
        {"segment": [int(start), int(end)], "label": labels[int(raw_id)]}
        for _, raw_id, start, end in rows
    ]
    return {"subset": subset, "annotations": annotations, "data_shape": str((50*seconds, 5, 6))}


def check_test(folder, labels, names):
    raw = (folder / "imu_annotations.json").read_bytes()
    if sha256(raw).hexdigest() != TEST_SHA:
        raise ValueError("Unrecognized test annotation index")
    reference = json.loads(raw)["database"]
    if len(reference) != 171 or set(names).intersection(reference):
        raise ValueError("Incorrect split")
    observed = Counter()
    for fname, expected in reference.items():
        with h5py.File(folder / ("imu_" + fname), "r") as source:
            result = read_annotation(source, labels, "test")
            if result != expected:
                raise ValueError(f"Class, grid or shape mismatch for {fname}")
            observed.update(map(int, source["label"][:, 1]))
    if set(observed) != set(range(34)) or sum(observed.values()) != 1650:
        raise ValueError("Incomplete mapping check")
    return {"recordings": len(reference), "intervals": sum(observed.values()),
            "source_ids": len(observed), "english_labels": len(set(labels.values()))}


def trace(acceleration):
    if not np.isfinite(acceleration).all():
        raise ValueError("Incomplete acceleration data")
    # Match the 100 ms display operation in the test player.
    variances = acceleration.reshape(-1, 5, 3).var(axis=1, ddof=0)
    spread = np.sqrt(variances.mean(axis=1))
    lo, hi = np.percentile(spread, [1, 99])
    if hi <= lo or not np.isfinite(spread).all():
        raise ValueError("No usable dynamic range")
    values = np.sqrt(np.clip((spread-lo) / (hi-lo), 0, 1))
    return b64encode(np.rint(values*255).astype("uint8").tobytes()).decode("ascii")


def compact(value):
    return json.dumps(value, separators=(",", ":"), allow_nan=False)


def build(catalog, folder, out, verify_test):
    labels = load_labels(catalog)
    names = read_index(catalog / "train.csv")
    comparison = check_test(verify_test, labels, names) if verify_test else None
    database, traces = {}, {}
    coverage, scenes, classes = Counter(), Counter(), Counter()
    files = seconds = 0
    for name in names:
        key = Path(name).stem
        file = folder / ("imu_" + name)
        with h5py.File(file, "r") as source:
            entry = read_annotation(source, labels, "train")
            database[name] = entry
            traces[key] = {}
            for sensor, i in POSITIONS.items():
                traces[key][sensor] = trace(source["data"][i, :, :3])
                coverage[sensor] += 1
            seconds += int(source["duration"][()])
            classes.update(a["label"] for a in entry["annotations"])
            scenes[key.split("_")[1]] += 1
            files += file.stat().st_size
    if len(database) != 682 or len(classes) != 30 or scenes != {"1":182,"2":256,"3":244}:
        raise ValueError("Unexpected training split")
    payload = {"train.js": "window.XRF_TRAIN="+compact(traces)+";\n",
               "annotations.json": compact({"database":database})+"\n"}
    summary = {
        "recordings":len(database), "seconds":seconds, "actions":sum(classes.values()),
        "classes":len(classes), "scenes":dict(scenes), "coverage":dict(coverage),
        "source_bytes":files, "test_mapping_check":comparison,
        "sha256": {k: sha256(v.encode()).hexdigest() for k,v in payload.items()},
    }
    out.mkdir(exist_ok=True, parents=True)
    payload["coverage.json"] = json.dumps(summary,indent=2)+"\n"
    for name, content in payload.items():
        dest = out / name
        tmp = dest.with_suffix(".tmp")
        tmp.write_text(content, encoding="utf-8", newline="\n")
        tmp.replace(dest)
    print(payload["coverage.json"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--cache", type=Path, default=Path("raw"))
    parser.add_argument("--output", type=Path, default=Path("."))
    parser.add_argument("--verify-test", type=Path, help="Optional test IMU cache including imu_annotations.json")
    args = parser.parse_args()
    build(args.catalog, args.cache, args.output, args.verify_test)
