"""The weekly chain check (.github/workflows/chain-check.yml; docs/data/chain-check.md).

  python3 scripts/import/fetch/chain_check.py <out dir>
  python3 scripts/import/fetch/chain_check.py --finish <out dir> <data changed: true|false> <checks: ok|failed|skipped>

Runs every fetch_<chain>.py (stable feeds: fetch, then the chain's importer, which rewrites its
src/core/data/chains/*.ts) and watch.py (the others: PDF links or bytes, compared with
docs/data/chain-watch.json). Writes <out>/report.md (the PR or issue body) and <out>/result.json
({failed: [chains], changed: [{chain, title, body}]}). --finish then writes the PR body and the
issues (issues.json) that the workflow's second job posts as they are. Fetched text only ever goes
into code spans or fenced blocks, with @ mentions broken. Never commits, pushes, merges or publishes.
"""
import glob, json, os, re, subprocess, sys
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


# ───────────────────────── safe Markdown for PR and issue bodies ─────────────────────────
# Everything fetched (item names, URLs, importer output) is untrusted: it goes into code spans or
# fenced blocks, and any @ is broken with a zero-width space so it can't mention anyone.
ZWSP = '​'


def defang(text):
    return str(text).replace('@', '@' + ZWSP)


def code(text):
    """An inline code span that the text can't close."""
    t = defang(text).replace('\n', ' ')
    run = max((len(m) for m in re.findall(r'`+', t)), default=0)
    tick = '`' * (run + 1)
    return f'{tick} {t} {tick}'


def block(text):
    """A fenced block longer than any backtick run inside it."""
    t = defang(text)
    run = max((len(m) for m in re.findall(r'`+', t)), default=0)
    fence = '`' * max(3, run + 1)
    return f'{fence}text\n{t}\n{fence}'


def main(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    fetched, watched = run_fetchers(), run_watch()
    today = date.today().isoformat()
    md = [f'# Weekly chain check, {today}', '',
          'Automated by `.github/workflows/chain-check.yml` (docs/data/chain-check.md). It never merges or publishes: '
          'a food-data PR still needs `nutrition-accuracy` and `ship-critic`, and `npm run food:record` has already run.', '',
          '## Stable feeds (fetched and imported)', '']
    for f in fetched:
        md += [f"### {f['chain']}: {f['status']}", '', block(f.get('report', '').strip()[-6000:] or '(no output)'), '']
    md += ['## Watched sources (not imported)', '']
    changed = []
    for w in watched:
        line = f"- **{w['chain']}**: {w['status']}"
        if w['status'] in ('skipped', 'failed'):
            line += f" {code(w.get('report', ''))}"
        md.append(line)
        if w['status'] in ('changed', 'new'):
            new = sorted(set(w['items']) - set(w['previous']))
            gone = sorted(set(w['previous']) - set(w['items']))
            body = '\n'.join([
                f"The weekly chain check saw a change in {w['chain']}'s published nutrition source on {today}.",
                '', 'New or changed:', *[f'- {code(u)}' for u in new], '', 'No longer listed:', *([f'- {code(u)}' for u in gone] or ['- (none)']), '',
                'Re-import it by hand (scripts/import), get `nutrition-accuracy` sign-off, then record the new fingerprint: '
                '`python3 scripts/import/fetch/watch.py --update` (docs/data/chain-check.md).'])
            changed.append({'chain': w['chain'], 'title': f"Chain check: {w['chain']} nutrition source changed ({w['fingerprint'][:8]})", 'body': body})
    failed = [x['chain'] for x in fetched + watched if x['status'] == 'failed']
    with open(os.path.join(out_dir, 'report.md'), 'w') as f: f.write('\n'.join(md) + '\n')
    with open(os.path.join(out_dir, 'result.json'), 'w') as f: json.dump({'failed': failed, 'changed': changed}, f, indent=1)
    print('\n'.join(md))


def finish(out_dir, data_changed, checks):
    """The files job 2 posts as they are (it runs no repo code): pr.md and pr-title.txt when there's a
    patch to propose, and issues.json [{title, body}] for failures and changed guides."""
    today = date.today().isoformat()
    result = json.load(open(os.path.join(out_dir, 'result.json'))) if os.path.exists(os.path.join(out_dir, 'result.json')) else None
    report = open(os.path.join(out_dir, 'report.md')).read() if os.path.exists(os.path.join(out_dir, 'report.md')) else ''
    log_path = os.path.join(out_dir, 'checks.log')
    log = open(log_path, errors='replace').read()[-15000:] if os.path.exists(log_path) else ''
    issues = []
    if data_changed and checks == 'ok':
        with open(os.path.join(out_dir, 'pr-title.txt'), 'w') as f: f.write(f'Weekly chain check {today}: food data changes\n')
        with open(os.path.join(out_dir, 'pr.md'), 'w') as f:
            f.write(report + '\nfood:record, check:foods, check:pack and npm test passed in the workflow. A PR opened with '
                    "GITHUB_TOKEN doesn't trigger checks.yml, so push any fix to this branch to run them again.\n")
    failed = (result or {}).get('failed', [])
    if result is None or failed or checks == 'failed':
        parts = [f"The weekly chain check didn't finish cleanly on {today}."]
        if failed: parts += ['', 'Failed: ' + ', '.join(code(x) for x in failed)]
        if checks == 'failed': parts += ['', 'The imported data failed food:record, check:foods, check:pack or the tests: no PR was opened.']
        if log: parts += ['', block(log)]
        if report: parts += ['', report]
        issues.append({'title': f'Chain check failed: {today}', 'body': '\n'.join(parts)})
    for c in (result or {}).get('changed', []):
        issues.append({'title': c['title'], 'body': c['body']})
    with open(os.path.join(out_dir, 'issues.json'), 'w') as f: json.dump(issues, f, indent=1)


if __name__ == '__main__':
    if len(sys.argv) == 2: main(sys.argv[1])
    elif len(sys.argv) == 5 and sys.argv[1] == '--finish': finish(sys.argv[2], sys.argv[3] == 'true', sys.argv[4])
    else: sys.exit(__doc__)
