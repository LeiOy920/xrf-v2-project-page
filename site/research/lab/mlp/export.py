"""Pack test features and model parameters for a local JS forward pass."""
import argparse
from base64 import b64encode
import json
from pathlib import Path
import subprocess

import numpy as np
from mlp import LABELS, RAW, MASKS, test_index, load, standardize, forward, inputs

RUNTIME = r"""// Offline MLP inference. Float32 inputs and parameters accumulate in double precision.
(() => {
  'use strict';
  const offsets = @OFFSETS@;
  const labels = @LABELS@;
  const bytes = atob('@DATA@');
  const data = new Float32Array(bytes.length / 4);
  const raw = new Uint8Array(data.buffer);
  const little = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  for (let i = 0; i < bytes.length; i++) raw[little ? i : i ^ 3] = bytes.charCodeAt(i);
  let cursor = 0;
  const take = n => data.subarray(cursor, cursor += n);
  const W1 = take(225*256), b1 = take(256);
  const W2 = take(256*128), b2 = take(128);
  const W3 = take(128*30), b3 = take(30);
  const features = take(1650*220);
  const input = new Float64Array(225);
  const layer1 = new Float64Array(256);
  const layer2 = new Float64Array(128);
  const scores = new Float64Array(30);
  function dense(x, w, b, y, relu) {
    y.set(b);
    for (let i = 0; i < x.length; ++i) {
      const value = x[i];
      if (value === 0) continue;
      const offset = i * y.length;
      for (let j = 0; j < y.length; ++j) y[j] += value * w[offset + j];
    }
    if (relu) for (let j = 0; j < y.length; ++j) if (y[j] < 0) y[j] = 0;
  }
  window.XRF_infer = (id, actionIndex, mask) => {
    if (!Object.prototype.hasOwnProperty.call(offsets, id)) throw new RangeError('Unknown recording');
    const [first, count] = offsets[id];
    if (!Number.isInteger(actionIndex) || actionIndex < 0 || actionIndex >= count)
      throw new RangeError('Invalid action index');
    if (!Number.isInteger(mask) || mask < 1 || mask > 31) throw new RangeError('Invalid IMU selection');
    const offset = (first + actionIndex) * 220;
    for (let j = 0; j < 5; ++j) {
      const bit = (mask >> j) & 1;
      input[220 + j] = bit;
      for (let k = 44 * j; k < 44 * (j + 1); ++k) input[k] = bit * features[offset + k];
    }
    dense(input, W1, b1, layer1, true);
    dense(layer1, W2, b2, layer2, true);
    dense(layer2, W3, b3, scores, false);
    const maximum = Math.max(...scores);
    let total = 0;
    for (let k = 0; k < 30; ++k) {
      scores[k] = Math.exp(scores[k] - maximum);
      total += scores[k];
    }
    return Array.from(scores.keys())
      .sort((a, b) => scores[b] - scores[a] || a - b)
      .slice(0, 3).map(index => ({index, label: labels[index], probability: scores[index] / total}));
  };
})();
"""

VERIFY = r"""
global.window = {};
require(process.argv[1]);
const cached = require('fs').readFileSync(process.argv[2],'utf8');
const summary = JSON.parse(cached.trim().slice('window.XRF_MLP='.length,-1));
const out = new Float64Array(31 * 1650 * 3 * 2);
let n = 0;
for (let m = 1; m <= 31; ++m) {
  let hits = 0;
  for (const record of summary.records) {
    for (let i = 0; i < record.truth.length; ++i) {
      const results = window.XRF_infer(record.id, i, m);
      if (results[0].index !== record.pred[m][i] ||
          Math.round(100*results[0].probability) !== record.confidence[m][i])
        throw new Error('Prediction mismatch');
      if (results[0].index === record.truth[i]) ++hits;
      for (const r of results) {
        if (r.label !== summary.labels[r.index]) throw new Error('Label mismatch');
        out[n++] = r.index;
        out[n++] = r.probability;
      }
    }
  }
  if (hits !== summary.correct[m]) throw new Error('Incorrect total');
}
process.stdout.write(Buffer.from(out.buffer));
"""


def pack(test, checkpoint, output, summary=None):
    with np.load(checkpoint, allow_pickle=False) as z:
        weights = [z[f"arr_{i}"] for i in range(6)]
        mean, std = z["mean"], z["std"]
        if z["labels"].tolist() != LABELS:
            raise ValueError("Unexpected model vocabulary")
    index = test_index(test)
    x, _, records = load(test, index, index)
    x = standardize(x, mean, std)
    if x.shape != (1650, 5, 44):
        raise ValueError("Unexpected test features")
    offsets, cursor = {}, 0
    for record in records:
        offsets[record["id"]] = [cursor, len(record["truth"])]
        cursor += len(record["truth"])
    names = [s if s != RAW[8] else "Switching Desk Lamp" for s in LABELS]
    binary = b"".join(a.astype("<f4").tobytes() for a in [*weights, x])
    script = RUNTIME.replace("@OFFSETS@", json.dumps(offsets)).replace("@LABELS@", json.dumps(names))
    output.write_text(script.replace("@DATA@", b64encode(binary).decode("ascii")), encoding="utf-8")
    print("JS file size in bytes", output.stat().st_size)
    if summary is not None:
        raw = subprocess.check_output(["node", "-e", VERIFY, str(output.resolve()), str(summary.resolve())])
        browser = np.frombuffer(raw, dtype=np.float64).reshape(31, len(x), 3, 2)
        weights = [w.astype(np.float64) for w in weights]
        x = x.astype(np.float64)
        largest = 0
        for m in MASKS:
            p, _ = forward(weights, inputs(x, m))
            order = np.argsort(-p, axis=1, kind="stable")[:, :3]
            probs = np.take_along_axis(p, order, axis=1)
            if not np.array_equal(order, browser[m - 1, :, :, 0]):
                raise ValueError(f"Ranking disagreement at mask {m}")
            largest = max(largest, np.max(np.abs(probs - browser[m - 1, :, :, 1])))
        print("All 51,150 top-three rankings agree. Maximum probability difference", largest)
        if largest > 1e-10:
            raise ValueError("Probability mismatch")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--test", type=Path, required=True)
    parser.add_argument("--weights", type=Path, default=Path("mlp.npz"))
    parser.add_argument("--output", type=Path, default=Path("inference.js"))
    parser.add_argument("--verify", type=Path, help="Check JS against Python and mlp.js using Node")
    args = parser.parse_args()
    pack(args.test, args.weights, args.output, args.verify)
