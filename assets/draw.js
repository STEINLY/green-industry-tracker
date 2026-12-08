window.RN.adm = window.RN.adm || '0';
window.RN.shade = window.RN.shade || 'projects';

dash.draw('kpi', (el) => {
  const RN = window.RN;
  const k = dash.data('kpi');
  if (k.status === 'loading') return;
  el.classList.remove('dash-skeleton');
  const f = el.getAttribute('data-field');
  const v = (k.status === 'ok' && k.data && k.data[0]) ? k.data[0][f] : null;
  el.textContent = (v === null || v === undefined) ? '—' : (f === 'human_verified_pct' ? v + '%' : RN.fmt(v));
});

dash.draw('f-country', (sel) => {
  const d = dash.data('projects');
  const m = new Map();
  (d.status === 'ok' ? d.data : []).forEach((r) => m.set(r.iso3, r.country));
  const opts = [new Option('All of Africa', '')].concat(Array.from(m).sort((a, b) => a[1].localeCompare(b[1])).map((e) => new Option(e[1], e[0])));
  sel.replaceChildren(...opts);
  sel.value = dash.params().country || '';
  sel.onchange = () => dash.setParams({country: sel.value, region: '', pick: ''});
});

dash.draw('f-actor', (sel) => {
  const d = dash.data('actors');
  const names = (d.status === 'ok' ? d.data : []).map((a) => a.actor).sort((a, b) => a.localeCompare(b));
  sel.replaceChildren(...[new Option('All actors', '')].concat(names.map((n) => new Option(n, n))));
  sel.value = dash.params().actor || '';
  sel.onchange = () => dash.setParams({actor: sel.value, pick: ''});
});

window.RN.FILTERS = {sector: 'Sector', resource: 'Resource', stage: 'Stage', finance: 'Finance', delivery: 'Delivery', confidence: 'Confidence', check: 'Check'};
window.RN.LENSES = {clusters: 'Emerging clusters', untapped: 'Untapped places', bottlenecks: 'Bottlenecks', gaps: 'Plan gaps'};
window.RN.nActive = (p) => {
  let n = ['country', 'region', 'actor', 'since'].filter((k) => p[k]).length;
  Object.keys(window.RN.FILTERS).forEach((f) => { n += window.RN.arr(p[f]).length; });
  return n + (p.lens && p.lens !== 'all' ? 1 : 0);
};

dash.draw('active', (el) => {
  const RN = window.RN;
  const p = dash.params();
  const Pj = dash.data('projects');
  const chips = [];
  const add = (label, patch) => {
    const b = RN.el('button', 'rn-achip', label);
    b.type = 'button';
    b.append(RN.el('span', 'rn-achip-x', '×'));
    b.setAttribute('aria-label', 'Remove filter: ' + label);
    b.onclick = () => dash.setParams(Object.assign({pick: ''}, patch));
    chips.push(b);
  };
  if (p.country) {
    const hit = Pj.status === 'ok' ? Pj.data.find((r) => r.iso3 === p.country) : null;
    add('Country: ' + (hit ? hit.country : p.country), {country: '', region: ''});
  }
  if (p.region) add('Region: ' + String(p.region).split('|')[1], {region: ''});
  if (p.lens && p.lens !== 'all') add('View: ' + (RN.LENSES[p.lens] || p.lens), {lens: 'all'});
  if (p.actor) add('Actor: ' + p.actor, {actor: ''});
  if (p.since) add('Announced from ' + p.since, {since: ''});
  Object.keys(RN.FILTERS).forEach((f) => RN.arr(p[f]).forEach((v) => add(RN.FILTERS[f] + ': ' + v, {[f]: RN.arr(p[f]).filter((x) => x !== v)})));
  if (!chips.length) { el.replaceChildren(RN.el('span', 'rn-anone', 'Showing all projects. Use the filters, or click a country or region on the map, to narrow down.')); return; }
  const clr = RN.el('button', 'rn-link', 'Clear all');
  clr.type = 'button';
  clr.onclick = () => dash.resetParams();
  el.replaceChildren(RN.el('span', 'rn-alab', 'Showing:'), ...chips, clr);
});

