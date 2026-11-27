"""Failure tests: the game must still start (or say clearly why not) when its saved level is junk, storage is
blocked, the internet is gone, WebGL is missing or a game file fails to load.
Usage: python3 tests/resilience_test.py [base-url]  (needs a static server, see tests/run.sh)."""
import hashlib, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8765/"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
ROOT = Path(__file__).resolve().parent.parent
# sha256 of the files in three@0.170.0's npm tarball (tarball sha512 checked against registry.npmjs.org).
VENDOR = {
    "vendor/three/three.module.min.js": "08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7",
    "vendor/three/addons/utils/BufferGeometryUtils.js": "c25b7930e570e9ec56173cd3b866ec8d2e10016630db3937efb439daf1cedbf6",
}
BLOCKED_STORAGE = """Object.defineProperty(window, 'localStorage', {
  get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } });"""

fails, passed = [], 0


def ok(cond, name):
    global passed
    if cond:
        passed += 1
    else:
        fails.append(name)


def open_page(browser, init=None, route=None):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    if init:
        page.add_init_script(init)
    if route:
        page.route("**/*", route)
    page.goto(URL)
    return page, errs


def ev(page, js):
    try:
        return page.evaluate(js)
    except Exception as e:
        return f"error: {e}"


def started(page):
    try:
        page.wait_for_function("window.__game", timeout=20000)
        return True
    except Exception:
        return False


def boot_error_shown(page):
    try:
        page.wait_for_function("document.getElementById('ov-btn').textContent === 'Reload'", timeout=20000)
    except Exception:
        return False
    return "can't start" in ev(page, "document.getElementById('ov-title').textContent")


with sync_playwright() as p:
    b = p.chromium.launch(args=GL)

    # A junk saved level must not brick the game; a good one is kept.
    for raw, want in [("abc", 1), ("0", 1), ("-3", 1), ("2.5", 1), ("", 1), ("3", 3)]:
        page, errs = open_page(b, init=f"localStorage.setItem('bridgelords.level', {raw!r})")
        ok(started(page) and not errs, f"save {raw!r}: game starts without errors ({errs[:1]})")
        ok(ev(page, "document.getElementById('level').textContent") == f"Level {want}", f"save {raw!r}: opens level {want}")
        page.close()

    # Storage blocked (privacy mode, sandboxed iframe): game still runs from level 1, saving is a no-op.
    page, errs = open_page(b, init=BLOCKED_STORAGE)
    ok(started(page) and not errs, f"blocked storage: game starts ({errs[:1]})")
    ok(ev(page, "async () => { const s = await import('/src/save.js'); s.writeLevel(4); return s.readLevel(); }") == 1,
       "blocked storage: write is a no-op, read falls back to 1")
    page.close()

    # No internet: every request that is not our own server fails; the game must not need any.
    outside = []
    def local_only(r):
        if r.request.url.startswith(URL):
            r.continue_()
        else:
            outside.append(r.request.url)
            r.abort()
    page, errs = open_page(b, route=local_only)
    ok(started(page) and not errs, f"offline: game starts ({errs[:1]})")
    ok(not outside, f"offline: no third-party requests ({outside[:2]})")
    page.close()

    # A game file that fails to load shows a clear message and a Reload button, not a dead Play button.
    page, errs = open_page(b, route=lambda r: r.fulfill(status=404, body="") if r.request.url.endswith("/src/main.js") else r.continue_())
    ok(boot_error_shown(page), "missing main.js: boot error shown")
    page.close()

    # Healthy start shows the normal menu, not the boot error.
    page, errs = open_page(b)
    ok(started(page) and ev(page, "document.getElementById('ov-btn').textContent") == "Play", "healthy start: Play menu")
    page.close()
    b.close()

    # No WebGL at all: say so instead of a blank screen.
    b = p.chromium.launch(args=["--disable-3d-apis"])
    page, errs = open_page(b)
    ok(boot_error_shown(page), "no WebGL: boot error shown")
    b.close()

# Vendored Three.js is byte-identical to the published npm package.
for rel, sha in VENDOR.items():
    f = ROOT / rel
    ok(f.is_file() and hashlib.sha256(f.read_bytes()).hexdigest() == sha, f"vendored {rel} matches npm three@0.170.0")

for f in fails:
    print("FAIL", f)
print(f"{passed} passed, {len(fails)} failed")
if fails:
    sys.exit(1)
print("RESILIENCE TESTS OK")
