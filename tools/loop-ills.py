# Line illustrations for the loop. Each returns {tone: svg markup}; local units, y up = negative.
import math
F='#0B0C0E'
def P(d,cls=None,fill=None): return f'<path d="{d}"'+(f' class="{cls}"' if cls else '')+(f' fill="{fill}"' if fill else '')+' />'
def R(x,y,w,h,fill=None): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}"'+(f' fill="{fill}"' if fill else '')+' />'
def C(x,y,r,fill=None): return f'<circle cx="{x}" cy="{y}" r="{r}"'+(f' fill="{fill}"' if fill else '')+' />'
def merge(*ds):
    o={}
    for d in ds:
        for k,v in d.items(): o[k]=o.get(k,'')+v
    return o
def tr(d,x,y,r=0,s=1): return {k:f'<g transform="translate({x} {y}) rotate({r}) scale({s})">{v}</g>' for k,v in d.items()}

# ---------------- launch site: pad, tower, rocket ----------------
def launch():
    # Starship on the launch mount, with the "chopsticks" tower
    o={'fill':'','outline':'','structure':'','detail':'','hatch':'','axes':''}
    # ground + mount (table on six legs)
    o['fill']+=P('M-64 0H44V7H-64Z',fill=F)
    o['hatch']+=P('M-64 0H44V7H-64Z',fill='url(#kHatch)')
    o['structure']+=P('M-64 0H44M-64 7H44')
    o['fill']+=P('M-15 -20H15V-14H-15Z',fill=F)
    o['structure']+=P('M-15 -20H15V-14H-15ZM-13 -14L-15 0M-7 -14L-8 0M-1 -14V0M7 -14L8 0M13 -14L15 0')
    o['detail']+=P('M-15 -17H15M-11 -14L-4 0M4 0L11 -14')
    r=6.6; b0=-20; b1=-128; s1=-214
    # Super Heavy booster: long stainless body, engine skirt, grid fins near the top
    o['fill']+=P(f'M{-r} {b0}V{b1}H{r}V{b0}Z',fill=F)
    o['outline']+=P(f'M{-r} {b0}V{b1}M{r} {b0}V{b1}M{-r} {b0}H{r}')
    o['structure']+=P(f'M{-r} {b0-5}H{r}M{-r} {b1+16}H{r}')
    o['detail']+=''.join(P(f'M{-r} {y}H{r}') for y in range(b0-14,b1+14,-9))
    o['structure']+=P(f'M{-r} {b1+6}h-4v-7h4M{r} {b1+6}h4v-7h-4')
    o['detail']+=P(f'M{-r-4} {b1+2.5}h4M{r} {b1+2.5}h4')
    # hot-stage ring
    o['fill']+=P(f'M{-r} {b1}V{b1-5}H{r}V{b1}Z',fill=F)
    o['hatch']+=P(f'M{-r} {b1}V{b1-5}H{r}V{b1}Z',fill='url(#kHatch)')
    o['structure']+=P(f'M{-r} {b1}H{r}M{-r} {b1-5}H{r}')
    # Starship: same diameter, ogive nose, heat-shield line, aft and forward flaps tight to the hull
    t0=b1-5; nb=s1+20
    o['fill']+=P(f'M{-r} {t0}V{nb}C{-r} {s1+7} -2.6 {s1} 0 {s1}C2.6 {s1} {r} {s1+7} {r} {nb}V{t0}Z',fill=F)
    o['outline']+=P(f'M{-r} {t0}V{nb}C{-r} {s1+7} -2.6 {s1} 0 {s1}C2.6 {s1} {r} {s1+7} {r} {nb}V{t0}')
    o['detail']+=''.join(P(f'M{-r} {y}H{r}') for y in range(t0-9,nb,-9))
    o['detail']+=P(f'M{-r+1.8} {t0}V{nb+2}')
    o['structure']+=P(f'M{-r} {t0-3}L{-r-3.6} {t0-6}V{t0-20}L{-r} {t0-23}M{r} {t0-3}L{r+3.6} {t0-6}V{t0-20}L{r} {t0-23}')
    o['structure']+=P(f'M{-r} {nb+4}L{-r-2.4} {nb+2}V{nb-6}L{-r} {nb-8}M{r} {nb+4}L{r+2.4} {nb+2}V{nb-6}L{r} {nb-8}')
    # tower ("chopsticks"): lattice, carriage and two straight arms reaching the booster
    tx0,tx1,tt=-42,-31,-246
    o['structure']+=P(f'M{tx0} 0V{tt}M{tx1} 0V{tt}M{tx0} {tt}H{tx1}')
    o['detail']+=''.join(P(f'M{tx0} {-y}L{tx1} {-y-11}M{tx1} {-y}L{tx0} {-y-11}M{tx0} {-y}H{tx1}') for y in range(0,246,11))
    o['structure']+=P(f'M{(tx0+tx1)/2} {tt}V{tt-14}')
    ch=b1+14
    o['fill']+=P(f'M{tx1} {ch-6}H{tx1+5}V{ch+8}H{tx1}Z',fill=F)
    o['structure']+=P(f'M{tx1} {ch-6}H{tx1+5}V{ch+8}H{tx1}M{tx1+5} {ch-2}H{-r-1}M{tx1+5} {ch+4}H{-r-1}')
    qd=t0-40
    o['structure']+=P(f'M{tx1} {qd}H{-r-1}M{tx1} {qd+4}H{-r-1}')
    o['axes']+=P(f'M0 10V{s1-12}',cls='ctr')
    return o

