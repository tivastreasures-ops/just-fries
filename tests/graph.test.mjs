// Node test: same graph.js as the browser, in-memory Relate. Run: node tests/graph.test.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import init, { RelateDb } from '../vendor/relate/relate.js';
import { makeRunner, seed, isSeeded, setPrefs, getPrefs, verdicts, counts, notOfferedProblems } from '../graph.js';
import { ITEMS, REAL_ITEMS, DIMENSIONS } from '../seed-data.js';

await init({ module_or_path: fs.readFileSync(new URL('../vendor/relate/relate_bg.wasm', import.meta.url)) });
const run = makeRunner(new RelateDb());
let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('PASS', name); };

seed(run);
t('seeded flag set', () => assert.ok(isSeeded(run)));
const c1 = counts(run);
seed(run);
t('seed is idempotent (counts unchanged after second seed)', () => assert.deepEqual(counts(run), c1));
t('all demo items present', () => assert.equal(c1.MenuItem, ITEMS.length + REAL_ITEMS.length));

const status = v => Object.fromEntries(v.map(x => [x.id, x.verdict]));

setPrefs(run, { cut: 'shoestring', texture: 'crispy', seasoning: 'none', topping: 'none' });
let v = status(verdicts(run));
t('plain fries question: confirmed exact match', () => { assert.equal(v.f01, 'MATCH'); assert.equal(v.f09, 'REQUEST'); });
t('hard mismatch detected', () => { assert.equal(v.f02, 'MISMATCH'); assert.equal(v.f03, 'MISMATCH'); });
t('known claim that conflicts is a MISMATCH even if others are unknown', () => assert.equal(v.f05, 'MISMATCH'));
t('missing claims = UNVERIFIED, never MATCH', () => assert.equal(v.f08, 'UNVERIFIED'));
t('report-only evidence with all claims matching is MATCH with evidence kind shown', () => {
  setPrefs(run, { cut: 'crinkle', texture: 'crispy', seasoning: 'none', topping: 'none' });
  const f06 = verdicts(run).find(x => x.id === 'f06');
  assert.equal(f06.verdict, 'MATCH'); assert.equal(f06.evidence.kind, 'report');
  setPrefs(run, { cut: 'shoestring', texture: 'crispy', seasoning: 'none', topping: 'none' });
});
t('burgers/drinks show NO_PREFERENCE when nothing wanted', () => { assert.equal(v.b01, 'NO_PREFERENCE'); assert.equal(v.d01, 'NO_PREFERENCE'); });

setPrefs(run, { cut: 'standard', texture: 'crispy', seasoning: 'none', topping: '' });
t('unknown seasoning on an otherwise fitting item = UNVERIFIED', () => assert.equal(status(verdicts(run)).f05, 'UNVERIFIED'));
setPrefs(run, { cut: 'shoestring', texture: 'crispy', seasoning: 'none', topping: 'none' });

// preference change visibly alters results
setPrefs(run, { cut: 'waffle', texture: 'crispy', seasoning: 'spiced', topping: 'none' });
v = status(verdicts(run));
t('preference change flips results', () => { assert.equal(v.f03, 'MATCH'); assert.equal(v.f01, 'MISMATCH'); });
t('prefs round-trip through the graph', () => assert.deepEqual(getPrefs(run), { cut: 'waffle', texture: 'crispy', seasoning: 'spiced', topping: 'none' }));

// second item type on same schema
setPrefs(run, { cut: '', texture: '', seasoning: '', topping: '', sauce: 'ketchup only' });
v = status(verdicts(run));
t('second item type (burgers) on same schema', () => { assert.equal(v.b01, 'MATCH'); assert.equal(v.b03, 'MISMATCH'); assert.equal(v.b05, 'UNVERIFIED'); assert.equal(v.f01, 'NO_PREFERENCE'); });
setPrefs(run, { sauce: '', ice: 'none' });
v = status(verdicts(run));
t('drinks: no ice', () => { assert.equal(v.d01, 'MATCH'); assert.equal(v.d02, 'MISMATCH'); assert.equal(v.d03, 'UNVERIFIED'); assert.equal(v.d04, 'MISMATCH'); });

