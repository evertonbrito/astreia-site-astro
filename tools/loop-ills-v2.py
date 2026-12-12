# Loop illustrations, v2: shaded line drawings (volume from soft gradient fills, bright outline, finer inner lines).
# World coordinates of the 1200x490 schematic. Anchors kept: rocket nose ~237, dish feed 330.8, ship cradle ~983/411, Tessera port bottom 152.
import math, re, sys

def P(d, c): return f'<path class="{c}" d="{d}"/>'
def Rr(x, y, w, h, c, r=0): return f'<rect class="{c}" x="{x}" y="{y}" width="{w}" height="{h}"' + (f' rx="{r}"' if r else '') + '/>'
def Ci(x, y, r, c): return f'<circle class="{c}" cx="{x}" cy="{y}" r="{r}"/>'
def poly(pts, r=3.2):
    # closed polygon with rounded corners (quadratic at each vertex)
    n = len(pts); out = []
    for i in range(n):
        p0, v, p1 = pts[i - 1], pts[i], pts[(i + 1) % n]
        def toward(a, b, d):
            dx, dy = a[0] - b[0], a[1] - b[1]; l = math.hypot(dx, dy) or 1; d = min(d, l / 2.2)
            return (b[0] + dx / l * d, b[1] + dy / l * d)
        a, b = toward(p0, v, r), toward(p1, v, r)
        out.append((a, v, b))
    d = f'M{out[0][2][0]:.1f} {out[0][2][1]:.1f}'
    for i in range(1, n + 1):
        a, v, b = out[i % n]
        d += f'L{a[0]:.1f} {a[1]:.1f}Q{v[0]:.1f} {v[1]:.1f} {b[0]:.1f} {b[1]:.1f}'
    return d + 'Z'

DEFS = '''<linearGradient id="kgCyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0F1012"/><stop offset=".42" stop-color="#26272B"/><stop offset=".56" stop-color="#1C1D20"/><stop offset="1" stop-color="#0D0E10"/></linearGradient>
<linearGradient id="kgV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D1E21"/><stop offset="1" stop-color="#0E0F11"/></linearGradient>
<linearGradient id="kgPnl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#17181C"/><stop offset="1" stop-color="#0F1013"/></linearGradient>
<linearGradient id="kgCore" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C56A3C"/><stop offset="1" stop-color="#7E3A1E"/></linearGradient>
<radialGradient id="kgGlow"><stop offset="0" stop-color="#E5602A" stop-opacity=".22"/><stop offset="1" stop-color="#E5602A" stop-opacity="0"/></radialGradient>'''

# ── launch: tower, Starship on its booster, pad ──
def launch():
    o = []
    X = 150
    r = 7.5
    # tower (lattice) to the left
    tx0, tx1, ty0 = 118, 130, 258
    o.append(Rr(tx0, ty0, tx1 - tx0, 430 - ty0, 'sh-v', 2))
    lat = ''.join(f'M{tx0} {y}L{tx1} {y+16}M{tx1} {y}L{tx0} {y+16}' for y in range(ty0, 426, 16))
    o.append(P(lat, 'dt'))
    o.append(Rr(tx0, ty0, tx1 - tx0, 430 - ty0, 'ol', 2))
    o.append(P(f'M{(tx0+tx1)/2} {ty0}V236M{(tx0+tx1)/2-4} 236H{(tx0+tx1)/2+4}', 'ln'))
    # arms (chopsticks + quick disconnect)
    o.append(P(f'M{tx1} 282L{X-8} 272M{tx1} 290L{X-8} 282M{tx1} 352H{X-r}M{tx1} 358H{X-r}', 'ln'))
    # booster (y 330..420) + skirt
    r = 7.5
    o.append(Rr(X-r, 330, 2*r, 90, 'sh-c', 2.5))
    o.append(P(''.join(f'M{X-r} {y}H{X+r}' for y in (348, 366, 384, 402)), 'dt'))
    o.append(Rr(X-r, 330, 2*r, 90, 'ol', 2.5))
    o.append(P(f'M{X-r} 420L{X-r-2} 427H{X+r+2}L{X+r} 420', 'ol'))
    o.append(P(f'M{X-r} 336H{X+r}', 'ln'))
    # grid fins
    o.append(P(f'M{X-r} 338h-5v7h5M{X+r} 338h5v7h-5', 'ln'))
    # ship (y 262..330) with ogive nose to 237
    o.append(P(f'M{X-r} 330V262C{X-r} 250 {X-3} 238 {X} 237C{X+3} 238 {X+r} 250 {X+r} 262V330Z', 'sh-c'))
    o.append(P(f'M{X-r} 330V262C{X-r} 250 {X-3} 238 {X} 237C{X+3} 238 {X+r} 250 {X+r} 262V330', 'ol'))
    o.append(P(f'M{X-r} 330H{X+r}M{X-r} 296H{X+r}', 'ln'))
    o.append(P(f'M{X} 244V326', 'dt'))
    # flaps: forward and aft, close to the hull
    o.append(P(poly([(X-r, 260), (X-r-4, 265), (X-r-4, 273), (X-r, 275)], 1.6) + poly([(X+r, 260), (X+r+4, 265), (X+r+4, 273), (X+r, 275)], 1.6), 'ol'))
    o.append(P(poly([(X-r, 310), (X-r-5, 316), (X-r-5, 328), (X-r, 328)], 1.8) + poly([(X+r, 310), (X+r+5, 316), (X+r+5, 328), (X+r, 328)], 1.8), 'ol'))
    # pad / mount
    o.append(Rr(X-40, 427, 84, 6, 'sh-v', 3)); o.append(Rr(X-40, 427, 84, 6, 'ol', 3))
    o.append(P(f'M{X-20} 420H{X+20}M{X-16} 420L{X-18} 427M{X+16} 420L{X+18} 427M{X-6} 420V427M{X+6} 420V427', 'ln'))
    return ''.join(o)

