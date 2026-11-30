"""Weekly check for chains with no stable feed (docs/plans/food-data-pack.md §3, decision 7): their
nutrition page's PDF links, or the PDF itself, change when they publish a new guide. Nothing is
imported: a change opens an issue for nutrition-db to re-import by hand.

  python3 scripts/import/fetch/watch.py            # JSON lines: {chain, status, fingerprint, items, previous}
  python3 scripts/import/fetch/watch.py --update   # record today's fingerprints in docs/data/chain-watch.json
                                                   # (after re-importing a chain by hand)

Fingerprint: the SHA-256 of the sorted nutrition links on the page (`links`), or of the PDF's bytes
(`pdf`). Same rules as every fetch here (common.py): honest user agent, robots.txt, terms recorded.
"""
import json, os, re, sys
from datetime import date
from urllib.parse import urljoin
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT, Skip, get, require_terms, sha256

STATE = os.path.join(ROOT, 'docs', 'data', 'chain-watch.json')
OK = lambda note: {'status': 'ok', 'checked': '2026-11-30', 'note': note}
UNCHECKED = lambda note: {'status': 'unchecked', 'checked': '2026-11-30', 'note': note}

WATCH = [
    {'chain': 'Greggs', 'mode': 'links', 'page': 'https://www.greggs.com/nutrition', 'pattern': r'nutritional-information.*\.pdf',
     'terms': OK('greggs.com/legals/terms-and-conditions: no clause against automated access; robots.txt allows /nutrition')},
    {'chain': 'Starbucks', 'mode': 'links', 'page': 'https://www.starbucks.co.uk/nutrition', 'pattern': r'AllergenBook.*\.pdf',
     'terms': OK("starbucks.co.uk/termsandconditions: the 'automated' clauses are about prize-draw entries only")},
    {'chain': 'Costa', 'mode': 'links', 'page': 'https://www.costa.co.uk/nutrition', 'pattern': r'/docs/.*(nutrition|allergen).*\.pdf',
     'terms': OK("costa.co.uk/terms-and-conditions: the 'automated' clause is about promotion entries only")},
    {'chain': 'PizzaExpress', 'mode': 'links', 'page': 'https://www.pizzaexpress.com/allergens-and-nutritionals', 'pattern': r'content-cdn\.pizzaexpress\.com/.*\.pdf',
     'terms': OK('pizzaexpress.com/terms-of-use: no clause against automated access')},
    {'chain': 'Chopstix', 'mode': 'links', 'page': 'https://chopstixnoodles.co.uk/', 'pattern': r'NUTRITIONAL.*\.pdf',
     'terms': UNCHECKED('no website terms linked from chopstixnoodles.co.uk that we could find; nutrition-db to check')},
    {'chain': 'KFC', 'mode': 'pdf', 'page': 'https://brand-uk.assets.kfc.co.uk/nutrition-allergens.pdf',
     'terms': UNCHECKED('kfc.co.uk did not answer in time on 30 Nov 2026; nutrition-db to read its terms')},
    {'chain': 'Pizza Hut', 'mode': 'links', 'page': 'https://www.pizzahut.co.uk/', 'pattern': r'(AIN|nutrition).*\.pdf',
     'terms': UNCHECKED('the dine-in booklet has no fixed page (sources.ts has no url) and pizzahut.co.uk did not answer; '
                        'nutrition-db to find the page and read the terms')},
]


def fingerprint(w):
    body = get(w['page'])
    if w['mode'] == 'pdf':
        return sha256(body), [w['page']]
    html = body.decode('utf-8', 'replace')
    links = sorted({urljoin(w['page'], h) for h in re.findall(r'href="([^"]+)"', html) if re.search(w['pattern'], h, re.I)})
    if not links:
        raise RuntimeError(f"no links matching {w['pattern']} on {w['page']}: the page changed shape")
    return sha256('\n'.join(links).encode()), links


def check(state):
    out = []
    for w in WATCH:
        prev = state.get(w['chain'])
        try:
            require_terms(w['terms'])
            fp, items = fingerprint(w)
            status = 'new' if not prev else 'unchanged' if prev['fingerprint'] == fp else 'changed'
            out.append({'chain': w['chain'], 'status': status, 'fingerprint': fp, 'items': items, 'previous': (prev or {}).get('items', [])})
        except Skip as e:
            out.append({'chain': w['chain'], 'status': 'skipped', 'report': str(e)})
        except Exception as e:  # noqa: BLE001
            out.append({'chain': w['chain'], 'status': 'failed', 'report': f'{type(e).__name__}: {e}'})
    return out


if __name__ == '__main__':
    state = json.load(open(STATE)) if os.path.exists(STATE) else {}
    results = check(state)
    if '--update' in sys.argv:
        for r in results:
            if r['status'] in ('new', 'changed'):
                state[r['chain']] = {'fingerprint': r['fingerprint'], 'items': r['items'], 'recorded': date.today().isoformat()}
        with open(STATE, 'w') as f: f.write(json.dumps(state, indent=1, sort_keys=True) + '\n')
    for r in results: print(json.dumps(r))