dash.draw('ftoggle', (b) => {
  const n = window.RN.nActive(dash.params());
  b.textContent = n ? 'Filters (' + n + ')' : 'Filters';
  b.onclick = () => {
    const a = document.getElementById('filters');
    if (!a) return;
    const open = !a.classList.contains('is-open');
    a.classList.toggle('is-open', open);
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
});

dash.draw('asof', (el) => {
  const k = dash.data('kpi');
  if (k.status !== 'ok' || !k.data || !k.data[0]) return;
  const a = k.data[0].asof;
  el.textContent = a ? 'News from 4 Sep' + (String(a).slice(0, 4) === '2026' ? '' : ' 2026') + ' to ' + window.RN.date(a) + '.' : '';
});

dash.draw('kpi-new', (el) => {
  const k = dash.data('kpi');
  if (k.status !== 'ok' || !k.data || !k.data[0]) { el.textContent = ''; return; }
  const n = k.data[0].new_30d;
  el.textContent = n ? '+' + n + ' first reported in the last 30 days' : 'None new in the last 30 days';
});

dash.draw('sel-desc', (el) => {
  const RN = window.RN;
  const p = dash.params();
  const parts = [];
  if (p.lens && p.lens !== 'all') parts.push(RN.LENSES[p.lens] || p.lens);
  ['sector', 'resource', 'stage', 'finance'].forEach((f) => { const v = RN.arr(p[f]); if (v.length) parts.push(v.join(' or ')); });
  if (p.actor) parts.push('with ' + p.actor);
  el.textContent = parts.length ? parts.join(' · ') : 'All sectors, resources, stages and finance statuses';
});

dash.draw('sel-latest', (ol) => {
  const RN = window.RN;
  const S = dash.data('sel');
  if (S.status !== 'ok' || !S.data) { ol.replaceChildren(); return; }
  const rows = S.data.slice().sort((x, y) => String(y.last_evidence).localeCompare(String(x.last_evidence)) || x.name.localeCompare(y.name)).slice(0, 5);
  if (!rows.length) { ol.replaceChildren(RN.el('li', 'rn-empty', 'No projects in this selection.')); return; }
  ol.replaceChildren(...rows.map((r) => {
    const li = RN.el('li');
    const b = RN.el('button', 'rn-link', r.name);
    b.type = 'button';
    b.onclick = () => dash.setParams({pick: r.project_id});
    li.append(b, RN.el('span', 'rn-latest-m', RN.date(r.last_evidence) + ' · ' + r.stage + ' · ' + RN.place(r)));
    return li;
  }));
});

dash.draw('legend', (el) => {
  const RN = window.RN;
  el.replaceChildren(...RN.SECTORS.map((s) => {
    const k = RN.el('span', 'rn-key');
    const sw = RN.el('i', 'rn-sw');
    sw.style.borderColor = RN.color(s);
    sw.style.background = RN.color(s);
    k.append(sw, document.createTextNode(s));
    return k;
  }));
});

const RN_BARS = {
  'b-stage': ['by_stage', (d) => d.map((r) => ({label: r.stage, value: r.projects}))],
  'b-mw': ['by_stage', (d) => d.filter((r) => r.stage !== 'Stalled or cancelled').map((r) => ({label: r.stage, value: r.mw}))],
  'b-fin': ['by_finance', (d) => d.map((r) => ({label: r.finance_status, value: r.amount_usd_m}))],
  'b-sector': ['by_sector', (d) => d.map((r) => ({label: r.sector, value: r.projects, color: window.RN.color(r.sector)}))],
  'b-dev': ['top_dev', (d) => d.map((r) => ({label: r.developer, value: r.projects}))],
  'b-completion': ['by_completion', (d) => d.map((r) => ({label: r.year, value: r.projects}))],
  'b-month': ['by_month', (d) => d.map((r) => { const t = d3.utcParse('%Y-%m')(r.month); return {label: t ? d3.utcFormat('%b %Y')(t) : r.month, value: r.projects}; })],
  'dq-missing': ['dq', (d) => d.filter((r) => r.group === 'missing').map((r) => ({label: r.label + ' (%)', value: r.value}))],
  'dq-precision': ['dq', (d) => d.filter((r) => r.group === 'precision').map((r) => ({label: r.label, value: r.value}))],
  'dq-source': ['dq', (d) => d.filter((r) => r.group === 'source').map((r) => ({label: r.label, value: r.value}))],
  'dq-confidence': ['dq', (d) => d.filter((r) => r.group === 'confidence').map((r) => ({label: r.label, value: r.value}))],
  'dq-check': ['dq', (d) => d.filter((r) => r.group === 'check').map((r) => ({label: r.label, value: r.value}))],
};
Object.keys(RN_BARS).forEach((name) => {
  dash.draw(name, (el) => {
    const id = RN_BARS[name][0];
    if (!window.RN.ok(el, [id])) return;
    window.RN.bars(el, RN_BARS[name][1](dash.data(id).data || []));
  });
});

dash.draw('map', {
  mount(el) {
    const RN = window.RN;
    const svg = d3.select(el).append('svg').attr('role', 'img').attr('class', 'rn-svg');
    const g = svg.append('g');
    const gBase = g.append('g'), gAdm = g.append('g'), gFocus = g.append('g'), gPts = g.append('g'), gAgg = g.append('g');
    const tip = RN.el('div', 'rn-tip');
    tip.hidden = true;
    const pop = RN.el('div', 'rn-pop');
    pop.hidden = true;
    pop.setAttribute('role', 'status');
    const zb = RN.el('div', 'rn-zoom');
    const zin = RN.el('button', 'rn-zbtn', '+');
    const zout = RN.el('button', 'rn-zbtn', '−');
    zin.type = 'button'; zout.type = 'button';
    zin.setAttribute('aria-label', 'Zoom in'); zout.setAttribute('aria-label', 'Zoom out');
    zb.append(zin, zout);
    const leg = RN.el('div', 'rn-mleg');
    el.append(tip, pop, zb, leg);
    const M = {el: el, svg: svg, g: g, gBase: gBase, gAdm: gAdm, gPts: gPts, gAgg: gAgg, tip: tip, pop: pop,
      state: {k: 1, t: d3.zoomIdentity, agg: null}, W: 600, H: 552, render: null, popInfo: null, popAt: null, selKey: null, leg: leg, legFill: null,
      gFocus: gFocus, filterIso: '', viewFocus: null, path: null, featOf: null};
    M.focus = () => M.filterIso || M.viewFocus;
    M.scaleDen = () => {
      if (!M.proj) return Infinity;
      const ll = M.proj.invert(M.state.t.invert([M.W / 2, M.H / 2]));
      const lat = ll && isFinite(ll[1]) ? Math.max(-85, Math.min(85, ll[1])) : 0;
      const css = (svg.node().clientWidth || M.W) / M.W;
      const pxPerRad = M.proj.scale() * M.state.k * css;
      return 6378137 * Math.cos(lat * Math.PI / 180) / pxPerRad / 0.0002645833;
    };
    M.viewCountry = () => {
      if (!document.elementsFromPoint) return null;
      const b = svg.node().getBoundingClientRect();
      const hit = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2).find((e) => e.parentNode === gBase.node());
      return hit ? d3.select(hit).datum().properties.iso3 : null;
    };
    M.restyle = () => {
      const k = M.state.k;
      const zf = M.zf();
      gPts.selectAll('circle').attr('r', (d) => d._r * zf / k).style('stroke-width', (d) => (d._w / k) + 'px')
        .style('stroke-dasharray', (d) => d.precision === 'Site' ? null : (2.5 / k) + ' ' + (1.5 / k));
      gAgg.selectAll('g.rn-grp').attr('transform', (d) => 'translate(' + d._xy[0] + ',' + d._xy[1] + ') scale(' + (1 / k) + ')');
      const zin = k >= 2.5;
      gBase.selectAll('path').style('stroke-width', (f) => ((M.selKey === f.properties.iso3 ? 2 : (zin ? 1.1 : 0.6)) / k) + 'px')
        .style('stroke', (f) => M.selKey === f.properties.iso3 ? 'var(--color-fg)' : (zin ? 'var(--color-fg-muted)' : 'var(--cds-chart-axis)'));
      // the bold outline follows the most specific selection: a clicked unit, then the region filter, then the country
      let ff = null;
      const regKey = (M.selKey && M.selKey.indexOf('|') > 0) ? M.selKey : (M.filterRegion || '');
      if (regKey && M.regionOf) ff = M.regionOf(regKey);
      else if (M.selKey && M.featOf) ff = M.featOf(M.selKey);
      if (!ff) { const foc = M.focus(); ff = foc && M.featOf ? M.featOf(foc) : null; }
      gFocus.selectAll('path').data(ff ? [ff] : [], (f) => f.properties.key || f.properties.iso3).join((en) => en.append('path').attr('d', M.path))
        .style('fill', 'none').style('stroke', 'var(--color-fg)').style('stroke-width', (2.6 / k) + 'px')
        .style('stroke-linejoin', 'round').style('pointer-events', 'none');
      const lines = Boolean(M.state.lvl1);
      gAdm.selectAll('path').style('stroke-width', (f) => ((M.selKey === f.properties.key ? 2 : 0.4) / k) + 'px')
        .style('stroke', (f) => M.selKey === f.properties.key ? 'var(--color-fg)' : 'var(--color-fg-muted)')
        .style('stroke-dasharray', null)
        .style('stroke-opacity', (f) => M.selKey === f.properties.key ? 1 : (lines ? 0.5 : 0));
      gAdm.selectAll('path').filter((f) => M.selKey === f.properties.key).raise();
      gBase.selectAll('path').filter((f) => M.selKey === f.properties.iso3).raise();
    };
    M.placePop = () => {
      if (pop.hidden || !M.popAt) return;
      const s = (svg.node().clientWidth || M.W) / M.W;
      const q = M.state.t.apply(M.popAt);
      const x = q[0] * s, y = q[1] * s;
      const cw = el.clientWidth, ch = el.clientHeight;
      if (x < 0 || y < 0 || x > cw || y > ch) { pop.style.visibility = 'hidden'; return; }
      pop.style.visibility = 'visible';
      const pw = pop.offsetWidth, ph = pop.offsetHeight;
      let left = x + 10, top = y - ph - 10;
      if (left + pw > cw - 4) left = Math.max(4, x - pw - 10);
      if (top < 4) top = Math.min(ch - ph - 4, y + 10);
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    };
    M.hidePop = () => { pop.hidden = true; M.popInfo = null; M.popAt = null; M.selKey = null; M.restyle(); };
    const zoom = d3.zoom().scaleExtent([1, 40]).on('zoom', (ev) => {
      M.state.k = ev.transform.k;
      M.state.t = ev.transform;
      g.attr('transform', ev.transform);
      tip.hidden = true;
      if (M.render && M.wantAgg() !== M.state.agg) { M.render(); if (M.legFill) M.legFill(); }
      M.restyle();
      M.placePop();
    });
    M.zoom = zoom;
    M.zf = () => Math.min(2, Math.max(1, Math.sqrt(M.state.k / 2.5)));
    zoom.on('end', () => {
      const v = M.state.k >= 2.5 ? M.viewCountry() : null;
      if (v !== M.viewFocus) { M.viewFocus = v; M.restyle(); }
      if (M.legFill) M.legFill();
    });
    svg.call(zoom).on('dblclick.zoom', null);
    svg.on('click', () => { if (!pop.hidden) M.hidePop(); });
    zin.onclick = () => svg.transition().duration(250).call(zoom.scaleBy, 1.8);
    zout.onclick = () => svg.transition().duration(250).call(zoom.scaleBy, 1 / 1.8);
    return M;
  },
  update(el, m) {
    const RN = window.RN;
    const A = dash.data('africa_geo'), B = dash.data('admin1_geo'), S = dash.data('sel');
    if (A.status === 'error' || S.status === 'error') {
      el.classList.remove('dash-skeleton');
      if (!el.querySelector('.rn-err')) el.append(RN.el('p', 'rn-err', 'The map could not load.'));
      return;
    }
    if (A.status !== 'ok' || S.status !== 'ok' || !S.data) return;
    el.classList.remove('dash-skeleton');
    const AGG_K = 2.5;
    const W = Math.max(280, el.clientWidth || 600);
    const H = Math.round(Math.min(W * 0.92, 640));
    m.W = W; m.H = H;
    m.svg.attr('viewBox', '0 0 ' + W + ' ' + H);
    const geom = (r) => typeof r.geometry === 'string' ? JSON.parse(r.geometry) : r.geometry;
    const af = A.data.map((r) => ({type: 'Feature', properties: {iso3: r.iso3, name: r.name}, geometry: geom(r)}));
    const cname = {};
    af.forEach((f) => { cname[f.properties.iso3] = f.properties.name; });
    const proj = d3.geoMercator().fitExtent([[8, 8], [W - 8, H - 8]], {type: 'FeatureCollection', features: af});
    m.proj = proj;
    const path = d3.geoPath(proj);
    m.path = path;
    m.gFocus.selectAll('path').remove();
    const sel = S.data;
    const val = (r) => RN.shade === 'amount' ? (Number(r.amount_usd_m) || 0) : 1;
    const by0 = {}, by1 = {}, n0 = {}, n1 = {}, u0 = {}, u1 = {};
    sel.forEach((r) => {
      const amt = Number(r.amount_usd_m) || 0;
      by0[r.iso3] = (by0[r.iso3] || 0) + val(r);
      n0[r.iso3] = (n0[r.iso3] || 0) + 1;
      u0[r.iso3] = (u0[r.iso3] || 0) + amt;
      if (r.admin1) {
        const k = r.iso3 + '|' + r.admin1;
        by1[k] = (by1[k] || 0) + val(r);
        n1[k] = (n1[k] || 0) + 1;
        u1[k] = (u1[k] || 0) + amt;
      }
    });
    const adm = RN.adm === '1' && B.status === 'ok';
    const max0 = d3.max(Object.values(by0)) || 1, max1 = d3.max(Object.values(by1)) || 1;
    const op = (v, mx) => v ? 0.1 + 0.45 * Math.sqrt(v / mx) : 0;
    const line = (t) => RN.el('span', null, t);
    const place = (box, ev) => {
      const pt = d3.pointer(ev, el);
      const tw = box.offsetWidth, th = box.offsetHeight;
      let x = pt[0] + 14, y = pt[1] + 14;
      if (x + tw > el.clientWidth - 4) x = Math.max(4, pt[0] - tw - 14);
      if (y + th > el.clientHeight - 4) y = Math.max(4, pt[1] - th - 14);
      box.style.left = x + 'px';
      box.style.top = y + 'px';
    };
    const fmtAmt = (v) => 'US$' + d3.format(',.4~r')(v) + 'm stated';
    const pp = dash.params();
    m.filterIso = pp.country || '';
    m.filterRegion = pp.region || '';
    m.popFill = () => {
      const i = m.popInfo;
      if (!i) return;
      if (i.kind === 'list') {
        const x = RN.el('button', 'rn-pop-x', '×');
        x.type = 'button';
        x.setAttribute('aria-label', 'Close');
        x.onclick = (ev) => { ev.stopPropagation(); m.hidePop(); };
        const items = i.rows.map((r) => {
          const b = RN.el('button', 'rn-pop-item');
          b.type = 'button';
          const sw = RN.el('i', 'rn-sw');
          sw.style.borderColor = RN.color(r.sector);
          b.append(sw, document.createTextNode(r.name));
          b.onclick = (ev) => { ev.stopPropagation(); m.hidePop(); m.fromMap = true; dash.setParams({pick: r.project_id}); };
          return b;
        });
        m.pop.replaceChildren(x, RN.el('b', null, i.rows.length + ' projects here'), ...items);
        return;
      }
      const n = i.kind === 'region' ? (n1[i.key] || 0) : (n0[i.key] || 0);
      const amt = i.kind === 'region' ? (u1[i.key] || 0) : (u0[i.key] || 0);
      const x = RN.el('button', 'rn-pop-x', '×');
      x.type = 'button';
      x.setAttribute('aria-label', 'Close');
      x.onclick = (ev) => { ev.stopPropagation(); m.hidePop(); };
      const kids = [x, RN.el('b', null, i.name)];
      if (i.kind === 'region') kids.push(line(cname[i.iso3] || i.iso3));
      else if (i.iso3.charAt(0) === 'x') kids.push(line('Disputed area'));
      if (n > 0) kids.push(line(n === 1 ? '1 project' : n + ' projects'));
      if (amt > 0) kids.push(line(fmtAmt(amt)));
      if (i.iso3.charAt(0) !== 'x') {
        const on = i.kind === 'region' ? pp.region === i.key : (pp.country === i.iso3 && !pp.region);
        const b = RN.el('button', 'rn-pop-btn', on ? 'Show all of Africa' : (i.kind === 'region' ? 'Show only this region' : 'Show only this country'));
        b.type = 'button';
        b.onclick = (ev) => {
          ev.stopPropagation();
          m.hidePop();
          dash.setParams(on ? {country: '', region: '', pick: ''} : {country: i.iso3, region: i.kind === 'region' ? i.key : '', pick: ''});
        };
        kids.push(b);
      }
      m.pop.replaceChildren(...kids);
    };
    const openPop = (ev, info) => {
      ev.stopPropagation();
      m.popInfo = info;
      m.popAt = d3.pointer(ev, m.g.node());
      m.selKey = info.key;
      m.tip.hidden = true;
      m.popFill();
      m.pop.hidden = false;
      m.placePop();
      m.restyle();
    };
    m.gBase.selectAll('path').data(af, (f) => f.properties.iso3).join('path').attr('d', path)
      .style('fill', 'var(--color-fg)').style('cursor', 'pointer').style('pointer-events', 'all')
      .on('click', (ev, f) => openPop(ev, {kind: 'country', key: f.properties.iso3, iso3: f.properties.iso3, name: f.properties.name}));
    const a1 = B.status === 'ok' ? B.data.map((r) => ({type: 'Feature', properties: {key: r.iso3 + '|' + r.name, iso3: r.iso3, name: r.name}, geometry: geom(r)})) : [];
    const a1m = {};
    a1.forEach((f) => { a1m[f.properties.key] = f; });
    m.regionOf = (k) => a1m[k] || null;
    m.gAdm.selectAll('path').data(a1, (f) => f.properties.key).join('path').attr('d', path)
      .style('fill', 'var(--color-fg)').style('cursor', 'pointer')
      .on('click', (ev, f) => openPop(ev, {kind: 'region', key: f.properties.key, iso3: f.properties.iso3, name: f.properties.name}));
    m.shade = () => {
      const lvl1 = (adm || !m.state.agg) && a1.length > 0;
      m.state.lvl1 = lvl1;
      m.gBase.selectAll('path').style('fill-opacity', (f) => lvl1 ? 0 : (op(by0[f.properties.iso3], max0) || 0.03));
      m.gAdm.selectAll('path').style('fill-opacity', (f) => lvl1 ? op(by1[f.properties.key], max1) : 0)
        .style('pointer-events', lvl1 ? 'all' : 'none');
      if (m.popInfo && m.popInfo.kind === 'region' && !lvl1) m.hidePop();
    };
    if (m.popInfo && m.popInfo.kind === 'list') m.hidePop();
    if (m.popInfo) m.popFill();
    const pts = sel.filter((r) => r.precision !== 'Admin level 0' && r.lat !== null && r.lon !== null);
    const mw = pts.filter((r) => r.unit === 'MW' && r.capacity !== null).map((r) => Number(r.capacity));
    const rs = d3.scaleSqrt().domain([0, d3.max(mw) || 100]).range([3, Math.min(11, Math.max(8, W / 80))]).clamp(true);
    const pick = dash.params().pick;
    const P = pts.map((r) => Object.assign({}, r, {
      _r: (r.unit === 'MW' && r.capacity !== null) ? rs(Number(r.capacity)) : 4,
      _w: r.project_id === pick ? 2.5 : (r.precision === 'Site' ? 0.8 : 1.2),
      _xy: proj([Number(r.lon), Number(r.lat)]),
    })).sort((a, b) => b._r - a._r);
    // around a selected country or region, other projects matching the filters are drawn faintly for context
    const CX = dash.data('sel_ctx');
    const PC = (CX.status === 'ok' && CX.data ? CX.data : []).filter((r) => r.precision !== 'Admin level 0' && r.lat !== null && r.lon !== null)
      .map((r) => Object.assign({}, r, {_ctx: true, _r: (r.unit === 'MW' && r.capacity !== null) ? rs(Number(r.capacity)) : 4, _w: 0.8, _xy: proj([Number(r.lon), Number(r.lat)])}))
      .sort((a, b) => b._r - a._r);
    const PALL = PC.concat(P);
    const feat = {};
    af.forEach((f) => { feat[f.properties.iso3] = f; });
    m.featOf = (iso3) => feat[iso3] || null;
    const grp = d3.groups(P, (d) => d.iso3).map((e) => {
      const f = feat[e[0]];
      const c = f ? path.centroid(f) : [d3.mean(e[1], (d) => d._xy[0]), d3.mean(e[1], (d) => d._xy[1])];
      const secs = d3.rollups(e[1], (v) => v.length, (d) => d.sector).sort((a, b) => b[1] - a[1]);
      return {iso3: e[0], name: cname[e[0]] || e[0], n: e[1].length, rows: e[1], secs: secs, picked: e[1].some((d) => d.project_id === pick),
        _xy: (c && isFinite(c[0])) ? c : e[1][0]._xy};
    });
    const c0 = {};
    sel.forEach((r) => { if (r.precision === 'Admin level 0') c0[r.iso3] = (c0[r.iso3] || 0) + 1; });
    const rg = d3.scaleSqrt().domain([1, d3.max(grp, (d) => d.n) || 1]).range([11, Math.max(18, W / 28)]);
    m.wantAgg = () => m.state.k < AGG_K && grp.length > 1;
    const showPt = (ev, d) => {
      m.tip.replaceChildren(RN.el('b', null, d.name), line(RN.place(d)), line(d.stage + ' · ' + RN.size(d)), line(d.sector), line(d._ctx ? 'Outside the selected area · click for details' : 'Click for stage history and sources'));
      m.tip.hidden = false;
      place(m.tip, ev);
    };
    const showGrp = (ev, d) => {
      const kids = [RN.el('b', null, d.name), line(d.n === 1 ? '1 located project' : d.n + ' located projects')];
      d.secs.slice(0, 4).forEach((s) => kids.push(line(s[0] + ': ' + s[1])));
      if (d.secs.length > 4) kids.push(line('and ' + (d.secs.length - 4) + ' more sectors'));
      if (c0[d.iso3]) kids.push(line('+' + c0[d.iso3] + ' located only to the country (not drawn)'));
      kids.push(line('Click to select this country and zoom in'));
      m.tip.replaceChildren(...kids);
      m.tip.hidden = false;
      place(m.tip, ev);
    };
    const zoomTo = (d) => {
      const xs = d.rows.map((r) => r._xy[0]), ys = d.rows.map((r) => r._xy[1]);
      const x0 = d3.min(xs), x1 = d3.max(xs), y0 = d3.min(ys), y1 = d3.max(ys);
      const dx = Math.max(x1 - x0, W / 8), dy = Math.max(y1 - y0, H / 8);
      const k = Math.max(AGG_K + 0.2, Math.min(12, 0.7 * Math.min(W / dx, H / dy)));
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      m.svg.transition().duration(600).call(m.zoom.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-cx, -cy));
    };
    const zoomBox = (b, kmax, fill) => {
      const dx = Math.max(b[1][0] - b[0][0], 1), dy = Math.max(b[1][1] - b[0][1], 1);
      const k = Math.max(1, Math.min(kmax || 12, (fill || 0.85) * Math.min(W / dx, H / dy)));
      const cx = (b[0][0] + b[1][0]) / 2, cy = (b[0][1] + b[1][1]) / 2;
      m.svg.transition().duration(600).call(m.zoom.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-cx, -cy));
    };
    m.render = () => {
      const agg = m.wantAgg();
      m.state.agg = agg;
      m.shade();
      m.gPts.selectAll('circle').data(agg ? [] : PALL, (d) => d.project_id).join('circle')
        .attr('cx', (d) => d._xy[0]).attr('cy', (d) => d._xy[1])
        .style('fill', (d) => RN.color(d.sector)).style('fill-opacity', (d) => d._ctx ? 0.3 : 0.88).style('stroke-opacity', (d) => d._ctx ? 0.45 : 1)
        .style('stroke', (d) => (d.project_id === pick || d.precision !== 'Site') ? 'var(--color-fg)' : 'var(--color-panel)')
        .style('cursor', 'pointer').style('pointer-events', 'all')
        .on('pointerenter', showPt).on('pointermove', showPt)
        .on('pointerleave', () => { m.tip.hidden = true; })
        .on('click', (ev, d) => {
          ev.stopPropagation();
          const q = d3.pointer(ev, m.g.node());
          const hits = PALL.filter((o) => Math.hypot(o._xy[0] - q[0], o._xy[1] - q[1]) * m.state.k <= o._r * m.zf() + 3);
          if (hits.length > 1) {
            m.popInfo = {kind: 'list', rows: hits};
            m.popAt = q;
            m.selKey = null;
            m.tip.hidden = true;
            m.popFill();
            m.pop.hidden = false;
            m.placePop();
            return;
          }
          if (!m.pop.hidden) m.hidePop();
          m.fromMap = true;
          dash.setParams({pick: d.project_id});
        });
      const pie = d3.pie().sort(null).value((s) => s[1]);
      const gs = m.gAgg.selectAll('g.rn-grp').data(agg ? grp : [], (d) => d.iso3).join((en) => {
        const gg = en.append('g').attr('class', 'rn-grp');
        gg.append('circle').attr('class', 'rn-grp-hi');
        gg.append('circle').attr('class', 'rn-grp-bg');
        gg.append('g').attr('class', 'rn-grp-ring');
        gg.append('text').attr('text-anchor', 'middle').attr('dy', '0.35em');
        return gg;
      });
      gs.select('circle.rn-grp-hi').attr('r', (d) => rg(d.n) + 3)
        .style('fill', 'none').style('stroke', 'var(--color-fg)').style('stroke-width', (d) => d.picked ? '2px' : '0px');
      gs.select('circle.rn-grp-bg').attr('r', (d) => rg(d.n)).style('fill', 'var(--color-panel)').style('fill-opacity', 0.92);
      gs.select('g.rn-grp-ring').each(function (d) {
        const r = rg(d.n);
        const arc = d3.arc().innerRadius(r * 0.6).outerRadius(r);
        d3.select(this).selectAll('path').data(pie(d.secs)).join('path').attr('d', arc)
          .style('fill', (a) => RN.color(a.data[0])).style('stroke', 'var(--color-panel)').style('stroke-width', '1px');
      });
      gs.select('text').text((d) => d.n).style('fill', 'var(--color-fg)');
      gs.on('pointerenter', showGrp).on('pointermove', showGrp)
        .on('pointerleave', () => { m.tip.hidden = true; })
        .on('click', (ev, d) => { ev.stopPropagation(); m.tip.hidden = true; if (!m.pop.hidden) m.hidePop(); dash.setParams({country: d.iso3, region: '', pick: ''}); });
      m.restyle();
    };
    m.render();
    m.legFill = () => {
      const kids = [];
      const box = (title) => { const d = RN.el('div', 'rn-mleg-row'); d.append(RN.el('span', 'rn-mleg-t', title)); kids.push(d); return d; };
      if (m.state.agg) {
        const r = box('Country groups');
        r.append(RN.el('span', null, 'Number = located projects; ring colours = sectors'));
      } else {
        const vmax = d3.max(mw) || 0;
        if (vmax > 0) {
          const vals = Array.from(new Set([vmax / 10, vmax / 2, vmax].map((v) => Number(d3.format('.2~r')(v))))).filter((v) => v > 0);
          const zf = m.zf();
          const sz = (v) => rs(v) * zf;
          const rmax = sz(vmax);
          const sv = d3.create('svg').attr('width', rmax * 2 + 4).attr('height', rmax * 2 + 4).attr('aria-hidden', 'true');
          vals.slice().reverse().forEach((v) => {
            sv.append('circle').attr('cx', rmax + 2).attr('cy', rmax * 2 + 2 - sz(v)).attr('r', sz(v))
              .style('fill', 'none').style('stroke', 'var(--color-fg-muted)').style('stroke-width', '1px');
          });
          const r = box('Dot size (MW)');
          const w = RN.el('span', 'rn-mleg-size');
          w.append(sv.node(), RN.el('span', null, vals.map((v) => RN.fmt(v)).join(' · ')));
          r.append(w);
        }
      }
      if (!m.state.agg) {
        const r2 = box('Location');
        const mk = (da) => { const sv = d3.create('svg').attr('width', 14).attr('height', 14).attr('aria-hidden', 'true'); sv.append('circle').attr('cx', 7).attr('cy', 7).attr('r', 5).style('fill', 'var(--color-fg-muted)').style('stroke', da ? 'var(--color-fg)' : 'var(--color-panel)').style('stroke-width', da ? '1.2px' : '0.8px').style('stroke-dasharray', da); return sv.node(); };
        const a = RN.el('span', 'rn-mleg-key'); a.append(mk(null), document.createTextNode('Exact site'));
        const b = RN.el('span', 'rn-mleg-key'); b.append(mk('2.5 1.5'), document.createTextNode('Placed at town or region centre'));
        r2.append(a, b);
      }
      const lvl1 = m.state.lvl1;
      const mx = lvl1 ? max1 : max0;
      const r3 = box('Shading: ' + (RN.shade === 'amount' ? 'US$m stated' : 'projects') + ' per ' + (lvl1 ? 'region' : 'country'));
      const gr = RN.el('span', 'rn-mleg-grad');
      const bar = RN.el('i', 'rn-mleg-bar');
      bar.style.background = 'linear-gradient(to right, color-mix(in srgb, var(--color-fg) ' + Math.round(100 * op(1e-9, 1)) + '%, transparent), color-mix(in srgb, var(--color-fg) ' + Math.round(100 * op(1, 1)) + '%, transparent))';
      gr.append(RN.el('span', null, RN.shade === 'amount' ? '0' : '1'), bar, RN.el('span', null, RN.fmt(mx)));
      r3.append(gr);
      const den = m.scaleDen();
      if (isFinite(den)) {
        const r4 = box('Scale');
        r4.append(RN.el('span', null, 'About 1:' + d3.format(',.2r')(den)));
      }
      m.leg.replaceChildren(...kids);
    };
    m.legFill();
    const zkey = (pp.country || '') + '#' + (pp.region || '');
    const zchanged = m.lastZ === undefined ? zkey !== '#' : m.lastZ !== zkey;
    const tp = pick && pick !== m.lastPick && !m.fromMap ? PALL.find((d) => d.project_id === pick) : null;
    if (tp) {
      const k = Math.max(m.state.k, 6);
      m.svg.transition().duration(600).call(m.zoom.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-tp._xy[0], -tp._xy[1]));
    } else if (zchanged) {
      const rf = pp.region ? a1.find((f) => f.properties.key === pp.region) : null;
      const cf = pp.country ? feat[pp.country] : null;
      if (rf) zoomBox(path.bounds(rf), 30, 0.4);
      else if (cf) zoomBox(path.bounds(cf), 20, 0.7);
      else m.svg.transition().duration(600).call(m.zoom.transform, d3.zoomIdentity);
    }
    m.lastZ = zkey;
    m.lastPick = pick;
    m.fromMap = false;
    m.placePop();
    m.svg.attr('aria-label', 'Map of Africa with ' + P.length + ' located projects' + (m.state.agg ? ', grouped by country until zoomed in' : '') + '; shading shows ' + (RN.shade === 'amount' ? 'stated amounts' : 'project counts') + ' by ' + (adm ? 'region' : 'country'));
  },
});

