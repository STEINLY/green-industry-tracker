window.RN = {
  SECTORS: ['Renewable energy', 'Green fuels and hydrogen', 'Mineral processing', 'Agro-processing', 'Agri inputs and fertiliser', 'E-mobility', 'Low-carbon cement', 'Clean cooking manufacturing'],
  STAGES: ['Announced', 'Agreement signed', 'Feasibility or design', 'Financing approved', 'Final investment decision', 'Construction', 'Operating', 'Stalled or cancelled'],
  FIN: ['Sought', 'Pledged', 'Approved', 'Disbursed', 'Closed', 'Not stated'],
  LISTS: ['sector', 'resource', 'stage', 'finance', 'delivery', 'confidence', 'check'],
  color: (s) => { const i = Math.max(0, window.RN.SECTORS.indexOf(s)); const c = dash.colors; return c[i % c.length]; },
  fmt: (n) => (n === null || n === undefined || n === '') ? '' : d3.format(',')(Math.round(Number(n) * 10) / 10),
  date: (s) => { const d = s ? d3.utcParse('%Y-%m-%d')(s) : null; return d ? d3.utcFormat('%-d %b %Y')(d) : (s || ''); },
  safe: (u) => typeof u === 'string' && (u.startsWith('https://') || u.startsWith('http://')),
  arr: (v) => Array.isArray(v) ? v : (v ? [v] : []),
  el: (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = String(text); return e; },
  size: (r) => (r.capacity === null || r.capacity === undefined) ? 'Not stated' : window.RN.fmt(r.capacity) + ' ' + r.unit,
  place: (r) => r.precision === 'Admin level 0' ? r.country : [r.place, r.country].join(', '),
  bars: (el, rows, opts) => {
    const RN = window.RN;
    const max = d3.max(rows, (d) => Number(d.value) || 0) || 1;
    const kids = rows.map((d) => {
      const row = RN.el('div', 'rn-bar');
      const lab = RN.el('span', 'rn-bar-l', d.label);
      const track = RN.el('span', 'rn-bar-t');
      const fill = RN.el('span', 'rn-bar-f');
      fill.style.width = Math.max(d.value > 0 ? 2 : 0, 100 * (Number(d.value) || 0) / max) + '%';
      if (d.color) fill.style.background = d.color;
      track.append(fill);
      const val = RN.el('span', 'rn-bar-v', (d.value === null || d.value === undefined) ? '' : RN.fmt(d.value));
      row.append(lab, track, val);
      return row;
    });
    if (!kids.length) kids.push(RN.el('p', 'rn-empty', (opts && opts.empty) || 'Nothing in this selection.'));
    el.replaceChildren(...kids);
  },
  ok: (el, ids) => {
    const st = ids.map((id) => dash.data(id).status);
    if (st.every((s) => s === 'ok')) { el.classList.remove('dash-skeleton'); return true; }
    if (st.some((s) => s === 'error')) { el.classList.remove('dash-skeleton'); el.replaceChildren(window.RN.el('p', 'rn-err', 'This part could not load.')); }
    return false;
  },
};

dash.calc('sel', {
  inputs: ['projects'],
  title: 'Projects in the current selection',
  description: 'Projects after the sidebar filters and the chosen lens, each tagged with its cluster if it sits in a place with two or more projects and at least one past announcement.',
  fn: (projects) => {
    const p = dash.params();
    const arr = (v) => Array.isArray(v) ? v : (v ? [v] : []);
    const has = (list, v) => list.length === 0 || list.includes(v);
    const sector = arr(p.sector), resource = arr(p.resource), stage = arr(p.stage), finance = arr(p.finance), conf = arr(p.confidence), delivery = arr(p.delivery), check = arr(p.check);
    const since = p.since ? String(p.since) : '';
    const names = (s) => String(s || '').split('; ');
    const base = projects.filter((r) => (!p.country || r.iso3 === p.country) && (!p.region || (r.iso3 + '|' + r.admin1) === p.region)
      && has(sector, r.sector) && has(resource, r.resource) && has(stage, r.stage) && has(finance, r.finance_status) && has(conf, r.confidence) && has(check, r.validation)
      && (!since || String(r.announced || '').slice(0, 4) >= since)
      && (!p.actor || names(r.developer).includes(p.actor) || names(r.financier).includes(p.actor))
      && (delivery.length === 0 || (delivery.includes('Delayed') && r.delayed === true) || (delivery.includes('No news for 12 months') && String(r.last_evidence) < '2025-12-04')));
    const key = (r) => r.precision === 'Admin level 0' ? null : (r.admin1 ? r.iso3 + '|' + r.admin1 : r.iso3 + '|' + Math.round(r.lat) + ':' + Math.round(r.lon));
    const groups = {};
    base.forEach((r) => { const k = key(r); if (k) (groups[k] = groups[k] || []).push(r); });
    const clusterOf = {};
    Object.keys(groups).forEach((k) => {
      const rows = groups[k];
      const beyond = rows.filter((r) => r.stage !== 'Announced' && r.stage !== 'Stalled or cancelled').length;
      if (rows.length >= 2 && beyond >= 1) rows.forEach((r) => { clusterOf[r.project_id] = k; });
    });
    let out = base.map((r) => Object.assign({}, r, {cluster: clusterOf[r.project_id] || null}));
    if (p.lens === 'clusters') out = out.filter((r) => r.cluster);
    if (p.lens === 'bottlenecks') out = out.filter((r) => r.constraint || r.delayed === true || r.stage === 'Stalled or cancelled');
    return out;
  },
});

