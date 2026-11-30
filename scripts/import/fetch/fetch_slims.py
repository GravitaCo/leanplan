"""Weekly check: Slim Chickens UK (Ten Kites menu menus.tenkites.com/brg/slimscore) -> scripts/import/slims.py.
Terms and robots.txt: docs/data/chain-check.md."""
import os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import get, main, require_terms, run_importer

URL = 'https://menus.tenkites.com/brg/slimscore'
TERMS = {'status': 'unchecked', 'checked': '2026-11-30',
         'note': "robots.txt (menus.tenkites.com) allows /brg/; slimchickens.co.uk links no website terms we could find "
                 "and Ten Kites' own terms weren't reviewed. nutrition-db to check both and set status here"}


def run():
    require_terms(TERMS)
    body = get(URL)
    with tempfile.TemporaryDirectory() as d:
        path = os.path.join(d, 'slimscore.html')
        with open(path, 'wb') as f: f.write(body)
        return run_importer('slims.py', path)


if __name__ == '__main__':
    sys.exit(main('Slim Chickens', run))
