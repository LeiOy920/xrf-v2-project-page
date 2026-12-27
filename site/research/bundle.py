"""Pack the two source files into a file-URL friendly browser script."""
from pathlib import Path
import json

base = Path(__file__).resolve().parent.parent
results = json.loads((base / 'research/runs/results.json').read_text(encoding='utf-8'))
citation = (base / 'assets/xrf-v2.bib').read_text(encoding='utf-8')
(base / 'assets/data/scores.js').write_text(
    'window.XRF_RUNS=' + json.dumps(results) + ';\nwindow.XRF_BIB=' +
    json.dumps(citation) + ';\n', encoding='utf-8')