const rnCell = (txt, cls) => { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = (txt === null || txt === undefined) ? '' : String(txt); return c; };
const rnPickCell = (r) => {
  const c = document.createElement('td');
  const b = window.RN.el('button', 'rn-link', r.name);
  b.type = 'button';
  b.onclick = () => dash.setParams({pick: r.project_id});
  c.append(b);
  return c;
};
const rnEmptyRow = (tb, n, msg) => { const tr = document.createElement('tr'); const td = rnCell(msg, 'rn-empty'); td.colSpan = n; tr.append(td); tb.replaceChildren(tr); };

dash.draw('records', (tb) => {
  const RN = window.RN;
  const S = dash.data('sel');
  if (S.status !== 'ok' || !S.data) { if (S.status === 'error') rnEmptyRow(tb, 7, 'The records could not load.'); else tb.replaceChildren(); return; }
  const rows = S.data.slice().sort((a, b) => String(b.last_evidence).localeCompare(String(a.last_evidence)) || a.name.localeCompare(b.name));
  if (!rows.length) { rnEmptyRow(tb, 7, 'No records match the filters.'); return; }
  tb.replaceChildren(...rows.map((r) => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-key', r.project_id);
    tr.append(rnPickCell(r), rnCell(r.sector), rnCell(RN.place(r)), rnCell(r.stage), rnCell(RN.size(r), 'num'), rnCell(r.amount_usd_m === null ? 'Not stated' : RN.fmt(r.amount_usd_m), 'num'), rnCell(r.validation));
    return tr;
  }));
});

