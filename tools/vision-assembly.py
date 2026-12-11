import math
F='#0B0C0E'
VB=(0,0,1200,500)
CY=240
def module(id_):
    # side elevation of one Tessera module, horizontal, centred on 0,0
    cells=''.join(f'<path d="M{x} -46V-36M{x} 36V46" />' for x in range(-36,40,12))
    return (f'<g class="mod" id="{id_}">'
      '<g class="arr"><rect x="-44" y="-48" width="88" height="12" /><rect x="-44" y="36" width="88" height="12" />'
      f'<path class="cl" d="M-44 -42H44M-44 42H44" />{cells.replace("<path ","<path class=\"cl\" ")}'
      '<path d="M-3 -36V-22M3 -36V-22M-3 36V22M3 36V22" /></g>'
      f'<path class="bd" d="M-50 -20H50V20H-50Z" fill="{F}" />'
      '<path class="fc" d="M-50 -10H50M-50 10H50M-25 -20V20M0 -20V20M25 -20V20" />'
      f'<path class="rg" d="M-58 -23H-50V23H-58ZM50 -23H58V23H50Z" fill="{F}" />'
      '<path class="rgl" d="M-54 -23V23M54 -23V23" />'
      f'<path class="pt" d="M-62 -15H-58V15H-62ZM58 -15H62V15H58Z" fill="{F}" />'
      '</g>')
def hub(id_):
    oc=' '.join(f'{14*math.cos(math.radians(22.5+45*k)):.2f},{14*math.sin(math.radians(22.5+45*k)):.2f}' for k in range(8))
    return (f'<g class="hub" id="{id_}"><polygon points="{oc}" fill="url(#kAsmChip)" /><polygon class="he" points="{oc}" />'
            '<circle r="6" fill="#1A0D06" /><circle r="2" fill="#FFB27A" /><circle class="fl" r="16" /></g>')
# final layout: name, x, y, angle, arrival direction (dx,dy), hub between it and its parent (x,y)
MODS=[('kA',600,CY,0,(0,0),None),
      ('kB',750,CY,0,(1,0),(675,CY)),
      ('kC',450,CY,0,(-1,0),(525,CY)),
      ('kE',675,CY-75,90,(0,-1),None),
      ('kF',525,CY+75,90,(0,1),None),
      ('kG',900,CY,0,(1,0),(825,CY)),
      ('kH',825,CY+75,90,(0,1),None)]
hubs=[('kh1',675,CY),('kh2',525,CY),('kh3',825,CY)]
G=470
def arc(R,cy,x0=-100,x1=1300): return f'M{x0} {cy-math.sqrt(R*R-(x0-600)**2):.1f} A{R} {R} 0 0 1 {x1} {cy-math.sqrt(R*R-(x1-600)**2):.1f}'
earth=f'<path class="lb" d="{arc(2600,G+2600)}" /><path class="at" d="{arc(2616,G+2600)}" /><path class="at" d="{arc(2634,G+2600)}" />'
caps=''.join(f'<text class="mc" data-for="{i}" x="{x}" y="{y+ (70 if a==0 else 0)}" text-anchor="middle">{t}</text>' for i,x,y,a,t in [])
svg=f'''<svg class="kasv" viewBox="{' '.join(map(str,VB))}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs><linearGradient id="kAsmChip" x1="0" y1="-1" x2="0" y2="1"><stop offset="0" stop-color="#FFB869" /><stop offset=".55" stop-color="#F07A35" /><stop offset="1" stop-color="#D9561F" /></linearGradient></defs>
      <g class="earth">{earth}</g>
      <path class="ax" d="M40 {CY}H1160" />
      <g class="mods">{''.join(f'<g class="mw" data-m="{n}" data-x="{x}" data-y="{y}" data-a="{a}" data-dx="{d[0]}" data-dy="{d[1]}" transform="translate({x} {y}) rotate({a})">{module(n)}</g>' for n,x,y,a,d,h in MODS)}</g>
      <g class="hubs">{''.join(f'<g class="hw" data-h="{n}" transform="translate({x} {y})">{hub(n)}</g>' for n,x,y in hubs)}</g>
    </svg>'''
rail=[('01','One module','Tessera-1','The first autonomous lab in orbit.'),
      ('02','Two modules','Tessera-2','Two modules, docked and working together.'),
      ('03','A full station','Tessera-3','A full station, built module by module.')]
block=f'''<div class="kst kasm" data-kasm><div class="kstin">
    <div class="kasf">
      <span class="kasl brk light">[ Assembly · LEO 400 km ]</span>
      <div class="kasc" aria-hidden="true"><span class="brk light">Modules</span><b data-count>01</b></div>
      {svg}
      <ol class="kasr">{''.join(f'<li class="{"on" if i==0 else ""}"><span class="brk light">{n} · {k}</span><h3>{t}<i>.</i></h3><p>{d}</p></li>' for i,(n,k,t,d) in enumerate(rail))}</ol>
    </div>
  </div></div>'''
s=open('src/pages/v3.astro').read();a=s.index('  <div class="kst" data-kst>');b=s.index('  </div></div>',a)+len('  </div></div>')
s=s[:a]+'  '+block+s[b:];open('src/pages/v3.astro','w').write(s)
print('ok')
