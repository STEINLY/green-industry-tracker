// Minimal runtime for the static version of the dashboard.
// Provides the small `dash` API that app.js and draw.js use: datasets, derived
// calculations, filter parameters (kept in the URL), and drawing on change.
(function () {
  'use strict';

  const DATASETS = ['projects', 'history', 'actors', 'plans', 'updates', 'africa_geo', 'admin1_geo'];
  const DEFAULTS = {actor: '', check: [], confidence: [], country: '', delivery: [], finance: [], lens: 'all',
    pick: '', region: '', resource: [], sector: [], since: '', stage: []};
  const ARRAYS = Object.keys(DEFAULTS).filter((k) => Array.isArray(DEFAULTS[k]));

  const store = {};          // dataset id -> {status, data}
  const calcs = {};          // calc id -> {inputs, fn}
  let cache = {};            // calc results for the current parameters
  const draws = {};          // name -> function or {mount, update}
  const mounted = new Map(); // element -> state returned by mount
  const onData = [];
  let params = Object.assign({}, DEFAULTS);
  let tab = '';

  // ---- URL state: filters and tab live in the hash so a view can be shared ----
  const readHash = () => {
    const h = new URLSearchParams(location.hash.replace(/^#/, ''));
    const p = Object.assign({}, DEFAULTS);
    h.forEach((v, k) => {
      if (k === 'tab') { tab = v; return; }
      if (!(k in DEFAULTS)) return;
      p[k] = ARRAYS.includes(k) ? v.split('~').filter(Boolean) : v;
    });
    return p;
  };
  const writeHash = () => {
    const h = new URLSearchParams();
    Object.keys(params).forEach((k) => {
      const v = params[k];
      if (Array.isArray(v) ? v.length : (v && v !== DEFAULTS[k])) h.set(k, Array.isArray(v) ? v.join('~') : v);
    });
    if (tab && tab !== 'map') h.set('tab', tab);
    const s = h.toString();
    history.replaceState(null, '', s ? '#' + s : location.pathname + location.search);
  };

  // ---- data access ----
  const data = (id) => {
    if (store[id]) return store[id];
    if (calcs[id]) {
      if (cache[id]) return cache[id];
      const ins = calcs[id].inputs.map((i) => data(i));
      if (ins.some((d) => d.status === 'error')) return (cache[id] = {status: 'error', data: null});
      if (ins.some((d) => d.status !== 'ok')) return {status: 'loading', data: null};
      try {
        cache[id] = {status: 'ok', data: calcs[id].fn(...ins.map((d) => d.data))};
      } catch (e) {
        console.error('calc ' + id, e);
        cache[id] = {status: 'error', data: null};
      }
      return cache[id];
    }
    return {status: 'loading', data: null};
  };

  // ---- drawing ----
  const drawOne = (el) => {
    const name = el.getAttribute('data-draw');
    const d = draws[name];
    if (!d) return;
    try {
      if (typeof d === 'function') d(el);
      else {
        if (!mounted.has(el)) mounted.set(el, d.mount(el));
        d.update(el, mounted.get(el));
      }
    } catch (e) { console.error('draw ' + name, e); }
  };
  const render = (only) => {
    cache = {};
    document.querySelectorAll('[data-draw]').forEach((el) => {
      if (!only || el.getAttribute('data-draw') === only) drawOne(el);
    });
    if (!only) onData.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
  };
  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; render(); });
  };

  window.dash = {
    colors: ['#4e79a7', '#f28e2b', '#59a14f', '#e15759', '#76b7b2', '#edc948', '#b07aa1', '#9c755f'],
    data: data,
    calc: (id, o) => { calcs[id] = o; },
    draw: (name, f) => { if (f) draws[name] = f; else render(name); },
    onData: (f) => onData.push(f),
    params: () => params,
    setParams: (patch) => { params = Object.assign({}, params, patch); writeHash(); schedule(); },
    resetParams: () => { params = Object.assign({}, DEFAULTS); writeHash(); schedule(); },
    setLink: (t) => { tab = t; writeHash(); },
  };

  // Downloads: save a file in the browser.
  window.claude = {
    use: async (name) => name === 'downloads' ? {
      save: async ({filename, data: body}) => {
        const type = filename.endsWith('.csv') ? 'text/csv' : 'application/json';
        const url = URL.createObjectURL(new Blob([body], {type: type}));
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
    } : null,
  };

  // ---- start ----
  params = readHash();
  const start = () => {
    if (tab) { const b = document.querySelector('[data-tab=' + JSON.stringify(tab) + ']'); if (b) b.click(); }
    render();
    const v = Date.now().toString(36).slice(0, -4); // refresh data about every hour at most
    DATASETS.forEach((id) => {
      store[id] = {status: 'loading', data: null};
      fetch('data/' + id + '.json?v=' + v).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then((d) => { store[id] = {status: 'ok', data: d}; schedule(); })
        .catch((e) => { console.error('load ' + id, e); store[id] = {status: 'error', data: null}; schedule(); });
    });
    let t = null;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => render('map'), 200); });
    window.addEventListener('hashchange', () => { params = readHash(); schedule(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
