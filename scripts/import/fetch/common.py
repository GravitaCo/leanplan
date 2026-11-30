"""Shared rules for the weekly chain check (docs/plans/food-data-pack.md §3, docs/data/chain-check.md).

Every fetch here follows compliance register item 50(d):
- an honest user agent naming the Tilo check, never a browser's;
- robots.txt is read first and a disallowed path is skipped;
- a chain whose terms forbid automated access (or that blocks us) is never fetched; a chain whose
  terms nobody has checked yet isn't either (TERMS status 'unchecked');
- never get around a block, challenge or rate limit: any 401, 403 or 429 stops that chain (reported
  as skipped, blocked), including one the importer's own fetch meets;
- a redirect to another host is never followed (its robots.txt hasn't been read); a redirect on the
  same host is re-checked against robots.txt;
- robots.txt: a 4xx means no rules (allowed), except 401/403; a 5xx or no answer means disallow
  (RFC 9309 §2.3.1.4);
- once a week per chain, the nutrition figures only.
Python 3 standard library only.
"""
import hashlib, json, os, re, subprocess, sys, urllib.error, urllib.request, urllib.robotparser
from urllib.parse import urlsplit

UA = 'TiloChainCheck/1.0 (+https://www.tilo.fit; weekly nutrition check)'
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
MAX_BYTES = 30 * 1024 * 1024
# the status a chain's terms must have before anything is fetched from it
TERMS_OK = 'ok'


class Skip(Exception):
    """Not fetched, on purpose (robots.txt, terms, a block): reported, never a failure."""


def require_terms(terms):
    """terms: {'status': 'ok' | 'unchecked' | 'restricts' | 'forbids' | 'blocked', 'checked', 'note'}."""
    if terms.get('status') != TERMS_OK:
        raise Skip(f"terms {terms.get('status')}: {terms.get('note', '')}".strip())


class SameHostRedirects(urllib.request.HTTPRedirectHandler):
    """Follows a redirect only to the same scheme and host, and only where robots.txt allows it."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        a, b = urlsplit(req.full_url), urlsplit(newurl)
        if (a.scheme, a.netloc) != (b.scheme, b.netloc):
            raise Skip(f'{req.full_url} redirects to another host ({b.netloc}): not followed')
        require_robots(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class NoRedirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, 'redirect not followed', headers, fp)


_open = urllib.request.build_opener(SameHostRedirects).open
_open_robots = urllib.request.build_opener(NoRedirects).open

_robots = {}
def require_robots(url):
    """Raises Skip unless robots.txt lets our user agent fetch `url`. Per RFC 9309: a 4xx (but 401/403)
    means no rules; a 5xx, a redirect away, or no answer means disallow; 401/403 is a block."""
    p = urlsplit(url)
    base = f'{p.scheme}://{p.netloc}'
    if base not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            with _open_robots(urllib.request.Request(base + '/robots.txt', headers={'User-Agent': UA}), timeout=30) as r:
                rp.parse(r.read(512 * 1024).decode('utf-8', 'replace').splitlines())
        except urllib.error.HTTPError as e:
            if 400 <= e.code < 500 and e.code not in (401, 403):
                rp.allow_all = True  # no robots.txt: allowed
            else:
                rp.disallow_all = True  # 5xx, 401/403 or a redirect: treat as disallowed
        except (urllib.error.URLError, OSError):
            rp.disallow_all = True  # unreachable: disallowed
        _robots[base] = rp
    if not _robots[base].can_fetch(UA, url):
        raise Skip(f'robots.txt disallows {url} (or could not be read)')


def get(url, max_bytes=MAX_BYTES):
    """GET with our user agent; robots.txt first; a block stops the chain (Skip), never retried."""
    require_robots(url)
    try:
        with _open(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
            body = r.read(max_bytes + 1)
    except urllib.error.HTTPError as e:
        if e.code in (401, 403, 429):
            raise Skip(f'{url} answered {e.code}: blocked or rate-limited, not retried')
        raise
    if len(body) > max_bytes:
        raise RuntimeError(f'{url} is over {max_bytes} bytes')
    return body


def sha256(b):
    return hashlib.sha256(b).hexdigest()


BLOCKED = re.compile(r'returned error: (401|403|429)\b|HTTP Error (401|403|429)\b')


def run_importer(script, *args):
    """Runs an importer from the repo root, isolated (-I); returns its printed report. A 401/403/429
    from the importer's own fetch (curl --fail's message) is a block: Skip, not a failure."""
    r = subprocess.run([sys.executable, '-I', os.path.join('scripts', 'import', script), *args], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        m = BLOCKED.search(r.stdout + r.stderr)
        if m:
            raise Skip(f'blocked: {script} was answered {m.group(1) or m.group(2)}, not retried')
        raise RuntimeError(f'{script} failed:\n{r.stdout[-4000:]}\n{r.stderr[-4000:]}')
    return r.stdout


def main(name, run):
    """A fetch_<chain>.py entry point: prints a JSON line {chain, status, report} for chain_check.py.
    Exit 0 when imported or skipped, 1 when it failed."""
    try:
        report = run()
        out = {'chain': name, 'status': 'imported', 'report': report}
    except Skip as e:
        out = {'chain': name, 'status': 'skipped (blocked)' if 'blocked' in str(e) else 'skipped', 'report': str(e)}
    except Exception as e:  # noqa: BLE001 - every failure becomes an issue
        out = {'chain': name, 'status': 'failed', 'report': f'{type(e).__name__}: {e}'}
    print(json.dumps(out))
    return 1 if out['status'] == 'failed' else 0
