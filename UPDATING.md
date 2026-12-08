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
| `index.html`, `assets/` | No, unless asked | The page itself. If you change a file in `assets/`, change the `?v=` tag on its links in `index.html` too, so browsers load the new version |

## Steps

0. **Check for a one-off job.** If `RETROSPECTIVE.md` exists in the repository root, do that job
   as well, following its instructions, before or after the weekly window. Do the weekly
   window first if time is short.
1. **Find the window.** Read `data/meta.json`: `news_up_to` is the newest date already covered.
   Search news from that date up to today. Read the last entry in `logs/runs.md` to see what the
   previous run covered and what it flagged for follow-up.
2. **Search thoroughly.** Missing projects is the main failure to avoid. Work through all four
   sweeps below and keep a note of what you searched; it goes in the run log (step 7).
   - **Sector sweep.** For each of the eight sectors, at least three searches: the sector with
     "Africa" and the month, each main technology in it (solar, wind, geothermal, hydro, battery
     storage, green hydrogen/ammonia, lithium, copper, cobalt, nickel, manganese and graphite
     processing, fertiliser, agro-processing, EV and e-bus assembly, cement, cookstoves), and the
     key stage words (tender, financial close, groundbreaking, commissioning, PPA, MoU).
   - **Country sweep.** Search every African country, every week, in these eight groups:
     - North: Egypt, Libya, Tunisia, Algeria, Morocco, Western Sahara
     - East: Kenya, Ethiopia, Tanzania, Uganda, Rwanda, Burundi, South Sudan, Sudan, Somalia,
       Djibouti, Eritrea
     - Southern I: South Africa, Namibia, Botswana, Lesotho, Eswatini
     - Southern II: Zambia, Zimbabwe, Malawi, Mozambique, Angola
     - Central: DR Congo, Republic of the Congo, Gabon, Cameroon, Chad, Central African Republic,
       Equatorial Guinea, São Tomé and Príncipe
     - West I: Nigeria, Ghana, Côte d'Ivoire, Senegal, Togo, Benin
     - West II: Mali, Burkina Faso, Niger, Guinea, Sierra Leone, Liberia, Gambia, Guinea-Bissau,
       Cabo Verde, Mauritania
     - Indian Ocean: Madagascar, Mauritius, Seychelles, Comoros

     For each country run at least three searches across the sectors that apply (for example
     "<country> solar MW", "<country> renewable energy project", "<country> green hydrogen",
     "<country> mining processing plant", "<country> fertiliser plant"), in English and, for
     French-, Portuguese- or Arabic-speaking countries, also in that language (for example
     "<pays> centrale solaire", "<país> central solar"). Also check the national utility,
     energy ministry or regulator news for the larger markets.
   - **Organisation sweep.** Check the news pages or recent news of the main utilities and
     agencies (for example KenGen, Eskom, NEA Egypt, MASEN/ONEE, Sonelgaz, ZESCO, ZESA, Ethiopian
     Electric Power, TANESCO, GDC), the development lenders (AfDB, IFC, World Bank, EBRD, BII,
     AFD/Proparco, KfW, DFC, Afreximbank, OPEC Fund), and the developers that appear most often in
     `data/actors.json`. Utility and lender pages list projects that trade press never covers.
   - **Event sweep.** Search for energy and mining conferences, investment forums, budget
     speeches and company results in the window (for example "energy conference Africa
     <month>", "<country> energy summit", "<utility> annual results"). These articles often
     list several projects in one speech, as the Kenya conference article did.
3. **Read and extract.** Open each relevant article and read it to the end. Write down every
   project it names that has a capacity, a place or a developer, and every policy, target or
   tender it mentions. Then search each project by name to fill in site, developer, financier
   and earlier milestones from the original sources.
4. **Match before adding.** For each item, check whether the project is already in
   `data/projects.json` (same country, same site or name, same developer, similar capacity).
   **When you suspect a duplicate, err on the side of caution:** don't create a second record.
   Search the project by name to settle it. If you still can't tell, add the news as a history
   row on the existing record, and list the pair under "Possible duplicates to check" in the run
   log and the report so a LOCAN reviewer can decide. Never merge or delete existing records on
   suspicion alone.
   - Already there: add a `history.json` row, and update the project's `stage`, `finance_status`,
     `amount_usd_m`, `capacity`, `latest_completion`, `constraint` or `confidence` if the news
     changes them. Never move `planned_completion`: it is the first date reported. A later date
     goes in `latest_completion`, which marks the project as delayed.
   - New: add a project row with the next free `project_id` and at least one `history.json` row.
   - No single location (a national tender, a budget line, a new law, market statistics): add to
     `updates.json` with the next free `update_id`.
5. **Locate.** Put `lat`/`lon` at the plant site if the source gives it (`precision: "Site"`),
   otherwise at the named town (`"Locality"`), otherwise at the centre of the named region
   (`"Admin level 1"`). If only the country is known, use `"Admin level 0"` with `lat`/`lon` null.
   Do not invent a site. Leave `admin1` as it is: `build.py` fills it from the coordinates.
6. **Build and check.** Run `python3 scripts/build.py`. Fix every ERROR and run it again until it
   prints `OK`. Read each warning:
   - "new actor without a type": add the right `actor_type` to that name in `data/actors.json`,
     then run again.
   - "possible duplicate": merge the two only if the sources make clear they are the same
     project (keep the older `project_id`, move its history rows over, and delete the other). If
     they are clearly different (for example different sites), leave both. If you can't tell,
     leave both and list the pair under "Possible duplicates to check" in the run log.
   - "point is just off the coast": fine if the place really is on the coast.
   Before committing, check completeness: for every article you used, confirm each project and
   fact you listed in step 3 is now in the data.
7. **Log, commit and push.** Append an entry to `logs/runs.md`: date, window, number of
   searches, countries covered by the country sweep, organisations checked, what was added and
   changed, and anything to follow up next week. Commit to `main` with a message like
   `Weekly update to 2026-12-14: 6 new projects, 9 updates` and push. GitHub Pages republishes the
   site. On a long job, commit and push after each batch so work is not lost.
8. **Report** in a few lines: the window covered, the new projects (name, country, stage), the
   projects whose stage or finance changed, the new updates, which countries were swept, the
   possible duplicates to check, and anything you were unsure of.

## Progress file and continuation runs

A full week's sweep needs more searches than one run allows (each run gets 200 web searches,
shared by every agent it starts). So the work is tracked in `logs/progress.md`, and a run that
doesn't finish starts another run to continue.

