import math, sys
sys.path.insert(0,'/home/claude/gen'); import ills
VB=(0,0,1200,490)
G=430                 # ground
LEO=92; KAR=G-(G-LEO)/4
r=36
# launch / tessera / station / ship anchors
LX,LS=150,1.1; NOSE=G-146*LS-6
TX,TY,TS=600,LEO,2.0
YH=170               # horizontal run under Tessera
SX,SS=1010,1.9; SY=G-4*SS; CX=SX-14*SS; CY=SY-5*SS-2; XR=1138; YE=G-4
GX,GS=600,1.6; DISH=G-62*GS
YB=466
ROUTE=f'M{LX} {NOSE:.1f} V{YH+r} A{r} {r} 0 0 1 {LX+r} {YH} H{XR-r:.1f} A{r} {r} 0 0 1 {XR:.1f} {YH+r} V{YE:.1f}'
LOOP=ROUTE+f' V{YB-r} A{r} {r} 0 0 1 {XR-r:.1f} {YB} H{LX+r} A{r} {r} 0 0 1 {LX} {YB-r} V{NOSE:.1f}'
RET=f'M{XR:.1f} {YE:.1f} V{YB-r} A{r} {r} 0 0 1 {XR-r:.1f} {YB} H{LX+r} A{r} {r} 0 0 1 {LX} {YB-r} V{G+8}'
PORT=f'M{TX} {TY+30*TS:.1f} V{YH}'
LINK=f'M{GX} {YH+12} V{DISH:.1f}'
LABSTUB=f'M{GX} {G+4} V{YB}'
F='#0B0C0E'
def grp(o,x,y,s,a=0):
    out={}
    for k in ('fill','hatch','axes','detail','structure','outline'):
        out[k]=f'<g transform="translate({x} {y:.1f}) rotate({a}) scale({s})">{o.get(k,"")}</g>'
    return out
def tess():
    import loop2help as h
    return h
# Tessera drawing (same design as before, scaled)
def tessera():
    st=[];de=[];ax=[];ha=[];fl=[]
    oc=lambda rr:' '.join(f'{rr*math.cos(math.radians(22.5+45*k)):.2f},{rr*math.sin(math.radians(22.5+45*k)):.2f}' for k in range(8))
    chip=(f'<polygon points="{oc(17)}" fill="url(#kChip)" /><polygon class="ce" points="{oc(17)}" /><polygon class="ci" points="{oc(14.5)}" />'
      '<circle r="10.5" fill="#1A0D06" /><circle class="cr" r="8" /><circle class="cr" r="4.6" /><circle r="1.8" fill="#FFB27A" />'
      +''.join(f'<path class="cr" d="M{8*math.cos(math.radians(a)):.2f} {8*math.sin(math.radians(a)):.2f}L{10.5*math.cos(math.radians(a)):.2f} {10.5*math.sin(math.radians(a)):.2f}" />' for a in range(0,360,30)))
    for sg in(-1,1):
        x0=17*sg;x1=34*sg
        st.append(f'<path d="M{x0} -2.2H{x1}M{x0} 2.2H{x1}M{x1} -6V6" />')
        de.append(''.join(f'<path d="M{x0+(x1-x0)*t:.1f} -2.2L{x0+(x1-x0)*(t+.25):.1f} 2.2" />' for t in(0,.25,.5,.75)))
        for k in range(4):
            a=34+3+k*21;b=a+19
            xa,xb=(a,b) if sg>0 else(-b,-a)
            fl.append(f'<rect x="{xa}" y="-15" width="19" height="30" fill="{F}" />'); st.append(f'<rect x="{xa}" y="-15" width="19" height="30" />')
            de.append(''.join(f'<path d="M{xa+i*19/5:.2f} -15V15" />' for i in range(1,5))+''.join(f'<path d="M{xa} {-15+j*30/6:.1f}H{xb}" />' for j in range(1,6)))
            if k: hx=(a-3 if sg>0 else -(a-3)); st.append(f'<path d="M{hx-1.5*sg:.1f} -4V4M{hx-1.5*sg:.1f} 0H{hx:.1f}" />')
    ha.append('<path d="M-5 -17L-10 -34H6L5 -17Z" fill="url(#kHatch)" />')
    st.append('<path d="M-5 -17L-10 -34H6L5 -17" /><path d="M-7.5 -26H5.5" />')
    fl.append(f'<path d="M-6 16V30H6V16Z" fill="{F}" />'); st.append('<path d="M-6 16V30H6V16" /><path d="M-8 23H8M-8 30H8" />')
    de.append('<path d="M-3 16V30M3 16V30" />')
    ax.append('<path class="ctr" d="M-132 0H132M0 -42V36" />')
    return {'fill':''.join(fl),'hatch':''.join(ha),'structure':''.join(st),'detail':''.join(de),'axes':''.join(ax)},chip
