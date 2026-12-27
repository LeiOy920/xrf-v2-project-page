# How late is too late?

Run `python3 research/timing/durations.py` from the site root, optionally supplying the path to the original imu_annotations.json as a positional argument. Otherwise the script fetches that small file from [Kaggle](https://www.kaggle.com/datasets/anonymous20251/xrfv2dataset) and checks the release digest. The 171 test records contain 1,650 prompt intervals. The script checks continuity, includes the last 20 ms frame of each trial and writes only the duration histogram to assets/data/durations.js. Frame counts refer to the processed 50 Hz stream.

Each reference interval is compared with an equal-length copy shifted later in time. This is an artificial perturbation, not an evaluation of new model predictions. No clipping is applied at sequence edges. This isolates timing error from classification, confidence ranking, missed detections and end-of-sequence effects. All intervals have equal weight. A 750 ms delay at tIoU 0.80 leaves 850 of 1,650 above or on the threshold. With the same delay and tIoU 0.90, just 3 meet the criterion.

The browser uses the equivalent integer test 100 × max(0, duration − delay) ≥ threshold_percentage × (duration + delay), using milliseconds. The script prints reference counts for 25 settings. Section 6.1, equation 7 in [Lan et al. (2025)](https://doi.org/10.1145/3749521) defines temporal IoU.