dash.calc('sel_ctx', {
  inputs: ['projects'],
  title: 'Projects around the selected place',
  description: 'When a country or region is selected: the projects outside it that match every other filter, drawn faintly on the map for context.',
  fn: (projects) => {
    const p = dash.params();
    if ((!p.country && !p.region) || p.lens === 'clusters') return [];
    const arr = (v) => Array.isArray(v) ? v : (v ? [v] : []);
    const has = (list, v) => list.length === 0 || list.includes(v);
    const sector = arr(p.sector), resource = arr(p.resource), stage = arr(p.stage), finance = arr(p.finance), conf = arr(p.confidence), delivery = arr(p.delivery), check = arr(p.check);
    const since = p.since ? String(p.since) : '';
    const names = (s) => String(s || '').split('; ');
    const inside = (r) => (!p.country || r.iso3 === p.country) && (!p.region || (r.iso3 + '|' + r.admin1) === p.region);
    let out = projects.filter((r) => !inside(r)
      && has(sector, r.sector) && has(resource, r.resource) && has(stage, r.stage) && has(finance, r.finance_status) && has(conf, r.confidence) && has(check, r.validation)
      && (!since || String(r.announced || '').slice(0, 4) >= since)
      && (!p.actor || names(r.developer).includes(p.actor) || names(r.financier).includes(p.actor))
      && (delivery.length === 0 || (delivery.includes('Delayed') && r.delayed === true)));
    if (p.lens === 'bottlenecks') out = out.filter((r) => r.constraint || r.delayed === true || r.stage === 'Stalled or cancelled');
    return out;
  },
});

dash.calc('kpi', {
  inputs: ['sel', 'plans', 'projects'],
  title: 'Headline counts',
  description: 'Counts for the current selection; plans are those matching the chosen country and sectors. New means first reported in the 30 days before the latest news item in the data.',
  fn: (sel, plans, projects) => {
    const p = dash.params();
    const sectors = Array.isArray(p.sector) ? p.sector : [];
    const n = sel.length;
    const asof = projects.reduce((a, r) => String(r.last_evidence || '') > a ? String(r.last_evidence) : a, '');
    const t = asof ? d3.utcParse('%Y-%m-%d')(asof) : null;
    const cut = t ? d3.utcFormat('%Y-%m-%d')(d3.utcDay.offset(t, -30)) : '';
    return [{
      asof: asof,
      new_30d: cut ? sel.filter((r) => String(r.announced || '') >= cut).length : 0,
      mw_total: sel.filter((r) => r.unit === 'MW' && r.capacity !== null && r.capacity !== undefined).reduce((s, r) => s + Number(r.capacity), 0),
      usd_total: sel.reduce((s, r) => s + (Number(r.amount_usd_m) || 0), 0),
      projects: n,
      countries: new Set(sel.map((r) => r.iso3)).size,
      past_announcement: sel.filter((r) => r.stage !== 'Announced').length,
      delayed: sel.filter((r) => r.delayed === true).length,
      human_verified_pct: n ? Math.round(100 * sel.filter((r) => r.validation === 'Human verified').length / n) : 0,
      plans: plans.filter((t) => (!p.country || t.iso3 === p.country) && (sectors.length === 0 || sectors.includes(t.sector))).length,
      capacity_missing: sel.filter((r) => r.capacity === null || r.capacity === undefined).length,
      region_unknown: sel.filter((r) => r.precision === 'Admin level 0').length,
    }];
  },
});

