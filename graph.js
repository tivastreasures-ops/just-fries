// Graph logic shared by the browser worker and the Node tests.
// `run(query, params)` must return a parsed Relate envelope: { columns, rows, stats, error }.
import { CATEGORIES, DIMENSIONS, ITEMS, REAL_ITEMS, SEED_VERSION } from './seed-data.js';

export class GraphError extends Error {}

// "Not offered" may only come from a source that shows the menu. Returns a list of problems (empty = fine).
export const MENU_EVIDENCE = new Set(['official', 'menu']);
export function notOfferedProblems(it) {
  const out = [];
  const no = it.notOffered ?? {};
  if (!Object.keys(no).length) return out;
  if (!it.evidence || !MENU_EVIDENCE.has(it.evidence.kind)) out.push(`${it.id}: "not offered" needs a menu source, has ${it.evidence?.kind ?? 'none'}`);
  if (it.evidence?.kind === 'official' && !it.evidence.menuUrl) out.push(`${it.id}: "not offered" needs evidence.menuUrl (the full menu page read)`);
  for (const [d, vals] of Object.entries(no)) {
    const has = [].concat(it.claims?.[d] ?? []);
    const req = it.requests?.[d] ?? [];
    for (const v of vals) {
      if (!DIMENSIONS[d]?.values.includes(v)) out.push(`${it.id}: unknown value ${d}=${v}`);
      if (has.includes(v) || req.includes(v)) out.push(`${it.id}: ${d}=${v} is both offered and not offered`);
    }
  }
  return out;
}

export function makeRunner(db) {
  return (query, params = null) => {
    const env = JSON.parse(db.execute(query, params ? JSON.stringify(params) : null));
    if (env.error) throw new GraphError(`${env.error}\n  in: ${query.split('\n')[0]}`);
    return env;
  };
}

export function isSeeded(run) {
  const r = run('MATCH (m:Meta {id: "seed"}) RETURN m.version AS v');
  return r.rows.length > 0 && r.rows[0].v === SEED_VERSION;
}

// Idempotent: MERGE everywhere, so running twice never duplicates anything.
export function seed(run) {
  run('CREATE CONSTRAINT item_id IF NOT EXISTS FOR (m:MenuItem) REQUIRE m.id IS UNIQUE');
  for (const [cat, c] of Object.entries(CATEGORIES)) {
    run('MERGE (c:FoodCategory {name: $cat}) SET c.label = $label', { cat, label: c.label });
    for (const d of c.dims) {
      run('MATCH (c:FoodCategory {name: $cat}) MERGE (d:Dimension {name: $d}) SET d.label = $label MERGE (c)-[:ASKS]->(d)',
        { cat, d, label: DIMENSIONS[d].label });
    }
  }
  for (const [d, def] of Object.entries(DIMENSIONS)) {
    for (const v of def.values) {
      run('MATCH (d:Dimension {name: $d}) MERGE (a:Attr {dim: $d, value: $v}) MERGE (a)-[:ABOUT]->(d)', { d, v });
    }
  }
  for (const [ds, list] of [['demo', ITEMS], ['real', REAL_ITEMS]]) for (const it of list) {
    run('MATCH (m:MenuItem {id: $id})-[r:HAS|CAN_REQUEST|NOT_OFFERED]->() DELETE r', { id: it.id });
    run(`MATCH (c:FoodCategory {name: $cat})
         MERGE (m:MenuItem {id: $id}) SET m.name = $name, m.dataset = $ds, m.open_list = $open
         MERGE (p:Place {name: $place}) SET p.dataset = $ds
         MERGE (m)-[:IN_CATEGORY]->(c)
         MERGE (m)-[:SERVED_AT]->(p)`, { cat: it.cat, id: it.id, name: it.name, place: it.place, ds, open: !!it.openList });
    for (const [d, vs] of Object.entries(it.claims)) for (const v of [].concat(vs)) {
      run('MATCH (m:MenuItem {id: $id}), (a:Attr {dim: $d, value: $v}) MERGE (m)-[:HAS]->(a)', { id: it.id, d, v });
    }
    // Only write "not offered" edges when the source shows the menu; otherwise those values stay unknown.
    if (notOfferedProblems(it).length === 0) for (const [d, vals] of Object.entries(it.notOffered ?? {})) for (const v of vals) {
      run('MATCH (m:MenuItem {id: $id}), (a:Attr {dim: $d, value: $v}) MERGE (m)-[:NOT_OFFERED]->(a)', { id: it.id, d, v });
    }
    if (it.evidence) {
      run(`MATCH (m:MenuItem {id: $id})
           MERGE (e:EvidenceSource {id: $eid}) SET e.kind = $kind, e.last_checked = $checked, e.note = $note, e.url = $url, e.menu_url = $murl
           MERGE (m)-[:VERIFIED_BY]->(e)`,
        { id: it.id, eid: 'ev-' + it.id, kind: it.evidence.kind, checked: it.evidence.checked, note: it.evidence.note, url: it.evidence.url ?? '', murl: it.evidence.menuUrl ?? '' });
    }
    for (const [d, vals] of Object.entries(it.requests ?? {})) for (const v of vals) {
      run('MATCH (m:MenuItem {id: $id}), (a:Attr {dim: $d, value: $v}) MERGE (m)-[:CAN_REQUEST]->(a)', { id: it.id, d, v });
    }
    if (it.fryer) {
      run(`MATCH (m:MenuItem {id: $id})
           MERGE (f:Fryer {id: $fid}) SET f.status = $status, f.note = $fnote, f.url = $furl, f.kind = $fkind
           MERGE (m)-[:COOKED_IN]->(f)`, { id: it.id, fid: 'fryer-' + it.id, status: it.fryer, fnote: it.fryerSource?.note ?? '', furl: it.fryerSource?.url ?? '', fkind: it.fryerSource?.kind ?? '' });
    }
  }
  run('MERGE (m:Meta {id: "seed"}) SET m.version = $v', { v: SEED_VERSION });
  run('MERGE (:UserPreference {profile: "me"})');
}