dash.draw('bottlenecks', (tb) => {
  const RN = window.RN;
  const S = dash.data('sel');
  if (S.status !== 'ok' || !S.data) { tb.replaceChildren(); return; }
  const rows = S.data.filter((r) => r.constraint || r.delayed === true || r.stage === 'Stalled or cancelled');
  if (!rows.length) { rnEmptyRow(tb, 5, 'No reported constraints or delays in this selection.'); return; }
  tb.replaceChildren(...rows.map((r) => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-key', r.project_id);
    const slip = r.delayed === true ? ('Delayed: ' + r.planned_completion + ' to ' + r.latest_completion) : (r.stage === 'Stalled or cancelled' ? 'Stalled' : 'No delay reported');
    tr.append(rnPickCell(r), rnCell(RN.place(r)), rnCell(r.stage), rnCell(r.constraint || 'None reported'), rnCell(slip));
    return tr;
  }));
});

dash.draw('clusters', (tb) => {
  const C = dash.data('clusters');
  if (C.status !== 'ok' || !C.data) { tb.replaceChildren(); return; }
  if (!C.data.length) { rnEmptyRow(tb, 5, 'No clusters in this selection.'); return; }
  tb.replaceChildren(...C.data.map((r) => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-key', r.cluster);
    tr.append(rnCell(r.place), rnCell(r.projects, 'num'), rnCell(r.beyond, 'num'), rnCell(r.actors, 'num'), rnCell(r.sectors));
    return tr;
  }));
});

