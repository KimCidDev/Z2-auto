#!/usr/bin/env python3
"""Z2 Auto: switch the site from preview to live on its own domain.

Usage:  python3 tools/launch.py z2auto.ca
- removes the noindex tag from the home page
- points canonical, og:url, og:image and the JSON-LD url/image/logo at https://<domain>/
- writes robots.txt (keeps /tools/ and /brand/ out of search) and sitemap.xml
Run it once, check the diff, commit and push.
"""
import re, sys, datetime, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
domain = sys.argv[1].strip().lower().removeprefix('https://').removeprefix('http://').strip('/')
base = f'https://{domain}/'
p = root / 'index.html'
s = p.read_text()
s = s.replace('https://kimciddev.github.io/Z2-auto/', base)
s = re.sub(r'\s*<!-- \[LAUNCH\] remove noindex[^>]*-->\s*<meta name="robots" content="noindex, nofollow">', '', s)
s = s.replace('<!-- [LAUNCH] canonical, og:url, og:image and the JSON-LD url move to the real domain -->', f'<!-- Live on {base} since {datetime.date.today():%d %b %Y} -->')
assert 'noindex' not in s, 'noindex still in index.html'
p.write_text(s)
(root / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nDisallow: /tools/\nDisallow: /brand/\n\nSitemap: {base}sitemap.xml\n')
(root / 'sitemap.xml').write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>{base}</loc><lastmod>{datetime.date.today():%Y-%m-%d}</lastmod></url>
  <url><loc>{base}privacy/</loc><lastmod>{datetime.date.today():%Y-%m-%d}</lastmod></url>
</urlset>
''')
print('live settings written for', base)
