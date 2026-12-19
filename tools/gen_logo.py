"""Z2 Auto logo v3 generator (Femik, Dec 2026).
Letters are outlines of Saira (SIL OFL) instanced and converted to SVG paths, so the
files need no font. NAME can be switched to "ZZ" if Bakhtyar confirms that name.
Usage: python3 tools/gen_logo.py [path-to-Saira-Italic-variable.ttf]"""
import sys, os, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / 'tools' / 'fonts' / 'Saira-Italic-VF.ttf')
OUT = ROOT / 'brand' / 'logo'; OUT.mkdir(parents=True, exist_ok=True)
NAME = 'Z2'
C = dict(bg='#050607', text='#F4F6F5', red='#C1121F', green='#0B7A4B', muted='#AEB8B5', char='#2A3134')

_cache = {}
def font(wght, wdth):
    k = (wght, wdth)
    if k not in _cache:
        f = TTFont(SRC); _cache[k] = instantiateVariableFont(f, {'wght': wght, 'wdth': wdth})
    return _cache[k]

def run(text, wght, wdth, size, track=0):
    """Return list of (char, svg path d, advance) laid out from x=0, baseline y=0, y down."""
    f = font(wght, wdth); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
    s = size / upm; x = 0; out = []
    for ch in text:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
        adv = f['hmtx'][g][0] * s
        out.append((ch, pen.getCommands(), adv)); x += adv + track
    return out, x - track

def bounds(text, wght, wdth, size):
    f = font(wght, wdth); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
    s = size / upm; x = 0; xs = []; ys = []
    for ch in text:
        g = cmap[ord(ch)]; bp = BoundsPen(gs); gs[g].draw(bp)
        if bp.bounds:
            x0, y0, x1, y1 = bp.bounds; xs += [x + x0 * s, x + x1 * s]; ys += [-y1 * s, -y0 * s]
        x += f['hmtx'][g][0] * s
    return min(xs), min(ys), max(xs), max(ys)

def g(d, fill, extra=''): return f'<path d="{d}" fill="{fill}"{extra}/>'

def mark(text_col, accent, cut_col=None, size=100, x=0, y=0):
    """NAME big: first letter text colour, the 2 in red, with a slanted 'track' cut through both."""
    glyphs, w = run(NAME, 900, 112, size, track=-size * .02)
    parts = []
    for i, (ch, d, adv) in enumerate(glyphs):
        col = accent if (ch == '2') else text_col
        parts.append(g(d, col))
    body = ''.join(parts)
    # the cut: a thin parallelogram parallel to the italic slant, like a lane line through the letters
    x0, y0, x1, y1 = bounds(NAME, 900, 112, size)
    h = y1 - y0
    cut = f'M{x0 - 5:.1f} {y0 + h * .56:.1f}L{x1 + 5:.1f} {y0 + h * .56:.1f}L{x1 + 5:.1f} {y0 + h * .56 + size * .045:.1f}L{x0 - 5:.1f} {y0 + h * .56 + size * .045:.1f}Z'
    mask_id = f'cut{abs(hash((text_col, accent, x, y))) % 10**6}'
    defs = (f'<mask id="{mask_id}" maskUnits="userSpaceOnUse" x="{x0-10:.1f}" y="{y0-10:.1f}" width="{x1-x0+20:.1f}" height="{h+20:.1f}">'
            f'<rect x="{x0-10:.1f}" y="{y0-10:.1f}" width="{x1-x0+20:.1f}" height="{h+20:.1f}" fill="#fff"/>'
            f'<path d="{cut}" fill="#000" transform="skewX(-12) translate({size*.06:.1f} 0)"/></mask>')
    return defs, f'<g transform="translate({x} {y})" mask="url(#{mask_id})">{body}</g>', (x0, y0, x1, y1)