dash.draw('gaps', (tb) => {
  const RN = window.RN;
  const G = dash.data('plan_gaps');
  if (G.status !== 'ok' || !G.data) { tb.replaceChildren(); return; }
  if (!G.data.length) { rnEmptyRow(tb, 8, 'No plans or targets recorded for this selection.'); return; }
  tb.replaceChildren(...G.data.map((r) => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-key', r.plan_id);
    const na = r.building_or_operating === null;
    tr.append(rnCell(r.country), rnCell(r.sector), rnCell(r.target === null ? 'Policy' : RN.fmt(r.target), 'num'), rnCell(r.unit + (r.target_year ? ' by ' + r.target_year : '')),
      rnCell(na ? 'Not comparable' : RN.fmt(r.building_or_operating), 'num'), rnCell(na ? 'Not comparable' : RN.fmt(r.earlier_pipeline), 'num'), rnCell(r.status), rnCell(r.note));
    return tr;
  }));
});

dash.draw('actors', (tb) => {
  const D = dash.data('actor_sel');
  if (D.status !== 'ok' || !D.data) { tb.replaceChildren(); return; }
  if (!D.data.length) { rnEmptyRow(tb, 5, 'No actors named in this selection.'); return; }
  tb.replaceChildren(...D.data.map((r) => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-key', r.actor);
    tr.append(rnCell(r.actor), rnCell(r.actor_type), rnCell(r.as_developer, 'num'), rnCell(r.as_financier, 'num'), rnCell(r.countries));
    return tr;
  }));
});

