"""Fetch the original XRF V2 training IMUs into a private, resumable cache."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import csv
from hashlib import sha256
from io import StringIO
from pathlib import Path
import re
from threading import Event, Lock
from time import monotonic, sleep
from urllib.parse import quote
from urllib.request import urlopen

ROOT = "https://www.kaggle.com/api/v1/datasets/download/anonymous20251/xrfv2dataset/"
PREFIX = "XRFV2_processed/WWADL/imu/"
SIGNATURE = b"\x89HDF\r\n\x1a\n"
MAX_FILE = 2_000_000
MAX_TOTAL = 1_000_000_000
TRAIN_SHA = "57f83ab80d7a954b3d4cf017835c69f35ca76f732a2722399ee276dd13602be2"


def read_index(csv_path):
    payload = csv_path.read_bytes()
    # Both the original catalog and the compact project copy carry these IDs.
    rows = csv.DictReader(StringIO(payload.decode("utf-8-sig")))
    names = [r["file_name"] if "file_name" in r else r["id"] + ".h5" for r in rows]
    if sha256("\n".join(names).encode()).hexdigest() != TRAIN_SHA:
        raise ValueError("Unexpected train.csv. Use the original XRF V2 split.")
    if len(names) != 682 or len(set(names)) != 682 or any(not re.fullmatch(r"\d+_[123]_\d+\.h5", f) for f in names):
        raise ValueError("Invalid training recording names")
    return names


def fetch(index, folder, pause_file=None):
    names = read_index(index)
    folder.mkdir(exist_ok=True, parents=True)
    budget = sum(p.stat().st_size for p in folder.glob("imu_*.h5"))
    lock, tally, abort = Lock(), Lock(), Event()
    previous = 0
    def one(name):
        nonlocal budget, previous
        dest = folder / ("imu_" + name)
        if dest.exists():
            with dest.open("rb") as f:
                if f.read(len(SIGNATURE)) != SIGNATURE:
                    abort.set()
                    raise ValueError("Check cached file " + str(dest))
            return
        try:
            with lock:
                delay = 0.53
                if pause_file and pause_file.exists():
                    text = pause_file.read_text().strip()
                    if text == "paused":
                        abort.set()
                        raise RuntimeError("Download was paused.")
                    delay = max(delay, float(text))
                sleep(max(0, previous + delay - monotonic()))
                if abort.is_set():
                    return
                with tally:
                    if budget + MAX_FILE > MAX_TOTAL:
                        raise RuntimeError("Download budget exceeded")
                    budget += MAX_FILE
                previous = monotonic()
            with urlopen(ROOT + quote(PREFIX + name, safe=""), timeout=75) as response:
                size = response.getheader("Content-Length")
                data = response.read(MAX_FILE)
                if len(data) >= MAX_FILE or not data.startswith(SIGNATURE) or (size and len(data) != int(size)):
                    raise ValueError("Unexpected response for " + name)
            temp = dest.with_suffix(".part")
            temp.write_bytes(data)
            temp.replace(dest)
            with tally:
                budget -= MAX_FILE - len(data)
        except Exception as exc:
            abort.set()
            raise RuntimeError(f"Stopped on {name}: {exc}") from exc

    with ThreadPoolExecutor(max_workers=6) as pool:
        queue = [pool.submit(one, name) for name in names]
        for n, work in enumerate(as_completed(queue), 1):
            work.result()
            if n == 1 or n % 10 == 0 or n == len(names):
                print(f"{n}/{len(names)} training files checked.", flush=True)
    print(f"{budget} bytes in the cache.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--index", type=Path, default=Path(__file__).resolve().parents[1] / "train.csv")
    ap.add_argument("--cache", type=Path, default=Path("raw"))
    ap.add_argument("--pause-file", type=Path, help="Optional file containing a longer minimum delay in seconds")
    args = ap.parse_args()
    fetch(args.index, args.cache, args.pause_file)