setPrefs(run, { ice: '', patty: 'plant-based (Beyond or other vegan)' });
v = status(verdicts(run));
t('burgers: Beyond / vegan patty', () => { assert.equal(v.b06, 'MATCH'); assert.equal(v.b01, 'MISMATCH'); assert.equal(v.b02, 'UNVERIFIED'); });
setPrefs(run, { patty: 'turkey' });
v = status(verdicts(run));
t('burgers: turkey patty', () => { assert.equal(v.b04, 'MATCH'); assert.equal(v.b07, 'MATCH'); assert.equal(v.b03, 'MISMATCH'); });
setPrefs(run, { patty: '', drink: 'Coca-Cola Freestyle' });
v = status(verdicts(run));
t('drinks: Coca-Cola Freestyle', () => { assert.equal(v.d05, 'MATCH'); assert.equal(v.d01, 'MISMATCH'); assert.equal(v.d03, 'UNVERIFIED'); });
setPrefs(run, { drink: '', mac: 'yes' });
v = status(verdicts(run));
t('mac & cheese: yes / not offered / unknown', () => { assert.equal(v.m01, 'MATCH'); assert.equal(v.m03, 'NOT_OFFERED'); assert.equal(v.m04, 'UNVERIFIED'); });
setPrefs(run, { mac: 'no' });
t('mac & cheese: wanting "no" matches a place whose menu has none', () => assert.equal(status(verdicts(run)).m03, 'MATCH'));
setPrefs(run, { mac: '' });

// ---- "not offered"
setPrefs(run, { drink: 'Pepsi' });
v = status(verdicts(run));
t('not offered: Pepsi absent from a full menu reads NOT_OFFERED, never MATCH', () => assert.equal(v.d09, 'NOT_OFFERED'));
t('not offered from a diner report is ignored: stays a match where listed', () => assert.equal(v.d10, 'MATCH'));
setPrefs(run, { drink: 'Coke' });
v = status(verdicts(run));
t('not offered needs a menu source: a report saying "no Coke" stays UNVERIFIED', () => assert.equal(v.d10, 'UNVERIFIED'));
t('lineup list: Coke listed among several drinks is a MATCH', () => assert.equal(v.d09, 'MATCH'));
setPrefs(run, { drink: '7-Up' });
t('open list: a drink neither listed nor marked not offered stays UNVERIFIED', () => assert.equal(status(verdicts(run)).d09, 'UNVERIFIED'));
setPrefs(run, { drink: '', patty: 'turkey' });
v = status(verdicts(run));
t('not offered: turkey at a beef-only menu', () => { assert.equal(v.b08, 'NOT_OFFERED'); assert.equal(v.b04, 'MATCH'); });
t('not offered claim shows what the menu does list', () => {
  const b = verdicts(run).find(x => x.id === 'b08');
  assert.equal(b.claims[0].claim, 'not_offered'); assert.equal(b.claims[0].actual, 'seasoned beef');
});
setPrefs(run, { patty: '' });
t('validation: no item is both offered and not offered; only menu sources say not offered', () => {
  const probs = [...ITEMS, ...REAL_ITEMS].flatMap(notOfferedProblems);
  assert.deepEqual(probs, ['d10: "not offered" needs a menu source, has report']);
});

