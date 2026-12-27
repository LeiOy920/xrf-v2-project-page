"""Obtain only the histogram of action durations for the XRF V2 test split."""
import json, sys, hashlib, ast
from collections import Counter
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import quote

SOURCE = 'https://www.kaggle.com/api/v1/datasets/download/anonymous20251/xrfv2dataset/'
FILENAME = 'XRFV2/XRFV2/imu_annotations.json'
data = Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urlopen(SOURCE + quote(FILENAME,safe=''),timeout=60).read()
if hashlib.sha256(data).hexdigest()!='1184c8ed62317e0844d5248d7188f0323a2ca1bcf82ff89455767b76dd016c60':
    raise ValueError('Different dataset version or unavailable source')
items = json.loads(data)['database']
assert len(items)==171
hist = Counter()
for name, record in items.items():
    assert record['subset']=='test'
    frames,_,_ = ast.literal_eval(record['data_shape'])
    cursor = 0
    for i,event in enumerate(record['annotations']):
        start, stop = event['segment']
        if i==len(record['annotations'])-1 and stop == frames-1:
            stop+=1
        assert start==cursor and start<stop<=frames, (name,start,cursor,stop,frames)
        hist[stop-start]+=1
        cursor = stop
    assert cursor==frames
print('durations in 50 Hz frames', sorted(hist.items()),'events',sum(hist.values()))
for lag_ms in [250,500,750,1000,1500]:
    for cutoff in [50,75,80,90,95]:
        hits=sum(n for d,n in hist.items() if 100*max(20*d-lag_ms,0)>=cutoff*(20*d+lag_ms))
        print(lag_ms/1000,cutoff/100,hits,hits/sum(hist.values()))
out=Path(__file__).resolve().parents[2]/'assets/data/durations.js'
out.write_text('window.XRF_DURATIONS='+json.dumps(sorted(hist.items()))+';\n')
