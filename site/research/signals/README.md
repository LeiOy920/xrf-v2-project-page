# Sensor playback

The three timelines use the [original XRF V2 release](https://www.kaggle.com/datasets/anonymous20251/xrfv2dataset) linked by the [authors](https://github.com/airslab2020/XRFV2). The annotations mark the action prompts in the test split. A movement can lead or lag its prompt. XRFMamba did not generate these labels.

| Scene | File stem | Seconds | Action intervals | Complete CSI channels |
| --- | --- | ---: | ---: | ---: |
| Dining room | 15_3_13 | 67 | 10 | 203 of 270 |
| Study room | 15_2_18 | 73 | 10 | 225 of 270 |
| Bedroom | 15_1_7 | 60 | 9 | 218 of 270 |

These examples follow one participant across three settings. They illustrate differences in the signals and cannot estimate performance across the full test set.

## Read the traces

Watch the right wrist in the dining room. Its mean display value drops from 0.499 during handwashing (28–37 s) to 0.254 while walking (37–42 s). Over the same transition the right pocket rises from 0.346 to 0.619. In the bedroom the glasses trace rises from 0.134 while lying still (32–40 s) to 0.585 when getting out of bed (40–45 s). Each number is the average of the plotted values in the given interval. The scales are specific to each trace, so only compare times within the same row of the same recording.

## Processing

1. Read `XRFV2/XRFV2/imu_annotations.json` and the matching IMU and Wi-Fi HDF5 files under `XRFV2_processed/WWADL`. Both processed streams have 50 samples per second. The [paper](https://dl.acm.org/doi/10.1145/3749521) reports 200 packets per second for Wi-Fi at acquisition.
2. Align the plot to IMU annotation boundaries. The Wi-Fi labels differ by at most one sample (20 ms) in these recordings. The final IMU annotation ends at the last sample index. Include that sample up to the full recording duration. The lamp action is shortened to “Switching Desk Lamp.”
3. Read CSI amplitude from `amp`. Drop receiver–antenna–subcarrier channels with any nonfinite samples, keeping a fixed set throughout the recording. For the IMU, use the first three channels of `data` at positions 2, 4 and 0. The [original loader](https://github.com/airslab2020/XRFV2/blob/691a24fbc88dedfcebb26954c94a831333665f36/dataset/modality/imu.py) maps these indices to the right hand, right pocket and glasses. XRFv2 Plus uses a different ordering.
4. For each non-overlapping window of five samples (100 ms), compute the population variance of each channel. Take the square root of the average variance across channels. This measures short-term fluctuations. Noise can also contribute.
5. Scale each trace independently between its 1st and 99th percentiles, clip to [0, 1] and take a square root to make small variations visible. Round to three decimals. Each value covers a tenth of a second, starting at `index / 10` seconds.

## Rebuild

Use Python 3 with NumPy and h5py. The reference build used Python 3.12, NumPy 2.3.5 and h5py 3.16.0.

```sh
python3 -m pip install numpy h5py
python3 extract.py --output records.js
```

The script downloads one annotation file and six original HDF5 files from Kaggle (about 47 MB total), checks their SHA-256 digests and removes the temporary inputs when done. Use `--cache PATH` to reuse downloads in a private directory outside the site. The website only needs the derived display values and interval labels. It makes no dataset requests during playback.

**Reference**  
Bo Lan, Pei Li, Jiaxi Yin, Yunpeng Song, Ge Wang, Han Ding, Jinsong Han and Fei Wang. 2025. XRF V2: A Dataset for Action Summarization with Wi-Fi Signals, and IMUs in Phones, Watches, Earbuds, and Glasses. *Proceedings of the ACM on Interactive, Mobile, Wearable and Ubiquitous Technologies*, 9(3), Article 98. [DOI 10.1145/3749521](https://doi.org/10.1145/3749521).

## Homepage sensor callouts

Run `python3 research/signals/previews.py` from the site root after rebuilding `assets/lab/test.js` and `assets/data/records.js`. It saves only four short intervals from these bundles in `assets/data/previews.js`. The labels and times are from participant 15. Each byte matches the corresponding test channel in Data Lab. The illustrated walk uses a separate clock.