// safety invariant across many random preference sets
t('invariant: an item with any unknown claim or no evidence is never MATCH', () => {
  const dims = { cut: ['shoestring','thick','waffle'], texture: ['crispy','soft'], seasoning: ['none','salt only','spiced'], topping: ['none','cheese'], sauce: ['ketchup only','mustard'], ice: ['none','light'], fizz: ['still','sparkling'], bun:['plain','sesame'], cheese:['none','american'], patty:['seasoned beef','unseasoned beef','turkey','plant-based (Beyond or other vegan)'], drink:['Coke','Pepsi','Sprite','7-Up','Mountain Dew','fruit punch','sweet tea','lemonade','Hi-C','Coca-Cola Freestyle'], mac:['yes','no'] };
  for (let i = 0; i < 80; i++) {
    const p = {}; for (const [d, vals] of Object.entries(dims)) p[d] = Math.random() < 0.5 ? vals[Math.floor(Math.random()*vals.length)] : '';
    setPrefs(run, p);
    for (const x of verdicts(run)) if (x.verdict === 'MATCH') {
      assert.ok(x.evidence, x.id + ' MATCH without evidence');
      assert.ok(x.claims.every(c => c.claim === 'match'), x.id + ' MATCH with non-match claim');
    }
    for (const x of [...verdicts(run), ...verdicts(run, 'real')]) for (const c of x.claims) if (c.claim === 'not_offered') {
      assert.ok(['official', 'menu'].includes(x.evidence?.kind), x.id + ' not offered without a menu source');
      assert.notEqual(x.verdict, 'MATCH');
    }
  }
});

// ---- real data
{
  const stat = () => Object.fromEntries(verdicts(run, 'real').map(x => [x.id, x.verdict]));
  // Clear every preference first: the random invariant test above leaves some set.
  setPrefs(run, Object.fromEntries(Object.keys(DIMENSIONS).map(d => [d, ''])));
  setPrefs(run, { cut: '', texture: '', seasoning: 'none', topping: '' });
  let r = stat();
  t('real: no-salt wanted: McDonalds is only-if-you-ask, never MATCH', () => assert.equal(r.r03, 'REQUEST'));
  t('real: Five Guys is salted, so MISMATCH for no-salt', () => assert.equal(r.r01, 'MISMATCH'));
  t('real: In-N-Out never states seasoning -> UNVERIFIED not MATCH', () => assert.equal(r.r07, 'UNVERIFIED'));
  setPrefs(run, { cut: 'waffle', texture: '', seasoning: '', topping: '' });
  r = stat();
  t('real: waffle cut matches Chick-fil-A', () => { assert.equal(r.r04, 'MATCH'); assert.equal(r.r01, 'UNVERIFIED'); });
  t('real: every real item carries a source url', () => assert.ok(verdicts(run, 'real').every(x => x.evidence?.url)));
  setPrefs(run, { cut: '', seasoning: '', patty: 'turkey' });
  r = stat();
  t('real: turkey: Fatburger MATCH, Carl\'s Jr. NOT_OFFERED from its full menu, White Castle UNVERIFIED', () => {
    assert.equal(r['rb-fatburger'], 'MATCH'); assert.equal(r['rb-carlsjr'], 'NOT_OFFERED'); assert.equal(r['rb-whitecastle'], 'UNVERIFIED'); });
  setPrefs(run, { patty: '', drink: 'Pepsi' });
  r = stat();
  t('real: Pepsi: The Habit MATCH, Carl\'s Jr. NOT_OFFERED, Whataburger (2021 list) UNVERIFIED', () => {
    assert.equal(r['rd-thehabitburger'], 'MATCH'); assert.equal(r['rd-carlsjr'], 'NOT_OFFERED'); assert.equal(r['rd-whataburger'], 'UNVERIFIED'); });
  setPrefs(run, { drink: '', mac: 'yes' });
  r = stat();
  t('real: mac & cheese: Popeyes MATCH, Steak \'n Shake NOT_OFFERED (its "chili mac" is spaghetti)', () => {
    assert.equal(r['rm-popeyes'], 'MATCH'); assert.equal(r['rm-steaknshake'], 'NOT_OFFERED'); });
  t('real: datasets do not leak into each other', () => assert.ok(verdicts(run, 'demo').every(x => x.ds === 'demo')));
}
console.log(`\n${pass} tests passed`);