dash.calc('by_stage', {
  inputs: ['sel'],
  title: 'Pipeline by stage',
  description: 'Projects and stated power capacity (MW) at each stage; stages are not added together.',
  fn: (sel) => ['Announced', 'Agreement signed', 'Feasibility or design', 'Financing approved', 'Final investment decision', 'Construction', 'Operating', 'Stalled or cancelled'].map((stage) => {
    const rows = sel.filter((r) => r.stage === stage);
    return {stage: stage, projects: rows.length, mw: rows.filter((r) => r.unit === 'MW' && r.capacity !== null).reduce((a, r) => a + Number(r.capacity), 0)};
  }),
});

dash.calc('by_finance', {
  inputs: ['sel'],
  title: 'Stated amount by finance status',
  description: 'Sum of stated amounts in USD million by finance status; projects without an amount add nothing.',
  fn: (sel) => ['Sought', 'Pledged', 'Approved', 'Disbursed', 'Closed', 'Not stated'].map((f) => {
    const rows = sel.filter((r) => r.finance_status === f);
    return {finance_status: f, projects: rows.length, amount_usd_m: rows.reduce((a, r) => a + (Number(r.amount_usd_m) || 0), 0)};
  }),
});

dash.calc('by_sector', {
  inputs: ['sel'],
  title: 'Projects by sector',
  description: 'Number of projects in each sector for the current selection.',
  fn: (sel) => ['Renewable energy', 'Green fuels and hydrogen', 'Mineral processing', 'Agro-processing', 'Agri inputs and fertiliser', 'E-mobility', 'Low-carbon cement', 'Clean cooking manufacturing']
    .map((s) => ({sector: s, projects: sel.filter((r) => r.sector === s).length})).filter((d) => d.projects > 0),
});

dash.calc('top_dev', {
  inputs: ['sel'],
  title: 'Main developers',
  description: 'Developers named most often in the current selection (top 8).',
  fn: (sel) => {
    const c = {};
    sel.forEach((r) => String(r.developer || '').split('; ').filter(Boolean).forEach((n) => { c[n] = (c[n] || 0) + 1; }));
    return Object.keys(c).map((n) => ({developer: n, projects: c[n]})).sort((a, b) => b.projects - a.projects || a.developer.localeCompare(b.developer)).slice(0, 8);
  },
});

dash.calc('clusters', {
  inputs: ['sel'],
  title: 'Emerging clusters',
  description: 'Places with two or more projects and at least one past announcement.',
  fn: (sel) => {
    const g = {};
    sel.filter((r) => r.cluster).forEach((r) => { (g[r.cluster] = g[r.cluster] || []).push(r); });
    return Object.keys(g).map((k) => {
      const rows = g[k];
      const actors = new Set();
      rows.forEach((r) => String(r.developer || '').split('; ').concat(String(r.financier || '').split('; ')).filter(Boolean).forEach((a) => actors.add(a)));
      return {cluster: k, place: (rows[0].admin1 || rows[0].place) + ', ' + rows[0].country, projects: rows.length,
        beyond: rows.filter((r) => r.stage !== 'Announced' && r.stage !== 'Stalled or cancelled').length,
        actors: actors.size, sectors: Array.from(new Set(rows.map((r) => r.sector))).join('; ')};
    }).sort((a, b) => b.projects - a.projects || b.beyond - a.beyond);
  },
});

dash.calc('plan_gaps', {
  inputs: ['plans', 'sel'],
  title: 'Plans against tracked projects',
  description: 'For each national target, the capacity in this tracker in the same country, sector and unit: at construction or operating, and earlier in the pipeline. Only MW targets can be compared.',
  fn: (plans, sel) => {
    const p = dash.params();
    const sectors = Array.isArray(p.sector) ? p.sector : [];
    const early = ['Announced', 'Agreement signed', 'Feasibility or design', 'Financing approved', 'Final investment decision'];
    return plans.filter((t) => (!p.country || t.iso3 === p.country) && (sectors.length === 0 || sectors.includes(t.sector))).map((t) => {
      const rows = sel.filter((r) => r.iso3 === t.iso3 && r.sector === t.sector && r.unit === t.unit && r.capacity !== null);
      const comparable = t.unit === 'MW';
      return {plan_id: t.plan_id, country: t.country, sector: t.sector, target: t.target, unit: t.unit, target_year: t.target_year, status: t.status, note: t.note,
        building_or_operating: comparable ? rows.filter((r) => r.stage === 'Construction' || r.stage === 'Operating').reduce((a, r) => a + Number(r.capacity), 0) : null,
        earlier_pipeline: comparable ? rows.filter((r) => early.includes(r.stage)).reduce((a, r) => a + Number(r.capacity), 0) : null};
    });
  },
});