# ---------------- ground station: building, pedestal, dish ----------------
def ground(aim=-28):
    o={'fill':'','outline':'','structure':'','detail':'','hatch':'','axes':''}
    o['fill']+=P('M-22 0V-15H22V0Z',fill=F)
    o['outline']+=P('M-22 0V-15H22V0')
    o['detail']+=P('M-17 0V-9H-11V0')+''.join(P(f'M{x} -11H{x+5}M{x} -8H{x+5}') for x in (2,10))
    o['hatch']+=P('M-26 0H26V4H-26Z',fill='url(#kHatch)')
    o['structure']+=P('M-26 0H26M-26 4H26')
    # pedestal + yoke
    o['fill']+=P('M-7 -15L-4.5 -34H4.5L7 -15Z',fill=F)
    o['structure']+=P('M-7 -15L-4.5 -34H4.5L7 -15M-5.6 -24H5.6')
    o['structure']+=C(0,-37,3.2)+P('M-4.5 -34L-6 -38M4.5 -34L6 -38')
    # dish, aimed up-left (rotate -28)
    dish=('M-30 0Q0 15 30 0'          # reflector
          'M-30 0Q0 9 30 0')          # rim thickness
    d={'fill':P('M-30 0Q0 15 30 0Q0 9 -30 0Z',fill=F),
       'outline':P('M-30 0Q0 15 30 0Q0 9 -30 0Z'),
       'structure':P('M-30 0L0 -21M30 0L0 -21M0 7.5V-21')+P('M-2.2 -21H2.2L1.4 -26H-1.4Z'),
       'detail':P('M-22 4.6Q-11 9.4 0 10.4Q11 9.4 22 4.6M-15 7.2L-8 13M15 7.2L8 13M0 7.5V13M-8 13H8'),
       'axes':P('M0 14V-34',cls='ctr')}
    o=merge(o,tr(d,0,-41,aim))
    return o

# ---------------- recovery ship ----------------
def ship():
    o={'fill':'','outline':'','structure':'','detail':'','hatch':'','axes':''}
    hull='M-40 -2H26L42 -7L35 9H-36L-41 2Z'
    o['fill']+=P(hull,fill=F); o['outline']+=P(hull)
    o['structure']+=P('M-38 4H37')                                            # waterline band
    o['hatch']+=P('M-38 4H37L35 9H-36Z',fill='url(#kHatch)')
    o['detail']+=''.join(C(x,1.2,.9) for x in range(-30,24,7))               # portholes
    # bridge / superstructure
    o['fill']+=P('M4 -2V-14H24L27 -8V-2Z',fill=F)
    o['structure']+=P('M4 -2V-14H24L27 -8V-2M8 -14V-19H20V-14')
    o['detail']+=''.join(R(x,-12,2.6,2.6) for x in range(7,22,4))
    o['structure']+=P('M14 -19V-30M9 -26H19M11 -30H17')                       # mast + radar
    o['structure']+=P('M19 -14V-21H24V-14')                                   # funnel on the bridge roof
    # A-frame + cradle on aft deck
    o['structure']+=P('M-38 -2L-32 -24L-26 -2M-35 -13H-29M-32 -24L-20 -20')
    o['detail']+=P('M-20 -20V-10')
    o['structure']+=P('M-22 -2Q-14 -9 -6 -2')                                 # empty cradle for Thor
    o['detail']+=P('M-19 -2V-5.4M-14 -2V-6.2M-9 -2V-4.6')
    return o

# ---------------- Thor (side elevation, nose to +x), length 70 ----------------
def thor():
    hull='M36 0C26 -2.2 12 -6.6 -4 -7.2C-17 -7.6 -27 -6.6 -34 -5.6L-34 5.6C-27 6.6 -17 7.6 -4 7.2C12 6.6 26 2.2 36 0Z'
    return {
     'hull':hull,
     'shield':'M-34 -5.6C-36.6 -3 -36.6 3 -34 5.6L-29.5 6.2V-6.2Z',
     'lines':'M-24 0H30M-29.5 -6.2V6.2M-12 -7.3V7.3M6 -6.9V6.9M18 -4.6V4.6M0 -4H16Q20 -4 22 -2',
     'hot':'M-12 -7.3V7.3M18 -4.6V4.6',
        }
