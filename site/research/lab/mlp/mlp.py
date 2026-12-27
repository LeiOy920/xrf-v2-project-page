"""A sensor-masked MLP for known-boundary XRF V2 classification (NumPy only)."""
import argparse
import csv
import hashlib
import json
import os
from pathlib import Path

os.environ.setdefault("VECLIB_MAXIMUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import h5py
import numpy as np

# Reference: dataset/action.py and dataset/modality/imu.py in the original release.
RAW = [
    "Stretching", "Pouring Water", "Writing", "Cutting Fruit", "Eating Fruit",
    "Taking Medicine", "Drinking Water", "Sitting Down", "Turning On/Off Eye Protection Lamp",
    "Opening/Closing Curtains", "Opening/Closing Windows", "Typing", "Opening Envelope",
    "Throwing Garbage", "Picking Fruit", "Picking Up Items", "Answering Phone", "Using Mouse",
    "Wiping Table", "Writing on Blackboard", "Washing Hands", "Using Phone", "Reading",
    "Watering Plants", *(["Walking"] * 5), "Getting Out of Bed", "Standing Up", "Lying Down",
    "Standing Still", "Lying Still",
]
LABELS = sorted(set(RAW))
TRAIN_SHA = "b5532254d7e24a1b8c055b505c5e584d433e9e158c70741f71824bf18658cf88"
SEED = 3749521
LAYERS = (225, 256, 128, 30)
BATCH = 128
EPOCHS = 120
DROPOUT = 0.20
DEVICES = ["Glasses", "Left wrist", "Right wrist", "Left pocket", "Right pocket"]
INDEX_SHA = "1184c8ed62317e0844d5248d7188f0323a2ca1bcf82ff89455767b76dd016c60"
HZ = 50
WIDTH = HZ * 2
MASKS = range(1, 2 ** len(DEVICES))
FREQ = np.fft.rfftfreq(WIDTH, 1 / HZ)
BANDS = [(0.5, 2), (2, 5), (5, 10), (10, 26)]


def describe(x):
    """Return one feature vector for each IMU using only its in-interval readings."""
    if x.shape[1] < WIDTH or not np.isfinite(x).all():
        raise ValueError("Expected at least two seconds of finite samples")
    center = (x.shape[1] - WIDTH) // 2
    w = np.stack((x[:, :WIDTH], x[:, center:center + WIDTH], x[:, -WIDTH:]), axis=1)
    # 5 locations x 3 windows x 100 samples x 6 axes.
    mean = w.mean(axis=2)
    centered = w - mean[:, :, None, :]
    spread = np.log(w.std(axis=2) + 1e-6)
    # Preserve approximate gravity direction and signed average angular velocity.
    per_window = np.concatenate((mean[:, :, :3], np.arcsinh(mean[:, :, 3:]), spread), axis=2)
    # Sum energy over three axes in each group, then average over all three windows.
    tapered = centered * np.hanning(WIDTH)[None, None, :, None]
    power = np.abs(np.fft.rfft(tapered, axis=2)) ** 2
    power = power.reshape(5, 3, len(FREQ), 2, 3).sum(axis=-1).mean(axis=1)
    bands = [np.log(power[:, (FREQ >= lo) & (FREQ < hi)].sum(axis=1) + 1e-8)
             for lo, hi in BANDS]
    return np.concatenate([per_window.reshape(5, -1), *bands], axis=1)


def training_files(csv_path):
    # The compact catalog stores the original filename stem in the original order.
    # Sorting these rows would change the seeded optimizer's mini-batches.
    with csv_path.open(encoding="utf-8-sig", newline="") as rows:
        reader = csv.DictReader(rows)
        fields = reader.fieldnames or []
        if "file_name" in fields:
            names = [r["file_name"] for r in reader]
        elif "id" in fields:
            names = [r["id"] + ".h5" for r in reader]
        else:
            raise ValueError("Expected file_name or id in the training catalog")
    digest = hashlib.sha256(("\n".join(names) + "\n").encode()).hexdigest()
    if len(set(names)) != 682 or digest != TRAIN_SHA:
        raise ValueError("Wrong split or unexpected file order in train.csv")
    return names


def test_index(cache):
    data = (cache / "imu_annotations.json").read_bytes()
    if hashlib.sha256(data).hexdigest() != INDEX_SHA:
        raise ValueError("Unexpected imu_annotations.json file")
    index = json.loads(data)["database"]
    if len(index) != 171 or any(v["subset"] != "test" for v in index.values()):
        raise ValueError("Expected the original 171 test files")
    return index


def load(cache, names, test=None):
    vectors, targets, records = [], [], []
    for name in names:
        with h5py.File(cache / ("imu_" + name), "r") as h:
            x, rows = h["data"][:], h["label"][:]
            if x.shape != (5, int(h["duration"][()]) * HZ, 6):
                raise ValueError(f"Unexpected dimensions in {name}")
        cursor, truth = 0, []
        if test is not None:
            ann = test[name]["annotations"]
            if len(ann) != len(rows):
                raise ValueError(f"Missing labels in {name}")
        for i, (_, raw, start, end) in enumerate(rows):
            if not 0 <= raw < len(RAW):
                raise ValueError(f"Unknown action ID in {name}")
            label = RAW[int(raw)]
            if test is not None and ann[i] != {"segment": [start, end], "label": label}:
                raise ValueError(f"Test annotation mismatch in {name}")
            if i == len(rows) - 1 and end == x.shape[1] - 1:
                end += 1
            if start != cursor or not start < end <= x.shape[1]:
                raise ValueError(f"Noncontiguous boundaries in {name}")
            cursor = end
            vectors.append(describe(x[:, int(start):int(end), :]))
            targets.append(LABELS.index(label))
            truth.append(targets[-1])
        if cursor != x.shape[1]:
            raise ValueError(f"Missing final frame in {name}")
        records.append(dict(id=name[:-3], truth=truth, pred={}, confidence={}))
    return np.asarray(vectors), np.asarray(targets), records


def standardize(x, mean, std):
    return np.clip((x - mean) / std, -6, 6).astype(np.float32)


def inputs(x, masks):
    bits = ((np.broadcast_to(masks, len(x))[:, None] >> np.arange(5)) & 1).astype(np.float32)
    return np.concatenate(((x * bits[:, :, None]).reshape(len(x), -1), bits), axis=1)


def forward(weights, z, rng=None):
    history = []
    for layer in range(0, len(weights), 2):
        u = z @ weights[layer] + weights[layer + 1]
        if layer == len(weights) - 2:
            history.append((z, None))
            u -= u.max(axis=1, keepdims=True)
            p = np.exp(u)
            return p / p.sum(axis=1, keepdims=True), history
        gate = (u > 0).astype(np.float32)
        if rng is not None:
            gate *= (rng.random(u.shape, dtype=np.float32) >= DROPOUT)
            gate /= 1 - DROPOUT
        history.append((z, gate))
        z = u * gate


def backward(weights, history, probs, labels):
    delta = probs.copy()
    delta[np.arange(len(delta)), labels] -= 1
    delta /= len(labels)
    gradients = [None] * len(weights)
    for i in reversed(range(len(history))):
        activations, gate = history[i]
        if gate is not None:
            delta *= gate
        gradients[2*i] = activations.T @ delta
        gradients[2*i + 1] = delta.sum(axis=0)
        if i:
            delta = delta @ weights[2*i].T
    return gradients


def fit(x, y):
    rng = np.random.default_rng(SEED)
    weights = []
    for a, b in zip(LAYERS, LAYERS[1:]):
        w = rng.standard_normal((a, b)) * np.sqrt(2 / a)
        weights.extend([w.astype(np.float32), np.zeros(b, np.float32)])
    m, v = ([np.zeros_like(w) for w in weights] for _ in range(2))
    step, curve = 0, []
    for epoch in range(EPOCHS):
        lr = 0.00008 + 0.00071 * (1 + np.cos(np.pi * epoch / (EPOCHS - 1)))
        # Present each interval twice per epoch with independent, uniformly drawn nonempty sets.
        for _ in range(2):
            order = rng.permutation(len(y))
            for start in range(0, len(y), BATCH):
                idx = order[start:start+BATCH]
                masked = inputs(x[idx], rng.integers(1, 32, size=len(idx)))
                p, history = forward(weights, masked, rng)
                grads = backward(weights, history, p, y[idx])
                step += 1
                for j, (w, g) in enumerate(zip(weights, grads)):
                    m[j] = 0.9 * m[j] + 0.1 * g
                    v[j] = 0.999 * v[j] + 0.001 * (g * g)
                    if j % 2 == 0:
                        w *= 1 - lr * 0.0001
                    w -= lr * (m[j] / (1 - 0.9**step)) / (np.sqrt(v[j] / (1 - 0.999**step)) + 1e-8)
        p, _ = forward(weights, inputs(x, 31))
        loss = -np.log(p[np.arange(len(y)), y].clip(1e-30)).mean()
        accuracy = (p.argmax(axis=1) == y).mean()
        curve.append(dict(epoch=epoch + 1, loss=round(float(loss), 6), accuracy=round(float(accuracy), 6)))
        if epoch == 0 or (epoch + 1) % 10 == 0:
            print("Training", curve[-1], flush=True)
    return weights, curve


def train(cache, names, output):
    x, y, _ = load(cache, names)
    print("Training intervals", len(y), "class counts", np.bincount(y), flush=True)
    mean = x.mean(axis=0)
    std = np.maximum(x.std(axis=0), 1e-8)
    weights, curve = fit(standardize(x, mean, std), y)
    np.savez_compressed(output, *weights, mean=mean, std=std, labels=np.array(LABELS),
                        curve=json.dumps(curve), n=len(y), seed=SEED, names=np.array(names))


def report(cache, checkpoint, output):
    with np.load(checkpoint, allow_pickle=False) as z:
        weights = [z[f"arr_{i}"].astype(np.float64) for i in range(6)]
        train_names = set(z["names"].tolist())
        mean, std = z["mean"], z["std"]
        if z["labels"].tolist() != LABELS:
            raise ValueError("Unexpected model vocabulary")
        curve, train_total = json.loads(z["curve"].item()), int(z["n"])
    index = test_index(cache)
    if train_names.intersection(index):
        raise ValueError("Sequence overlap between splits")
    x, y, records = load(cache, index, index)
    if len(y) != 1650:
        raise ValueError("Expected 1650 annotated test intervals")
    # Keep the same float32 parameters and inputs as the browser, with double precision accumulation.
    x = standardize(x, mean, std).astype(np.float64)
    correct = {}
    for mask in MASKS:
        p, _ = forward(weights, inputs(x, mask))
        if not np.isfinite(p).all() or not np.allclose(p.sum(axis=1), 1):
            raise ValueError("Invalid softmax output")
        pred = p.argmax(axis=1)
        confidence = np.rint(100 * p.max(axis=1)).astype(int)
        correct[mask] = int((pred == y).sum())
        print(f"{mask:2d}  {correct[mask]:4d}/{len(y)}   {100 * correct[mask] / len(y):5.2f}%")
        cursor = 0
        for r in records:
            end = cursor + len(r["truth"])
            r["pred"][mask] = pred[cursor:end].tolist()
            r["confidence"][mask] = confidence[cursor:end].tolist()
            cursor = end
    labels = [s if s != RAW[8] else "Switching Desk Lamp" for s in LABELS]
    payload = dict(labels=labels, devices=DEVICES, records=records, correct=correct,
                   total=len(y), curve=curve, trainTotal=train_total)
    output.write_text("window.XRF_MLP=" + json.dumps(payload, separators=(",", ":")) + ";\n",
                      encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--train", type=Path, help="Training IMU cache. Omit to load existing weights.")
    parser.add_argument("--split", type=Path, default=Path(__file__).resolve().parents[1] / "train.csv")
    parser.add_argument("--test", type=Path, help="Test IMU cache. Omit to train only.")
    parser.add_argument("--weights", type=Path, default=Path("mlp.npz"))
    parser.add_argument("--output", type=Path, default=Path("mlp.js"))
    args = parser.parse_args()
    if args.train is None and args.test is None:
        parser.error("Supply --train, --test, or both.")
    if args.train:
        train(args.train, training_files(args.split), args.weights)
    if args.test:
        report(args.test, args.weights, args.output)