dash.draw('delayed', (tb) => {
  const S = dash.data('sel');
  if (S.status !== 'ok' || !S.data) { tb.replaceChildren(); return; }
  const rows = S.data.filter((r) => r.delayed === true);
  if (!rows.length) { rnEmptyRow(tb, 4, 'No delays reported in this selection.'); return; }
  tb.replaceChildren(...rows.map((r) => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-key', r.project_id);
    tr.append(rnPickCell(r), rnCell(r.planned_completion, 'num'), rnCell(r.latest_completion, 'num'), rnCell(r.constraint || 'Not stated'));
    return tr;
  }));
});

dash.draw('updates', (ol) => {
  const RN = window.RN;
  const U = dash.data('updates'), Pj = dash.data('projects');
  if (U.status !== 'ok') { ol.replaceChildren(); if (U.status === 'error') ol.append(RN.el('li', 'rn-err', 'The news updates could not load.')); return; }
  const p = dash.params();
  const sectors = RN.arr(p.sector);
  let cname = '';
  if (p.country && Pj.status === 'ok') { const hit = Pj.data.find((r) => r.iso3 === p.country); cname = hit ? hit.country : ''; }
  const rows = U.data.filter((u) => (sectors.length === 0 || sectors.includes(u.sector) || u.sector === 'Mixed') && (!cname || String(u.area).includes(cname) || String(u.area).includes('regional')))
    .slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!rows.length) { ol.replaceChildren(RN.el('li', 'rn-empty', 'No news updates for this selection.')); return; }
  ol.replaceChildren(...rows.map((u) => {
    const li = RN.el('li', 'rn-item');
    const meta = RN.el('div', 'rn-meta');
    const chip = RN.el('span', 'rn-chipk');
    const sw = RN.el('i', 'rn-sw');
    sw.style.borderColor = u.sector === 'Mixed' ? 'var(--color-fg-muted)' : RN.color(u.sector);
    chip.append(sw, document.createTextNode(u.sector));
    meta.append(RN.el('span', null, RN.date(u.date)), RN.el('span', null, u.area), chip);
    let head;
    if (RN.safe(u.url)) { head = RN.el('a', 'rn-head', u.headline); head.href = u.url; head.target = '_blank'; head.rel = 'noopener'; } else head = RN.el('span', 'rn-head', u.headline);
    li.append(meta, head, RN.el('p', 'rn-sum', u.summary), RN.el('p', 'rn-src', 'Source: ' + u.source));
    return li;
  }));
});

