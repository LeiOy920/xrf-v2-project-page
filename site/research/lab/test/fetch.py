"""Fetch individual public XRF V2 test recordings for a private local cache."""
from concurrent.futures import ThreadPoolExecutor, as_completed
import argparse
from hashlib import sha256
import json
from pathlib import Path
from threading import Event, Lock
from time import sleep, monotonic
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import urlopen

ROOT = "https://www.kaggle.com/api/v1/datasets/download/anonymous20251/xrfv2dataset/"
DIRECTORY = {"imu": "imu", "airpods": "AirPodsPro", "wifi": "wifi"}
LIMITS = {"imu": 3_000_000, "airpods": 500_000, "wifi": 32_000_000}
MAX_TOTAL = 3_500_000_000
SIGNATURE = b"\x89HDF\r\n\x1a\n"
INDEX_SHA = "1184c8ed62317e0844d5248d7188f0323a2ca1bcf82ff89455767b76dd016c60"


class Fetcher:
    def __init__(self, cache):
        self.cache = cache
        self.cache.mkdir(exist_ok=True, parents=True)
        self.total = sum(f.stat().st_size for f in self.cache.iterdir() if f.is_file())
        self.lock = Lock()
        self.stop = Event()
        self.last = 0.0

    def obtain(self, name, remote, cap):
        path = self.cache / name
        if path.exists():
            return
        with self.lock:
            if self.stop.is_set():
                return
            sleep(max(0, self.last + 0.53 - monotonic()))
            if self.total + cap > MAX_TOTAL:
                self.stop.set()
                raise RuntimeError("Download budget exhausted.")
            self.total += cap
            self.last = monotonic()
        try:
            with urlopen(ROOT + quote(remote, safe=""), timeout=75) as stream:
                raw = stream.read(cap)
            if len(raw) >= cap:
                raise ValueError(f"Oversized file {name}")
            if name.endswith(".json"):
                if sha256(raw).hexdigest() != INDEX_SHA:
                    raise ValueError("Unexpected annotation data")
            elif not raw.startswith(SIGNATURE):
                raise ValueError(f"Unexpected response for {name}. Check dataset access.")
            tmp = path.with_suffix(".part")
            tmp.write_bytes(raw)
            tmp.replace(path)
            with self.lock:
                self.total -= cap - len(raw)
        except HTTPError as err:
            if err.code == 404:
                print(f"Missing file {name}", flush=True)
            else:
                self.stop.set()
                raise
        except Exception:
            self.stop.set()
            raise

    def group(self, modality, ids):
        def single(key):
            remote = f"XRFV2_processed/WWADL/{DIRECTORY[modality]}/{key}.h5"
            self.obtain(f"{modality}_{key}.h5", remote, LIMITS[modality])
        with ThreadPoolExecutor(max_workers=3) as executor:
            jobs = [executor.submit(single, key) for key in ids]
            for i, job in enumerate(as_completed(jobs), 1):
                job.result()
                if i % 10 == 0 or i == len(ids):
                    print(f"{modality}: {i}/{len(ids)} files checked", flush=True)

    def run(self, modes):
        self.obtain("imu_annotations.json", "XRFV2/XRFV2/imu_annotations.json", 500_000)
        source = (self.cache / "imu_annotations.json").read_bytes()
        if sha256(source).hexdigest() != INDEX_SHA:
            raise ValueError("Unexpected annotation data")
        entries = json.loads(source)["database"]
        keys = [f[:-3] for f,e in entries.items() if f.endswith(".h5") and e["subset"] == "test"]
        if len(keys) != 171:
            raise ValueError("Unexpected number of test recordings")
        for mod in modes:
            self.group(mod, keys)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=Path("raw"))
    parser.add_argument("--modes", nargs="+", choices=list(DIRECTORY), default=list(DIRECTORY))
    args = parser.parse_args()
    Fetcher(args.cache).run(args.modes)
