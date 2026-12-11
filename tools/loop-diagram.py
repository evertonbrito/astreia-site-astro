import math
C=(600,1560)
def ay(R,x): return C[1]-math.sqrt(R*R-(x-C[0])**2)
def arc(R,x0=-100,x1=1300): return f'M{x0} {ay(R,x0):.1f} A{R} {R} 0 0 1 {x1} {ay(R,x1):.1f}'
def bez(p0,p1,p2,p3,t):
    u=1-t;return (u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0], u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1])
B1=((230,418),(260,260),(420,100),(570,88)); B2=((630,88),(780,100),(940,260),(970,418))
ROUTE="M230 418 C 260 260, 420 100, 570 88 L630 88 C 780 100, 940 260, 970 418"
def samp(B,n=400):
    pts=[bez(*B,i/n) for i in range(n+1)];L=[0]
    for a,b in zip(pts,pts[1:]):L.append(L[-1]+math.dist(a,b))
    return pts,L
def flanges(B,step=64,skip=26,half=6.5):
    pts,L=samp(B);out=[];d=skip
    while d<L[-1]-skip:
        i=min(range(len(L)),key=lambda k:abs(L[k]-d));a=pts[max(0,i-1)];b=pts[min(len(pts)-1,i+1)]
        tx,ty=b[0]-a[0],b[1]-a[1];m=math.hypot(tx,ty);nx,ny=-ty/m,tx/m;x,y=pts[i]
        for o in(-1.6,1.6):
            cx,cy=x+tx/m*o,y+ty/m*o
            out.append(f'M{cx-nx*half:.1f} {cy-ny*half:.1f}L{cx+nx*half:.1f} {cy+ny*half:.1f}')
        d+=step
    return ''.join(out)
def tang(x):
    s=(x-600)/math.sqrt(1200**2-(x-600)**2);return math.degrees(math.atan(s))
# ---- Tessera (static, at 600,86) ----
def tessera():
    o=[];oct_=' '.join(f'{15*math.cos(math.radians(22.5+45*k)):.2f},{15*math.sin(math.radians(22.5+45*k)):.2f}' for k in range(8))
    st=[f'<polygon points="{oct_}" />']
    de=[];ax=[];ha=[]
    st.append('<circle r="10.5" />')
    de.append('<circle r="7.6" /><circle r="4.2" />'+''.join(f'<path d="M{9.1*math.cos(a):.2f} {9.1*math.sin(a):.2f}l{0:.1f} 0" />' for a in []))
    de.append(''.join(f'<path d="M{7.6*math.cos(math.radians(a)):.2f} {7.6*math.sin(math.radians(a)):.2f}L{10.5*math.cos(math.radians(a)):.2f} {10.5*math.sin(math.radians(a)):.2f}" />' for a in range(0,360,30)))
    for sg in(-1,1):
        x0=15*sg; x1=31*sg
        st.append(f'<path d="M{x0} -1.8H{x1}M{x0} 1.8H{x1}" />')
        de.append(f'<path d="M{x1} -4V4" />')
        for k in range(4):
            a=31+2.5+k*20.5;b=a+18
            xa,xb=(a,b) if sg>0 else(-b,-a)
            st.append(f'<rect x="{xa}" y="-13" width="18" height="26" />')
            de.append(''.join(f'<path d="M{xa+i*4.5:.1f} -13V13" />' for i in range(1,4))+''.join(f'<path d="M{xa} {-13+j*6.5:.1f}H{xb}" />' for j in range(1,4)))
            if k: de.append(f'<path d="M{(xa-2.5 if sg>0 else xb+2.5)+(1.25 if sg>0 else -1.25):.2f} -3V3" />')
    ha.append('<path d="M-4 15L-12 42H7L4 15Z" fill="url(#kHatch)" />')
    st.append('<path d="M-4 15L-12 42H7L4 15" />')
    ax.append('<path d="M-128 0H128M0 -24V50" />')
    return ''.join(ha),''.join(st),''.join(de),''.join(ax)
