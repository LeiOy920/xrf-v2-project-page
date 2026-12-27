# When do the runs separate?

The authors trained each model ten times with random initialization. At a temporal intersection over union (tIoU) threshold of 0.60, XRFMamba beats WiFiTAD in 79 of the 100 possible cross-model comparisons. At every tested threshold from 0.75 to 0.95, it wins all 100. The smallest lead at 0.75 is just 0.15 mAP points (84.69 against 84.54). At 0.95 that lead grows to 15.86 points (35.18 against 19.32).

## Reproduce the comparison

Run `python3 analyze.py` with Python 3.8 or later. It reads `runs.csv`, checks the reported averages, prints a summary and regenerates `results.json`. It uses only the Python standard library.

- Each row in `runs.csv` gives the published mAP scores for one training run. The last column preserves the authors' rounded average. The ten rounded threshold values can yield a slightly different average.
- For each column, the script subtracts each WiFiTAD score from each XRFMamba score. No matching of random seeds or run numbers is assumed.
- `gap` is the difference between the two ten-run means. `margin` is the smallest difference across the 100 comparisons. A positive margin means the lowest XRFMamba score exceeds the highest WiFiTAD score.
- `wins` counts strictly positive differences. `ties` counts zeros. The scores are reused, so the 100 comparisons describe 20 runs. They do not estimate uncertainty over new participants, rooms or training runs.

## Source

Bo Lan et al., [XRF V2](https://doi.org/10.1145/3749521), Proc. ACM IMWUT 9(3), Article 98, September 2025, Appendix D, Table 11, p. 98:37. This analysis uses only the published scores. No model was retrained. The ten-run averages (79.576 and 72.954) summarize a different set of measurements from the headline comparison in Table 4 (78.74 and 73.25).
