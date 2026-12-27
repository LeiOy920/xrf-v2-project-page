"""Compare all pairs of runs in Lan et al., Table 11 (doi:10.1145/3749521)."""

import csv
import json
from decimal import Decimal
from pathlib import Path
from statistics import mean

HERE = Path(__file__).resolve().parent
COLUMNS = [f'0.{i}' for i in range(50, 100, 5)] + ['avg']


def read_runs():
    scores = {'WiFiTAD': {}, 'XRFMamba': {}}
    with (HERE / 'runs.csv').open(encoding='utf-8', newline='') as src:
        rows = csv.DictReader(src)
        if rows.fieldnames != ['model', 'run', *COLUMNS]:
            raise ValueError('Expected ten tIoU columns and the reported average')
        for row in rows:
            group = scores[row['model']]
            run = int(row['run'])
            if run in group:
                raise ValueError(f'Duplicate run {run} for {row["model"]}')
            vals = {key: Decimal(row[key]) for key in COLUMNS}
            if any(not 0 <= x <= 100 for x in vals.values()):
                raise ValueError('mAP must fall between 0 and 100')
            # Published thresholds and averages were rounded separately.
            if abs(mean(vals[k] for k in COLUMNS[:-1]) - vals['avg']) > Decimal('0.01'):
                raise ValueError(f'Check the reported average for {row["model"]} run {run}')
            group[run] = vals
    for group in scores.values():
        if sorted(group) != list(range(1, 11)):
            raise ValueError('Each model needs exactly ten runs numbered from 1 to 10')
    return scores


def compare(scores, key):
    wifi, xrf = ([scores[m][i][key] for i in range(1, 11)]
                 for m in ('WiFiTAD', 'XRFMamba'))
    differences = [x - w for x in xrf for w in wifi]
    return dict(threshold=key, wifi=wifi, xrf=xrf, wifiMean=mean(wifi),
                xrfMean=mean(xrf), gap=mean(xrf) - mean(wifi),
                margin=min(differences), wins=sum(d > 0 for d in differences),
                ties=differences.count(0))


if __name__ == '__main__':
    runs = read_runs()
    results = [compare(runs, k) for k in COLUMNS]
    for r in results:
        print('{threshold:>4}  WiFiTAD {wifiMean:6.3f}  XRFMamba {xrfMean:6.3f}  '
              'Gap {gap:+7.3f}  Margin {margin:+6.2f}  Wins {wins:3}/100  '
              'Ties {ties}'.format(**r))
    (HERE / 'results.json').write_text(
        json.dumps(results, indent=2, default=float) + '\n', encoding='utf-8')