// ---- preferences live in the graph too: (UserPreference)-[:WANTS]->(Attr)
export function getPrefs(run) {
  const r = run(`MATCH (p:UserPreference {profile: "me"})-[:WANTS]->(a:Attr)
                 RETURN a.dim AS dim, a.value AS value`);
  const out = {};
  for (const row of r.rows) out[row.dim] = row.value;
  return out;
}

// prefs: { dim: value | null }.  null/'' = no preference for that dimension.
export function setPrefs(run, prefs) {
  for (const [dim, value] of Object.entries(prefs)) {
    run(`MATCH (p:UserPreference {profile: "me"})-[w:WANTS]->(a:Attr {dim: $dim}) DELETE w`, { dim });
    if (value) {
      run(`MATCH (p:UserPreference {profile: "me"}), (a:Attr {dim: $dim, value: $value}) MERGE (p)-[:WANTS]->(a)`,
        { dim, value });
    }
  }
}

// The graph does the lookup: one row per (item, wanted dimension) with a claim status.
const CLAIMS_QUERY = `
MATCH (p:UserPreference {profile: "me"})-[:WANTS]->(w:Attr)-[:ABOUT]->(d:Dimension)
MATCH (c:FoodCategory)-[:ASKS]->(d)
MATCH (m:MenuItem {dataset: $ds})-[:IN_CATEGORY]->(c)
OPTIONAL MATCH (m)-[:HAS]->(a:Attr)-[:ABOUT]->(d)
WITH m, d, w, collect(a.value) AS actuals
OPTIONAL MATCH (m)-[:CAN_REQUEST]->(r:Attr)-[:ABOUT]->(d)
WITH m, d, w, actuals, collect(r.value) AS requestable
OPTIONAL MATCH (m)-[:NOT_OFFERED]->(n:Attr)-[:ABOUT]->(d)
WITH m, d, w, actuals, requestable, collect(n.value) AS absent
RETURN m.id AS id, d.name AS dim, d.label AS dim_label, w.value AS wanted, actuals,
       CASE WHEN w.value IN actuals THEN 'match'
            WHEN w.value IN requestable THEN 'request'
            WHEN w.value IN absent THEN 'not_offered'
            WHEN size(actuals) = 0 OR m.open_list = true THEN 'unknown'
            ELSE 'mismatch' END AS claim`;

const ITEMS_QUERY = `
MATCH (m:MenuItem {dataset: $ds})-[:IN_CATEGORY]->(c:FoodCategory)
MATCH (m)-[:SERVED_AT]->(p:Place)
OPTIONAL MATCH (m)-[:VERIFIED_BY]->(e:EvidenceSource)
OPTIONAL MATCH (m)-[:COOKED_IN]->(f:Fryer)
RETURN m.id AS id, m.name AS name, c.name AS cat, p.name AS place,
       e.kind AS ev_kind, e.last_checked AS ev_checked, e.note AS ev_note, e.url AS ev_url, e.menu_url AS ev_menu_url, f.status AS fryer, f.note AS f_note, f.url AS f_url, f.kind AS f_kind
ORDER BY name`;

// Roll claims up into one verdict. Unknown data can NEVER produce MATCH.
// Not offered = the menu shows it isn't sold; it is never a match and is reported before a plain mismatch.
export function rollUp(claims, hasEvidence) {
  if (claims.length === 0) return 'NO_PREFERENCE';
  if (claims.some(c => c.claim === 'not_offered')) return 'NOT_OFFERED';
  if (claims.some(c => c.claim === 'mismatch')) return 'MISMATCH';
  if (claims.some(c => c.claim === 'unknown') || !hasEvidence) return 'UNVERIFIED';
  if (claims.some(c => c.claim === 'request')) return 'REQUEST';   // only possible by asking: never a confirmed default
  return 'MATCH';
}

export function verdicts(run, ds = 'demo') {
  const items = run(ITEMS_QUERY, { ds }).rows;
  const claimRows = run(CLAIMS_QUERY, { ds }).rows;
  const byItem = new Map();
  for (const r of claimRows) {
    if (!byItem.has(r.id)) byItem.set(r.id, []);
    byItem.get(r.id).push({ dim: r.dim, dim_label: r.dim_label, wanted: r.wanted, actual: (r.actuals ?? []).join(', ') || null, claim: r.claim });
  }
  return items.map(it => {
    // Belt and braces: a "not offered" claim without a menu source is downgraded to unknown.
    const claims = (byItem.get(it.id) ?? []).map(c => c.claim === 'not_offered' && !MENU_EVIDENCE.has(it.ev_kind) ? { ...c, claim: 'unknown' } : c);
    return {
      id: it.id, name: it.name, cat: it.cat, place: it.place, ds,
      evidence: it.ev_kind ? { kind: it.ev_kind, checked: it.ev_checked, note: it.ev_note, url: it.ev_url || '', menuUrl: it.ev_menu_url || '' } : null,
      fryer: it.fryer ?? 'unknown', fryerSource: { note: it.f_note || '', url: it.f_url || '', kind: it.f_kind || '' },
      claims,
      verdict: rollUp(claims, !!it.ev_kind),
    };
  });
}

export function counts(run) {
  const r = run('MATCH (n) RETURN labels(n)[0] AS label, count(n) AS c ORDER BY label');
  return Object.fromEntries(r.rows.map(x => [x.label, x.c]));
}