th,ts,td,tx=tessera()
# ---- launch pad, ground station, splash (local frames on the limb) ----
pad_st='<path d="M-30 0H22M-30 0V5H22V0" /><path d="M-22 0V-46M-14 0V-46M-22 -46H-14M-14 -30H-2M-14 -40H-6" />'
pad_de=''.join(f'<path d="M-22 {-y}L-14 {-y-8}M-14 {-y}L-22 {-y-8}" />' for y in range(0,46,8))+'<path d="M-6 -40V-30" />'
pad_ha='<rect x="-30" y="0" width="52" height="5" fill="url(#kHatch)" />'
gs_st='<g transform="scale(1.6)"><path d="M-6 0H6M0 0V-9M-3 0L0 -9L3 0" /><path d="M-11 -13 Q0 -2 11 -17" /></g>'
gs_de='<g transform="scale(1.6)"><path d="M0 -9L4 -19M-5 -9.5L4 -19L10 -15" /></g>'
sp_de=''.join(f'<path d="M{x} {y} q4 -2.4 8 0 t8 0 t8 0" />' for x,y in [(-34,-2),(-26,3),(-40,8),(6,-2),(14,3),(2,8)])
def g(x,y,a,body): return f'<g transform="translate({x} {y:.1f}) rotate({a:.1f})">{body}</g>'
xL,xG,xS=230,780,970
aL,aG,aS=tang(xL),tang(xG),tang(xS)
earth=(f'<g clip-path="url(#kView)"><g class="earth" clip-path="url(#kEarth)">'
 +''.join(f'<ellipse cx="600" cy="1560" rx="{rx}" ry="1200" />' for rx in(150,300,450,600,750,900,1050))
 +''.join(f'<circle cx="600" cy="1560" r="{r}" />' for r in(1160,1110,1050,980))+'</g></g>')
crust=f'<path d="{arc(1200,-100,1300)} L1300 {ay(1188,1300):.1f} A1188 1188 0 0 0 -100 {ay(1188,-100):.1f}Z" fill="url(#kHatch)" />'
import random
rnd=random.Random(7);st_=[]
while len(st_)<90:
    x=rnd.uniform(-120,1320);y=rnd.uniform(-60,430)
    if y<ay(1250,min(max(x,-99),1299))-6: st_.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.choice([.6,.6,.8,1,1.2])}" opacity="{rnd.uniform(.15,.55):.2f}" />')
stars='<g class="stars">'+''.join(st_)+'</g>'
bg=f'''<svg class="kls kbg" viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <clipPath id="kEarth"><circle cx="600" cy="1560" r="1188" /></clipPath>
        <clipPath id="kView"><rect x="-600" y="-400" width="2400" height="840" /></clipPath>
        <linearGradient id="kEarthS" gradientUnits="userSpaceOnUse" x1="0" y1="360" x2="0" y2="440"><stop offset="0" stop-color="#F1F1EC" stop-opacity="1" /><stop offset="1" stop-color="#F1F1EC" stop-opacity="0" /></linearGradient>
        <pattern id="kHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" /></pattern>
      </defs>
      {stars}
      <g class="t hatch"><g clip-path="url(#kView)">{crust}</g>{g(xL,ay(1200,xL),aL,pad_ha)}<g transform="translate(600 86) scale(1.2)">{th}</g></g>
      <g class="t detail">{earth}<path d="{arc(1216)}" /><path d="{arc(1234)}" /><path class="hid" d="M970 {ay(1176,970):.1f} A1176 1176 0 0 0 230 {ay(1176,230):.1f}" />{g(xL,ay(1200,xL),aL,pad_de)}{g(xG,ay(1200,xG),aG,gs_de)}{g(xS,ay(1200,xS),aS,sp_de)}<g transform="translate(600 86) scale(1.2)">{td}</g></g>
      <g class="t axes"><path class="ctr" d="{arc(1268.5)}" /><g transform="translate(600 86) scale(1.2)">{tx}</g></g>
      <g class="t structure"><path class="hid" d="{arc(1474)}" /><path class="tube" d="{ROUTE}" /><path d="{flanges(B1)}{flanges(B2)}" />{g(xL,ay(1200,xL),aL,pad_st)}{g(xG,ay(1200,xG),aG,gs_st)}<g transform="translate(600 86) scale(1.2)">{ts}</g></g>
      <g class="t outline"><path d="{arc(1200)}" /></g>
    </svg>'''
