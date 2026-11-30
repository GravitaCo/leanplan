"""Weekly check: Nando's UK menu (the JSON nandos.co.uk/food/menu loads) -> scripts/import/nandos_web.py.
Terms and robots.txt: docs/data/chain-check.md."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import main, require_robots, require_terms, run_importer

URL = 'https://www.nandos.co.uk/food/menu/page-data/index/page-data.json'
TERMS = {'status': 'ok', 'checked': '2026-11-30',
         'note': "nandos.co.uk/nandos-terms-and-conditions: no clause against automated access to the site (the only "
                 "'automated' clauses are about prize-draw entries); robots.txt allows /food/menu/"}


def run():
    require_terms(TERMS)
    require_robots(URL)
    return run_importer('nandos_web.py', '--fetch')


if __name__ == '__main__':
    sys.exit(main("Nando's", run))
