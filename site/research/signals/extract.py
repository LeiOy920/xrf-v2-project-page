"""Build 10 Hz display features from three XRF V2 test recordings."""
import argparse
import hashlib
import json
import tempfile
import time
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

import h5py
import numpy as np

URL = "https://www.kaggle.com/api/v1/datasets/download/anonymous20251/xrfv2dataset/"
RECORDS = {"15_3_13": "Dining room", "15_2_18": "Study room", "15_1_7": "Bedroom"}
SHA256 = {
    "imu_annotations.json": "1184c8ed62317e0844d5248d7188f0323a2ca1bcf82ff89455767b76dd016c60",
    "imu_15_1_7.h5": "e15561e041a292ef7d233298bb76d5f1779d63ed5e6b1054ef65c44cf9b2478f",
    "imu_15_2_18.h5": "4639e40842dac0ec184694c1e3524e6db6f97e3370a815508ff1fcbf9288ec84",
    "imu_15_3_13.h5": "441034e87133440a264b8187d41cf2655fedc1615a1528e144ba91282fa53423",
    "wifi_15_1_7.h5": "c4fefd887c21dd3d6da49e88243ca74fb958300ffdcc48db2028dcf8652ab431",
    "wifi_15_2_18.h5": "4c2c758b06cffc3ea75e97c3b13fa4b511868b22b554e62985c9e6074db8ab44",
    "wifi_15_3_13.h5": "779cad2fe7683cf4a708b84526ccd7b6ca6d2eca2bf8702e245acd96f2042ade",
}
# Index order for the original release follows dataset/modality/imu.py.
POSITIONS = [("Right wrist", 2), ("Right pocket", 4), ("Glasses", 0)]
SOURCE_HZ, DISPLAY_HZ = 50, 10
BLOCK = SOURCE_HZ // DISPLAY_HZ


def obtain(folder, filename, remote):
    path = folder / filename
    if not path.exists():
        print(f"Fetching {remote}")
        for attempt in range(3):
            try:
                with urlopen(URL + quote(remote, safe=""), timeout=60) as response:
                    body = response.read(18_000_000)
                if hashlib.sha256(body).hexdigest() != SHA256[filename]:
                    raise ValueError(f"Unexpected content for {remote}. Check Kaggle access and version.")
                path.write_bytes(body)
                break
            except (OSError, ValueError):
                if attempt == 2:
                    raise
                time.sleep(2 ** attempt)
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA256[filename]:
        raise ValueError(f"Incorrect cached file: {path}")
    return path


def summarize(name, data):
    # Each value describes the variability within a separate 100 ms window.
    # Use a fixed set of finite channels throughout a recording.
    channels = data.reshape(len(data), -1)
    channels = channels[:, np.isfinite(channels).all(axis=0)]
    if not channels.shape[1]:
        raise ValueError("No complete channels")
    windows = channels.reshape(-1, BLOCK, channels.shape[1])
    spread = np.sqrt(windows.var(axis=1, ddof=0).mean(axis=1))
    lo, hi = np.percentile(spread, [1, 99])
    if hi <= lo:
        raise ValueError("No usable dynamic range")
    values = np.sqrt(np.clip((spread - lo) / (hi - lo), 0, 1))
    print(f"  {name}: {channels.shape[1]} complete channels, {len(values)} bins")
    return {"name": name, "values": np.round(values, 3).tolist()}


def extract(folder, key, annotations):
    print(key, RECORDS[key])
    entry = annotations[key + ".h5"]
    if entry["subset"] != "test":
        raise ValueError("Unexpected split")
    files = {
        mod: obtain(folder, f"{mod}_{key}.h5", f"XRFV2_processed/WWADL/{mod}/{key}.h5")
        for mod in ("imu", "wifi")
    }
    with h5py.File(files["imu"]) as inertial, h5py.File(files["wifi"]) as wifi:
        seconds = int(inertial["duration"][()])
        samples = seconds * SOURCE_HZ
        if inertial["data"].shape != (5, samples, 6) or wifi["amp"].shape != (samples, 3, 3, 30):
            raise ValueError("Unexpected stream shape")
        labels = inertial["label"][:]
        # The Wi-Fi boundaries in this release sometimes differ by one frame.
        if not np.array_equal(labels[:, :2], wifi["label"][:, :2]) or np.max(
            np.abs(labels[:, 2:] - wifi["label"][:, 2:])
        ) > 1:
            raise ValueError("The modalities disagree on labels or timing")
        if not np.array_equal(labels[:, 2:], [a["segment"] for a in entry["annotations"]]):
            raise ValueError("The annotation file disagrees with the IMU sequence")
        actions = []
        cursor = 0
        for annotation in entry["annotations"]:
            begin, end = annotation["segment"]
            if begin != cursor or end <= begin:
                raise ValueError("Non-contiguous annotation")
            # Interior ends are the next segment's first frame. The final end
            # is the last sample index. Give that sample a full 20 ms.
            cursor = end + 1 if end == samples - 1 else end
            label = annotation["label"].replace("Turning On/Off Eye Protection Lamp", "Switching Desk Lamp")
            actions.append({"start": begin / SOURCE_HZ, "end": cursor / SOURCE_HZ, "label": label})
        if cursor != samples:
            raise ValueError("Labels do not span the recording")
        traces = [summarize("Wi-Fi CSI", wifi["amp"][:])]
        traces.extend(summarize(name, inertial["data"][index, :, :3]) for name, index in POSITIONS)
        return {"room": RECORDS[key], "id": key, "duration": seconds, "actions": actions, "traces": traces}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, help="Optional private directory for original downloads")
    parser.add_argument("--output", type=Path, default=Path("records.js"))
    options = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        folder = options.cache or Path(tmp)
        folder.mkdir(parents=True, exist_ok=True)
        source = obtain(folder, "imu_annotations.json", "XRFV2/XRFV2/imu_annotations.json")
        annotations = json.loads(source.read_bytes())["database"]
        records = [extract(folder, key, annotations) for key in RECORDS]
    payload = json.dumps(records, allow_nan=False, separators=(",", ":"))
    options.output.write_text("window.XRF_RECORDS=" + payload + ";\n", encoding="utf-8")
    print(f"Wrote {options.output}")


if __name__ == "__main__":
    main()