thor=('<g class="thor" id="kThor"><circle class="halo" cx="22" r="30" fill="url(#kHalo)" />'
 '<path class="hull" d="M30 0 C 20 -1.9, 6 -5.4, -6 -5.6 C -17 -5.7, -24 -4.6, -28 -3.9 L -28 3.9 C -24 4.6, -17 5.7, -6 5.6 C 6 5.4, 20 1.9, 30 0Z" />'
 '<path class="f" d="M-28 -3.9 C -29.6 -2, -29.6 2, -28 3.9M-24 -4.4V4.4M-26.5 -4.1 -24 -1.5M-26.5 -1.5 -24 1.2M-26.5 1.2 -24 3.8" />'
 '<path class="f" d="M-18 0H22M-2 -5.5V5.5" />'
 '<path class="hot" d="M12 -3.2 10 3.2M-12 -5.4 -13 5.4" /></g>')
pk=''.join(f'<path class="pk t{j}" d="{ROUTE}" />' for i in range(3) for j in (0,1))+f'<path class="lpk" id="kLpk" d="M600 106 L {xG+1} {ay(1200,xG)-22:.1f}" />'
comet=''.join(f'<path class="cm c{i}" d="{ROUTE}" />' for i in range(6))
fg=f'''<svg class="kls kfg" viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs><radialGradient id="kGlowG"><stop offset="0" stop-color="#E5602A" stop-opacity=".28" /><stop offset=".5" stop-color="#E5602A" stop-opacity=".08" /><stop offset="1" stop-color="#E5602A" stop-opacity="0" /></radialGradient><radialGradient id="kHalo"><stop offset="0" stop-color="#FFB27A" stop-opacity=".55" /><stop offset=".45" stop-color="#E5602A" stop-opacity=".22" /><stop offset="1" stop-color="#E5602A" stop-opacity="0" /></radialGradient></defs>
      <circle id="kGlow" cx="600" cy="86" r="150" fill="url(#kGlowG)" />
      <path class="prog" id="kProg" d="{ROUTE}" />
      <path class="link" id="kLink" d="M600 106 L {xG+1} {ay(1200,xG)-22:.1f}" />
      <g class="pul" transform="translate(600 86)"><circle class="pulse" r="30" /><circle class="pulse p2" r="30" /></g>
      <g class="rip"><circle id="kR1" cx="970" cy="418.5" r="0" /><circle id="kR2" cx="970" cy="418.5" r="0" /><circle id="kR3" cx="970" cy="418.5" r="0" /></g>
      {pk}
      {comet}
      {thor}
      <path id="kRoute" d="{ROUTE}" fill="none" stroke="none" />
    </svg>'''
def loc(x,a,lx,ly):
    y=ay(1200,x);r=math.radians(a);return x+lx*math.cos(r)-ly*math.sin(r), y+lx*math.sin(r)+ly*math.cos(r)
L1=loc(230,aL,-18,-24);G1=loc(780,aG,26,-18);S1=loc(970,aS,30,-14)
mk=[('kM1',L1[0],L1[1],'Launch','Thor rides a commercial rocket to low Earth orbit.'),
    ('kM2',600,86,'Tessera','Our orbital platform. A universal dock receives Thor, and robots and AI run the experiment.'),
    ('kM3',G1[0],G1[1],'Ground station','Data streams down while the experiment runs.'),
    ('kM4',S1[0],S1[1],'Splashdown','Thor comes home and the results go back to your lab.'),
    ('kM5',1095,ay(1268.5,1095),'Kármán line','100 km up, the accepted edge of space.'),
    ('kM6',1060,ay(1474,1060),'Low Earth orbit','Where Tessera flies, about 400 km up.')]
mks=''.join(f'<button class="kmk" type="button" id="{i}" data-x="{x:.1f}" data-y="{y:.1f}" data-t="{t}" data-d="{d}" aria-label="{t}"><i></i></button>' for i,x,y,t,d in mk)
block=f'''<div class="klsw">
    {bg}
    {fg}
    <div class="kmks">{mks}<div class="ktip" role="tooltip"><b></b><span></span></div></div>
    </div>
    '''
s=open('src/pages/v3.astro').read();a=s.index('<div class="klsw">');b=s.index('<ol class="kl4">',a)
s=s[:a]+block+s[b:];open('src/pages/v3.astro','w').write(s)
print('ok',len(block))
