# XRF V2 Project Page

English | [简体中文](README.zh-CN.md)

[![Live Project Page](https://img.shields.io/badge/Project%20Page-Live-1E4E8C)](https://leioy920.github.io/xrf-v2-project-page/)
[![Interactive Lab](https://img.shields.io/badge/Interactive%20Lab-853%20Recordings-1E4E8C)](https://leioy920.github.io/xrf-v2-project-page/lab.html)
[![ACM IMWUT 2025](https://img.shields.io/badge/ACM%20IMWUT%202025-10.1145%2F3749521-555555)](https://doi.org/10.1145/3749521)
[![arXiv](https://img.shields.io/badge/arXiv-2501.19034-b31b1b)](https://arxiv.org/abs/2501.19034)

[Live Project Page](https://leioy920.github.io/xrf-v2-project-page/) · [Interactive Lab](https://leioy920.github.io/xrf-v2-project-page/lab.html) · [Sources & Reproducibility](https://leioy920.github.io/xrf-v2-project-page/research/notes.html) · [Original Paper (ACM)](https://doi.org/10.1145/3749521) · [Original Code](https://github.com/airslab2020/XRFV2) · [Kaggle Original Dataset](https://www.kaggle.com/datasets/anonymous20251/xrfv2dataset)

An unofficial, zero-dependency academic project page for **XRF V2: A Dataset for Action Summarization with Wi-Fi Signals, and IMUs in Phones, Watches, Earbuds, and Glasses** (*ACM IMWUT 2025*). Designed for offline viewing and GitHub Pages hosting, it brings together an original 78-second explainer video, interactive paper figures, a 3D wearable placement explorer, and an isolated supplementary analysis lab built on the original 2025 dataset.

## Highlights

- **78-Second 1080p Explainer Video**: A silent-readable, narration-free walkthrough combining 3D room/character animation and deterministic 2D SVG/GSAP overlays to connect camera-free Wi-Fi/IMU sensing, XRFMamba temporal action localization, and LLM-based action summarization.
- **Interactive Paper Walkthrough (`01`–`04`)**:
  - **Dataset & 6-Placement 3D Wearable Figure**: Switch across bedroom, study, and dining room layouts (Fig. 2, Tables 2–3), inspect modality-highlighted waveforms (Fig. 4), and rotate or click the 6 wearable placements on a lightweight 2D Canvas software-rendered 3D figure to inspect real test-split IMU traces.
  - **Localization & Summarization Results**: Explore Table 4 across `tIoU` thresholds (`0.50–0.95`) alongside model parameter counts and Fig. 11 scenes; compare verbatim Appendix E.1 responses from ChatGPT-4o, Qwen2.5-Plus, and DeepSeek-V3 next to the dataset-level `0.802 mRMC` benchmark (Table 6, Fig. 12); toggle sensors directly on the 3D figure to inspect all 21 reported configurations in Fig. 15 (unreported subsets are explicitly flagged rather than interpolated).
- **Supplementary Analysis & Interactive Lab (`05` & `lab.html`)**: Clearly separated from the original paper's metrics:
  - **Experiment 01 (Timing Sensitivity)**: Quantifies how uniform boundary shifts affect tIoU pass rates across all 1,650 annotated test intervals.
  - **Experiment 02 (Run-to-Run Separation)**: Builds the `10 × 10` pairwise win matrix between XRFMamba and WiFiTAD from Appendix D Table 11.
  - **Interactive Lab**: Includes `Recordings` (all 853 sequences / 8,169 intervals with synchronized playback and CSV export), `Coverage` (16 participants × 3 rooms), and `Sensor lab` (real-time browser inference of a 30-class random-mask MLP across all 31 non-empty subsets of 5 IMUs).

## Scope & Rigor Notes

- **2025 Original Release Only**: All figures, tables, and supplementary experiments strictly trace to the published 2025 ACM IMWUT paper (`DOI: 10.1145/3749521`) and the original 2025 dataset (distinct from the later *XRFv2 Plus* release).
- **Metric Separation**: Main localization comparisons report Table 4 (`78.74 mAP@avg` for XRFMamba), while run-to-run separation uses Appendix D Table 11 (`79.576` vs. `72.954` mean over 10 runs).
- **Task Boundary**: The Sensor Lab 30-class MLP evaluates classification under **known action boundaries** (`98.12%` with 5 IMUs) and is not directly comparable to XRFMamba's untrimmed temporal localization `mAP@avg`.

## Repository Structure

```text
.
├── site/                    # Complete static project page (zero external CDN dependencies)
│   ├── index.html           # Main project page (6 sections + embedded 78s explainer video)
│   ├── lab.html             # 3-tab Interactive Lab (Recordings / Coverage / Sensor lab)
│   ├── js/                  # Interactive charts, 3D wearable figure, and lab controllers
│   ├── assets/              # Local fonts, figures, processed datasets, and explainer video
│   └── research/            # Python scripts and notes for reproducing supplementary analyses
├── checks/                  # Automated Playwright + Edge verification scripts
├── .github/workflows/       # GitHub Actions workflow publishing only site/ to GitHub Pages
├── package.json             # Local HTTP preview and verification commands
└── requirements.txt         # Python dependencies for supplementary analysis checks
```

## Local Preview & Verification

Open [site/index.html](site/index.html) directly in any modern browser for zero-setup offline viewing. To preview over HTTP and run automated checks (requires Node.js 20+, npm, Python 3, and Microsoft Edge):

```sh
npm install
npm run serve
```

Visit `http://127.0.0.1:8000/`. In another terminal, run the headless verification suite:

```sh
npm run verify
npm run poster
```

`checks/site.cjs` validates desktop and mobile viewports (`1440 / 900 / 390 / 320 px`), video playback controls, interactive figures, 3D wearable popups, unreported-combination guards, Interactive Lab tabs, and zero console/overflow errors.

## Reproducing the Supplementary Analyses

Processed outputs are bundled under `site/assets/` so the static site works out of the box. To verify the 30-class MLP gradients/masks and regenerate the Table 11 comparison bundle using Python 3.11 or 3.12:

```sh
python -m pip install -r requirements.txt
python site/research/lab/mlp/check.py
python site/research/runs/analyze.py
python site/research/bundle.py
```

Workflows requiring external raw recordings are documented in [site/research/lab/README.md](site/research/lab/README.md), [site/research/signals/README.md](site/research/signals/README.md), and [site/research/timing/README.md](site/research/timing/README.md).

## Deployment

[.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) deploys only the `site/` directory to GitHub Pages on pushes to `main` or manual dispatch. All asset paths are relative so the same build works offline and under `/xrf-v2-project-page/`.

## Citation (Original Paper)

If you use the XRF V2 dataset or XRFMamba model, please cite the original authors' work:

```bibtex
@article{lan2025xrfv2,
  title   = {XRF V2: A Dataset for Action Summarization with Wi-Fi Signals, and IMUs in Phones, Watches, Earbuds, and Glasses},
  author  = {Lan, Bo and Li, Pei and Yin, Jiaxi and Song, Yunpeng and Wang, Ge and Ding, Han and Han, Jinsong and Wang, Fei},
  journal = {Proceedings of the ACM on Interactive, Mobile, Wearable and Ubiquitous Technologies},
  volume  = {9},
  number  = {3},
  pages   = {1--41},
  year    = {2025},
  doi     = {10.1145/3749521}
}
```