# ── ground station: building, yoke, dish with feed and orange receiver ──
def station():
    o = []
    X = 600
    bl = [(X-44, 430), (X-44, 410), (X-36, 402), (X+36, 402), (X+44, 410), (X+44, 430)]
    o.append(P(poly(bl, 4), 'sh-v')); o.append(P(poly(bl, 4), 'ol'))
    o.append(P(f'M{X-36} 402V430M{X+36} 402V430', 'dt'))
    o.append(Rr(X - 30, 412, 14, 18, 'ln'))
    o.append(P(f'M{X-6} 412H{X+26}M{X-6} 417H{X+26}M{X-6} 422H{X+20}', 'dt'))
    # yoke
    o.append(P(f'M{X-14} 402L{X-6} 372M{X+14} 402L{X+6} 372M{X-11} 390H{X+11}M{X-8} 381H{X+8}', 'ln'))
    # reflector
    o.append(P(f'M{X-46} 352Q{X} 400 {X+46} 352Q{X} 384 {X-46} 352Z', 'sh-v'))
    o.append(P(f'M{X-46} 352Q{X} 400 {X+46} 352M{X-46} 352Q{X} 384 {X+46} 352', 'ol'))
    o.append(P(f'M{X-38} 359Q{X} 392 {X+38} 359', 'dt'))
    o.append(P(f'M{X-46} 352L{X-3} 333M{X+46} 352L{X+3} 333M{X-24} 371L{X-2} 334M{X+24} 371L{X+2} 334M{X} 372V334', 'ln'))
    o.append(P(f'M{X-4} 334H{X+4}L{X+2} 328H{X-2}Z', 'ol'))
    o.append(Ci(X, 371, 3.6, 'ac'))
    return ''.join(o)

# ── recovery ship ──
def ship():
    o = []
    hull = [(932, 418), (1062, 418), (1094, 409), (1082, 441), (946, 441), (934, 428)]
    o.append(P(poly(hull, 5), 'sh-v'))
    o.append(P(poly(hull, 5), 'ol'))
    o.append(P('M936 432H1086M940 436H1084', 'dt'))
    o.append(P(''.join(f'M{x+2.2} 425a2.2 2.2 0 1 0 -4.4 0a2.2 2.2 0 1 0 4.4 0' for x in range(950, 1060, 12)), 'ln'))
    # superstructure + bridge
    sup = [(1016, 418), (1016, 394), (1052, 394), (1062, 410), (1062, 418)]
    o.append(P(poly(sup, 4), 'sh-v')); o.append(P(poly(sup, 4), 'ol'))
    o.append(''.join(Rr(x, 399, 6, 6, 'ln', 1.2) for x in (1021, 1030, 1039)))
    o.append(P(poly([(1024, 394), (1024, 384), (1048, 384), (1048, 394)], 2.5), 'ol'))
    o.append(P('M1036 384V362M1028 368H1044M1031 374H1041', 'ln'))
    o.append(P('M1050 394V388H1056V394', 'ln'))
    # A-frame and boom aft, with the cradle for Thor
    o.append(P('M940 418L952 378L964 418M944 404H960M952 378L978 388', 'ln'))
    o.append(P('M978 388V398', 'dt'))
    o.append(P('M970 418Q983 409 996 418M974 418V414M983 418V411M992 418V414', 'ln'))
    o.append(P(''.join(f'M{x} 418V414' for x in range(1000, 1015, 4)) + 'M1000 414H1014', 'dt'))
    return ''.join(o)

