#!/usr/bin/env python3
"""Bounded concurrent, byte-for-byte public release verification; no credentials."""
import concurrent.futures
import hashlib
import itertools
import json
import os
import pathlib
import re
import sys
import threading
import time
import unittest
import urllib.request

BASE = "https://nevisaresearch.ir/"
WORKERS = 3
BATCH_SIZE = 128
# Distinguish maintenance traffic from human visitors in the host access logs.
MONITOR_AGENT = 'NevisaDaneshbanMonitor/1.0'


def batches(items, size=BATCH_SIZE):
    if not 1 <= size <= BATCH_SIZE:
        raise ValueError('Invalid batch size')
    iterator = iter(items)
    while chunk := list(itertools.islice(iterator, size)):
        yield chunk

def verify_rounds(targets, check, *, workers=WORKERS, attempts=3, pause=time.sleep, report=print):
    if not 1 <= workers <= WORKERS or not 1 <= attempts <= 3:
        raise ValueError("Invalid bounded verification configuration")
    pending = dict(targets)
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        for attempt in range(attempts):
            failed = {}
            def run(item):
                route, path = item
                try:
                    return route, path, check(route, path)
                except Exception as exc:
                    return route, path, type(exc).__name__
            for batch in batches(pending.items()):
                for route, path, reason in pool.map(run, batch):
                    if reason is not None:
                        failed[route] = path
                        report("Verification failed: " + (route or "/") + " " + str(reason))
            if not failed:
                return {}
            pending = failed
            if attempt + 1 < attempts:
                pause(5)
    return pending

AUTHOR_SLUGS = ("author-nader-ebrahimi", "author-ali-safaei-haeri")


def seo_pages_from_entries(entries):
    """Single allowlist for deployment and both public checks; reject conflicting routes."""
    if not isinstance(entries, list):
        raise ValueError("Invalid SEO page manifest")
    ids, slugs, pages = set(), set(AUTHOR_SLUGS), []
    for entry in entries:
        if not isinstance(entry, dict):
            raise ValueError("Invalid SEO page entry")
        book_id, slug = entry.get("id"), entry.get("slug")
        if (not isinstance(book_id, str) or not re.fullmatch(r"book-[0-9]+", book_id)
                or book_id in ids or not isinstance(slug, str)
                or not re.fullmatch(r"[a-z0-9-]+", slug) or slug in slugs):
            raise ValueError("Invalid or conflicting SEO page entry")
        ids.add(book_id)
        slugs.add(slug)
        pages.append("library-" + slug + ".html")
    return pages + ["library-" + slug + ".html" for slug in AUTHOR_SLUGS]


# Additional public, immutable-at-build metadata. Included in both HTTPS
# comparisons and the same explicit list used for publication.
RESEARCH = ['data/catalog-e.json', 'data/catalog-m.json', 'data/catalog-s.json',
            'data/tanzil.txt', 'data/concordance.json',
            'data/law-index.json', 'data/reading-search.json']

def seo_pages():
    entries = json.loads(pathlib.Path("data/library-seo.json").read_text(encoding="utf-8"))["entries"]
    articles = json.loads(pathlib.Path(".github/scripts/publications.json").read_text(encoding="utf-8"))["articles"]
    slugs = [item["slug"] for item in articles]
    if (not slugs or any(not re.fullmatch(r"paper-[a-z0-9-]+", slug) for slug in slugs)
            or len(set(slugs)) != len(slugs)):
        raise ValueError("Invalid publication slugs")
    topics = json.loads(pathlib.Path(".github/scripts/online-sources.json").read_text(encoding="utf-8"))["categories"]
    if not isinstance(topics, dict) or not topics or not all(re.fullmatch(r"[a-z]{1,32}", key) for key in topics):
        raise ValueError("Invalid subject page manifest")
    guides = ["sources.html"] + ["sources-" + key + ".html" for key in topics]
    return seo_pages_from_entries(entries) + [slug + ".html" for slug in slugs] + guides + RESEARCH

BOOKS = ["book-do-qarn-sokut.html", "book-symphony-of-the-dead.html", "book-shohar-e-ahu-khanom.html",
         "book-one-hundred-years-of-solitude.html", "book-constitutional-history-iran-1.html",
         "book-constitutional-history-iran-2.html"]
VISITOR = ["academy.html", "bookshop.html", "library.html", "publications.html", "meisam-shoaib.html",
           "reza-mollazadeh-yamchi.html", "arabic-research-iraq.html",
           "research-training.html", "translation-editing.html", "research-support.html",
           "educational-products.html"] + BOOKS
DISCOVERY_FILES = ["robots.txt", "sitemap.xml"]
ASSETS = ["data/content.js", "data/shop.js", "data/discovery.js"]
SAMPLES = ["samples/Bay-Lesson-01A-Haqiqat-al-Bay-v4.pptx",
           "samples/Bay-Lesson-01B-Ijab-Qabul.pptx", "samples/book-do-qarn-sokut-preview.pdf", "samples/book-do-qarn-sokut-cover.jpg",
           "samples/book-symphony-of-the-dead-preview.pdf", "samples/book-symphony-of-the-dead-cover.jpg",
           "samples/book-shohar-e-ahu-khanom-preview.pdf", "samples/book-shohar-e-ahu-khanom-cover.jpg"]

