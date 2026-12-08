# One-off job: retrospective sweep, 4 September – 7 December 2026

The first three-month backfill missed projects that articles named in passing. For example, one
Kenya conference article named seven projects and only one was recorded. This job re-checks that
whole period for every country, using the search and extraction rules in `UPDATING.md`
(steps 2–6).

**How to work through it.** Do the parts in order and tick each box (`[x]`) when it is done. After
each part, run `python3 scripts/build.py`, append a short entry to `logs/runs.md`, commit and push,
so the work is saved even if the run stops. If time runs out, stop after a committed part; the
next run continues from the first unticked box. When every box is ticked, delete this file in the
final commit and say so in the report.

Use the window 4 September – 7 December 2026 for all the searches below. Record new projects with
their real news dates. For projects announced before September that had news in the window, also
add their older milestones.

## Part A · Re-read the sources already used

Open every distinct URL in `data/history.json`, `data/updates.json` and `data/plans.json`, and
read each article to the end. For each one, list every project it names with a capacity, place or
developer, and every policy, target or tender. Add anything missing, following `UPDATING.md`.

- [ ] A1 · URLs for projects P001–P030 (partly done 2026-12-08: 14 of 24 re-read; still to open:
  solarquarter P016 and P024, africa-energy-portal node/6745 P017, allafrica 202611040673 P018,
  smartnewsliberia P020/P021, beninwebtv P022/P023, energy-news-network P025 and P027, ENR P004;
  find the original Renewables Now stories behind P013 and P039)
- [x] A2 · URLs for projects P031–P060 (2026-12-08; name searches still owed for Gerus, Sidi Bouzid,
  Zimplats, Notsi and High Grand Falls)
- [ ] A3 · URLs for projects P061 onwards, plus `updates.json` and `plans.json` (partly done
  2026-12-08: Kenya Citizen Digital, ACWA/ACURE, Sahamco, TMIC, AFSIA, Green Economy Summit, DRC IAE,
  Ghana budget and Zimbabwe lithium sources re-read; still to open: the P063–P080 source URLs, U01
  full text, U03, U21, U23–U26 and the plans.json URLs)

## Part B · Country sweeps

For each country: run the country searches from `UPDATING.md` step 2 for every sector that applies,
check the main utility, energy ministry or regulator and investment agency news, and search for
energy and mining conferences or budget speeches held there in the window. Search each project
you find by name, and match it against existing records before adding.

- [ ] B1 · North Africa: Egypt, Morocco, Algeria, Tunisia, Libya, Western Sahara
- [ ] B2 · East Africa: Kenya, Ethiopia, Tanzania, Uganda, Rwanda, Burundi, South Sudan, Sudan,
  Somalia, Djibouti, Eritrea
- [ ] B3 · Southern Africa I: South Africa, Namibia, Botswana, Lesotho, Eswatini
- [ ] B4 · Southern Africa II: Zambia, Zimbabwe, Malawi, Mozambique, Angola
- [ ] B5 · Central Africa: DR Congo, Republic of the Congo, Gabon, Cameroon, Chad, Central African
  Republic, Equatorial Guinea, São Tomé and Príncipe
- [ ] B6 · West Africa I: Nigeria, Ghana, Côte d'Ivoire, Senegal, Togo, Benin
- [ ] B7 · West Africa II: Mali, Burkina Faso, Niger, Guinea, Sierra Leone, Liberia, Gambia,
  Guinea-Bissau, Cabo Verde, Mauritania
- [ ] B8 · Indian Ocean: Madagascar, Mauritius, Seychelles, Comoros

## Part C · Cross-checks

- [ ] C1 · Organisation sweep for the window: AfDB, IFC, World Bank, EBRD, BII, AFD/Proparco,
  KfW, DFC, Afreximbank and OPEC Fund project approvals in Africa, and the ten developers that
  appear most often in `data/actors.json`.
- [ ] C2 · Sector gaps: for each sector with fewer than ten projects (check `data/projects.json`),
  run five more searches across the continent.
- [ ] C3 · Final check: run `python3 scripts/build.py`; resolve every "possible duplicate"
  warning; spot-check ten random new records against their sources. Then delete this file.
