#!/usr/bin/env python3
"""Manual cPanel fallback: publish only the existing static release allowlist."""
import fcntl
import os
import pathlib
import runpy
import shutil
import stat
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
DEST = pathlib.Path("/home/nevisaresearchir/public_html")

def same(a, b):
    if not b.is_file() or a.stat().st_size != b.stat().st_size:
        return False
    with a.open("rb") as x, b.open("rb") as y:
        while True:
            chunk = x.read(65536)
            if chunk != y.read(65536):
                return False
            if not chunk:
                return True

def identity(dest):
    index = dest / "index.html"
    if dest.is_symlink() or index.is_symlink() or not index.is_file():
        raise ValueError("Missing or unsafe existing site root")
    data = index.read_bytes()
    if b"nevisaresearch.ir" not in data or b"Minimal_110" not in data:
        raise ValueError("Existing site identity does not match")

def checked_path(root, name):
    rel = pathlib.PurePosixPath(name)
    if rel.is_absolute() or len(rel.parts) not in (1, 2) or any(
            x in ("..", ".") or x.startswith(".") for x in rel.parts):
        raise ValueError("Invalid allowlist route")
    if len(rel.parts) == 2 and rel.parts[0] not in ("data", "samples"):
        raise ValueError("Unapproved directory")
    target = root.joinpath(*rel.parts)
    if target.is_symlink() or target.parent.is_symlink() or not target.parent.is_dir():
        raise ValueError("Unsafe path: " + name)
    if target.exists() and not target.is_file():
        raise ValueError("Not a regular file: " + name)
    return target

def manifest():
    os.chdir(ROOT)
    v = runpy.run_path(str(ROOT / ".github/scripts/verify-public-site.py"))
    names = (v["seo_pages"]() + v["ASSETS"] + v["SAMPLES"] +
             v["VISITOR"] + v["DISCOVERY_FILES"] + ["index.html"])
    if len(names) != len(set(names)) or names[-1] != "index.html":
        raise ValueError("Conflicting release manifest")
    return names, v

def atomic_copy(source, target, mode):
    fd, name = tempfile.mkstemp(prefix=".nevisa-release-", dir=target.parent)
    try:
        with os.fdopen(fd, "wb") as out, source.open("rb") as inp:
            shutil.copyfileobj(inp, out, length=65536)
            out.flush()
            os.fsync(out.fileno())
        temp = pathlib.Path(name)
        os.chmod(temp, mode)
        if not same(source, temp):
            raise ValueError("Temporary file mismatch")
        os.replace(temp, target)
    finally:
        if os.path.exists(name):
            os.unlink(name)

def plan(root, dest, names):
    identity(dest)
    rows = []
    for name in names:
        source, target = checked_path(root, name), checked_path(dest, name)
        if not source.is_file() or source.stat().st_size == 0:
            raise ValueError("Missing source: " + name)
        if not same(source, target):
            rows.append((name, source, target))
    return rows

def publish(root, dest, names, private, replace=atomic_copy):
    rows = plan(root, dest, names)
    if not rows:
        return 0, None
    backup = pathlib.Path(tempfile.mkdtemp(prefix="release-", dir=private))
    modes, completed = {}, []
    # Back up all changed existing files before touching any public file.
    for name, source, target in rows:
        old = backup / name
        if target.exists():
            old.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(target, old)
            if not same(target, old):
                raise ValueError("Backup verification failed: " + name)
            modes[name] = stat.S_IMODE(target.stat().st_mode)
        else:
            modes[name] = None
    print("Private rollback backup: " + backup.name, flush=True)
    try:
        for name, source, target in rows:
            mode = modes[name]
            old = backup / name
            if (mode is None and target.exists()) or (mode is not None and not same(old, target)):
                raise ValueError("Concurrent change detected: " + name)
            replace(source, target, mode if mode is not None else 0o644)
            completed.append((name, source, target))
            if not same(source, target):
                raise ValueError("Published file mismatch: " + name)
        if plan(root, dest, names):
            raise ValueError("Final local comparison failed")
    except BaseException:
        rollback_errors = []
        for name, source, target in reversed(completed):
            try:
                # Do not overwrite or delete a concurrent writer's changes.
                if not same(source, target):
                    raise ValueError("Concurrent change")
                if modes[name] is None:
                    target.unlink()
                else:
                    atomic_copy(backup / name, target, modes[name])
            except Exception:
                rollback_errors.append(name)
        if rollback_errors:
            print("Manual rollback required: " + ", ".join(rollback_errors), flush=True)
        else:
            print("Changed files rolled back.", flush=True)
        raise
    return len(rows), backup