def asset_version(data):
    return hashlib.sha1(("blob " + str(len(data))).encode() + bytes([0]) + data).hexdigest()[:12]

def targets_for(mode):
    pages = VISITOR + seo_pages()
    if mode == "release":
        sha = os.environ["GITHUB_SHA"]
        if not re.fullmatch(r"[a-f0-9]{40}", sha):
            raise ValueError("Invalid release SHA")
        paths = ["index.html"] + ASSETS + pages + DISCOVERY_FILES + SAMPLES
        return {("" if p == "index.html" else p) + "?release=" + sha: p for p in paths}
    if mode == "ordinary":
        targets = {"": "index.html", **{p: p for p in pages + DISCOVERY_FILES}}
        for p in RESEARCH:
            if p in pages:
                targets[p + "?v=" + asset_version(pathlib.Path(p).read_bytes())] = p
        for p in ASSETS:
            data = pathlib.Path(p).read_bytes()
            version = asset_version(data)
            targets[p + "?v=" + version] = p
        return targets
    raise ValueError("Unknown mode")

def preverified_guides(paths, sha, *, fetch=urllib.request.urlopen, budget=140):
    """Avoid FTPS reads for guides already byte-matched over fresh HTTPS.
    Any error, redirect, timeout, missing file or ambiguity falls back to FTPS.
    Both full post-deploy passes still run independently.
    """
    if not re.fullmatch(r"[a-f0-9]{40}", sha):
        raise ValueError("Invalid release SHA")
    deadline = time.monotonic() + budget
    def match(path):
        if time.monotonic() >= deadline or not re.fullmatch(r"(?:library|paper)-[a-z0-9-]+\.html",path):
            return None
        url = BASE + path + "?preflight=" + sha
        request = urllib.request.Request(url, headers={"Cache-Control":"no-cache","User-Agent":MONITOR_AGENT+" (preflight)"})
        try:
            expected = pathlib.Path(path).read_bytes()
            if not expected or len(expected) > 1024*1024:
                return None
            with fetch(request,timeout=7) as response:
                if response.status==200 and response.url==url and response.read(len(expected)+1)==expected:
                    return path
        except Exception:
            pass
        return None
    matched = set()
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for batch in batches(paths, size=WORKERS * 4):
            if time.monotonic() >= deadline:
                break
            matched.update(path for path in pool.map(match, batch) if path)
    return matched

def identical_streams(expected, actual, chunk_size=64 * 1024):
    """Compare every byte, with constant memory and no arbitrary response-size cap."""
    if not 1 <= chunk_size <= 1024 * 1024:
        raise ValueError("Invalid verification chunk size")
    while True:
        chunk = expected.read(chunk_size)
        if not chunk:
            return actual.read(1) == b""
        if actual.read(len(chunk)) != chunk:
            return False


def run(mode):
    targets = targets_for(mode)
    headers = {"Cache-Control": "no-cache", "User-Agent": MONITOR_AGENT+" (release)"} if mode == "release" else {
        "User-Agent": MONITOR_AGENT+" (ordinary)"}
    def check(route, path):
        req = urllib.request.Request(BASE + route, headers=headers)
        with pathlib.Path(path).open("rb") as expected, urllib.request.urlopen(req, timeout=12) as response:
            if response.status != 200 or not identical_streams(expected, response):
                return "status or byte mismatch; Age=" + response.headers.get("Age", "none")
        return None
    failed = verify_rounds(targets, check, report=lambda message: print(message, flush=True))
    if failed:
        print("Public verification incomplete: " + ", ".join(failed), flush=True)
        return 1
    print("Verified " + str(len(targets)) + " " + mode + " URLs byte-for-byte.", flush=True)
    return 0

