import math, random
C=(600,1560)
VB=(140,6,920,452)
def ay(R,x): return C[1]-math.sqrt(R*R-(x-C[0])**2)
def arc(R,x0=-100,x1=1300): return f'M{x0} {ay(R,x0):.1f} A{R} {R} 0 0 1 {x1} {ay(R,x1):.1f}'
def bez(B,t):
    p0,p1,p2,p3=B;u=1-t
    return (u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0], u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1])
B1=((230,418),(260,260),(420,100),(570,88)); B2=((630,88),(780,100),(940,260),(970,418))
ROUTE="M230 418 C 260 260, 420 100, 570 88 L630 88 C 780 100, 940 260, 970 418"
def samp(B,n=600):
    pts=[bez(B,i/n) for i in range(n+1)];L=[0]
    for a,b in zip(pts,pts[1:]):L.append(L[-1]+math.dist(a,b))
    return pts,L
def at(B,d):
    pts,L=samp(B);i=min(range(len(L)),key=lambda k:abs(L[k]-d));a=pts[max(0,i-1)];b=pts[min(len(pts)-1,i+1)]
    tx,ty=b[0]-a[0],b[1]-a[1];m=math.hypot(tx,ty);return pts[i],(tx/m,ty/m),L[-1]
STEP,SKIP=96,40
def joints(B):
    _,L=samp(B);out=[];d=SKIP
    while d<L[-1]-SKIP: out.append(d);d+=STEP
    return out
def flange(B,d,half=8):
    (x,y),(tx,ty),_=at(B,d);nx,ny=-ty,tx;o=[]
    for s in(-2.2,2.2):
        cx,cy=x+tx*s,y+ty*s;o.append(f'M{cx-nx*half:.1f} {cy-ny*half:.1f}L{cx+nx*half:.1f} {cy+ny*half:.1f}')
    return ''.join(o),(x,y)
fl=[];nodes=[]
for B in(B1,B2):
    for d in joints(B):
        p,xy=flange(B,d);fl.append(p);nodes.append(xy)
def tang(x): return math.degrees(math.atan((x-600)/math.sqrt(1200**2-(x-600)**2)))
def g(x,a,body,sc=1): return f'<g transform="translate({x} {ay(1200,x):.1f}) rotate({a:.2f}) scale({sc})">{body}</g>'
# ---------- Tessera ----------
def tessera():
    st=[];de=[];ax=[];ha=[]
    oc=lambda r:' '.join(f'{r*math.cos(math.radians(22.5+45*k)):.2f},{r*math.sin(math.radians(22.5+45*k)):.2f}' for k in range(8))
    global CHIP
    CHIP=(f'<polygon points="{oc(17)}" fill="url(#kChip)" />'
      f'<polygon class="ce" points="{oc(17)}" /><polygon class="ci" points="{oc(14.5)}" />'
      '<circle r="10.5" fill="#1A0D06" /><circle class="cr" r="8" /><circle class="cr" r="4.6" /><circle r="1.8" fill="#FFB27A" />'
      +''.join(f'<path class="cr" d="M{8*math.cos(math.radians(a)):.2f} {8*math.sin(math.radians(a)):.2f}L{10.5*math.cos(math.radians(a)):.2f} {10.5*math.sin(math.radians(a)):.2f}" />' for a in range(0,360,30)))
    for sg in(-1,1):
        x0=17*sg;x1=34*sg
        st.append(f'<path d="M{x0} -2.2H{x1}M{x0} 2.2H{x1}M{x1} -6V6" />')
        de.append(''.join(f'<path d="M{x0+(x1-x0)*t:.1f} -2.2V2.2" />' for t in(.25,.5,.75)))
        for k in range(4):
            a=34+3+k*21;b=a+19
            xa,xb=(a,b) if sg>0 else(-b,-a)
            st.append(f'<rect x="{xa}" y="-15" width="19" height="30" fill="#000" />')
            de.append(''.join(f'<path d="M{xa+i*19/5:.2f} -15V15" />' for i in range(1,5))+''.join(f'<path d="M{xa} {-15+j*30/6:.1f}H{xb}" />' for j in range(1,6)))
            if k: hx=(a-3 if sg>0 else -(a-3)); st.append(f'<path d="M{hx-1.5*sg:.1f} -4V4M{hx-1.5*sg:.1f} 0H{hx:.1f}" />')
    ha.append('<path d="M-5 -17L-10 -34H6L5 -17Z" fill="url(#kHatch)" />')
    st.append('<path d="M-5 -17L-10 -34H6L5 -17" /><path d="M-7.5 -26H5.5" />')
    st.append('<path d="M-6 16V30H6V16" fill="#000" /><path d="M-8 23H8M-8 30H8" />')
    de.append('<path d="M-3 16V30M3 16V30" />')
    ax.append('<path d="M-132 0H132M0 -42V36" />')
    return ''.join(ha),''.join(st),''.join(de),''.join(ax)
