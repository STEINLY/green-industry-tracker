#!/usr/bin/env python3
"""Validate and finish the tracker data after an update.

Edit data/projects.json, data/history.json and data/updates.json (see UPDATING.md),
then run:   python3 scripts/build.py
It recomputes the derived fields, checks every record, assigns GAUL regions from the
point coordinates, rebuilds data/actors.json and data/meta.json, and rewrites the
files one record per line. It exits with status 1 if anything must be fixed.
No third-party packages are needed.
"""
import collections, datetime, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda f: os.path.join(ROOT, 'data', f)
REF = os.path.join(ROOT, 'scripts', 'ref', 'gaul_admin1_africa.geojson')

SECTORS = ['Renewable energy', 'Green fuels and hydrogen', 'Mineral processing', 'Agro-processing',
           'Agri inputs and fertiliser', 'E-mobility', 'Low-carbon cement', 'Clean cooking manufacturing']
STAGES = ['Announced', 'Agreement signed', 'Feasibility or design', 'Financing approved',
          'Final investment decision', 'Construction', 'Operating', 'Stalled or cancelled']
FINANCE = ['Sought', 'Pledged', 'Approved', 'Disbursed', 'Closed', 'Not stated']
PRECISION = ['Site', 'Locality', 'Admin level 1', 'Admin level 0']
CONFIDENCE = ['High', 'Medium', 'Low']
SOURCE_TYPES = ['Official', 'Company', 'Financier', 'Trade press']
RESOURCES = ['Solar', 'Wind', 'Geothermal', 'Hydro', 'Biomass', 'Mining and minerals', 'Not applicable']
UNITS = ['MW', 'kt/year', 'units/year']
VALIDATION = ['AI checked', 'Human verified']
ACTOR_TYPES = ['Private company', 'State-owned company', 'Development finance', 'Commercial lender', 'Government', 'Other']
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')

errors, warnings = [], []
err = lambda m: errors.append(m)
warn = lambda m: warnings.append(m)


def load(f):
    with open(D(f), encoding='utf-8') as fh:
        return json.load(fh)


def dump(f, rows):
    """One record per line, so changes are easy to review in git."""
    with open(D(f), 'w', encoding='utf-8') as fh:
        if isinstance(rows, list):
            fh.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]\n')
        else:
            json.dump(rows, fh, ensure_ascii=False, indent=1)
            fh.write('\n')


# ---- point in polygon against GAUL level 1 (about 500 m detail) ----
def rings(g):
    return g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]


def in_ring(x, y, ring):
    inside, j = False, len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def load_units():
    with open(REF, encoding='utf-8') as fh:
        feats = json.load(fh)['features']
    out = []
    for f in feats:
        polys = rings(f['geometry'])
        xs = [p[0] for poly in polys for p in poly[0]]
        ys = [p[1] for poly in polys for p in poly[0]]
        out.append((min(xs), min(ys), max(xs), max(ys), polys, f['properties']))
    return out


def locate(units, lon, lat):
    for x0, y0, x1, y1, polys, props in units:
        if x0 <= lon <= x1 and y0 <= lat <= y1:
            for poly in polys:
                if in_ring(lon, lat, poly[0]) and not any(in_ring(lon, lat, h) for h in poly[1:]):
                    return props
    return None


def nearest(units, lon, lat, iso3, step=0.02, tries=10):
    """For a point just off the coast: look a little further out, same country only."""
    for k in range(1, tries + 1):
        d = step * k
        for dx, dy in [(d, 0), (-d, 0), (0, d), (0, -d), (d, d), (-d, -d), (d, -d), (-d, d)]:
            p = locate(units, lon + dx, lat + dy)
            if p and p['iso3'] == iso3:
                return p
    return None


