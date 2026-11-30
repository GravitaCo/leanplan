"""Weekly check: Caffè Nero GB nutrition guide (PDF) -> scripts/import/caffenero.py.
Terms and robots.txt: docs/data/chain-check.md."""
import os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import get, main, require_terms, run_importer

URL = 'https://caffenerowebsite.blob.core.windows.net/production/data/menus/caffenero_nutrition_allergens-en_GB.pdf'
TERMS = {'status': 'forbids', 'checked': '2026-11-30',
         'note': 'caffenero.com/uk/legal/website-terms-of-use (Nov 2026) s.10.1: "You shall not conduct, facilitate, '
                 'authorise or permit any text or data mining or web scraping in relation to our Site". Never fetched '
                 'automatically; imported by hand from the guide'}


def run():
    require_terms(TERMS)
    body = get(URL)
    with tempfile.TemporaryDirectory() as d:
        path = os.path.join(d, 'caffenero_nutrition_allergens-en_GB.pdf')
        with open(path, 'wb') as f: f.write(body)
        return run_importer('caffenero.py', path)


if __name__ == '__main__':
    sys.exit(main('Caffè Nero', run))