TD,CHIP=tessera()
L=grp(ills.launch(),LX,G,LS); GD=grp(ills.ground(0),GX,G,GS); SH=grp(ills.ship(),SX,SY,SS)
TT=grp(TD,TX,TY,TS)
def cat(k,*gs): return ''.join(g.get(k,'') for g in gs)
# waves on the right (water), ground on the left
waves=''.join(f'<path d="M{x} {G+dy} q5 -3 10 0 t10 0 t10 0" />' for x,dy in [(905,0),(948,5),(1092,0),(1128,6),(985,10),(1060,11)])
ground=f'<path d="M30 {G}H905" />'
ghatch=f'<path d="M30 {G}H905V{G+8}H30Z" fill="url(#kHatch)" />'
# nodes: corners and evenly along runs
def nodes():
    pts=[(LX,YH+r+18),(LX+r+18,YH),(XR-r-18,YH),(XR,YH+r+18),(TX,YH),(GX,YB),(XR,YB-r-14),(LX,YB-r-14)]
    for x in range(300,int(XR-r-30),150):
        if abs(x-TX)>40: pts.append((x,YH))
    for x in range(300,int(XR-r-30),150):
        if abs(x-GX)>40: pts.append((x,YB))
    return pts
ND=''.join(f'<circle class="no" cx="{x:.1f}" cy="{y:.1f}" r="4.5" /><circle class="ni" cx="{x:.1f}" cy="{y:.1f}" r="1.75" />' for x,y in nodes())
CAPS=''.join(f'<text x="{x:.0f}" y="{y:.0f}" text-anchor="{a}">{t}</text>' for x,y,t,a in [(LX-14,G+26,'LAUNCH · PAD 01','end'),(TX,TY+30*TS+18-2,'','middle'),(TX+252,TY+42,'TESSERA · LEO 400 KM','middle'),(GX+14,G+26,'GROUND STATION · LAB','start'),(SX-50,G+26,'RECOVERY · SPLASHDOWN','start'),(76,LEO-8,'LEO · 400 KM','start'),(1124,KAR-8,'KÁRMÁN · 100 KM','end')])
VBs=' '.join(map(str,VB))
bg=f'''<svg class="kls kbg" viewBox="{VBs}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id="kChip" x1="0" y1="-1" x2="0" y2="1"><stop offset="0" stop-color="#FFB869" /><stop offset=".55" stop-color="#F07A35" /><stop offset="1" stop-color="#D9561F" /></linearGradient>
        <pattern id="kHatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" /></pattern>
      </defs>
      <g class="t axes"><path class="hid" d="M30 {LEO}H1170" /><path class="ctr" d="M30 {KAR:.1f}H1170" /></g>
      <g class="t hatch">{ghatch}</g>
      <g class="t outline">{ground}</g>
      <g class="t detail">{waves}</g>
      <g class="trc"><path class="gr" d="{ROUTE}" /><path class="gr" d="{PORT}" /><path class="gr" d="{LINK}" /><path class="gr hidg" d="{RET}" /><path class="gr hidg" d="{LABSTUB}" />
        <path class="tn" d="{ROUTE}" /><path class="tn" d="{PORT}" /><path class="tn lk" d="{LINK}" /><path class="tn rt" d="{RET}" /><path class="tn rt" d="{LABSTUB}" /></g>
      <g class="nd">{ND}</g>
      <g class="t fillg">{cat('fill',L,GD,SH,TT)}</g>
      <g class="t hatch">{cat('hatch',L,GD,SH,TT)}</g>
      <g class="t axes">{cat('axes',L,GD,SH,TT)}</g>
      <g class="t detail">{cat('detail',L,GD,SH,TT)}</g>
      <g class="t structure">{cat('structure',L,GD,SH,TT)}</g>
      <g class="t outline">{cat('outline',L,GD,SH,TT)}</g>
      <g class="cap">{CAPS}</g>
      <g class="chip" transform="translate({TX} {TY}) scale({TS})">{CHIP}</g>
    </svg>'''
