import os
from playwright.sync_api import sync_playwright
import pathlib, os as _os
R=str(pathlib.Path(__file__).resolve().parents[1]); L=R+'/brand/logo'; P=R+'/brand/png'
jobs=[('z2-auto-primary-on-dark',2400),('z2-auto-primary-on-light',2400),('z2-auto-primary-white',2400),('z2-auto-primary-black',2400),
      ('z2-auto-stacked-on-dark',1600),('z2-auto-stacked-on-light',1600),('z2-symbol-on-dark',1200),('z2-symbol-on-light',1200),
      ('z2-badge-dark',1024),('z2-badge-red',1024),('z2-badge-light',1024),('z2-badge-dark',512)]
with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':_os.environ['CHROME']} if _os.environ.get('CHROME') else {}))
    pg=b.new_page(viewport={'width':2600,'height':2600})
    for n,w in jobs:
        svg=open(f'{L}/{n}.svg').read().replace('<svg ',f'<svg id="x" style="display:block;width:{w}px;height:auto" ',1)
        pg.set_content(f'<html><body style="margin:0;background:transparent">{svg}</body></html>')
        pg.locator('#x').screenshot(path=f'{P}/{n}-{w}.png', omit_background=True)
    # favicons / touch icon
    for n,w,out in [('z2-badge-dark',180,R+'/assets/apple-touch-icon.png'),('z2-badge-dark',32,R+'/assets/favicon-32.png')]:
        svg=open(f'{L}/{n}.svg').read().replace('<svg ',f'<svg id="x" style="display:block;width:{w}px;height:{w}px" ',1)
        pg.set_content(f'<body style="margin:0">{svg}</body>'); pg.locator('#x').screenshot(path=out, omit_background=True)
    # palette sheet (text drawn with system font; values matter, not the face)
    sw=[('Asphalt','#0A0D11'),('Graphite','#1B2027'),('Ice','#EEF3F7'),('Brake red','#B3121F'),('Steel','#8B96A3'),('Signal red','#FF4651'),('Dash cyan','#4FD1E8')]
    cells=''.join(f'<div style="background:{h};color:{"#0A0D11" if h in ("#EEF3F7","#4FD1E8","#8B96A3") else "#EEF3F7"};padding:24px;display:flex;flex-direction:column;justify-content:flex-end;font:600 22px DejaVu Sans"><div>{n}</div><div style="font-weight:400;font-size:18px;opacity:.85">{h}</div></div>' for n,h in sw)
    pg.set_viewport_size({'width':1600,'height':600})
    pg.set_content(f'<body style="margin:0"><div id="x" style="display:grid;grid-template-columns:repeat(7,1fr);width:1600px;height:600px">{cells}</div></body>')
    pg.locator('#x').screenshot(path=P+'/z2-palette.png')
    # og image: hero canvas + logo (no web fonts baked in)
    pg.set_viewport_size({'width':1200,'height':630})
    logo=open(L+'/z2-auto-primary-on-dark.svg').read().replace('<svg ','<svg style="width:560px;height:auto" ',1)
    pg.set_content(f'''<body style="margin:0;background:#0a0d11"><div style="position:relative;width:1200px;height:630px;overflow:hidden">
      <canvas id="hero-canvas" style="position:absolute;inset:0;width:100%;height:100%"></canvas>
      <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,13,17,.9),rgba(10,13,17,.35) 60%,rgba(10,13,17,0))"></div>
      <div style="position:absolute;left:90px;top:50%;transform:translateY(-50%)">{logo}</div></div>
      <script>{open(R+'/js/hero.js').read()}</script></body>''')
    pg.evaluate('window.__z2HeroStep(90)')
    pg.screenshot(path=R+'/assets/og-image.jpg', type='jpeg', quality=86)
    b.close()
print(sorted(os.listdir(P)))
