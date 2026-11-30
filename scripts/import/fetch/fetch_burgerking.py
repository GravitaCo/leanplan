"""Weekly check: Burger King UK menu (the public Sanity dataset burgerking.co.uk reads) ->
scripts/import/burgerking_web.py. Terms and robots.txt: docs/data/chain-check.md."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import main, require_robots, require_terms, run_importer

URL = 'https://czqk28jt.apicdn.sanity.io/v2021-10-21/data/query/prod_bk_gb'
TERMS = {'status': 'unchecked', 'checked': '2026-11-30',
         'note': 'burgerking.co.uk is a JavaScript app; its terms could not be read without a browser. nutrition-db to '
                 'read them and set status ok (or forbids) here and in docs/data/chain-check.md'}


def run():
    require_terms(TERMS)
    require_robots(URL)
    return run_importer('burgerking_web.py', '--fetch')


if __name__ == '__main__':
    sys.exit(main('Burger King', run))
