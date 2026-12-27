# Rebuilding the XRF V2 sensor lab

The lab pairs an interactive recording viewer with a separate classification experiment. The viewer covers the [original 2025 XRF V2 release](https://www.kaggle.com/datasets/anonymous20251/xrfv2dataset). The classifier predicts a label for a supplied action interval. The [paper](https://doi.org/10.1145/3749521) evaluates XRFMamba on the harder task of finding the boundaries as well as predicting the label.

| Split | Recordings | Prompted actions | Time | Display traces |
| --- | ---: | ---: | ---: | ---: |
| Training | 682 | 6,519 | 12 h 59 min 20 s | 3,410 |
| Test | 171 | 1,650 | 3 h 16 min 48 s | 1,189 |
| Total | 853 | 8,169 | 16 h 16 min 8 s | 4,599 |

The website ships with the processed browser files. Viewing it requires no dataset download. The following commands reproduce the files in a separate working directory.

## Environment

Run all commands from `research/lab` in a POSIX shell. The reference run used Python 3.12, NumPy 2.3.5, h5py 3.16.0 and Node.js 26. Use a private directory outside the published repository for raw recordings and generated results. Set `TRAIN` and `TEST` to existing cache directories to reuse local files.

```sh
WORK="$HOME/xrf-v2-rebuild"
TRAIN="$WORK/train"
TEST="$WORK/test"
OUT="$WORK/output"
mkdir -p "$OUT"
python3 -m venv "$WORK/venv"
. "$WORK/venv/bin/activate"
python3 -m pip install numpy==2.3.5 h5py==3.16.0
python3 mlp/check.py
```

## Get the recordings

A complete rebuild fetches about 3.2 GB. The downloaders reuse cached HDF5 files. Run them in sequence. If you only want to evaluate the provided classifier, run the second command with `--modes imu` and go directly to the classifier section.

```sh
python3 train/fetch_train.py --index train.csv --cache "$TRAIN"
python3 test/fetch.py --cache "$TEST"
```

Both caches use `imu_{id}.h5` for the five on-body locations. The test cache also contains `imu_annotations.json`, `wifi_{id}.h5` and `airpods_{id}.h5`. The original [author repository](https://github.com/airslab2020/XRFV2#xrfv2) also describes a later Plus edition. The files here follow the original release's sensor order, action dictionary and time grid.

## Rebuild the viewer

```sh
python3 train/build_train.py --catalog . --cache "$TRAIN" --verify-test "$TEST" --output "$OUT"
node train/verify_train.cjs "$OUT"
python3 test/build.py --cache "$TEST" --output "$OUT/test.js" --manifest "$OUT/test-coverage.json"
python3 index_data.py --test "$TEST/imu_annotations.json" --train "$OUT/annotations.json" --output "$OUT/index.js"
```

The [training reader](train/README.md) checks every original action ID against the test annotations. The [test reader](test/README.md) omits four earbud and four Wi-Fi streams with a time discrepancy of at least 100 ms. All 853 recordings retain their five body-position traces. A trace shows signal variation at 10 Hz with a scale specific to one position and one recording. The classifier uses the original 50 Hz IMU readings.

## Evaluate the classifier

```sh
python3 mlp/mlp.py --test "$TEST" --weights mlp/mlp.npz --output "$OUT/mlp.js"
python3 mlp/export.py --test "$TEST" --weights mlp/mlp.npz --output "$OUT/inference.js" --verify "$OUT/mlp.js"
```

The [classifier](mlp/README.md) correctly labels **1,619 of 1,650** prompted test intervals with all five sensors enabled, or **98.12%**. The same participants appear in both splits. Accuracy on known intervals cannot be compared directly with temporal localization mAP. The export check compares the JavaScript and NumPy top three predictions for 31 sensor masks on each of the 1,650 intervals, a total of 51,150 comparisons.

To repeat the 120-epoch training run, save the fresh checkpoint under a new name. The supplied checkpoint stays intact.

```sh
python3 mlp/mlp.py --train "$TRAIN" --split train.csv --weights "$OUT/retrained.npz" --test "$TEST" --output "$OUT/retrained.js"
python3 mlp/export.py --test "$TEST" --weights "$OUT/retrained.npz" --output "$OUT/retrained-inference.js" --verify "$OUT/retrained.js"
```

The reference rebuild reproduced all stored arrays and predictions. Floating-point differences between numerical libraries can change a fresh training run. To check the viewer and supplied checkpoint against the published files, compare their outputs after the full build.

```sh
for file in train.js test.js index.js mlp.js inference.js
do
    cmp "$OUT/$file" "../../assets/lab/$file"
done
```

## Ordering, labels and time

- The compact `train.csv` and `test.csv` retain the original ordered filename stems. Appending `.h5` to each `id` restores the filename. Training verifies this order because seeded minibatches depend on it. Only the viewer menu uses numeric sorting. Scene codes 1, 2 and 3 indicate the bedroom, study and dining room.
- The 34 raw IDs map to 30 English labels through `segment_info.new_mapping` and `segment_info.id2action` in `info.json`. IDs 24–28 all mean walking. The viewer uses dictionary order. The MLP sorts the English names before assigning class indices. Both display the lamp action as “Switching Desk Lamp”. To compare outputs, join by recording ID and action position, then look up each label in its own vocabulary.
- HDF5 label columns hold the action ordinal, source class, start frame and end frame. Prompt intervals share adjacent boundaries. Only the last end frame is inclusive. The viewer and classifier add one to that final endpoint to obtain half-open intervals on a 50 Hz grid. Divide a frame count by 50 to obtain seconds. The labels follow the audio cues, so a movement may begin before or after its marked boundary.