TH=ills.thor()
thor=(f'<g class="thor" id="kThor"><path class="hull" d="{TH["hull"]}" /><path class="sh" d="{TH["shield"]}" /><path class="f" d="{TH["lines"]}" /><path class="hot" d="{TH["hot"]}" /></g>')
fg=f'''<svg class="kls kfg" viewBox="{VBs}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path class="prog" id="kProg" d="{ROUTE}" />
      <path class="link" id="kLink" d="{LINK}" />
      <g transform="translate({TX} {TY})"><circle class="pulse" r="40" /><circle class="pulse p2" r="40" /></g>
      <g class="rip"><circle id="kR1" cx="{XR:.1f}" cy="{G}" r="0" /><circle id="kR2" cx="{XR:.1f}" cy="{G}" r="0" /><circle id="kR3" cx="{XR:.1f}" cy="{G}" r="0" /></g>
      {thor}
      <g class="heli" id="kHeli"><path class="cab" id="kCab" d="M2 4 V4" /><g transform="scale(1.25)"><path class="hb" d="M-20 -2C-20 -10 -12 -14 -2 -14H10L16 -8V0H-14C-18 0 -20 -1 -20 -2Z" /><path class="hs" d="M16 -9L46 -7V-5L16 -2M44 -7L48 -16H50.5L49 -5M2 -14V-18M-12 7H14M-8 0V7M8 0V7M-12 7Q-16 7 -16 4" /><path class="hd" d="M-17 -5C-16 -10 -11 -12 -5 -12V-5ZM0 -12H8V-6H0ZM49 -11m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" /><path class="rot" id="kRot" d="M-30 -19H34" /></g></g>
      <path id="kRoute" d="{ROUTE}" fill="none" stroke="none" />
      <path id="kLoop" d="{LOOP}" fill="none" stroke="none" />
    </svg>'''
mk=[('kM1',LX+26,G-80,'Launch','Thor rides a commercial rocket to low Earth orbit.'),
    ('kM2',TX,TY,'Tessera','Our orbital platform. A universal dock receives Thor, and robots and AI run the experiment.'),
    ('kM3',GX+34,G-14,'Ground station','Data streams down while the experiment runs, and the results come back to your lab.'),
    ('kM4',SX+70,SY-30,'Splashdown','Thor comes home and the results go back to your lab.'),
    ('kM5',1148,KAR,'Kármán line','100 km up, the accepted edge of space.'),
    ('kM6',52,LEO,'Low Earth orbit','Where Tessera flies, about 400 km up.')]
mks=''.join(f'<button class="kmk" type="button" id="{i}" data-x="{x:.1f}" data-y="{y:.1f}" data-t="{t}" data-d="{d}" aria-label="{t}"><i></i></button>' for i,x,y,t,d in mk)
block=f'''<div class="klsw sch" data-vb="{VBs}" data-t="{TX} {TY}" data-dock="{TX}" data-lab="{GX} {YB}" data-splash="{XR:.1f} {G}" data-cradle="{CX:.1f} {CY:.1f}" data-ign="{LX} {G}" data-dish="{GX} {DISH:.1f}">
    {bg}
    {fg}
    <canvas class="kfx" aria-hidden="true"></canvas>
    <button class="kplay" type="button" aria-label="Pause mission"><i></i></button>
    <div class="kmks">{mks}<div class="ktip" role="tooltip"><b></b><span></span></div></div>
    </div>
    '''
s=open('src/pages/v3.astro').read();a=s.index('<div class="klsw');b=s.index('<ol class="kl4">',a)
s=s[:a]+block+s[b:];open('src/pages/v3.astro','w').write(s)
print('ok',len(block))
