"""Weekly check: Pret A Manger UK menu (pret.co.uk category pages) -> scripts/import/pret_web.py.
Terms and robots.txt: docs/data/chain-check.md."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import main, require_robots, require_terms, run_importer

URL = 'https://www.pret.co.uk/en-GB/products/categories/hot-drinks'
TERMS = {'status': 'restricts', 'checked': '2026-11-30',
         'note': 'pret.co.uk/en-GB/terms-and-conditions 7.2: "None of the content may be downloaded, copied, reproduced, '
                 'transmitted, stored ... without our prior written consent", personal non-commercial use only. Not '
                 'fetched automatically until nutrition-db (and the solicitor, register item 6) say otherwise'}


def run():
    require_terms(TERMS)
    require_robots(URL)
    return run_importer('pret_web.py', '--fetch')


if __name__ == '__main__':
    sys.exit(main('Pret', run))