th,ts,td,tx=tessera()
TS=1.3
TY=56
# ---------- launch site: tower + rocket ----------
pad_st=('<path d="M-46 0H34V6H-46Z" fill="#000" /><path d="M-30 0V-118M-18 0V-118M-30 -118H-18" />'
 '<path d="M-18 -98H-6M-18 -70H-6M-18 -42H-6" />'
 '<path d="M0 -4V-96C0 -108 4 -118 7 -124C10 -118 14 -108 14 -96V-4Z" fill="#000" />'
 '<path d="M0 -14L-7 -2V0H0M14 -14L21 -2V0H14" />')
pad_de=(''.join(f'<path d="M-30 {-y}L-18 {-y-12}M-18 {-y}L-30 {-y-12}" />' for y in range(0,118,12))
 +'<path d="M0 -60H14M0 -88H14M2 -96H12M7 -96V-4" /><path d="M3 -30H11V-46H3Z" />')
pad_ha='<path d="M-46 0H34V6H-46Z" fill="url(#kHatch)" />'
# ---------- ground station: lattice + dish ----------
gs_st=('<path d="M-16 0H16M-10 0L-3 -26H3L10 0" /><path d="M-26 -38C-16 -20 14 -20 26 -44" />'
 '<path d="M-26 -38L26 -44" />')
gs_de=('<path d="M-8.4 -6H8.4M-6.6 -13H6.6M-4.8 -20H4.8M-8.4 -6L6.6 -13L-4.8 -20" />'
 '<path d="M0 -24L2 -52M-14 -33L2 -52L16 -36" /><circle cx="2" cy="-53" r="2" />')
# ---------- splash: recovery ship + waves ----------
sh_st=('<path d="M18 -2H70L64 7H24Z" fill="#000" /><path d="M30 -2V-12H50V-2M36 -12V-20H44V-12M40 -20V-28" />')
sh_de=('<path d="M24 3H66M33 -7H47M52 -2L60 -12" />'+''.join(f'<path d="M{x} {y} q4 -2.6 8 0 t8 0 t8 0" />' for x,y in [(-36,-3),(-28,3),(-42,9),(-6,9),(70,4),(78,-2)]))
xL,xG,xS=230,780,970;aL,aG,aS=tang(xL),tang(xG),tang(xS)
GSY=ay(1200,xG)-50
LINKPTS=[(600,96),(600,176),(600+(GSY-46-176),GSY-46),(782,GSY-46),(782,GSY-8)]
LINK='M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in LINKPTS)
rnd=random.Random(7);st_=[]
while len(st_)<110:
    x=rnd.uniform(VB[0]-20,VB[0]+VB[2]+20);y=rnd.uniform(VB[1]-10,430)
    if y<ay(1258,x)-8: st_.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.choice([.5,.6,.7,.9,1.1])}" opacity="{rnd.uniform(.12,.5):.2f}" />')
stars='<g class="stars">'+''.join(st_)+'</g>'
earth=(f'<g clip-path="url(#kView)"><g class="earth" clip-path="url(#kEarth)">'
 +''.join(f'<ellipse cx="600" cy="1560" rx="{rx}" ry="1188" />' for rx in(180,420,660,900))
 +''.join(f'<circle cx="600" cy="1560" r="{r}" />' for r in(1160,1110))+'</g></g>')
crust=f'<path d="{arc(1200,-100,1300)} L1300 {ay(1188,1300):.1f} A1188 1188 0 0 0 -100 {ay(1188,-100):.1f}Z" fill="url(#kHatch)" />'
def tubeoff(off):
    pts=[]
    for B in (B1,None,B2):
        if B is None: continue
        pp,_=samp(B,240)
        if pts and B is B2: pass
        pts.append(pp)
    seq=pts[0]+[(600,88)]+pts[1]
    out=[]
    for i,(x,y) in enumerate(seq):
        a=seq[max(0,i-1)];b=seq[min(len(seq)-1,i+1)];tx,ty=b[0]-a[0],b[1]-a[1];m=math.hypot(tx,ty) or 1
        out.append((x-ty/m*off,y+tx/m*off))
    return 'M'+' L'.join(f'{x:.2f} {y:.2f}' for x,y in out)