class Tests(unittest.TestCase):
    def fixture(self, path):
        root, dest, private = (path / x for x in ("repo", "public", "private"))
        for p in (root, dest, private):
            p.mkdir()
        for p in (root, dest):
            (p / "data").mkdir()
            (p / "index.html").write_bytes(b"nevisaresearch.ir Minimal_110")
        (root / "data/content.js").write_bytes(b"new")
        (dest / "data/content.js").write_bytes(b"old")
        (root / "data/discovery.js").write_bytes(b"new page")
        (dest / "account.php").write_bytes(b"untouched")
        return root, dest, private

    def test_backup_idempotence_and_unrelated_files(self):
        with tempfile.TemporaryDirectory() as td:
            root, dest, private = self.fixture(pathlib.Path(td))
            names = ["data/content.js", "data/discovery.js", "index.html"]
            count, backup = publish(root, dest, names, private)
            self.assertEqual(count, 2)
            self.assertEqual((backup / "data/content.js").read_bytes(), b"old")
            self.assertEqual((dest / "account.php").read_bytes(), b"untouched")
            self.assertEqual(publish(root, dest, names, private), (0, None))

    def test_rollback_after_second_file_failure(self):
        with tempfile.TemporaryDirectory() as td:
            root, dest, private = self.fixture(pathlib.Path(td))
            def fail_second(source, target, mode):
                if target.name == "discovery.js":
                    raise OSError("fixture failure")
                atomic_copy(source, target, mode)
            with self.assertRaises(OSError):
                publish(root, dest, ["data/content.js", "data/discovery.js", "index.html"],
                        private, replace=fail_second)
            self.assertEqual((dest / "data/content.js").read_bytes(), b"old")
            self.assertFalse((dest / "data/discovery.js").exists())

    def test_wrong_site_and_symlink_are_rejected(self):
        with tempfile.TemporaryDirectory() as td:
            root, dest, private = self.fixture(pathlib.Path(td))
            (dest / "data/discovery.js").symlink_to(dest / "account.php")
            with self.assertRaises(ValueError):
                plan(root, dest, ["data/discovery.js"])
            (dest / "index.html").write_bytes(b"wrong site")
            with self.assertRaises(ValueError):
                plan(root, dest, ["index.html"])

def main():
    if sys.argv[1:] == ["--test"]:
        unittest.main(argv=[sys.argv[0]])
        return
    if sys.argv[1:] not in ([], ["--check"]):
        raise ValueError("Use --check or no argument for deployment")
    if pathlib.Path.home().resolve() != DEST.parent or DEST.resolve() != DEST:
        raise ValueError("Unexpected cPanel account or document root")
    def git(*args):
        return subprocess.check_output(["git", "-C", str(ROOT), *args], text=True).strip()
    if git("branch", "--show-current") != "main" or git("status", "--porcelain"):
        raise ValueError("A clean main checkout is required")
    sha = git("rev-parse", "HEAD")
    names, verifier = manifest()
    rows = plan(ROOT, DEST, names)
    print("Release " + sha + ": " + str(len(names)) + " allowlisted files, "
          + str(len(rows)) + " changed.", flush=True)
    if sys.argv[1:] == ["--check"]:
        return
    private = DEST.parent / ".nevisa-site-releases"
    if private.is_symlink():
        raise ValueError("Unsafe backup directory")
    private.mkdir(mode=0o700, exist_ok=True)
    if private.stat().st_uid != os.getuid() or stat.S_IMODE(private.stat().st_mode) != 0o700:
        raise ValueError("Private backup directory must be owned by this account and mode 700")
    lock_path = private / "deploy.lock"
    with os.fdopen(os.open(lock_path, os.O_CREAT | os.O_WRONLY | os.O_NOFOLLOW, 0o600), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        count, _ = publish(ROOT, DEST, names, private)
        print("Local bytes verified; changed files: " + str(count), flush=True)
        os.environ["GITHUB_SHA"] = sha
        if verifier["run"]("release") or verifier["run"]("ordinary"):
            print("Local publication completed, but public HTTPS verification is incomplete.", flush=True)
            sys.exit(1)
        print("Public website verified over HTTPS.", flush=True)

if __name__ == "__main__":
    main()
