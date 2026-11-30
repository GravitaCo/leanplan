"""Weekly check: Popeyes UK nutrition feed (the JSON popeyesuk.com/nutrition loads) -> scripts/import/popeyes.py.
Terms and robots.txt: docs/data/chain-check.md."""
import os, sys, tempfile
from datetime import date
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import get, main, require_terms, run_importer

FEED = ('https://app-allergenplatform-prod-westeurope-001.azurewebsites.net/api/recipes/get-information'
        '?pagination%5Bpage%5D=0&pagination%5BpageSize%5D=500&allergens=false&nutrition=true')
TERMS = {'status': 'unchecked', 'checked': '2026-11-30',
         'note': 'popeyesuk.com/terms-conditions is a JavaScript app and could not be read without a browser; robots.txt '
                 'allows /nutrition and the feed host has no rules. nutrition-db to read the terms and set status here. '
                 'Before enabling, popeyes.py also needs its PREVIOUS_SRC step (see the importer)'}


def run():
    require_terms(TERMS)
    body = get(FEED)
    with tempfile.TemporaryDirectory() as d:
        path = os.path.join(d, 'popeyes-feed.json')
        with open(path, 'wb') as f: f.write(body)
        return run_importer('popeyes.py', path, date.today().isoformat())


if __name__ == '__main__':
    sys.exit(main('Popeyes', run))
