"""Headless-Test für den Prototyp (oder das neue Projekt).

Lädt die Seite in Chrome (Playwright), startet ein neues Spiel, führt optional
JavaScript aus und speichert Screenshots in ./shots/.

Nutzung:
  pip install playwright && playwright install chromium
  python tools/headless_test.py prototype/index.html "(()=>{window.__g.S.t=18*60;return 1})()" [breite höhe]

Hinweise:
- SwiftShader rendert ohne echte GPU, also langsam. Für Leistungsmessung immer echte Geräte nutzen.
- Der Prototyp lädt three.js vom CDN. Ohne Internet die Skripte per Route auf lokale Dateien umbiegen
  (siehe LOCAL_THREE unten, z. B. aus node_modules/three@0.128.0).
"""
import asyncio, os, sys, time
from playwright.async_api import async_playwright

PAGE = sys.argv[1] if len(sys.argv) > 1 else 'prototype/index.html'
JS = sys.argv[2] if len(sys.argv) > 2 else None
W, H = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (390, 844)
LOCAL_THREE = os.environ.get('LOCAL_THREE')  # Pfad zu einem entpackten three@0.128.0-Paket, optional


async def main():
    os.makedirs('shots', exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2 if W < 600 else 1, has_touch=W < 600)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        if LOCAL_THREE:
            async def route(r):
                u = r.request.url
                if 'examples/js/' in u:
                    await r.fulfill(path=os.path.join(LOCAL_THREE, 'examples/js', u.split('examples/js/')[1]))
                elif 'three.min.js' in u:
                    await r.fulfill(path=os.path.join(LOCAL_THREE, 'build/three.min.js'))
                else:
                    await r.continue_()
            await pg.route('**/*', route)
        t0 = time.time()
        await pg.goto('file://' + os.path.abspath(PAGE))
        await pg.wait_for_selector('#intro:not([hidden])', timeout=90000)
        print('geladen in', round(time.time() - t0, 1), 's')
        await pg.screenshot(path='shots/1_intro.png')
        await pg.click('#go-new')
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/2_start.png')
        if JS:
            print('ergebnis', await pg.evaluate(JS))
            await pg.wait_for_timeout(2000)
            await pg.screenshot(path='shots/3_nach_js.png')
        print('fehler', errs[:10])
        await b.close()

asyncio.run(main())
