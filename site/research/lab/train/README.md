# XRF V2 training traces

These files extend the study of [XRF V2](https://doi.org/10.1145/3749521) to the original training split. The player uses five body positions in 682 recordings, including 182 bedroom, 256 study and 244 dining-room recordings. The 682 recordings span 46,760 seconds and contain 6,519 annotated action intervals. Each sequence has an action timeline and five display traces. The training viewer uses IMU data only. The full test set has its own processing pipeline.

## Data provenance

The [original Kaggle release](https://www.kaggle.com/datasets/anonymous20251/xrfv2dataset) supplies the following files.

- `XRFV2/XRFV2/train.csv` lists the original filenames. The compact copy in the project keeps the same ordered IDs, participant codes and scenes. The downloader validates the ordered ID list using a SHA-256 digest.
- `XRFV2/XRFV2/info.json` defines the fields `segment_info.new_mapping` and `segment_info.id2action`. The first converts the 34 source IDs to 30 classes, grouping IDs 24–28 under walking. The second maps the resulting IDs to English labels.
- `XRFV2_processed/WWADL/imu/{id}.h5` holds the continuous recording, its duration and the original prompt-based action intervals. Both the traces and labels are read from this file. Cropped training windows are unnecessary.

The reference build checked all 34 source IDs against the 1,650 intervals in 171 test files. Every resulting English label, frame interval and shape matched the published test index. The test labels serve only as an independent check of the published class dictionary. They supply no training examples.

## Reading the output

`annotations.json` mirrors the original test JSON schema, with `subset` set to `train`. Each annotation preserves the two integer endpoints in the HDF5 `label` array. The source grid runs at 50 Hz. Consecutive actions share a boundary. The final endpoint is the last frame index, so a recording ending at frame 2,949 lasts 59 seconds. The `data_shape` field follows the index convention of frames, positions, axes. In the HDF5 file the first two dimensions are reversed.

The [original sensor loader](https://github.com/airslab2020/XRFV2/blob/691a24fbc88dedfcebb26954c94a831333665f36/dataset/modality/imu.py) gives the position order as glasses, left wrist, right wrist, left pocket and right pocket. At each position we use the first three axes of `data`. For each group of five samples, take the population variance of each axis, average the three variances and take the square root. Scale each recording and position independently between its 1st and 99th percentiles, clip to the unit interval, apply a square root and round to bytes on a 0–255 scale. This matches the processing used for the five test IMU traces.

The browser reads `window.XRF_TRAIN[id][position]` from `train.js`. Base64 decoding yields ten bytes per second, each representing a 100 ms interval. Peaks reveal the timing of variation. The scale has no physical unit and cannot support amplitude comparisons between people or devices.

## Rebuild

Use the [full rebuild guide](../README.md) to reproduce all three components together. For this component alone, use a private working directory for the HDF5 cache. The commands assume that the current directory contains these scripts and that the parent directory contains the project's `train.csv` and `info.json`. The original metadata files also work. The reference build used Python 3.12, NumPy 2.3.5, h5py 3.16.0 and Node.js.

```sh
python3 -m pip install numpy==2.3.5 h5py==3.16.0
python3 fetch_train.py --index ../train.csv --cache "$HOME/xrf-v2-rebuild/train"
python3 build_train.py --catalog .. --cache "$HOME/xrf-v2-rebuild/train" --output "$HOME/xrf-v2-rebuild/output"
node verify_train.cjs "$HOME/xrf-v2-rebuild/output"
```

The downloader reuses cached files, spaces request starts by at least 530 ms and stops on an unexpected response. It requests only the IMU files in the training split and limits the cache to 1 GB. Keep the raw cache outside the website.

To repeat the independent class check, add `--verify-test "$HOME/xrf-v2-rebuild/test"` to the build command. This folder should contain the original `imu_annotations.json` and `imu_{id}.h5` files from the companion test downloader. Omitting this option leaves the mapping check empty in the local coverage report. The browser payload and action index are identical either way.