def tricolor(x, y, w, h=2.2, gid='tri'):
    return (f'<linearGradient id="{gid}" x1="0" x2="1"><stop offset="0" stop-color="{C["char"]}" stop-opacity="0"/>'
            f'<stop offset=".12" stop-color="{C["char"]}"/><stop offset=".48" stop-color="{C["red"]}"/>'
            f'<stop offset=".82" stop-color="{C["green"]}"/><stop offset="1" stop-color="{C["green"]}" stop-opacity="0"/></linearGradient>',
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h}" fill="url(#{gid})"/>')

def svg(vb, defs, body, title='Z2 Auto'):
    x, y, w, h = vb
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x:.1f} {y:.1f} {w:.1f} {h:.1f}" role="img" aria-label="{title}">'
            f'<title>{title}</title><defs>{defs}</defs>{body}</svg>\n')

def text_paths(s, wght, wdth, size, track, col, x, y):
    gl, w = run(s, wght, wdth, size, track)
    return f'<g transform="translate({x:.1f} {y:.1f})" fill="{col}">' + ''.join(f'<path d="{d}"/>' for _, d, _ in gl) + '</g>', w

def lockup(variant):
    dark = variant in ('dark', 'white', 'red')
    tc = {'dark': C['text'], 'light': C['bg'], 'white': C['text'], 'black': C['bg'], 'red': C['text']}[variant]
    acc = {'dark': C['red'], 'light': C['red'], 'white': C['text'], 'black': C['bg'], 'red': C['bg']}[variant]
    sub = {'dark': C['muted'], 'light': '#4a5458', 'white': C['text'], 'black': C['bg'], 'red': C['text']}[variant]
    d1, m, (x0, y0, x1, y1) = mark(tc, acc)
    auto, aw = text_paths('AUTO', 800, 125, 44, 7, tc, x1 + 14, 0)
    total = x1 + 14 + aw
    cal, cw = text_paths('CALGARY', 500, 100, 13.5, 8.2, sub, x1 + 16, 30)
    pieces = [m, auto, cal]
    defs = d1
    if variant in ('dark', 'light'):
        gd, rule = tricolor(x0, 44, total - x0, gid=f'tri-{variant}')
        defs += gd; pieces.append(rule)
    vb = (x0 - 6, y0 - 6, total - x0 + 12, 44 + 8 - (y0 - 6))
    return svg(vb, defs, ''.join(pieces))

def symbol(variant):
    tc = C['text'] if variant == 'dark' else C['bg']
    d1, m, (x0, y0, x1, y1) = mark(tc, C['red'])
    return svg((x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12), d1, m, 'Z2')

def badge(variant, size=512):
    bg = {'dark': C['bg'], 'red': C['red'], 'light': C['text']}[variant]
    tc = C['bg'] if variant == 'light' else C['text']
    acc = C['bg'] if variant == 'red' else C['red']
    d1, m, (x0, y0, x1, y1) = mark(tc, acc, size=100)
    w, h = x1 - x0, y1 - y0
    sc = size * .62 / w
    tx = size / 2 - (x0 + w / 2) * sc; ty = size / 2 - (y0 + h / 2) * sc - size * .02
    ch = size * .16
    plate = f'<path d="M{ch} 0H{size}V{size-ch}L{size-ch} {size}H0V{ch}Z" fill="{bg}"/>'
    extra_defs, rule = ('', '')
    if variant == 'dark':
        extra_defs, rule = tricolor(size * .2, size * .76, size * .6, h=size * .012, gid='tri-badge')
    return svg((0, 0, size, size), d1 + extra_defs, plate + f'<g transform="translate({tx:.1f} {ty:.1f}) scale({sc:.4f})">{m}</g>' + rule)

files = {
    'z2-auto-primary-on-dark': lockup('dark'), 'z2-auto-primary-on-light': lockup('light'),
    'z2-auto-primary-white': lockup('white'), 'z2-auto-primary-black': lockup('black'), 'z2-auto-primary-on-red': lockup('red'),
    'z2-symbol-on-dark': symbol('dark'), 'z2-symbol-on-light': symbol('light'),
    'z2-badge-dark': badge('dark'), 'z2-badge-red': badge('red'), 'z2-badge-light': badge('light'),
}
for n, s in files.items(): (OUT / f'{n}.svg').write_text(s)
print(len(files), 'files ->', OUT)