- **Start of a weekly cycle.** If `logs/progress.md` has no open cycle, start one: write the
  cycle's window (from `news_up_to` in `data/meta.json` to today, fixed for the whole cycle even
  as later runs add news), a run counter, and an unticked box for each of: sector sweep, event
  sweep, organisation sweep, and each of the eight country groups. If an earlier cycle still has
  unticked boxes, finish those first with that cycle's window, then start the new cycle with its
  window starting where the earlier one ended.
- **During a run.** Keep count of searches. When starting research agents, give each one an
  explicit search cap and keep the total at or below 170, so about 30 remain for checking.
  Stop starting new research when the budget is nearly used. After each finished box: run
  `build.py`, tick the box, add to the run log, commit and push.
- **The fetch tool only opens links that have appeared in a search result.** To re-read a URL
  already in the data, first search for its headline or site so the link shows up.
- **End of a run.** Do the weekly boxes first, then `RETROSPECTIVE.md` parts if that file exists.
  If any box is still unticked in either file, and this run ticked at least one box, and it is
  still Friday in Nairobi (before midnight), start a continuation run (see the scheduled task's
  prompt). The weekly run starts on Friday at about 9 pm Nairobi time and keeps handing over to
  continuation runs until midnight, the work is done or the week's usage limit is reached, so
  Saturday starts with a fresh limit. Otherwise
  mark what's left in `logs/progress.md`; the next Friday run picks it up.
- **Leads from earlier runs.** `logs/leads/` holds research notes from runs that stopped before
  writing their findings into the data. Use them before searching again, verify each item, and
  delete a leads folder once all of its items are recorded or rejected.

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