dash.calc('by_completion', {
  inputs: ['sel'],
  title: 'Planned completion by year',
  description: 'Projects by their latest stated completion year (or the first stated year if none was revised).',
  fn: (sel) => {
    const c = {};
    sel.forEach((r) => { const y = r.latest_completion || r.planned_completion; if (y) c[y] = (c[y] || 0) + 1; });
    return Object.keys(c).sort().map((y) => ({year: String(y), projects: c[y]}));
  },
});

dash.calc('by_month', {
  inputs: ['sel'],
  title: 'Latest evidence by month',
  description: 'Projects by the month of their most recent news item.',
  fn: (sel) => {
    const c = {};
    sel.forEach((r) => { const m = String(r.last_evidence || '').slice(0, 7); if (m) c[m] = (c[m] || 0) + 1; });
    return Object.keys(c).sort().map((m) => ({month: m, projects: c[m]}));
  },
});

dash.calc('actor_sel', {
  inputs: ['sel', 'actors'],
  title: 'Who does what, where',
  description: 'Actors named in the current selection, with how often each appears as developer or financier.',
  fn: (sel, actors) => {
    const type = {};
    actors.forEach((a) => { type[a.actor] = a.actor_type; });
    const m = {};
    const add = (n, role, country) => { const e = m[n] = m[n] || {actor: n, actor_type: type[n] || 'Other', as_developer: 0, as_financier: 0, c: new Set()}; e[role] += 1; e.c.add(country); };
    sel.forEach((r) => {
      String(r.developer || '').split('; ').filter(Boolean).forEach((n) => add(n, 'as_developer', r.country));
      String(r.financier || '').split('; ').filter(Boolean).forEach((n) => add(n, 'as_financier', r.country));
    });
    return Object.values(m).map((e) => ({actor: e.actor, actor_type: e.actor_type, as_developer: e.as_developer, as_financier: e.as_financier, countries: Array.from(e.c).sort().join('; ')}))
      .sort((a, b) => (b.as_developer + b.as_financier) - (a.as_developer + a.as_financier) || a.actor.localeCompare(b.actor));
  },
});

dash.calc('dq', {
  inputs: ['sel'],
  title: 'Data quality',
  description: 'Share of the selection missing key fields, and counts by location precision, source type and confidence.',
  fn: (sel) => {
    const n = sel.length || 1;
    const pct = (k) => Math.round(100 * sel.filter(k).length / n);
    const count = (field, labels) => labels.map((l) => ({label: l, value: sel.filter((r) => r[field] === l).length}));
    const rows = [];
    [['Capacity', (r) => r.capacity === null], ['Amount', (r) => r.amount_usd_m === null], ['Region (admin level 1)', (r) => !r.admin1], ['Planned completion', (r) => !r.planned_completion]]
      .forEach((d) => rows.push({group: 'missing', label: d[0], value: pct(d[1])}));
    count('precision', ['Site', 'Locality', 'Admin level 1', 'Admin level 0']).forEach((d) => rows.push(Object.assign({group: 'precision'}, d)));
    count('source_type', ['Official', 'Company', 'Financier', 'Trade press']).forEach((d) => rows.push(Object.assign({group: 'source'}, d)));
    count('confidence', ['High', 'Medium', 'Low']).forEach((d) => rows.push(Object.assign({group: 'confidence'}, d)));
    count('validation', ['AI checked', 'Human verified']).forEach((d) => rows.push(Object.assign({group: 'check'}, d)));
    return rows;
  },
});

