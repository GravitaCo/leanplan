"""Weekly check: Toby Carvery (Mitchells & Butlers' allergen guide, allergens.mbplc.io) -> scripts/import/toby.py.
Terms and robots.txt: docs/data/chain-check.md."""
import gzip, os, sys, tempfile
from datetime import date
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import get, main, require_terms, run_importer

URL = 'https://allergens.mbplc.io/AllergenGuideTobyEstate.html'
TERMS = {'status': 'blocked', 'checked': '2026-11-30',
         'note': 'the guide and tobycarvery.co.uk answer 403 to an honest user agent: a block we never get around. '
                 'Imported by hand only'}


def run():
    require_terms(TERMS)
    body = get(URL)
    with tempfile.TemporaryDirectory() as d:
        path = os.path.join(d, f'TobyCarvery-UK-allergen-guide-{date.today().isoformat()}.html.gz')
        with open(path, 'wb') as f: f.write(gzip.compress(body))
        return run_importer('toby.py', path)


if __name__ == '__main__':
    sys.exit(main('Toby Carvery', run))