TUBE=tubeoff(6)+tubeoff(-6)
cap=''.join(flange(B,d,10.5)[0] for B,d in ((B1,3),(B2,samp(B2)[1][-1]-3)))
nd=''.join(f'<circle class="no" cx="{x:.1f}" cy="{y:.1f}" r="4.5" /><circle class="ni" cx="{x:.1f}" cy="{y:.1f}" r="1.75" />' for x,y in nodes+LINKPTS[1:4]+[(230,418.5),(970,418.5)])
VBs=' '.join(map(str,VB))
bg=f'''<svg class="kls kbg" viewBox="{VBs}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <clipPath id="kEarth"><circle cx="600" cy="1560" r="1188" /></clipPath>
        <clipPath id="kView"><rect x="-600" y="-400" width="2400" height="{VB[1]+VB[3]+400}" /></clipPath>
        <linearGradient id="kEarthS" gradientUnits="userSpaceOnUse" x1="0" y1="370" x2="0" y2="{VB[1]+VB[3]}"><stop offset="0" stop-color="#F1F1EC" /><stop offset="1" stop-color="#F1F1EC" stop-opacity="0" /></linearGradient>
        <linearGradient id="kChip" x1="0" y1="-1" x2="0" y2="1"><stop offset="0" stop-color="#FFB869" /><stop offset=".55" stop-color="#F07A35" /><stop offset="1" stop-color="#D9561F" /></linearGradient>
        <pattern id="kHatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" /></pattern>
      </defs>
      {stars}
      <g class="t detail">{earth}<path d="{arc(1222)}" /></g>
      <g class="t hatch"><g clip-path="url(#kView)">{crust}</g></g>
      <g class="t axes"><path class="ctr" d="{arc(1268.5)}" /></g>
      <g class="t structure"><path class="hid" d="{arc(1474)}" /></g>
      <g class="trc"><path class="gr" d="{ROUTE}" /><path class="gr" d="{LINK}" /><path class="tn" d="{ROUTE}" /><path class="tn lk" d="{LINK}" /></g>
      <g class="nd">{nd}</g>
      <g class="t outline"><path d="{arc(1200)}" /></g>
      <g class="t hatch">{g(xL,aL,'<g transform="translate(-30 0)">'+pad_ha+'</g>')}</g>
      <g class="t structure">{g(xL,aL,'<g transform="translate(-30 0)">'+pad_st+'</g>')}{g(xG,aG,gs_st)}{g(xS,aS,sh_st)}</g>
      <g class="t detail">{g(xL,aL,'<g transform="translate(-30 0)">'+pad_de+'</g>')}{g(xG,aG,gs_de)}{g(xS,aS,sh_de)}</g>
      <g transform="translate(600 {TY}) scale({TS})"><g class="t axes">{tx}</g><g class="t hatch">{th}</g><g class="t structure">{ts}</g><g class="t detail">{td}</g><g class="chip">{CHIP}</g></g>
    </svg>'''
thor=('<g class="thor" id="kThor">'
 '<path class="hull" d="M34 0 C 22 -2.1, 7 -6.1, -7 -6.3 C -19 -6.4, -27 -5.2, -32 -4.4 L -32 4.4 C -27 5.2, -19 6.4, -7 6.3 C 7 6.1, 22 2.1, 34 0Z" />'
 '<path class="sh" d="M-32 -4.4 C -34 -2.2, -34 2.2, -32 4.4 L-28 4.9 V-4.9Z" />'
 '<path class="f" d="M-20 0H26M-3 -6.2V6.2M10 -4.6 8 4.6M-14 -6.2 -15 6.2M2 -3H18" />'
 '<path class="hot" d="M14 -3.6 12 3.6" /></g>')
fg=f'''<svg class="kls kfg" viewBox="{VBs}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path class="prog" id="kProg" d="{ROUTE}" />
      <path class="link" id="kLink" d="{LINK}" />
      <g transform="translate(600 {TY})"><circle class="pulse" r="40" /><circle class="pulse p2" r="40" /></g>
      <g class="rip"><circle id="kR1" cx="970" cy="418.5" r="0" /><circle id="kR2" cx="970" cy="418.5" r="0" /><circle id="kR3" cx="970" cy="418.5" r="0" /></g>
      {thor}
      <path id="kRoute" d="{ROUTE}" fill="none" stroke="none" />
    </svg>'''
def loc(x,a,lx,ly):
    y=ay(1200,x);r=math.radians(a);return x+lx*math.cos(r)-ly*math.sin(r), y+lx*math.sin(r)+ly*math.cos(r)
L1=loc(xL,aL,-54,-70);G1=loc(xG,aG,0,-30);S1=loc(xS,aS,44,-24)
mk=[('kM1',*L1,'Launch','Thor rides a commercial rocket to low Earth orbit.'),
    ('kM2',600,TY,'Tessera','Our orbital platform. A universal dock receives Thor, and robots and AI run the experiment.'),
    ('kM3',*G1,'Ground station','Data streams down while the experiment runs.'),
    ('kM4',*S1,'Splashdown','Thor comes home and the results go back to your lab.'),
    ('kM5',1030,ay(1268.5,1030),'Kármán line','100 km up, the accepted edge of space.'),
    ('kM6',990,ay(1474,990),'Low Earth orbit','Where Tessera flies, about 400 km up.')]
mks=''.join(f'<button class="kmk" type="button" id="{i}" data-x="{x:.1f}" data-y="{y:.1f}" data-t="{t}" data-d="{d}" aria-label="{t}"><i></i></button>' for i,x,y,t,d in mk)
block=f'''<div class="klsw" data-vb="{VBs}" data-gs="782 {GSY-8:.1f}">
    {bg}
    {fg}
    <canvas class="kfx" aria-hidden="true"></canvas>
    <div class="kmks">{mks}<div class="ktip" role="tooltip"><b></b><span></span></div></div>
    </div>
    '''
s=open('src/pages/v3.astro').read();a=s.index('<div class="klsw"');b=s.index('<ol class="kl4">',a)
s=s[:a]+block+s[b:];open('src/pages/v3.astro','w').write(s)
print('ok',len(block),len(nodes))