class VerificationTests(unittest.TestCase):
    def test_cpanel_fallback(self):
        import subprocess
        result = subprocess.run([sys.executable, ".github/scripts/cpanel-publish.py", "--test"],
                                capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_release_and_ordinary_cover_published_service_and_discovery_files(self):
        from unittest.mock import patch
        sha = "a" * 40
        required = {"research-training.html", "translation-editing.html",
                    "research-support.html", "educational-products.html", "robots.txt", "sitemap.xml"}
        decks = {"samples/Bay-Lesson-01A-Haqiqat-al-Bay-v4.pptx", "samples/Bay-Lesson-01B-Ijab-Qabul.pptx"}
        with patch(__name__ + ".seo_pages", return_value=["library-fixture.html"]), \
             patch.dict(os.environ, {"GITHUB_SHA": sha}), \
             patch.object(pathlib.Path, "read_bytes", return_value=b"fixture"):
            release = targets_for("release")
            ordinary = targets_for("ordinary")
        for p in required:
            self.assertEqual(release[p + "?release=" + sha], p)
            self.assertEqual(ordinary[p], p)
        for p in decks:
            self.assertEqual(release[p + "?release=" + sha], p)
        self.assertEqual(len(release), len(set(release.values())))

    def test_ten_thousand_routes_with_no_silent_skip(self):
        entries = [{"id": "book-" + str(i), "slug": "fixture-" + str(i)}
                   for i in range(1, 10001)]
        pages = seo_pages_from_entries(entries)
        self.assertEqual(len(pages), 10002)
        self.assertEqual(len(set(pages)), 10002)
        self.assertEqual(pages[-2:], ["library-" + slug + ".html" for slug in AUTHOR_SLUGS])
        seen = set()
        def check(route, path):
            seen.add(route)
            return "mismatch" if route == pages[8000] else None
        failed = verify_rounds({p: p for p in pages}, check, attempts=1, report=lambda _: None)
        self.assertEqual(seen, set(pages))
        self.assertEqual(failed, {pages[8000]: pages[8000]})
        self.assertTrue(all(len(b) <= BATCH_SIZE for b in batches(pages)))
        self.assertEqual(sum(len(b) for b in batches(pages)), len(pages))
        for bad in [{"id": "book-1", "slug": "fresh"},
                    {"id": "book-10001", "slug": "fixture-1"},
                    {"id": "book-10001", "slug": AUTHOR_SLUGS[0]},
                    {"id": "book-10001", "slug": "../index"},
                    {"id": "invalid", "slug": "fresh"}]:
            with self.assertRaises(ValueError):
                seo_pages_from_entries(entries + [bad])

    def test_large_streams_and_exact_eof(self):
        import io
        payload = b"1234567890" * (18 * 1024 * 1024 // 10 + 1)
        class Bounded(io.BytesIO):
            def read(self, size=-1):
                if not 0 <= size <= 64 * 1024:
                    raise AssertionError("unbounded read")
                return super().read(size)
        self.assertTrue(identical_streams(Bounded(payload), Bounded(payload)))
        self.assertFalse(identical_streams(Bounded(payload), Bounded(payload[:-1])))
        self.assertFalse(identical_streams(Bounded(payload), Bounded(payload+b"x")))
        self.assertFalse(identical_streams(Bounded(payload), Bounded(payload[:-1]+b"x")))
        self.assertFalse(identical_streams(Bounded(payload), Bounded(b"x"+payload[1:])))
        self.assertTrue(identical_streams(Bounded(b""), Bounded(b"")))
        self.assertFalse(identical_streams(Bounded(b""), Bounded(b"x")))

    def test_preflight_fallbacks(self):
        import io
        from unittest.mock import patch
        def fetch(req,timeout):
            self.assertEqual(req.get_header("User-agent"), MONITOR_AGENT+" (preflight)")
            if 'error.html' in req.full_url:
                raise TimeoutError()
            r=io.BytesIO(b"right" if "wrong.html" not in req.full_url else b"right+")
            r.status=200
            r.url=req.full_url if 'redirect.html' not in req.full_url else BASE
            return r
        names=['library-'+name+'.html' for name in ['ok','error','wrong','redirect']]+['index.html','library-../test.html']
        with patch.object(pathlib.Path,'read_bytes',return_value=b'right'):
            self.assertEqual(preverified_guides(names,'1'*40,fetch=fetch),{'library-ok.html'})
            self.assertFalse(preverified_guides(names,'1'*40,fetch=fetch,budget=0))

    def test_git_blob_version(self):
        self.assertEqual(asset_version(b''), 'e69de29bb2d1')


    def test_retry_only_failures_and_no_silent_skip(self):
        calls = {}
        def check(route, path):
            calls[route] = calls.get(route, 0) + 1
            if route == "permanent" or (route == "temporary" and calls[route] == 1):
                return "byte mismatch"
        failed = verify_rounds({"ok":"a", "temporary":"b", "permanent":"c"}, check,
                               pause=lambda n: None, report=lambda n: None)
        self.assertEqual(calls, {"ok":1, "temporary":2, "permanent":3})
        self.assertEqual(failed, {"permanent":"c"})

    def test_exception_stays_failed(self):
        def check(route, path):
            raise TimeoutError()
        self.assertEqual(verify_rounds({"x":"a"}, check, pause=lambda n: None,
                                      report=lambda n: None), {"x":"a"})

    def test_bounded_parallelism(self):
        active = peak = 0
        lock = threading.Lock()
        def check(route, path):
            nonlocal active, peak
            with lock:
                active += 1
                peak = max(peak, active)
            time.sleep(0.01)
            with lock:
                active -= 1
        self.assertEqual(verify_rounds({str(i):str(i) for i in range(12)}, check,
                                      pause=lambda n: None, report=lambda n: None), {})
        self.assertGreaterEqual(peak, 2)
        self.assertLessEqual(peak, WORKERS)
        with self.assertRaises(ValueError):
            verify_rounds({}, check, workers=4)

if __name__ == "__main__":
    if sys.argv[1:] == ["--test"]:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv) == 2:
        sys.exit(run(sys.argv[1]))
    else:
        sys.exit("Usage: verify-public-site.py release|ordinary|--test")
