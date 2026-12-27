"""Build the browser index in 20 ms units from original XRF V2 action labels."""
import argparse
from collections import Counter
import csv
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read_split(split, path, codes):
    with (HERE / (split + ".csv")).open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream))
    names = [row["id"] + ".h5" for row in rows]
    annotations = json.loads(path.read_text(encoding="utf-8"))["database"]
    if list(annotations) != names:
        raise ValueError(f"Unexpected {split} recording order or membership")
    for name, row in zip(names, rows):
        key = row["id"]
        entry = annotations[name]
        if entry["subset"] != split or key.split("_")[:2] != [row["participant"], row["scene"]]:
            raise ValueError(f"Recording metadata mismatch for {name}")
        ends = []
        current = 0
        spans = entry["annotations"]
        for j, action in enumerate(spans):
            start, end = action["segment"]
            if start != current or end <= start or int(end) != end:
                raise ValueError(f"Invalid interval in {name}")
            # Adjacent cues share their boundary. Only the last end is inclusive.
            if j == len(spans) - 1 and end % 50 == 49:
                end += 1
            ends.append([codes[action["label"]], int(end)])
            current = end
        if not ends or current % 50 or str((current, 5, 6)) != entry["data_shape"]:
            raise ValueError(f"Invalid time grid for {name}")
        yield [key, split, ends]


def build(test, train, output):
    info = json.loads((HERE / "info.json").read_text(encoding="utf-8"))["segment_info"]
    labels = [info["id2action"][str(i)] for i in range(30)]
    codes = {name: i for i, name in enumerate(labels)}
    rows = list(read_split("test", test, codes))
    if train:
        rows.extend(read_split("train", train, codes))
    if len({row[0] for row in rows}) != len(rows):
        raise ValueError("Duplicate recording IDs")
    # The browser sorts its recording menu independently of the training order.
    rows.sort(key=lambda row: list(map(int, row[0].split("_"))))
    labels[8] = "Switching Desk Lamp"
    data = {"labels": labels, "rows": rows}
    output.parent.mkdir(parents=True, exist_ok=True)
    script = "window.XRF_INDEX=" + json.dumps(data, separators=(",", ":")) + ";\n"
    output.write_text(script, encoding="utf-8", newline="\n")
    print(len(rows), "sequences", sum(len(r[2]) for r in rows), "actions",
          sum(r[2][-1][1] for r in rows) / 50, "seconds")
    print(Counter(r[0].split("_")[1] for r in rows))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--test", type=Path, required=True, help="Original imu_annotations.json")
    parser.add_argument("--train", type=Path, help="annotations.json from build_train.py")
    parser.add_argument("--output", type=Path, default=HERE.parents[1] / "assets/lab/index.js")
    args = parser.parse_args()
    build(args.test, args.train, args.output)
