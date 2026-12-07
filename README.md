# Green industrial announcements in Africa

A static web dashboard of renewable-energy and green-industry project announcements across
Africa, mapped from public news and updated weekly.

**Live site:** https://steinly.github.io/green-industry-tracker/

## What's here

- `index.html` and `assets/`: the page (no build step; [d3](https://d3js.org) is bundled in `assets/d3.min.js`).
- `data/`: the data the page reads. Projects, their dated news history, news without a single
  location, actors, national targets, and boundaries.
- `scripts/build.py`: validates the data after an update and fills in derived fields.
- `UPDATING.md`: the weekly update procedure and the field reference.
- `logs/runs.md`: what each update run searched and changed.
- `RETROSPECTIVE.md` (while present): a one-off sweep the next update run carries out.

## Run it locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Data and licences

- Project records and news summaries were compiled by Claude from public sources. Each record
  links to its sources. Check them before relying on a figure.
- Boundaries: FAO. 2024. Global Administrative Unit Layers (GAUL). [Accessed on 7 December 2026].
  https://data.apps.fao.org/?lang=en. Licence: CC-BY-4.0. Simplified for display.
  Boundaries do not imply any opinion on the legal status of any country or territory.