document.querySelectorAll('[data-chip]').forEach((b) => {
  b.addEventListener('click', () => {
    const f = b.getAttribute('data-chip');
    const v = b.getAttribute('data-v');
    const cur = window.RN.arr(dash.params()[f]);
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : cur.concat([v]);
    dash.setParams({[f]: next, pick: ''});
  });
});
document.querySelectorAll('[data-arrselect]').forEach((s) => {
  s.addEventListener('change', () => { const f = s.getAttribute('data-arrselect'); dash.setParams({[f]: s.value ? [s.value] : [], pick: ''}); });
});
document.querySelectorAll('[data-lensselect]').forEach((s) => {
  s.addEventListener('change', () => dash.setParams({lens: s.value, pick: ''}));
});
document.querySelectorAll('[data-lens]').forEach((b) => {
  b.addEventListener('click', () => dash.setParams({lens: b.getAttribute('data-lens'), pick: ''}));
});
document.querySelectorAll('[data-tab]').forEach((b) => {
  b.addEventListener('click', () => {
    const t = b.getAttribute('data-tab');
    document.querySelectorAll('[data-tab]').forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('[data-panel]').forEach((s) => { s.hidden = s.getAttribute('data-panel') !== t; });
    dash.setLink(t);
  });
});
document.querySelectorAll('[data-mapopt]').forEach((b) => {
  b.addEventListener('click', () => {
    const k = b.getAttribute('data-mapopt');
    window.RN[k] = b.getAttribute('data-v');
    document.querySelectorAll('[data-mapopt=' + k + ']').forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    dash.draw('map');
  });
});
document.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => dash.resetParams()));
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dash.setParams({pick: ''})));
document.querySelectorAll('[data-download-geo]').forEach((b) => {
  b.addEventListener('click', async () => {
    const s = dash.data('sel');
    if (s.status !== 'ok') return;
    const keep = ['project_id', 'name', 'sector', 'technology', 'country', 'admin1', 'place', 'precision', 'stage', 'capacity', 'unit', 'amount_usd_m', 'finance_status', 'announced', 'latest_completion', 'developer', 'financier', 'constraint', 'confidence', 'validation', 'last_evidence', 'source_url'];
    const feats = s.data.filter((r) => r.precision !== 'Admin level 0' && r.lat !== null && r.lon !== null).map((r) => {
      const props = {};
      keep.forEach((k) => { props[k] = r[k] === undefined ? null : r[k]; });
      return {type: 'Feature', geometry: {type: 'Point', coordinates: [Number(r.lon), Number(r.lat)]}, properties: props};
    });
    const data = JSON.stringify({type: 'FeatureCollection', features: feats});
    try {
      const dl = await claude.use('downloads');
      if (dl) await dl.save({filename: 'africa-green-industry-points.geojson', data: data});
    } catch (e) { /* the viewer declined or downloads are unavailable */ }
  });
});
document.querySelectorAll('[data-download]').forEach((b) => {
  b.addEventListener('click', async () => {
    const s = dash.data('sel');
    if (s.status !== 'ok') return;
    const cols = ['project_id', 'name', 'sector', 'technology', 'country', 'admin1', 'place', 'lat', 'lon', 'precision', 'stage', 'capacity', 'unit', 'amount_usd_m', 'finance_status', 'announced', 'planned_completion', 'latest_completion', 'developer', 'financier', 'constraint', 'confidence', 'validation', 'last_evidence', 'source_url'];
    const DQ = String.fromCharCode(34), NL = String.fromCharCode(10);
    const q = (v) => { const t = (v === null || v === undefined) ? '' : String(v); return (t.includes(',') || t.includes(';') || t.includes(NL) || t.includes(DQ)) ? DQ + t.split(DQ).join(DQ + DQ) + DQ : t; };
    const csv = [cols.join(',')].concat(s.data.map((r) => cols.map((c) => q(r[c])).join(','))).join(NL);
    try {
      const dl = await claude.use('downloads');
      if (dl) await dl.save({filename: 'africa-green-industry-selection.csv', data: csv});
    } catch (e) { /* the viewer declined or downloads are unavailable */ }
  });
});

dash.onData(() => {
  const p = dash.params();
  const lens = p.lens || 'all';
  document.querySelectorAll('[data-lens]').forEach((b) => { const on = b.getAttribute('data-lens') === lens; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  document.querySelectorAll('[data-lensselect]').forEach((s) => { if (s.value !== lens) s.value = lens; });
  document.querySelectorAll('[data-arrselect]').forEach((s) => { const v = window.RN.arr(p[s.getAttribute('data-arrselect')]); const want = v.length === 1 ? v[0] : ''; if (s.value !== want) s.value = want; });
  document.querySelectorAll('[data-lenspanel]').forEach((s) => { s.hidden = !s.getAttribute('data-lenspanel').split(' ').includes(lens); });
  document.querySelectorAll('[data-chip]').forEach((b) => {
    const on = window.RN.arr(p[b.getAttribute('data-chip')]).includes(b.getAttribute('data-v'));
    b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  document.querySelectorAll('#rn-detail').forEach((s) => { s.hidden = !p.pick; });
});