dash.draw('place-name', (el) => {
  const p = dash.params();
  const Pj = dash.data('projects');
  let name = 'Africa';
  if (p.country && Pj.status === 'ok') { const hit = Pj.data.find((r) => r.iso3 === p.country); name = hit ? hit.country : p.country; }
  if (p.region) name = String(p.region).split('|')[1] + ', ' + name;
  el.textContent = name;
});

dash.draw('detail', (box) => {
  const RN = window.RN;
  const pick = dash.params().pick;
  const Pj = dash.data('projects'), Hs = dash.data('history');
  if (!pick || Pj.status !== 'ok') { box.replaceChildren(); return; }
  const r = Pj.data.find((x) => x.project_id === pick);
  if (!r) { box.replaceChildren(RN.el('p', 'rn-empty', 'This project is not in the data.')); return; }
  const title = RN.el('h3', 'rn-dtitle', r.name);
  const sub = RN.el('p', 'rn-dsub', RN.place(r) + ' · ' + r.precision + (r.admin1 ? ' · ' + r.admin1 : ''));
  const facts = RN.el('dl', 'rn-facts');
  const add = (k, v) => { facts.append(RN.el('dt', null, k), RN.el('dd', null, (v === null || v === undefined || v === '') ? 'Not stated' : v)); };
  add('Sector', r.sector); add('Technology', r.technology); add('Stage', r.stage); add('Size', RN.size(r));
  add('Stated amount (US$m)', r.amount_usd_m === null ? null : RN.fmt(r.amount_usd_m)); add('Finance status', r.finance_status);
  add('Developer', r.developer); add('Financier', r.financier); add('Constraint reported', r.constraint || 'None reported');
  add('Planned completion', r.planned_completion ? (r.delayed ? r.planned_completion + ', now ' + r.latest_completion : String(r.latest_completion || r.planned_completion)) : null);
  add('Last evidence', RN.date(r.last_evidence)); add('Confidence', r.confidence); add('Check', r.validation);
  add('Coordinates', Number(r.lat).toFixed(2) + ', ' + Number(r.lon).toFixed(2));
  const hh = RN.el('h4', 'rn-dh', 'Stage history and evidence');
  const ol = RN.el('ol', 'rn-hist');
  const ev = (Hs.status === 'ok' ? Hs.data : []).filter((h) => h.project_id === pick).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  ev.forEach((h) => {
    const li = RN.el('li');
    li.append(RN.el('span', 'rn-hdate', RN.date(h.date) + ' · ' + h.stage), RN.el('p', 'rn-sum', h.evidence));
    const src = RN.el('p', 'rn-src');
    if (RN.safe(h.url)) { const a = RN.el('a', null, h.source); a.href = h.url; a.target = '_blank'; a.rel = 'noopener'; src.append('Source: ', a); } else src.textContent = 'Source: ' + h.source;
    li.append(src);
    ol.append(li);
  });
  box.replaceChildren(title, sub, facts, hh, ol);
});

dash.onData(() => {
  const p = dash.params();
  document.querySelectorAll('[data-profile]').forEach((s) => { s.hidden = (s.getAttribute('data-profile') === 'country') !== Boolean(p.country); });
});
