# XRF V2 test recordings

The player follows the [original XRF V2 release](https://www.kaggle.com/datasets/anonymous20251/xrfv2dataset) linked by the [authors](https://github.com/airslab2020/XRFV2). The test index lists 171 recordings, 1,650 action intervals and 11,808 seconds (3 h 16 min 48 s). The intervals follow the recorded prompts. A movement may begin before or after the cue.

## Coverage and timing checks

All 171 recordings have five IMU traces. The alignment check below retains 167 Wi-Fi traces and 167 earbud traces. This gives 1,189 playable traces in total, including all seven for 165 recordings. Each input file was present. A missing trace indicates that its timing check failed.

The table lists the largest absolute difference between the boundaries of each excluded stream and the IMU annotations. In `4_1_2`, the first six earbud intervals have zero duration. The timing check tests consistency between annotation files. It cannot identify which device or annotation caused an offset.

| Recording | Wi-Fi | Earbuds |
| --- | ---: | ---: |
| 4_1_2 | Accepted | 62,040 ms |
| 5_2_10 | 200 ms | 200 ms |
| 7_2_10 | 300 ms | 280 ms |
| 11_3_2 | Accepted | 200 ms |
| 14_2_5 | 100 ms | Accepted |
| 15_2_3 | 100 ms | Accepted |

Across the accepted Wi-Fi recordings, 167 to 240 of the 270 CSI channels per recording have finite values throughout.

## How to read a trace

One plotted value summarizes 100 ms of variation. The scale is specific to one trace in one recording. Compare the timing of peaks across sensors and compare values within a row. A high value can also reflect noise. The traces carry no model scores or physical units.

* In the dining room (`15_3_13`), follow the right wrist during handwashing (28–37 s), then the right pocket during walking (37–42 s).
* In the study (`15_2_18`), compare the wrist and pocket during typing (19–30 s). Look at the pocket again during walking (68–73 s).
* In the bedroom (`15_1_7`), watch the glasses as the participant lies still (32–40 s) and gets up (40–45 s).

## Signal processing

1. Read `XRFV2/XRFV2/imu_annotations.json` and the matching HDF5 files under `XRFV2_processed/WWADL`. Use only the original test split. Check the action sequence, dimensions and duration. For each additional stream, compare every start and end time with the IMU annotations. Omit the stream if any boundary differs by a full display window (100 ms) or more. The display script preserves the input time grid without shifting or interpolating samples.
2. The IMU arrays contain five positions at 50 Hz. Use the first three channels of `data` at each position. The [original loader](https://github.com/airslab2020/XRFV2/blob/691a24fbc88dedfcebb26954c94a831333665f36/dataset/modality/imu.py) maps indices 0–4 to glasses, left hand, right hand, left pocket and right pocket. XRFv2 Plus uses a different order.
3. For the 25 Hz earbuds use acceleration columns 3–5, counting from zero, as in the [earbud loader](https://github.com/airslab2020/XRFV2/blob/main/dataset/modality/airpods.py). For Wi-Fi use CSI amplitude from `amp` at the processed rate of 50 Hz. The [paper](https://dl.acm.org/doi/10.1145/3749521) describes 200 packets per second at acquisition. Exclude any receiver–antenna–subcarrier channels with nonfinite samples, retaining a fixed set for the whole recording.
4. For every non-overlapping 100 ms window, take the population variance over time for each input channel. Average these variances across channels and take the square root. For 50 Hz inputs each window contains five observations. For 25 Hz earbuds the observation count alternates between three and two, which can affect the apparent variability.
5. Scale each trace independently between its 1st and 99th percentiles, clip to [0, 1] and take a square root to make small variations visible. Multiply by 255, round to the nearest unsigned byte and encode in standard Base64. Missing or invalid streams have no entry. Each decoded byte covers a tenth of a second, starting at `index / 10` seconds.

## Rebuild

See the [full rebuild guide](../README.md) for the entire website lab. The reference build used Python 3.12, NumPy 2.3.5 and h5py 3.16.0. Use a private cache outside the website. The commands below assume you are in the directory with the two scripts.

```sh
python3 -m pip install numpy==2.3.5 h5py==3.16.0
mkdir -p "$HOME/xrf-v2-rebuild/output"
python3 fetch.py --cache "$HOME/xrf-v2-rebuild/test"
python3 build.py --cache "$HOME/xrf-v2-rebuild/test" --output "$HOME/xrf-v2-rebuild/output/test.js" --manifest "$HOME/xrf-v2-rebuild/output/test-coverage.json"
```

The downloader reads the public test index, checks its digest and requests individual files (about 2.7 GB in total). It uses up to three concurrent requests and spaces request starts at least 530 ms apart. It reuses existing entries and halts if the service restricts access. The optional `--modes imu` flag limits the download to five-position IMU data. Keep the source files private. The browser only reads the local display features.

`build.py` performs no network requests. Its manifest reports channel coverage and validation errors. For each recording the browser can decode a row with `atob(window.XRF_TRACES[id][name])`. The result has exactly ten bytes per second. Divide a byte's character code by 255 for a value in [0, 1].

## Source

Bo Lan, Pei Li, Jiaxi Yin, Yunpeng Song, Ge Wang, Han Ding, Jinsong Han and Fei Wang. 2025. XRF V2: A Dataset for Action Summarization with Wi-Fi Signals, and IMUs in Phones, Watches, Earbuds, and Glasses. *Proceedings of the ACM on Interactive, Mobile, Wearable and Ubiquitous Technologies*, 9(3), Article 98. [DOI 10.1145/3749521](https://doi.org/10.1145/3749521).
