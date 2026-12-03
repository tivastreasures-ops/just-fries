"""Turn research/group-*.json into seed-real-menus.js (run: python3 tools/build_real.py). Only official claims become data; not-offered needs a menu URL."""
import os, json, glob, re, sys
READ = '2026-12-03'
PLACE = {"McDonald's": "McDonald's (US)", "Wendy's": "Wendy's (US)", "In-N-Out": "In-N-Out Burger", "The Habit": "The Habit Burger Grill",
         "Sonic": "Sonic Drive-In"}
DRINKS = ['Coke', 'Pepsi', 'Sprite', '7-Up', 'Mountain Dew', 'fruit punch', 'sweet tea', 'lemonade', 'Hi-C', 'Coca-Cola Freestyle']
CUTS = {'shoestring', 'standard', 'thick', 'waffle', 'crinkle'}
SEAS = {'none', 'salt only', 'spiced'}
TOPS = {'none', 'cheese', 'chili'}
log = []
def U(v):
    m = re.search(r'https://[^\s"()]+', v or ''); return m.group(0).rstrip('.,;') if m else ''
def off(x): return isinstance(x, dict) and x.get('kind') == 'official' and bool(U(x.get('url')) or U(x.get('menu_url')))
def offno(x): return isinstance(x, dict) and x.get('kind') == 'official' and bool(U(x.get('menu_url')))
# Review fixes (2026-12-03): location-only drink lists can't say "not offered" for a chain; stale seasoning wording dropped.
FIX_NO_DRINK_ABSENCE = {"IHOP": "Drinks page showed one store (Council Bluffs, IA), so nothing is marked not offered.",
                        "Steak 'n Shake": "Drinks list is one store's online menu (Orlando), so nothing is marked not offered."}
ALREADY_IN_SEED = {('Five Guys', 0), ('Five Guys', 1), ("McDonald's (US)", 0), ('Chick-fil-A', 0), ("Wendy's (US)", 0), ('Shake Shack', 0), ('In-N-Out Burger', 0)}
FIX_MAC_ABSENCE_UNKNOWN = {"Sonic Drive-In": "Cited page was the site map, not a menu; Sonic has sold mac & cheese bites as limited items.", "Culver's": "Culver's has offered a seasonal Cheese & Mac; an allergen guide can't show it is never offered."}
FIX_SWEET_TEA_UNKNOWN = {"The Habit Burger Grill"}  # only a flavored Brisk tea is sweetened; brewed teas unsweetened
FIX_SEASONING_UNKNOWN = {"Cracker Barrel": "Only a ~2022 store menu said 'seasoned'; the current page doesn't, so seasoning is unknown."}
def q(s, n=160):
    s = re.sub(r'\s+', ' ', str(s or '')).strip()
    return (s[:n-1] + '…') if len(s) > n else s
def slug(s): return re.sub(r'[^a-z0-9]+', '', s.lower())[:14]
out = []
chains = []
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for f in sorted(glob.glob(os.path.join(ROOT, 'research', 'group-*.json'))):
    chains += json.loads(open(f).read().replace('"http://', '"https://'))
