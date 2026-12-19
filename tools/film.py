# Renders the hero film frames from tools/car-lab.html (serve the repo on :8801 first, put the .glb in tools/models/mustang.glb).
# Usage: python3 tools/film.py [seconds-per-shot] [WxH] [step]  -> renders/s0..s3/*.jpg, then encode with ffmpeg (see README).
import sys, base64, os, time
from playwright.sync_api import sync_playwright
FPS=24; SEC=float(sys.argv[1]) if len(sys.argv)>1 else 5; W,H=(int(x) for x in (sys.argv[2] if len(sys.argv)>2 else '1600x900').split('x'))
STEP=int(sys.argv[3]) if len(sys.argv)>3 else 1   # >1 = preview (every Nth frame)
import pathlib
OUT=str(pathlib.Path(__file__).resolve().parents[1]/'renders')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':1280,'height':720}); pg.goto('http://localhost:8801/tools/car-lab.html'); pg.wait_for_function('window.ready===true',timeout=300000)
    n=int(FPS*SEC); t0=time.time()
    for s in range(4):
        d=f'{OUT}/s{s}'; os.makedirs(d,exist_ok=True)
        for f in range(0,n,STEP):
            k=f/(n-1); data=pg.evaluate(f'filmFrame({s},{k},{{w:{W},h:{H}}})')
            open(f'{d}/{f:04d}.jpg','wb').write(base64.b64decode(data.split(',')[1]))
        print('shot',s,'done',round(time.time()-t0),'s',flush=True)
    b.close()
