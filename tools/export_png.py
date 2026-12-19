"""Exports brand PNGs, the palette sheet, favicons and the share image. Needs Playwright + Chromium.
Usage: CHROME=/path/to/chrome python3 tools/export_png.py  (CHROME optional)"""
import os, pathlib, base64
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parents[1]; L = R / 'brand/logo'; P = R / 'brand/png'; P.mkdir(exist_ok=True)
jobs = [('z2-auto-primary-on-dark', 2400), ('z2-auto-primary-on-light', 2400), ('z2-auto-primary-white', 2400), ('z2-auto-primary-black', 2400), ('z2-auto-primary-on-red', 2400),
        ('z2-symbol-on-dark', 1200), ('z2-symbol-on-light', 1200), ('z2-badge-dark', 1024), ('z2-badge-red', 1024), ('z2-badge-light', 1024), ('z2-badge-dark', 512)]
kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
with sync_playwright() as p:
    b = p.chromium.launch(**kw); pg = b.new_page(viewport={'width': 2600, 'height': 2600})
    def shot(svgname, w, out, square=False):
        svg = (L / f'{svgname}.svg').read_text().replace('<svg ', f'<svg id="x" style="display:block;width:{w}px;height:{str(w)+"px" if square else "auto"}" ', 1)
        pg.set_content(f'<body style="margin:0;background:transparent">{svg}</body>'); pg.locator('#x').screenshot(path=str(out), omit_background=True)
    for n, w in jobs: shot(n, w, P / f'{n}-{w}.png')
    shot('z2-badge-dark', 180, R / 'assets/apple-touch-icon.png', True)
    sw = [('Black', '#050607'), ('Charcoal', '#101416'), ('Graphite', '#14191C'), ('Ice', '#F4F6F5'), ('Deep red', '#C1121F'), ('Emerald', '#0B7A4B'), ('Fog', '#AEB8B5')]
    cells = ''.join(f'<div style="background:{h};color:{"#050607" if h in ("#F4F6F5","#AEB8B5") else "#F4F6F5"};padding:24px;display:flex;flex-direction:column;justify-content:flex-end;font:600 22px sans-serif"><div>{n}</div><div style="font-weight:400;font-size:18px;opacity:.85">{h}</div></div>' for n, h in sw)
    pg.set_viewport_size({'width': 1600, 'height': 600})
    pg.set_content(f'<body style="margin:0"><div id="x" style="display:grid;grid-template-columns:repeat(7,1fr);width:1600px;height:600px">{cells}</div></body>')
    pg.locator('#x').screenshot(path=str(P / 'z2-palette.png'))
    # share image: hero poster + logo
    pg.set_viewport_size({'width': 1200, 'height': 630})
    poster = base64.b64encode((R / 'assets/img/hero-poster.webp').read_bytes()).decode()
    logo = (L / 'z2-auto-primary-on-dark.svg').read_text().replace('<svg ', '<svg style="width:520px;height:auto" ', 1)
    pg.set_content(f'''<body style="margin:0"><div style="position:relative;width:1200px;height:630px;overflow:hidden;background:#050607">
      <img src="data:image/webp;base64,{poster}" style="position:absolute;right:-180px;top:0;height:630px">
      <div style="position:absolute;inset:0;background:linear-gradient(90deg,#050607 30%,rgba(5,6,7,.2) 75%)"></div>
      <div style="position:absolute;left:80px;top:50%;transform:translateY(-50%)">{logo}</div></div></body>''')
    pg.wait_for_timeout(300); pg.screenshot(path=str(R / 'assets/img/og.jpg'), type='jpeg', quality=86)
    b.close()
print('exported')
