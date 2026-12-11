# Scarf: UK course matcher
Open `site/index.html` (no server needed). Rebuild: put the HESA CSVs in `data/raw/`, then `python rankings.py`, `python build.py`. Tests: `node test.js`.
- `build.py` Discover Uni CSVs (C26061, 2026-12-08, CC BY 4.0) -> 20 scores per course; gaps filled by chained BayesianRidge.
- `site/engine.js` Bradley-Terry weights + weighted cosine similarity.
- Estimated, not official: practical, teamwork, industry. The hand-scored job table is `J` in `build.py`.

Live: https://vasylffff.github.io/scarf/ (the `gh-pages` branch is the `site/` folder). QR code: `scarf-qr.png`, `scarf-qr-black.png`, `scarf-qr.svg`.
Publish an update: commit, then `git push origin main` and `git push origin $(git subtree split --prefix site main):refs/heads/gh-pages --force`.

Contains data from the [Discover Uni dataset](https://www.hesa.ac.uk/data-and-analysis/discover-uni-dataset), HESA, CC BY 4.0, changed. Rankings via Wikipedia, CC BY-SA. Built with Claude's help.
