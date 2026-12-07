# Weekly update procedure

This is the runbook the weekly scheduled task follows. A person can follow it too.
The site is static: `index.html` reads the JSON files in `data/`. Updating the site
means editing those files, running `python3 scripts/build.py`, and pushing to `main`.
GitHub Pages republishes within a few minutes.

## What to change, and what not to

| File | Edit by hand? | What it holds |
|---|---|---|
| `data/projects.json` | Yes | One row per project (see fields below) |
| `data/history.json` | Yes | One row per dated piece of news about a project |
| `data/updates.json` | Yes | News without a single project location (tenders, budgets, policy, market data) |
| `data/actors.json` | Only `actor_type` for new names | Rebuilt by `build.py` from developers and financiers |
| `data/plans.json` | Rarely | National targets; change only when a new official target is published |
| `data/meta.json` | No | Written by `build.py` |
| `data/africa_geo.json`, `data/admin1_geo.json`, `scripts/ref/` | No | FAO GAUL 2024 boundaries (CC BY 4.0) |
| `index.html`, `assets/` | No, unless asked | The page itself |

## Steps

1. **Find the window.** Read `data/meta.json`: `news_up_to` is the newest date already covered.
   Search news from that date up to today.
2. **Search.** For each of the eight sectors, search for African project news in the window:
   new announcements, agreements, tenders, financing, final investment decisions, construction
   starts, commissioning, delays, cancellations. Use several searches per sector (by sector and
   technology, by the largest markets, and by major developers and lenders already in
   `data/actors.json`). Prefer original sources: government, company, development-finance and
   lender releases, then established trade press (pv magazine, ESI Africa, Energy Capital &
   Power, Reuters, Bloomberg, Hydrogen Insight, Mining Weekly and similar).
3. **Match before adding.** For each item, check whether the project is already in
   `data/projects.json` (same country, same site or name, same developer, similar capacity).
   - Already there: add a `history.json` row, and update the project's `stage`, `finance_status`,
     `amount_usd_m`, `capacity`, `latest_completion`, `constraint` or `confidence` if the news
     changes them. Never move `planned_completion`: it is the first date reported. A later date
     goes in `latest_completion`, which marks the project as delayed.
   - New: add a project row with the next free `project_id` (P079, P080 and so on) and at least
     one `history.json` row.
   - No single location (a national tender, a budget line, a new law, market statistics): add to
     `updates.json` with the next free `update_id` (U27, U28 and so on).
4. **Locate.** Put `lat`/`lon` at the plant site if the source gives it (`precision: "Site"`),
   otherwise at the named town (`"Locality"`), otherwise at the centre of the named region
   (`"Admin level 1"`). If only the country is known, use `"Admin level 0"` with `lat`/`lon` null.
   Do not invent a site. Leave `admin1` as it is: `build.py` fills it from the coordinates.
5. **Build and check.** Run `python3 scripts/build.py`. Fix every ERROR and run it again until it
   prints `OK`. Read each warning:
   - "new actor without a type": add the right `actor_type` to that name in `data/actors.json`,
     then run again.
   - "possible duplicate": merge the two if they are the same project. Keep the older
     `project_id`, move its history rows over, and delete the other.
   - "point is just off the coast": fine if the place really is on the coast.
6. **Commit and push** to `main` with a message like
   `Weekly update to 2026-12-14: 6 new projects, 9 updates`. GitHub Pages republishes the site.
7. **Report** in a few lines: the window covered, the new projects (name, country, stage), the
   projects whose stage or finance changed, the new updates, and anything you were unsure of.

## Rules

- Write evidence and summaries in your own words, in one or two sentences. Never paste text from
  the source. Always include the source name and the article URL.
- Read every article to the end. Speeches, conference reports and company results often name
  several projects in passing (a solar plant, a hydro rehabilitation, a wind prospect): record
  each named project with a capacity, place or developer as its own project, and the rest of the
  article's news (policy, regulation, targets) as updates. Before saving, list the projects and
  facts in each article you used and check that each one is in the data.
- When an article mentions a known project briefly, search for its name to fill in the site,
  developer, financier and earlier milestones from the original sources.
- Only include projects in Africa and in the eight sectors below. Leave out rumours with no named
  project, developer or place.
- Every value must come from a source. Use null when the source does not say.
- Mark every new or changed record `"validation": "AI checked"`. Never set `"Human verified"`:
  only a LOCAN reviewer does that.
- Don't change `index.html`, `assets/` or the boundary files during a weekly update.

## Field reference

**Project** (`data/projects.json`):

| Field | Values |
|---|---|
| `project_id` | `P` plus three digits, never reused |
| `name` | Short project name |
| `sector` | Renewable energy · Green fuels and hydrogen · Mineral processing · Agro-processing · Agri inputs and fertiliser · E-mobility · Low-carbon cement · Clean cooking manufacturing |
| `technology` | Free text, e.g. "Solar PV with storage", "Onshore wind", "Green ammonia", "Lithium sulphate" |
| `resource` | Solar · Wind · Geothermal · Hydro · Biomass · Mining and minerals · Not applicable |
| `iso3`, `place` | Country code (ISO 3166-1 alpha-3) and the place as the source names it, e.g. "Near Parys, Free State" |
| `lat`, `lon`, `precision` | See step 4. `precision` is Site · Locality · Admin level 1 · Admin level 0 |
| `stage` | Announced · Agreement signed · Feasibility or design (also tenders) · Financing approved · Final investment decision (also financial close) · Construction · Operating · Stalled or cancelled |
| `capacity`, `unit` | Number and MW · kt/year · units/year. Never add up different units |
| `amount_usd_m` | Stated investment in US$ million (convert other currencies at the rate on the news date), or null |
| `finance_status` | Sought · Pledged · Approved (lender approval, grant award) · Disbursed · Closed (financial close, signed loans) · Not stated |
| `announced` | First date the project appeared in the news, YYYY-MM-DD |
| `planned_completion`, `latest_completion` | Years as numbers, or null |
| `developer`, `financier` | Names separated by `; `, or null. Use the names already in `actors.json` where they match |
| `constraint` | Grid, transport, finance, supply or permitting constraint in a few words, or null |
| `confidence` | High (official or company source, specific) · Medium (trade press, specific) · Low (vague or single unconfirmed report) |
| `source_type` | Official · Company · Financier · Trade press (the strongest source used) |
| `validation` | AI checked |

`country`, `admin1`, `delayed`, `last_evidence` and `source_url` are filled in by `build.py`.

**History** (`data/history.json`): `project_id`, `date` (YYYY-MM-DD, the news date), `stage` (the
stage this news shows), `evidence` (one or two sentences in your own words), `source` (publication
or organisation), `url`.

**Update** (`data/updates.json`): `update_id`, `date`, `headline` (your own words), `sector` (one
of the eight, or Mixed), `area` (a country, several countries, or "Africa (regional)"), `summary`
(one or two sentences in your own words), `source`, `url`.
