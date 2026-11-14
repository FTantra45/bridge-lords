"""Headless playtest: runs the autopilot through every level, reports result + JS errors, saves screenshots."""
import json, sys, time
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8765/"
LEVELS = [int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else "1,2,3,4,5").split(",")]
OUT = "/home/hermes/.hermes/cache/scratch/bl"

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    results = []
    for lvl in LEVELS:
        page = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda m: m.type == "error" and errs.append(m.text))
        page.goto(URL)
        page.evaluate(f"localStorage.setItem('bridgelords.level','{lvl}')")
        page.goto(URL + "?auto=1")
        t0 = time.time(); shot = False; fps = None
        while time.time() - t0 < 240:
            time.sleep(1)
            s = page.evaluate("JSON.stringify({p: __game.state.phase, z: __game.squad.z, n: __game.squad.count, w: __game.state.weapon})") if not errs else None
            if s is None: break
            s = json.loads(s)
            if not shot and s["z"] < -25:
                page.screenshot(path=f"{OUT}/lvl{lvl}_a.png"); shot = True
                fps = page.evaluate("new Promise(r=>{let n=0;const s=performance.now();const f=()=>{n++; if(performance.now()-s<1000) requestAnimationFrame(f); else r(n)};requestAnimationFrame(f)})")
            if s["p"] == "over":
                page.screenshot(path=f"{OUT}/lvl{lvl}_end.png")
                break
        title = page.evaluate("document.getElementById('ov-title').textContent")
        results.append({"level": lvl, "state": s, "result": title, "secs": round(time.time() - t0), "fps": fps, "errors": errs[:3]})
        print(json.dumps(results[-1]), flush=True)
        page.close()
    b.close()