# ── Tessera: octagonal core with orange plate, radiators, trusses, eight panels ──
def tessera():
    o = []
    X, Y = 600, 92
    o.append(Ci(X, Y, 78, 'glow'))
    # trusses (double lines) behind
    o.append(P(f'M{X-256} {Y-6}H{X+256}M{X-256} {Y+6}H{X+256}', 'ln'))
    # panels
    for s in (-1, 1):
        for k in range(4):
            x0 = X + s * (48 + k * 54) + (0 if s > 0 else -46)
            o.append(Rr(x0, Y - 38, 46, 76, 'sh-p', 4))
            o.append(Rr(x0, Y - 38, 46, 76, 'ol', 4))
            o.append(Rr(x0 + 3, Y - 35, 40, 70, 'dt', 2.5))
            o.append(P(f'M{x0+23} {Y-35}V{Y+35}', 'ln'))
            o.append(P(''.join(f'M{x0+3+i*10} {Y-35}V{Y+35}' for i in (1, 3)) + ''.join(f'M{x0+3} {Y-35+j*10}H{x0+43}' for j in range(1, 7)), 'dt'))
            # small yoke between panels on the truss
            cx = x0 + (50 if s > 0 else -4)
            if k < 3 or s < 0: o.append(P(f'M{cx} {Y-9}V{Y+9}', 'ln'))
    # radiators: top and the port below
    top = [(X - 18, Y - 37), (X + 18, Y - 37), (X + 28, Y - 74), (X - 28, Y - 74)]
    o.append(P(poly(top, 5), 'sh-v')); o.append(P(poly(top, 5), 'ol'))
    o.append(P(f'M{X-24} {Y-62}H{X+24}M{X-21} {Y-50}H{X+21}', 'ln'))
    bot = [(X - 18, Y + 37), (X + 18, Y + 37), (X + 25, Y + 60), (X - 25, Y + 60)]
    o.append(P(poly(bot, 5), 'sh-v')); o.append(P(poly(bot, 5), 'ol'))
    o.append(P(f'M{X-21} {Y+48}H{X+21}M{X-12} {Y+60}V{Y+37}M{X+12} {Y+60}V{Y+37}', 'dt'))
    # core
    oc = lambda r: [(X + math.cos(math.radians(22.5 + 45 * i)) * r, Y + math.sin(math.radians(22.5 + 45 * i)) * r) for i in range(8)]
    o.append(P(poly(oc(42), 6), 'sh-v')); o.append(P(poly(oc(42), 6), 'ol'))
    o.append(P(poly(oc(34), 5), 'core')); o.append(P(poly(oc(34), 5), 'cl'))
    o.append(''.join(Ci(round(X + math.cos(a) * 28, 2), round(Y + math.sin(a) * 28, 2), 1, 'dot') for a in [i * math.pi / 6 for i in range(12)]))
    o.append(Ci(X, Y, 21, 'cin')); o.append(Ci(X, Y, 15, 'cr')); o.append(Ci(X, Y, 10, 'cr')); o.append(Ci(X, Y, 3.2, 'cw'))
    return ''.join(o)

def ill():
    return (f'<g class="ill"><defs>{DEFS}</defs>'
            f'<g data-o="tessera"><g transform="translate(600 92) scale(.68) translate(-600 -92)">{tessera()}</g></g>'
            f'<g data-o="launch">{launch()}</g>'
            f'<g data-o="station">{station()}</g>'
            f'<g data-o="ship">{ship()}</g></g>')

if __name__ == '__main__':
    p = 'src/pages/v3.astro'; s = open(p).read()
    a = s.index('<svg class="kls kbg"'); b = s.index('</svg>', a)
    svg = s[a:b]
    i0 = svg.index('<g class="nd">'); i0 = svg.index('</g>', i0) + 4
    i1 = svg.index('<g class="cap">')
    i0 = svg.index('<g class="ill">') if '<g class="ill">' in svg else i0
    new = svg[:i0] + ill() + '\n      ' + svg[i1:].rstrip() + '\n    '
    s = s[:a] + new + s[b:]
    # Thor: shaded hull and an orange line
    if 'class="stp"' not in s: s = s.replace('<path class="hot" d="M-12 -7.3V7.3M18 -4.6V4.6" /></g>', '<path class="hot" d="M-12 -7.3V7.3M18 -4.6V4.6" /><path class="stp" d="M-27 2.6C-12 4.2 8 3 27 -.6" /></g>', 1)
    open(p, 'w').write(s); print('ok')