def main():
    projects, history, updates = load('projects.json'), load('history.json'), load('updates.json')
    old_actors = {a['actor']: a['actor_type'] for a in load('actors.json')}
    names = {r['iso3']: r['name'] for r in load('africa_geo.json')}
    units = load_units()

    # ---- history ----
    ids = [p.get('project_id') for p in projects]
    dup = [k for k, v in collections.Counter(ids).items() if v > 1]
    if dup:
        err('duplicate project_id: ' + ', '.join(dup))
    known = set(ids)
    by_pid = collections.defaultdict(list)
    seen_ev = set()
    for h in history:
        pid = h.get('project_id')
        if pid not in known:
            err('history row for unknown project ' + str(pid))
            continue
        for k in ['date', 'stage', 'evidence', 'source', 'url']:
            if not h.get(k):
                err(f'{pid} history: missing {k}')
        if h.get('date') and not DATE.match(h['date']):
            err(f'{pid} history: bad date {h["date"]}')
        if h.get('stage') not in STAGES:
            err(f'{pid} history: unknown stage {h.get("stage")}')
        if h.get('url') and not str(h['url']).startswith(('https://', 'http://')):
            err(f'{pid} history: url must start with https://')
        key = (pid, h.get('date'), h.get('url'))
        if key in seen_ev:
            warn(f'{pid} history: same date and url twice')
        seen_ev.add(key)
        by_pid[pid].append(h)
    history.sort(key=lambda h: (h['project_id'], h.get('date') or ''))

    # ---- projects ----
    for p in projects:
        pid = p.get('project_id', '?')
        for f, allowed in [('sector', SECTORS), ('stage', STAGES), ('finance_status', FINANCE), ('precision', PRECISION),
                           ('confidence', CONFIDENCE), ('source_type', SOURCE_TYPES), ('resource', RESOURCES),
                           ('unit', UNITS), ('validation', VALIDATION)]:
            if p.get(f) not in allowed:
                err(f'{pid}: {f} must be one of {allowed}, got {p.get(f)!r}')
        for f in ['name', 'technology', 'iso3', 'place']:
            if not p.get(f):
                err(f'{pid}: missing {f}')
        if p.get('iso3') not in names:
            err(f'{pid}: iso3 {p.get("iso3")} is not an African country in the map')
        else:
            p['country'] = names[p['iso3']]
        evs = sorted(by_pid.get(pid, []), key=lambda h: h['date'])
        if not evs:
            err(f'{pid}: no history rows (every project needs at least one dated source)')
            continue
        if p.get('announced') and not DATE.match(str(p['announced'])):
            err(f'{pid}: announced must be YYYY-MM-DD')
        p['announced'] = min(filter(None, [p.get('announced'), evs[0]['date']]))
        p['last_evidence'] = evs[-1]['date']
        p['source_url'] = evs[-1]['url']
        for f in ['capacity', 'amount_usd_m']:
            if p.get(f) is not None and not isinstance(p[f], (int, float)):
                err(f'{pid}: {f} must be a number or null')
        for f in ['planned_completion', 'latest_completion']:
            if p.get(f) is not None and not isinstance(p[f], int):
                err(f'{pid}: {f} must be a year (number) or null')
        if p.get('latest_completion') is None and p.get('planned_completion') is not None:
            p['latest_completion'] = p['planned_completion']
        p['delayed'] = bool(p.get('planned_completion') and p.get('latest_completion') and p['latest_completion'] > p['planned_completion'])
        # location
        if p.get('precision') == 'Admin level 0':
            p['admin1'] = None
            if p.get('lat') is None or p.get('lon') is None:
                p['lat'], p['lon'] = None, None
            continue
        try:
            lat, lon = float(p['lat']), float(p['lon'])
        except (TypeError, ValueError, KeyError):
            err(f'{pid}: needs lat and lon (or precision Admin level 0)')
            continue
        if not (-40 <= lat <= 40 and -30 <= lon <= 65):
            err(f'{pid}: coordinates {lat}, {lon} are outside Africa (check lat/lon order)')
            continue
        hit = locate(units, lon, lat)
        if hit is None:
            hit = nearest(units, lon, lat, p.get('iso3'))
            if hit:
                warn(f'{pid}: point is just off the coast; used the nearest region in {p["iso3"]}')
        if hit is None:
            err(f'{pid}: point {lat}, {lon} is not inside any African country')
            continue
        if hit['iso3'] != p.get('iso3'):
            err(f'{pid}: point {lat}, {lon} falls in {hit["iso3"]}, not {p.get("iso3")}')
            continue
        p['admin1'] = hit['admin1']
    projects.sort(key=lambda p: p.get('project_id', ''))

    # ---- possible duplicates ----
    words = lambda s: set(re.findall(r'[a-z0-9]+', s.lower())) - {'solar', 'plant', 'project', 'phase', 'the', 'and', 'of', 'mw', 'park', 'farm', 'wind'}
    for i, a in enumerate(projects):
        for b in projects[i + 1:]:
            if a.get('iso3') == b.get('iso3') and a.get('sector') == b.get('sector'):
                wa, wb = words(a.get('name', '')), words(b.get('name', ''))
                if wa and wb and len(wa & wb) / len(wa | wb) >= 0.6:
                    warn(f'possible duplicate: {a["project_id"]} "{a["name"]}" and {b["project_id"]} "{b["name"]}"')

    # ---- updates ----
    uid = collections.Counter(u.get('update_id') for u in updates)
    for k, v in uid.items():
        if v > 1:
            err('duplicate update_id ' + str(k))
    for u in updates:
        for f in ['update_id', 'date', 'headline', 'sector', 'area', 'summary', 'source', 'url']:
            if not u.get(f):
                err(f'{u.get("update_id")}: missing {f}')
        if u.get('sector') not in SECTORS + ['Mixed']:
            err(f'{u.get("update_id")}: unknown sector {u.get("sector")}')
        if u.get('date') and not DATE.match(u['date']):
            err(f'{u.get("update_id")}: bad date')
    updates.sort(key=lambda u: u.get('date') or '', reverse=True)

    # ---- actors ----
    roles = collections.defaultdict(lambda: {'developer': 0, 'financier': 0, 'countries': set()})
    for p in projects:
        for f, role in [('developer', 'developer'), ('financier', 'financier')]:
            for n in [x.strip() for x in str(p.get(f) or '').split(';') if x.strip()]:
                roles[n][role] += 1
                roles[n]['countries'].add(p.get('country') or p.get('iso3'))
    actors = []
    for n, v in sorted(roles.items()):
        t = old_actors.get(n)
        if t not in ACTOR_TYPES:
            warn(f'new actor without a type: "{n}" (set actor_type in data/actors.json and run again)')
            t = 'Other'
        actors.append({'actor': n, 'actor_type': t, 'as_developer': v['developer'], 'as_financier': v['financier'],
                       'countries': '; '.join(sorted(v['countries']))})

    if errors:
        print('NOT SAVED. Fix these and run again:')
        for e in errors:
            print('  ERROR', e)
        for w in warnings:
            print('  warn ', w)
        sys.exit(1)

    dump('projects.json', projects)
    dump('history.json', history)
    dump('updates.json', updates)
    dump('actors.json', actors)
    latest = max([p['last_evidence'] for p in projects] + [u['date'] for u in updates])
    dump('meta.json', {'built': datetime.date.today().isoformat(), 'news_up_to': latest, 'projects': len(projects),
                       'history_rows': len(history), 'updates': len(updates), 'actors': len(actors)})
    print(f'OK: {len(projects)} projects, {len(history)} history rows, {len(updates)} updates, {len(actors)} actors; news up to {latest}')
    for w in warnings:
        print('  warn ', w)


if __name__ == '__main__':
    main()
