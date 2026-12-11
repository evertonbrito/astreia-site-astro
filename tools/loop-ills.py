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
    o={'fill':'','outline':'','structure':'','detail':'','hatch':'','axes':''}
    # pad deck + flame trench
    o['fill']+=P('M-58 0H40V7H-58Z',fill=F)
    o['hatch']+=P('M-58 0H-14V7H-58ZM14 0H40V7H14Z',fill='url(#kHatch)')
    o['structure']+=P('M-58 0H40M-58 7H40M-14 0V7M14 0V7M-14 7Q0 13 14 7')
    # launch mount
    o['structure']+=P('M-11 0V-6H11V0M-11 -6L-8 -9H8L11 -6')
    o['detail']+=P('M-7 -6V0M0 -6V0M7 -6V0')
    # rocket: body radius 5.2
    r=5.2; s1=-9; s1t=-92; s2t=-120; ft=-146
    body=f'M{-r} {s1}V{s2t}H{r}V{s1}Z'
    o['fill']+=P(body,fill=F)
    q=r+1.4
    o['fill']+=P(f'M{-r} {s2t}L{-q} {s2t-3}V{s2t-12}C{-q} {ft+6} -2.4 {ft} 0 {ft}C2.4 {ft} {q} {ft+6} {q} {s2t-12}V{s2t-3}L{r} {s2t}Z',fill=F)
    o['outline']+=P(f'M{-r} {s1}V{s2t}M{r} {s1}V{s2t}M{-r} {s1}H{r}')
    o['outline']+=P(f'M{-r} {s2t}L{-q} {s2t-3}V{s2t-12}C{-q} {ft+6} -2.4 {ft} 0 {ft}C2.4 {ft} {q} {ft+6} {q} {s2t-12}V{s2t-3}L{r} {s2t}')
    o['structure']+=P(f'M{-q} {s2t-12}H{q}')
    o['structure']+=P(f'M{-r} {s1t}H{r}M{-r} {s1t-4}H{r}M{-r} {s1+10}H{r}')   # interstage + engine skirt
    o['detail']+=P(f'M0 {s2t}V{ft+2}')                                         # fairing seam
    o['detail']+=P(f'M{r-1.6} {s1+10}V{s1t}')                                  # raceway
    o['structure']+=P(f'M{-r-.2} {s1-1}L{-r-1.6} {s1-3}V{s1-30}L{-r-.2} {s1-32}M{r+.2} {s1-1}L{r+1.6} {s1-3}V{s1-30}L{r+.2} {s1-32}')  # folded legs
    o['structure']+=P(f'M{-r} {s1t+6}h-3.6v-5h3.6M{r} {s1t+6}h3.6v-5h-3.6')    # grid fins
    o['detail']+=P(f'M{-r-3.6} {s1t+3.5}h3.6M{r} {s1t+3.5}h3.6')
    o['detail']+=''.join(P(f'M{-r} {y}H{r}') for y in (-40,-66))               # tank domes (panel lines)
    # tower (left), lattice 9 wide
    tx0,tx1,tt=-36,-27,-158
    o['structure']+=P(f'M{tx0} 0V{tt}M{tx1} 0V{tt}M{tx0} {tt}H{tx1}')
    o['detail']+=''.join(P(f'M{tx0} {-y}L{tx1} {-y-9}M{tx1} {-y}L{tx0} {-y-9}M{tx0} {-y}H{tx1}') for y in range(0,158,9))
    o['structure']+=P(f'M{(tx0+tx1)/2} {tt}V{tt-16}')                          # lightning mast
    # access arms: crew arm to fairing base, umbilicals
    for y,l in ((s2t+4,1),(s1t-10,0),(-52,0)):
        o['structure']+=P(f'M{tx1} {y-3}H{-r-1.2}M{tx1} {y+1}H{-r-1.2}' if l else f'M{tx1} {y}L{-r} {y+6}')
        if l: o['detail']+=''.join(P(f'M{x} {y-3}L{x+3} {y+1}') for x in range(-27,-8,4))
    # centre line of rocket
    o['axes']+=P(f'M0 10V{ft-10}',cls='ctr')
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
