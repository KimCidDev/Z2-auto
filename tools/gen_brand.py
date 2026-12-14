import math, os
import pathlib
OUT = str(pathlib.Path(__file__).resolve().parents[1] / 'brand' / 'logo')
C = dict(asphalt='#0A0D11', graphite='#1B2027', steel='#8B96A3', ice='#EEF3F7', red='#B3121F', signal='#FF4651', cyan='#4FD1E8')
SK = math.tan(math.radians(12))  # forward lean
H = 80
# Z: white bars + red speed diagonal. 2: squared HUD numeral.
Z_BARS = 'M0 0H60V14H0Z M0 66H60V80H0Z'
Z_DIAG = 'M38 14H60L22 66H0Z'
TWO = 'M68 0H124V44H86V66H124V80H68V36H106V14H68Z'
def letters_auto(x0, s, gap=14):
    L = {
     'A': ('M0 80V10L10 0H44V80H32V52H12V80Z M12 40H32V12H14L12 14Z', 44),
     'U': ('M0 0H12V68H32V0H44V70L34 80H0Z', 44),
     'T': ('M0 0H44V12H28V80H16V12H0Z', 44),
     'O': ('M10 0H44V70L34 80H0V10Z M12 12V68H32V12Z', 44),
    }
    parts=[]; x=x0
    for ch in 'AUTO':
        d,w = L[ch]
        parts.append(f'<path transform="translate({x:.2f} {H-80*s:.2f}) scale({s})" d="{d}" fill-rule="evenodd"/>')
        x += (w+gap)*s
    return ''.join(parts), x - gap*s
def mark_group(fg, accent):
    return (f'<path d="{Z_BARS}" fill="{fg}"/><path d="{Z_DIAG}" fill="{accent}"/>'
            f'<path d="{TWO}" fill="{fg}"/>')
def skew(inner, dx):
    return f'<g transform="translate({dx:.2f} 0) skewX(-12)">{inner}</g>'
def svg(w,h,body,title,bg=None,pad=0):
    b = f'<rect x="{-pad}" y="{-pad}" width="{w+2*pad}" height="{h+2*pad}" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {w+2*pad:.2f} {h+2*pad:.2f}" role="img" aria-label="{title}">'
            f'<title>{title}</title>{b}{body}</svg>\n')
dx = SK*H  # shift so skewed shape starts at x>=0
MARK_W = 124 + dx
def primary(fg, accent, auto_col):
    s = 0.36
    auto, end = letters_auto(124+22, s)
    inner = mark_group(fg, accent) + f'<g fill="{auto_col}">{auto}</g>'
    return skew(inner, dx), end + dx
def stacked(fg, accent, auto_col):
    s=0.34
    total = 4*44*s + 3*16*s
    auto,_ = letters_auto(0, s, 16)
    w = max(124, total)
    top = skew(mark_group(fg,accent), dx)
    ah = 80*s
    bot = f'<g transform="translate({(124-total)/2 + SK*ah:.2f} {H+16}) skewX(-12)"><g transform="translate(0 {-(H-ah):.2f})" fill="{auto_col}">{auto}</g></g>'
    line = f'<rect x="{dx*0.15:.2f}" y="{H+8}" width="0" height="0"/>'
    return top+bot, MARK_W, H+16+ah
files = {}
for name,(fg,acc,ac,bg) in {
  'z2-auto-primary-on-dark': (C['ice'],C['red'],C['ice'],None),
  'z2-auto-primary-on-light': (C['asphalt'],C['red'],C['asphalt'],None),
  'z2-auto-primary-white': (C['ice'],C['ice'],C['ice'],None),
  'z2-auto-primary-black': (C['asphalt'],C['asphalt'],C['asphalt'],None),
}.items():
    body,w = primary(fg,acc,ac)
    files[name] = svg(w,H,body,'Z2 Auto',bg,pad=4)
for name,(fg,acc,ac) in {
  'z2-auto-stacked-on-dark': (C['ice'],C['red'],C['steel']),
  'z2-auto-stacked-on-light': (C['asphalt'],C['red'],'#4A5462'),
}.items():
    body,w,h = stacked(fg,acc,ac)
    files[name] = svg(w,h,body,'Z2 Auto',None,pad=4)
# Symbol (monogram) alone
for name,(fg,acc) in {'z2-symbol-on-dark':(C['ice'],C['red']),'z2-symbol-on-light':(C['asphalt'],C['red'])}.items():
    files[name] = svg(MARK_W,H,skew(mark_group(fg,acc),dx),'Z2',None,pad=4)
# Badge / app icon: chamfered plate
def badge(bgc, fg, acc, size=160, line=True):
    ch=26
    plate = f'<path d="M{ch} 0H{size}V{size-ch}L{size-ch} {size}H0V{ch}Z" fill="{bgc}"/>'
    sc = (size*0.70)/MARK_W
    tx = (size - MARK_W*sc)/2; ty=(size - H*sc)/2
    stripe = f'<rect x="{size*0.18:.1f}" y="{size*0.80:.1f}" width="{size*0.38:.1f}" height="{size*0.022:.1f}" fill="{acc}" transform="skewX(-12)"/>' if line else ''
    return svg(size,size, plate + f'<g transform="translate({tx:.2f} {ty-size*0.03:.2f}) scale({sc:.4f})">{skew(mark_group(fg,acc),dx)}</g>', 'Z2 Auto')
files['z2-badge-dark'] = badge(C['asphalt'], C['ice'], C['red'], line=False)
files['z2-badge-red'] = badge(C['red'], C['ice'], C['asphalt'], line=False)
files['z2-badge-light'] = badge(C['ice'], C['asphalt'], C['red'], line=False)
for n,s in files.items():
    open(os.path.join(OUT,n+'.svg'),'w').write(s)
print(sorted(files))
