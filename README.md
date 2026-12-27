# XRF V2 Project Page

[View the live project page](https://leioy920.github.io/xrf-v2-project-page/) · [Interactive Lab](https://leioy920.github.io/xrf-v2-project-page/lab.html) · [Sources and reproducibility](https://leioy920.github.io/xrf-v2-project-page/research/notes.html)

This course project explains the [2025 XRF V2 paper](https://doi.org/10.1145/3749521) through a 78-second video, interactive figures and a lab for exploring 853 recordings. The lab's classifier uses known action boundaries. Its accuracy and the paper's temporal localization results measure different tasks.

## Project layout

- [site/](site/) contains the complete static site, including fonts, media, processed data and [research scripts](site/research/).
- [checks/](checks/) contains the Playwright checks. Generated screenshots stay local.
- [docs/](docs/) temporarily holds team notes, prompts and the report template in Git. These files are public on GitHub. Save a private copy and remove this directory from Git during final cleanup before submission. Keep personal details in the private copy only.

## Preview and verify

Open [site/index.html](site/index.html) directly for offline use. To preview over HTTP, run the following commands from the project root with Node.js 20+, npm and Python 3 available as `python`.

```sh
npm install
npm run serve
```

Visit [the local preview](http://127.0.0.1:8000/). In another terminal, run the checks with Microsoft Edge installed. Both checks use local files and work without a running server.

```sh
npm run verify
npm run poster
```

The [site checks](checks/site.cjs) exercise the video, interactive figures, lab tabs, local resources and responsive layout. The optional [poster check](checks/poster.cjs) decodes the cover and captures `checks/poster.png`.

## Reproduce the analyses

The site ships with processed results. To check the sensor classifier and regenerate the run comparison, use a Python 3.11 or 3.12 virtual environment from the project root.

```sh
python -m pip install -r requirements.txt
python site/research/lab/mlp/check.py
python site/research/runs/analyze.py
python site/research/bundle.py
```

The last two commands write [results.json](site/research/runs/results.json) and [scores.js](site/assets/data/scores.js). See the [lab rebuild guide](site/research/lab/README.md), [signal extraction](site/research/signals/README.md) and [timing analysis](site/research/timing/README.md) for workflows requiring external data. Keep raw recordings and caches outside the site.

## Deployment

The [Pages workflow](.github/workflows/deploy-pages.yml) publishes only `site/` on pushes to `main` or a manual run. GitHub Pages must use GitHub Actions as its source. Keep local asset URLs relative so the same files work offline and under `/xrf-v2-project-page/`.