seen = set()
for c in chains:
    name = c['chain'].strip()
    if name in seen: continue
    seen.add(name)
    place = PLACE.get(name, name)
    for part in ('burger',):
        for k, x in c.get(part, {}).items():
            if isinstance(x, dict): x['url'] = U(x.get('url')) or U(x.get('menu_url')); x['menu_url'] = U(x.get('menu_url'))
    for k, x in c.get('drinks', {}).items():
        if isinstance(x, dict): x['url'] = U(x.get('url'))
    if isinstance(c.get('mac'), dict): c['mac']['url'] = U(c['mac'].get('url')) or U(c['mac'].get('menu_url')); c['mac']['menu_url'] = U(c['mac'].get('menu_url'))
    if name in FIX_SEASONING_UNKNOWN: c['burger']['beef']['seasoned'] = 'unknown'; log.append(name + ': ' + FIX_SEASONING_UNKNOWN[name])
    extra_drink_note = FIX_NO_DRINK_ABSENCE.get(name, '')
    if name in FIX_SWEET_TEA_UNKNOWN: c['drinks']['sweet tea']['status'] = 'unknown'
    s = slug(name)
    if c.get('still_in_business') is False:
        log.append(f'{name}: not in business, skipped'); continue
    # ---- burger patties
    b = c.get('burger', {}); claims, no, notes, urls, menus = [], [], [], [], []
    beef = b.get('beef', {})
    if off(beef) and beef.get('status') == 'offered':
        v = {'yes': 'seasoned beef', 'no': 'unseasoned beef'}.get(beef.get('seasoned'))
        if beef.get('seasoned_kind') and beef.get('seasoned_kind') != 'official':
            log.append(f'{name}: seasoning only from {beef.get("seasoned_kind")} source, left unknown'); v = None
        if v: claims.append(v); notes.append(f"Beef ({beef.get('product') or 'burger'}): {'seasoned' if v=='seasoned beef' else 'no seasoning listed'}: \"{q(beef.get('quote'),120)}\""); urls.append(beef['url'])
        else: notes.append(f"Beef burgers are sold, but whether the patty is seasoned is not stated."); urls.append(beef['url']); log.append(f'{name}: beef seasoning unknown')
    elif beef.get('status') == 'not_offered' and offno(beef):
        no += ['seasoned beef', 'unseasoned beef']; menus.append(beef['menu_url']); notes.append('No beef burger on the full menu read.')
    for key, val, lab in (('turkey', 'turkey', 'Turkey'), ('plant', 'plant-based (Beyond or other vegan)', 'Plant-based')):
        x = b.get(key, {})
        if x.get('status') == 'offered' and off(x):
            claims.append(val); urls.append(x['url']); notes.append(f"{lab}: {q(x.get('product'),60)}.")
        elif x.get('status') == 'not_offered' and offno(x):
            no.append(val); menus.append(x['menu_url']); notes.append(f'{lab}: not on the full menu read.')
        elif x.get('status') in ('offered', 'not_offered'):
            log.append(f'{name}: {key} {x.get("status")} dropped (kind={x.get("kind")}, menu_url={bool(x.get("menu_url"))})')
    if claims or no:
        it = {'id': f'rb-{s}', 'cat': 'burger', 'name': 'Burger patties', 'place': place, 'claims': {'patty': claims} if claims else {},
              'openList': True, 'evidence': {'kind': 'official', 'checked': READ, 'url': (urls + menus)[0], 'note': ' '.join(notes) + ' Menus vary by location.'}}
        if no: it['notOffered'] = {'patty': no}; it['evidence']['menuUrl'] = menus[0]
        out.append(it)
    else: log.append(f'{name}: no official burger facts')
    # ---- drinks
    d = c.get('drinks', {}); have, nod, durls = [], [], []
    mu = '' if extra_drink_note else U(d.get('_menu_url'))
    for k in DRINKS:
        x = d.get(k, {})
        if x.get('status') == 'offered' and x.get('kind') == 'official' and (x['url'] or mu): have.append(k); durls.append(x['url'] or mu)
        elif x.get('status') == 'not_offered' and x.get('kind') == 'official' and mu: nod.append(k)
        elif x.get('status') == 'not_offered': log.append(f'{name}: drink {k} not_offered dropped (kind={x.get("kind")}, menu={bool(mu)})')
        elif x.get('status') == 'offered': log.append(f'{name}: drink {k} offered but not official, dropped')
    if have or nod:
        note = (f"Official menu lists: {', '.join(have)}." if have else '') + (f" Not on the full drinks list read: {', '.join(nod)}." if nod else '')
        note += ' Fountain drinks vary by location.' + (' ' + extra_drink_note if extra_drink_note else '') + (f" {q(d.get('_note'),140)}" if d.get('_note') else '')
        it = {'id': f'rd-{s}', 'cat': 'drink', 'name': 'Fountain drinks', 'place': place, 'claims': {'drink': have} if have else {},
              'openList': True, 'evidence': {'kind': 'official', 'checked': READ, 'url': (durls or [mu])[0], 'note': note.strip()}}
        if nod: it['notOffered'] = {'drink': nod}; it['evidence']['menuUrl'] = mu
        out.append(it)
    else: log.append(f'{name}: no official drink facts')
    # ---- mac
    m = c.get('mac', {})
    if m.get('status') == 'yes' and off(m):
        out.append({'id': f'rm-{s}', 'cat': 'mac', 'name': re.split(r' [(]|;', m.get('product') or 'Mac & cheese')[0].strip(), 'place': place, 'claims': {'mac': 'yes'},
                    'evidence': {'kind': 'official', 'checked': READ, 'url': m['url'], 'note': f"Official menu: \"{q(m.get('quote'),120)}\". Sides vary by location."}})
    elif m.get('status') == 'no' and offno(m) and place not in FIX_MAC_ABSENCE_UNKNOWN:
        out.append({'id': f'rm-{s}', 'cat': 'mac', 'name': 'Mac & cheese', 'place': place, 'claims': {'mac': 'no'}, 'notOffered': {'mac': ['yes']},
                    'evidence': {'kind': 'official', 'checked': READ, 'url': m['url'], 'menuUrl': m['menu_url'], 'note': 'Not on the full menu read. ' + q(m.get('note'), 120)}})
    else: log.append(f'{name}: mac {m.get("status")} (kind={m.get("kind")}) left unknown')
    # ---- fries (skip the ones already in seed-data.js as r01-r07)
    for i, fr in enumerate(c.get('fries') or []):
        if not off(fr): continue
        if (place, i) in ALREADY_IN_SEED: continue
        fr['url'] = U(fr.get('url'))
        cl = {}
        if fr.get('cut') in CUTS: cl['cut'] = fr['cut']
        if fr.get('seasoning') in SEAS: cl['seasoning'] = fr['seasoning']
        if fr.get('topping') in TOPS: cl['topping'] = fr['topping']
        if not cl: continue
        out.append({'id': f'rf-{s}{i}', 'cat': 'fries', 'name': q(fr.get('name') or 'Fries', 50), 'place': place, 'claims': cl,
                    'evidence': {'kind': 'official', 'checked': READ, 'url': fr['url'], 'note': f"Official page: \"{q(fr.get('quote'),140)}\". Fryer sharing not stated."}})
js = ('// GENERATED from the 2026-12-03 menu research (restaurants\' own pages only). Edit the research, not this file.\n'
      '// Every item is official; "notOffered" only where the full menu page (evidence.menuUrl) was read.\n'
      'export const REAL_MENU_ITEMS = ' + json.dumps(out, indent=1, ensure_ascii=False) + ';\n')
open(os.path.join(ROOT, 'seed-real-menus.js'), 'w').write(js)
print(len(out), 'items from', len(seen), 'chains')
print('\n'.join(log))
