"""The weekly chain check (.github/workflows/chain-check.yml; docs/data/chain-check.md).

  python3 scripts/import/fetch/chain_check.py <out dir>

Runs every fetch_<chain>.py (stable feeds: fetch, then the chain's importer, which rewrites its
src/core/data/chains/*.ts) and watch.py (the others: PDF links or bytes, compared with
docs/data/chain-watch.json). Writes <out>/report.md (the PR or issue body) and <out>/result.json
({failed: [chains], changed: [{chain, title, body}]}) for the workflow. Never commits, pushes,
merges or publishes: the workflow opens a PR or issues from these files.
"""
import glob, json, os, subprocess, sys
from datetime import date
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import ROOT


def run_fetchers():
    out = []
    for path in sorted(glob.glob(os.path.join(HERE, 'fetch_*.py'))):
        r = subprocess.run([sys.executable, '-I', path], cwd=ROOT, capture_output=True, text=True, timeout=900)
        line = (r.stdout.strip().splitlines() or [''])[-1]
        try:
            out.append(json.loads(line))
        except json.JSONDecodeError:
            out.append({'chain': os.path.basename(path), 'status': 'failed', 'report': (r.stdout + r.stderr)[-4000:]})
    return out


def run_watch():
    r = subprocess.run([sys.executable, '-I', os.path.join(HERE, 'watch.py')], cwd=ROOT, capture_output=True, text=True, timeout=900)
    rows = []
    for line in r.stdout.splitlines():
        try: rows.append(json.loads(line))
        except json.JSONDecodeError: pass
    if r.returncode != 0 or not rows:
        rows.append({'chain': 'watch.py', 'status': 'failed', 'report': (r.stdout + r.stderr)[-4000:]})
    return rows


def main(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    fetched, watched = run_fetchers(), run_watch()
    today = date.today().isoformat()
    md = [f'# Weekly chain check, {today}', '',
          'Automated by `.github/workflows/chain-check.yml` (docs/data/chain-check.md). It never merges or publishes: '
          'a food-data PR still needs `nutrition-accuracy` and `ship-critic`, and `npm run food:record` has already run.', '',
          '## Stable feeds (fetched and imported)', '']
    for f in fetched:
        md.append(f"### {f['chain']}: {f['status']}")
        md += ['', '```', f.get('report', '').strip()[-6000:] or '(no output)', '```', '']
    md += ['## Watched sources (not imported)', '']
    changed = []
    for w in watched:
        line = f"- **{w['chain']}**: {w['status']}"
        if w['status'] in ('skipped', 'failed'):
            line += f" ({w.get('report', '')})"
        md.append(line)
        if w['status'] in ('changed', 'new'):
            new = sorted(set(w['items']) - set(w['previous']))
            gone = sorted(set(w['previous']) - set(w['items']))
            body = '\n'.join([
                f"The weekly chain check saw a change in {w['chain']}'s published nutrition source on {today}.",
                '', 'New or changed:', *[f'- {u}' for u in new], '', 'No longer listed:', *([f'- {u}' for u in gone] or ['- (none)']), '',
                'Re-import it by hand (scripts/import), get `nutrition-accuracy` sign-off, then record the new fingerprint: '
                '`python3 scripts/import/fetch/watch.py --update` (docs/data/chain-check.md).'])
            changed.append({'chain': w['chain'], 'title': f"Chain check: {w['chain']} nutrition source changed ({w['fingerprint'][:8]})", 'body': body})
    failed = [x['chain'] for x in fetched + watched if x['status'] == 'failed']
    with open(os.path.join(out_dir, 'report.md'), 'w') as f: f.write('\n'.join(md) + '\n')
    with open(os.path.join(out_dir, 'result.json'), 'w') as f: json.dump({'failed': failed, 'changed': changed}, f, indent=1)
    print('\n'.join(md))


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
