"""Z2 Auto logo generator, v2.
Z2 ligature: the Z's baseline runs under the 2 as one road line; the 2 is a curved
stroke (no squared digits); the Z diagonal stays Brake red. AUTO is a light, tracked,
stroke-drawn wordmark. Everything is vector; no font needed."""
import math, os, pathlib
OUT = str(pathlib.Path(__file__).resolve().parents[1] / 'brand' / 'logo')
C = dict(asphalt='#0A0D11', ice='#EEF3F7', red='#B3121F', steel='#8B96A3')
SK = math.tan(math.radians(12)); H = 80; dx = SK * H
W2 = 132  # mark width before skew

def mark(fg, acc):
    z_top = 'M0 0H62L53 13H0Z'
    z_diag = 'M53 13H62L22 67H0L40 13Z'
    base = f'M0 67H{W2}V80H0Z'                      # shared baseline (ligature)
    two = 'M77.5 27C77.5 12 88 6.5 102 6.5C116 6.5 125.5 13.5 125.5 26C125.5 37.5 118 43 108 49.5L76 74'
    return (f'<path d="{z_top}" fill="{fg}"/><path d="{z_diag}" fill="{acc}"/><path d="{base}" fill="{fg}"/>'
            f'<path d="{two}" fill="none" stroke="{fg}" stroke-width="13" stroke-linejoin="round"/>')

def auto(x0, h, sw, track, col):
    """Stroke-drawn A U T O, cap height h, baseline at H."""
    s = h / 24; y0 = H - h; w = 18 * s; g = track * s
    def P(d): return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="butt" stroke-linejoin="miter"/>'
    x = x0; out = []
    hs = sw / 2
    # A: pointed apex, crossbar
    out.append(P(f'M{x:.2f} {H}L{x+w/2:.2f} {y0+hs:.2f}L{x+w:.2f} {H}'))
    out.append(P(f'M{x+w*.24:.2f} {y0+h*.66:.2f}H{x+w*.76:.2f}'))
    x += w + g
    # U: round bottom
    r = w / 2 - hs
    out.append(P(f'M{x+hs:.2f} {y0}V{H-hs-r:.2f}A{r:.2f} {r:.2f} 0 0 0 {x+w-hs:.2f} {H-hs-r:.2f}V{y0}'))
    x += w + g
    # T
    out.append(P(f'M{x:.2f} {y0+hs:.2f}H{x+w:.2f}M{x+w/2:.2f} {y0+hs:.2f}V{H}'))
    x += w + g
    # O: stadium
    out.append(f'<rect x="{x+hs:.2f}" y="{y0+hs:.2f}" width="{w-sw:.2f}" height="{h-sw:.2f}" rx="{(w-sw)/2:.2f}" fill="none" stroke="{col}" stroke-width="{sw}"/>')
    x += w
    return ''.join(out), x

def skew(inner, shift=dx): return f'<g transform="translate({shift:.2f} 0) skewX(-12)">{inner}</g>'
def svg(w, h, body, title, pad=4):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {w+2*pad:.2f} {h+2*pad:.2f}" role="img" aria-label="{title}">'
            f'<title>{title}</title>{body}</svg>\n')

files = {}
# Primary: AUTO sits on the shared baseline, to the right of the mark
for name, (fg, acc, ac) in {
    'z2-auto-primary-on-dark': (C['ice'], C['red'], C['ice']),
    'z2-auto-primary-on-light': (C['asphalt'], C['red'], C['asphalt']),
    'z2-auto-primary-white': (C['ice'], C['ice'], C['ice']),
    'z2-auto-primary-black': (C['asphalt'], C['asphalt'], C['asphalt']),
}.items():
    a, end = auto(W2 + 16, 24, 3.8, 9, ac)
    files[name] = svg(end + dx, H, skew(mark(fg, acc) + a), 'Z2 Auto')
# Stacked: AUTO centred under the mark
for name, (fg, acc, ac) in {'z2-auto-stacked-on-dark': (C['ice'], C['red'], C['steel']),
                            'z2-auto-stacked-on-light': (C['asphalt'], C['red'], '#4A5462')}.items():
    h2 = 22; a, end = auto(0, h2, 4, 12, ac); tw = end
    top = skew(mark(fg, acc))
    X = (W2 + dx - tw) / 2 - SK * h2 / 2
    bot = f'<g transform="translate({X:.2f} {18 + h2})">{skew(a, SK * H)}</g>'
    files[name] = svg(W2 + dx, H + 18 + h2, top + bot, 'Z2 Auto')
for name, (fg, acc) in {'z2-symbol-on-dark': (C['ice'], C['red']), 'z2-symbol-on-light': (C['asphalt'], C['red'])}.items():
    files[name] = svg(W2 + dx, H, skew(mark(fg, acc)), 'Z2')
def badge(bgc, fg, acc, size=160):
    ch = 26
    plate = f'<path d="M{ch} 0H{size}V{size-ch}L{size-ch} {size}H0V{ch}Z" fill="{bgc}"/>'
    sc = size * .66 / (W2 + dx); tx = (size - (W2 + dx) * sc) / 2; ty = (size - H * sc) / 2
    return svg(size, size, plate + f'<g transform="translate({tx:.2f} {ty:.2f}) scale({sc:.4f})">{skew(mark(fg, acc))}</g>', 'Z2 Auto', pad=0)
files['z2-badge-dark'] = badge(C['asphalt'], C['ice'], C['red'])
files['z2-badge-red'] = badge(C['red'], C['ice'], C['asphalt'])
files['z2-badge-light'] = badge(C['ice'], C['asphalt'], C['red'])
for n, s in files.items(): open(os.path.join(OUT, n + '.svg'), 'w').write(s)
print(len(files), 'files')
