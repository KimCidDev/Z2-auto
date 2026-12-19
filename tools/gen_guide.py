"""Builds brand/index.html (Z2 Auto brand guide, proposal v3) from the SVG files in brand/logo."""
import pathlib, re
ROOT = pathlib.Path(__file__).resolve().parents[1]
L = ROOT / 'brand' / 'logo'
_n = [0]
def inl(name, cls=''):
    s = (L / f'{name}.svg').read_text().strip()
    _n[0] += 1; u = _n[0]
    for i in set(re.findall(r'id="([^"]+)"', s)):
        s = s.replace(f'id="{i}"', f'id="{i}-{u}"').replace(f'url(#{i})', f'url(#{i}-{u})')
    return s.replace('<svg ', f'<svg class="{cls}" ', 1) if cls else s

SW = [
    ('Black', '#050607', '5 6 7', 'Main background. 75–85% of any layout, with charcoal and graphite.', ''),
    ('Charcoal', '#101416', '16 20 22', 'Alternate sections and deep surfaces.', ''),
    ('Graphite', '#14191C', '20 25 28', 'Cards, panels and forms.', ''),
    ('Ice', '#F4F6F5', '244 246 245', 'Text and logo on dark. 10–15% of a layout.', 'light'),
    ('Deep red', '#C1121F', '193 18 31', 'Energy: the 2 in the logo and the main button. 4–7%.', ''),
    ('Emerald', '#0B7A4B', '11 122 75', 'Identity notes: the signature line, focus, true confirmations. 2–4%.', ''),
    ('Fog', '#AEB8B5', '174 184 181', 'Secondary text on dark.', 'light'),
]
def cmyk(h):
    r, g, b = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    k = 1 - max(r, g, b)
    if k >= 1: return '0 0 0 100'
    return ' '.join(str(round(100 * x)) for x in ((1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k))

sw = ''.join(f'<li style="--c:{h}"{" class=light" if c else ""}><span class="chip"></span><h3>{n}</h3><dl><dt>HEX</dt><dd>{h}</dd><dt>RGB</dt><dd>{rgb}</dd><dt>CMYK</dt><dd>{cmyk(h)}</dd></dl><p>{d}</p></li>' for n, h, rgb, d, c in SW)

html = f'''<!DOCTYPE html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Z2 Auto — Brand identity proposal</title>
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="logo/z2-badge-dark.svg" type="image/svg+xml">
<link rel="stylesheet" href="brand.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="bar">
  <a href="#main" class="bar__logo" aria-label="Z2 Auto brand guide, top">{inl("z2-auto-primary-on-dark")}</a>
  <nav aria-label="Brand guide"><ul>
    <li><a href="#logo">Logo</a></li><li><a href="#colour">Colour</a></li><li><a href="#type">Type</a></li>
    <li><a href="#use">Use</a></li><li><a href="#files">Files</a></li><li><a href="../">Website mockup</a></li>
  </ul></nav>
</header>
<main id="main">
  <section class="cover" aria-labelledby="cover-title">
    <div class="cover__streak" aria-hidden="true"></div>
    <div class="cover__logo">{inl("z2-auto-primary-on-dark")}</div>
    <div class="cover__text">
      <h1 id="cover-title">Brand identity proposal</h1>
      <p>Prepared by Femik for Bakhtyar, December 2026. Version 3, for review.</p>
    </div>
  </section>

  <section class="block idea" aria-labelledby="idea-title">
    <h2 id="idea-title">The idea</h2>
    <div class="idea__grid">
      <div class="idea__art" aria-hidden="true">{inl("z2-symbol-on-dark")}</div>
      <div class="idea__copy">
        <p class="big">Built by reputation. Finished like a show car.</p>
        <p>The mark is wide, heavy and leaning forward, like a car badge seen at speed. A single lane line cuts through both characters, the way light runs along a body panel in the studio.</p>
        <p>Black carries the confidence. Deep red carries the energy, in the 2 and in the main button. A thin line of charcoal, red and emerald signs the most important moments: a quiet nod to the colours Bakhtyar shows with pride, never drawn as a flag.</p>
      </div>
    </div>
  </section>

  <section class="block" id="logo" aria-labelledby="logo-title">
    <h2 id="logo-title">Logo</h2>
    <p class="lede">The primary lockup is the default. The name is drawn as outlines, so the files need no font, and the same system works if the name changes.</p>
    <div class="logo-grid">
      <figure class="tile tile--dark tile--wide">{inl("z2-auto-primary-on-dark")}<figcaption><strong>Primary</strong> Website, signs, documents. The signature line sits under it.</figcaption></figure>
      <figure class="tile tile--light tile--wide">{inl("z2-auto-primary-on-light")}<figcaption><strong>Primary on light</strong> Paper, invoices, light backgrounds.</figcaption></figure>
      <figure class="tile tile--dark">{inl("z2-symbol-on-dark")}<figcaption><strong>Symbol</strong> When the name is already nearby.</figcaption></figure>
      <figure class="tile tile--red">{inl("z2-auto-primary-on-red")}<figcaption><strong>On red</strong> Banners and stickers.</figcaption></figure>
      <figure class="tile tile--graphite tile--icons">{inl("z2-badge-dark")}{inl("z2-badge-red")}{inl("z2-badge-light")}<figcaption><strong>Badge</strong> Profile photos, app icon, favicon.</figcaption></figure>
      <figure class="tile tile--light">{inl("z2-auto-primary-black")}<figcaption><strong>One colour</strong> Embroidery, stamps, vinyl cut.</figcaption></figure>
    </div>
    <div class="rules">
      <div class="rule"><h3>Clear space</h3><div class="space-demo" aria-hidden="true"><div class="space-demo__box">{inl("z2-auto-primary-on-dark")}</div></div><p>Keep empty space around the logo equal to the height of the word AUTO.</p></div>
      <div class="rule"><h3>Minimum size</h3><div class="min-demo" aria-hidden="true">{inl("z2-auto-primary-on-dark", "min-a")}{inl("z2-symbol-on-dark", "min-b")}</div><p>Primary: 110 px wide on screen, 32 mm in print. Symbol alone: 28 px, 9 mm. Smaller than that, use the badge.</p></div>
    </div>
  </section>

  <section class="block" id="colour" aria-labelledby="colour-title">
    <h2 id="colour-title">Colour</h2>
    <p class="lede">Mostly black and quiet. Red is the energy. Emerald is a small signature. Ice keeps everything readable.</p>
    <ul class="swatches">{sw}</ul>
    <div class="ratio" aria-label="Proportion: black and graphite about 80%, ice about 12%, deep red about 5%, emerald about 3%">
      <span style="flex:80;background:#0d1012"></span><span style="flex:12;background:#F4F6F5"></span><span style="flex:5;background:#C1121F"></span><span style="flex:3;background:#0B7A4B"></span>
    </div>
    <h3 class="sub">The signature line</h3>
    <div class="rule-demo" aria-hidden="true"></div>
    <p class="lede">Charcoal, deep red, emerald, fading at both ends. Only under the logo, at the start of a main section, in the identity section and in the footer. Never on every card or button.</p>
    <p class="note">CMYK values are converted from screen colours. Ask the printer for a proof before ordering signs, shirts or cards.</p>
  </section>

  <section class="block" id="type" aria-labelledby="type-title">
    <h2 id="type-title">Typography</h2>
    <p class="lede">One family, Saira (free, SIL Open Font License), used three ways.</p>
    <div class="type-grid">
      <div class="type type--display"><p class="type__sample">Built by reputation.</p><h3>Headlines</h3><p>Saira Black Italic, condensed. Big, confident, ice white.</p></div>
      <div class="type type--body"><p class="type__sample">Tell us what is going on with your vehicle. We will help you understand the options before you decide.</p><h3>Body</h3><p>Saira Regular. Plain and easy to read on a phone.</p></div>
      <div class="type type--hud"><p class="type__sample">Calgary auto repair &amp; care</p><h3>Labels</h3><p>Saira Semibold, small capitals with spacing, in emerald.</p></div>
    </div>
  </section>

  <section class="block" id="use" aria-labelledby="use-title">
    <h2 id="use-title">Using the logo</h2>
    <ul class="donts">
      <li><div class="dont-art d1" aria-hidden="true">{inl("z2-auto-primary-on-dark")}</div><p>Do not stretch or squash it.</p></li>
      <li><div class="dont-art d2" aria-hidden="true">{inl("z2-auto-primary-on-dark")}</div><p>Do not change the red of the 2.</p></li>
      <li><div class="dont-art d3" aria-hidden="true">{inl("z2-auto-primary-on-dark")}</div><p>Do not rotate it or change its lean.</p></li>
      <li><div class="dont-art d4" aria-hidden="true">{inl("z2-auto-primary-on-dark")}</div><p>Do not add glows, shadows or outlines.</p></li>
      <li><div class="dont-art d5" aria-hidden="true">{inl("z2-auto-primary-on-light")}</div><p>Do not place it on busy photos without a solid plate.</p></li>
      <li><div class="dont-art d6" aria-hidden="true">{inl("z2-auto-primary-on-light")}</div><p>Do not use the light version on dark backgrounds.</p></li>
    </ul>
    <h3 class="sub">In the real world</h3>
    <p class="note">Examples only. Phone, address and other details stay blank until Bakhtyar confirms them.</p>
    <div class="apps">
      <figure class="app"><div class="card card--front">{inl("z2-auto-primary-on-dark")}</div><figcaption>Business card, front</figcaption></figure>
      <figure class="app"><div class="card card--back"><p class="card__name">Bakhtyar</p><p class="card__role">Z2 Auto, Calgary</p><p class="card__tbd">Phone and email to confirm</p>{inl("z2-symbol-on-light", "card__sym")}</div><figcaption>Business card, back</figcaption></figure>
      <figure class="app"><div class="sign">{inl("z2-auto-primary-on-dark")}<span class="sign__glow"></span></div><figcaption>Shop sign, back-lit</figcaption></figure>
      <figure class="app"><div class="social">{inl("z2-badge-dark", "social__avatar")}<div class="social__meta"><strong>Z2 Auto</strong><span>Handle to confirm</span></div></div><figcaption>Social profile picture</figcaption></figure>
    </div>
  </section>

  <section class="block" id="files" aria-labelledby="files-title">
    <h2 id="files-title">Files</h2>
    <p class="lede">SVG files scale to any size, for print and signs. PNG files are ready for social media, email and documents.</p>
    <p><a class="dl" href="z2-auto-brand-kit.zip" download>Download the brand kit (.zip)</a></p>
    <div class="files">
      <div><h3>Logo, SVG</h3><ul>
        <li><a href="logo/z2-auto-primary-on-dark.svg">Primary, on dark</a></li><li><a href="logo/z2-auto-primary-on-light.svg">Primary, on light</a></li>
        <li><a href="logo/z2-auto-primary-on-red.svg">Primary, on red</a></li><li><a href="logo/z2-auto-primary-white.svg">Primary, white</a></li>
        <li><a href="logo/z2-auto-primary-black.svg">Primary, black</a></li><li><a href="logo/z2-symbol-on-dark.svg">Symbol, on dark</a></li>
        <li><a href="logo/z2-symbol-on-light.svg">Symbol, on light</a></li><li><a href="logo/z2-badge-dark.svg">Badge, dark</a></li>
        <li><a href="logo/z2-badge-red.svg">Badge, red</a></li><li><a href="logo/z2-badge-light.svg">Badge, light</a></li>
      </ul></div>
      <div><h3>Logo, PNG</h3><ul>
        <li><a href="png/z2-auto-primary-on-dark-2400.png">Primary, on dark (2400 px)</a></li><li><a href="png/z2-auto-primary-on-light-2400.png">Primary, on light (2400 px)</a></li>
        <li><a href="png/z2-auto-primary-white-2400.png">Primary, white (2400 px)</a></li><li><a href="png/z2-symbol-on-dark-1200.png">Symbol, on dark (1200 px)</a></li>
        <li><a href="png/z2-badge-dark-1024.png">Badge, dark (1024 px)</a></li><li><a href="png/z2-badge-red-1024.png">Badge, red (1024 px)</a></li>
        <li><a href="png/z2-palette.png">Colour palette sheet</a></li>
      </ul></div>
      <div><h3>Font</h3><ul><li><a href="https://fonts.google.com/specimen/Saira" rel="noopener">Saira on Google Fonts</a></li></ul></div>
    </div>
  </section>
</main>
<footer class="foot"><p>Z2 Auto brand identity, proposal v3. Prepared by <a href="https://femik.ca" rel="noopener">Femik</a>. Final approval: Bakhtyar.</p></footer>
</body>
</html>
'''
(ROOT / 'brand' / 'index.html').write_text(html)
print('brand/index.html written')
