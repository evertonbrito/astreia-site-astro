/* Scroll choreography for the home page (GSAP + ScrollTrigger + Lenis). */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const W=()=>innerWidth,H=()=>innerHeight;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),seg=(p,a,b)=>clamp((p-a)/(b-a)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, eOut=t=>1-Math.pow(1-t,3);
const NS='http://www.w3.org/2000/svg';
const arrow='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 8h12M9 3l5 5-5 5"/></svg>';

/* ================= content ================= */
const apps=[
 ['g-pharma','Pharmaceuticals',[['Protein crystals','Larger, better-ordered crystals for structure-based drug design.'],['Antibody formulations','Uniform crystalline suspensions for high-concentration doses.'],['Small-molecule APIs','Control over crystal form for compounds such as ritonavir.'],['Drug particles & microcapsules','Even particle size and shell thickness, without settling.']]],
 ['g-bio','Biotechnology',[['3D organoids','Liver and cardiac models that grow in three dimensions.'],['Tissue scaffolds & cartilage','Printed structures that hold their shape while they mature.'],['Bioinks & cell cultures','Suspensions that stay mixed, with no sedimentation.']]],
 ['g-mat','Advanced materials',[['ZBLAN optical fibre','Fluoride glass drawn with fewer crystal defects.'],['Semiconductor crystals','Zinc telluride, gallium arsenide and others, grown more uniformly.'],['Photonics & laser media','IR lenses, laser crystals, filters and optical gratings.']]]];
const AV=[['assets/micro-564.webp','Protein crystals grown in microgravity','Paulson et al., 2025'],['assets/micro-562.webp','3D cell spheroid in suspension','Mozneb et al., 2024'],[null,'Fibre preform, cross-section','Schematic']];
const fibre='<svg viewBox="0 0 320 170" aria-hidden="true"><g fill="none" stroke="#0B0D0C" stroke-width="1">'+[66,52,40,27,13].map((r,i)=>`<circle cx="104" cy="85" r="${r}" stroke-opacity="${.25+i*.15}"/>`).join('')+'<circle cx="104" cy="85" r="4" fill="#E5602A" stroke="none"/><path d="M190 85 H300 M190 65 H300 M190 105 H300" stroke-opacity=".4"/></g></svg>';
const AD=['Larger, better-ordered crystals and more uniform formulations.','Tissues and cell cultures that grow in three dimensions.','Glass, crystals and optics with fewer defects.'];
{const st=$('#astack');st.className='fcards';st.innerHTML=apps.map(([id,nm,rows],i)=>{const [src,cap,cr]=AV[i];return `<article class="fcard" id="${id}">
 <figure class="fvis">${src?`<img src="${src}" alt="${cap}" loading="lazy">`:fibre}<figcaption>${cap}</figcaption></figure>
 <div class="fbody"><div class="fmeta"><span>0${i+1}</span><span>${rows.length} areas</span></div><h3 class="fname">${nm}</h3><p class="fdesc">${AD[i]}</p>
 <button type="button" class="fmore" aria-expanded="false"><span>See the areas</span><i aria-hidden="true"></i></button>
 <div class="flist"><ul>${rows.map((r)=>`<li><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ul></div></div></article>`}).join('');
 st.querySelectorAll('.fmore').forEach(b=>b.addEventListener('click',()=>{const c=b.closest('.fcard'),o=!c.classList.contains('open');c.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.querySelector('span').textContent=o?'Close':'See the areas';const l=c.querySelector('.flist');gsap.to(l,{height:o?l.scrollHeight:0,duration:.6,ease:'power3.inOut',onComplete:()=>window.ScrollTrigger&&ScrollTrigger.refresh()})}));}

const team=[['f','Gabriel Leal','CEO & Co-founder','Founded Psyche Aerospace and shipped four autonomous aircraft and two AI rovers, including the Harpia P-71 agricultural drone. Designs the motors, writes the firmware.',['Psyche Aerospace','Turing']],
 ['f','Artur Ulsenheimer','CTO & Co-founder','Materials at extremes at Ohio State\'s MATX Lab, running test campaigns for organisations including NASA. Best Prototype, NASA Human Lander Challenge 2025.',['Ohio State','NASA','Embraer']],
 ['a','Dr. Larry DeLucas','Advisor','Former NASA astronaut and STS-50 payload specialist. Led ISS protein crystallisation studies and commercialised the technology.',[]],
 ['a','Dr. Gordon Roesler','Advisor','Former DARPA program manager who led RSGS, SUMO and FREND. President of Robots in Space. PhD in Physics, MIT.',[]],
 ['a','Dr. Iain Boyd','Advisor','Co-developed MONACO for hypersonic flow and modelled heating during NASA\'s Stardust reentry.',[]]];
false&&($('#tgrid').innerHTML=`<ol class="fnd">${team.filter(t=>t[0]==='f').map(([k,n,r,d,aff],i)=>`<li class="fr"><div class="fl"><span class="ri">0${i+1} · ${r}</span><h3 class="fn">${n}</h3></div><div class="fb"><p>${d}</p><div class="aff">${aff.map(a=>`<span>${a}</span>`).join('')}</div></div></li>`).join('')}</ol>
 <div class="adv"><div class="t-label">Advisors</div><ol>${team.filter(t=>t[0]==='a').map(([k,n,r,d])=>`<li><h4>${n}</h4><p>${d}</p></li>`).join('')}</ol></div>`);

/* split headings into words for reveals */
$$('[data-split]').forEach(h=>{h.setAttribute('aria-label',h.textContent.trim());h.innerHTML=h.textContent.trim().split(/\s+/).map(w=>`<span class="wd" aria-hidden="true">${[...w].map(c=>`<span class="ch">${c}</span>`).join('')}</span>`).join(' ')});

/* comparison sliders */
$$('[data-cmp]').forEach(c=>{const r=$('input',c);const set=v=>c.style.setProperty('--pos',v+'%');r.addEventListener('input',()=>set(r.value));c._set=v=>{r.value=v;set(v)}});

/* clocks */
const t0=performance.now(),pad=n=>String(n).padStart(2,'0');
setInterval(()=>{const d=new Date();$('#utc').textContent=pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+':'+pad(d.getUTCSeconds());const s=Math.floor((performance.now()-t0)/1000);$('#hudClock').textContent='T+ '+pad(Math.floor(s/3600))+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60)},1000);


/* ================= polish layer ================= */
/* buttons: duplicate label for the roll */
$$('.btn').forEach(b=>{const t=[...b.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(!t)return;const txt=t.textContent.trim();const r=document.createElement('span');r.className='roll';r.innerHTML=`<span>${txt}</span><span aria-hidden="true">${txt}</span>`;b.replaceChild(r,t)});
/* fill headline: words light up with scroll */
$$('[data-fill]').forEach(h=>{h.innerHTML=h.textContent.trim().split(/\s+/).map(w=>`<span class="fw">${w}</span>`).join(' ')});
/* spotlight */
$$('.prod,.pc').forEach(c=>{if(c.classList.contains('prod'))c.insertAdjacentHTML('afterbegin','<span class="glow"></span>');c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px')})});
/* side rail */
const secs=$$('main>section[data-sec]');
$('#rail').innerHTML=secs.map((s,i)=>`<a href="#${s.id}"><span>${String(i+1).padStart(2,'0')} ${s.dataset.sec}</span><i></i></a>`).join('');
const railA=$$('#rail a');
/* custom cursor */
const cur=$('#cur'),curL=$('#curL');let cx0=-100,cy0=-100,cx1=-100,cy1=-100;
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  addEventListener('pointermove',e=>{cx0=e.clientX;cy0=e.clientY;cur.classList.add('on');const t=e.target.closest('[data-cursor]');const l=e.target.closest('a,button,input,label');cur.classList.toggle('lbl',!!t&&!l);cur.classList.toggle('link',!!l);if(t)curL.textContent=t.dataset.cursor});
  document.addEventListener('pointerleave',()=>cur.classList.remove('on'));
}
const curTick=()=>{cx1+=(cx0-cx1)*.2;cy1+=(cy0-cy1)*.2;cur.firstElementChild.style.transform=`translate(${cx0}px,${cy0}px)`;cur.children[1].style.left=cx1+'px';cur.children[1].style.top=cy1+'px';curL.style.left=cx1+'px';curL.style.top=cy1+'px'};
/* ================= starfield ================= */
const cv=$('#stars'),cx=cv.getContext('2d');let stars=[],dpr=1,mx=0,my=0,drift=0;
const sizeStars=()=>{dpr=Math.min(devicePixelRatio||1,2);cv.width=W()*dpr;cv.height=H()*dpr;stars=Array.from({length:Math.round(W()*H()/2600)},()=>({x:Math.random(),y:Math.random(),z:Math.random(),t:Math.random()*6}))};
sizeStars();addEventListener('resize',sizeStars);
addEventListener('pointermove',e=>{mx=e.clientX/W()-.5;my=e.clientY/H()-.5});
const drawStars=tm=>{cx.clearRect(0,0,cv.width,cv.height);const sy=scrollY;for(const s of stars){const d=.15+s.z*.85;let y=(s.y*H()-sy*d*.06)%H();if(y<0)y+=H();let x=(s.x*W()-mx*d*14-drift*d)%W();if(x<0)x+=W();const a=(.2+.6*s.z)*(RM?1:.75+.25*Math.sin(tm/900+s.t));cx.fillStyle=`rgba(241,241,236,${a})`;const r=(s.z>.93?1.5:.75)*dpr;cx.fillRect(x*dpr,(y-my*d*10)*dpr,r,r)}};

/* ================= geometry helpers ================= */
/* Earth limb image (2386×536) fits a circle centred (2420,5732) r 5727 in image px */
const LIMB={w:2386,h:536,cx:2420,cy:5732,r:5727};
function placeEarth(img,x,y,w){const k=w/LIMB.w;img.setAttribute('x',x);img.setAttribute('y',y);img.setAttribute('width',w);img.setAttribute('height',LIMB.h*k);return{cx:x+LIMB.cx*k,cy:y+LIMB.cy*k,r:LIMB.r*k}}
const onCircle=(E,R,x)=>({x,y:E.cy-Math.sqrt(R*R-(x-E.cx)**2)});
function arcPath(E,R,x0,x1,n=60){let d='';for(let i=0;i<=n;i++){const p=onCircle(E,R,lerp(x0,x1,i/n));d+=(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)}return d}

/* ================= hero scene ================= */
const HE=placeEarth($('#hEarth'),-520,560,2650);
const skyAR=()=>$('#heroSky').setAttribute('preserveAspectRatio',W()<700?'xMaxYMid slice':'xMidYMid slice');skyAR();addEventListener('resize',skyAR);
const hR=HE.r+250,hR2=HE.r+150;
$('#hOrbit').setAttribute('d',arcPath(HE,hR,-100,1700));
$('#hGlow').setAttribute('cx',HE.cx);$('#hGlow').setAttribute('cy',HE.cy);$('#hGlow').setAttribute('r',HE.r*1.03);
const hTes=null;
let hClock=0;
function heroFrame(dt){
  hClock+=RM?0:dt;
  if(!hTes)return;
  const tx=1150+Math.sin(hClock/14000)*60;           // Tessera drifts slowly along its orbit
  const p=onCircle(HE,hR,tx),ang=Math.atan2(HE.cy-p.y,HE.cx-p.x)*180/Math.PI-90;
  hTes.setAttribute('transform',`translate(${p.x-380} ${p.y-250}) rotate(${(ang*.6).toFixed(2)} 380 180)`);
}

/* ================= loop scene ================= */
const LE=placeEarth($('#lEarth'),-120,600,2000);
const site=(x,ang=0)=>{const p=onCircle(LE,LE.r,x);return p};
const LS=site(330),LDraw=site(1290);
const ROT=-3.2;                                  // Earth turns under the station during the run phase
const rotPt=(p,deg)=>{const a=deg*Math.PI/180,dx=p.x-LE.cx,dy=p.y-LE.cy;return{x:LE.cx+dx*Math.cos(a)-dy*Math.sin(a),y:LE.cy+dx*Math.sin(a)+dy*Math.cos(a)}};
const LD=rotPt(LDraw,ROT);                       // landing site after rotation
$('#siteL').setAttribute('transform',`translate(${LS.x} ${LS.y})`);$('#siteR').setAttribute('transform',`translate(${LDraw.x} ${LDraw.y})`);
const DOCK={x:790,y:293},OUT={x:-.748,y:.663},DSC=1.15;
const DOCKED={x:DOCK.x+OUT.x*62*DSC,y:DOCK.y+OUT.y*62*DSC},DANG=Math.atan2(-OUT.y,-OUT.x)*180/Math.PI;
const dUp=`M${LS.x} ${LS.y} C${LS.x+10} ${LS.y-300} ${DOCKED.x+OUT.x*200} ${DOCKED.y+OUT.y*200} ${DOCKED.x} ${DOCKED.y}`;
const dDn=`M${DOCKED.x} ${DOCKED.y} C${DOCKED.x+OUT.x*130} ${DOCKED.y+OUT.y*130} ${LD.x-60} ${LD.y-360} ${LD.x} ${LD.y}`;
['trkUp','trUp','trUpGlow'].forEach(id=>$('#'+id).setAttribute('d',dUp));['trkDn','trDn','trDnGlow'].forEach(id=>$('#'+id).setAttribute('d',dDn));
$('#dlink').setAttribute('d',`M${DOCK.x+20} ${DOCK.y+10} Q ${(DOCK.x+LD.x)/2+120} ${(DOCK.y+LD.y)/2-60} ${LD.x} ${LD.y}`);
{const g=document.createElementNS(NS,'g');g.innerHTML=Array.from({length:260},()=>`<circle cx="${(Math.random()*1600).toFixed(0)}" cy="${(Math.random()*900).toFixed(0)}" r="${(Math.random()<.92?.7:1.3)}" fill="#F1F1EC" opacity="${(.15+Math.random()*.6).toFixed(2)}"/>`).join('');$('#lsvg').insertBefore(g,$('#cam'))}
const trUp=$('#trUp'),trUpG=$('#trUpGlow'),trDn=$('#trDn'),trDnG=$('#trDnGlow'),dlink=$('#dlink');
const LU=trUp.getTotalLength(),LDn=trDn.getTotalLength(),LL=dlink.getTotalLength();
[trUp,trUpG].forEach(e=>e.style.strokeDasharray=LU);[trDn,trDnG].forEach(e=>e.style.strokeDasharray=LDn);
const vThor=$('#vThor'),thorA=$('#thorA'),thorB=$('#thorB'),plasma=$('#plasma'),cam=$('#cam'),earthG=$('#earth');
const scanR=$('#scanR');scanR.innerHTML=[0,1,2].map(()=>`<circle cx="800" cy="262" r="60"/>`).join('');const scans=[...scanR.children];
const pk=$('#pkts');pk.innerHTML='<circle r="2.4"/>'.repeat(9);const pkts=[...pk.children];
const partsG=$('#parts');const PN=46;partsG.innerHTML='<circle r="1.6"/>'.repeat(PN);const parts$=[...partsG.children].map(c=>({c,x:0,y:0,life:0,vx:0,vy:0,hot:false}));
let pi=0;
function emit(x,y,ang,hot){const P=parts$[pi++%PN];const a=(ang+180+(Math.random()-.5)*30)*Math.PI/180,sp=hot?2.2:1.2;P.x=x;P.y=y;P.vx=Math.cos(a)*sp;P.vy=Math.sin(a)*sp;P.life=1;P.hot=hot}
function stepParts(){for(const P of parts$){if(P.life<=0){P.c.setAttribute('opacity',0);continue}P.life-=.035;P.x+=P.vx;P.y+=P.vy;P.c.setAttribute('cx',P.x.toFixed(1));P.c.setAttribute('cy',P.y.toFixed(1));P.c.setAttribute('fill',P.hot?'#FF8A4C':'#F1F1EC');P.c.setAttribute('opacity',(P.life*.8).toFixed(2))}}
const arcD=(a0,a1,r=60)=>{const p=a=>[66+r*Math.cos((a-90)*Math.PI/180),66+r*Math.sin((a-90)*Math.PI/180)];if(a1-a0<.01)return'';const[s0,s1]=p(a0),[e0,e1]=p(a1);return`M${s0} ${s1} A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${e0} ${e1}`};
const aUp=$('#aUp'),aRun=$('#aRun'),aDn=$('#aDn'),phEls=$$('#phs .ph');
let LP=0,lastPh=-1,lastPos=null;const SB=[0,1/7,2/7,3/7,4/7,5/7,6/7,1.001];
const setT=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
function camAt(p){ /* keyframes: [progress, scale, focusX, focusY] */
  const K=[[0,1,800,450],[.3,1.06,760,420],[.38,1.55,800,300],[.62,1.5,800,300],[.7,1.08,880,430],[1,1,800,450]];
  let i=0;while(i<K.length-2&&p>K[i+1][0])i++;const a=K[i],b=K[i+1],t=ease(seg(p,a[0],b[0]));
  const s=lerp(a[1],b[1],t),fx=lerp(a[2],b[2],t),fy=lerp(a[3],b[3],t);
  cam.setAttribute('transform',`translate(800 450) scale(${s}) translate(${-fx} ${-fy})`);
}
function renderLoop(p){
  LP=p;camAt(p);
  const up=ease(seg(p,.12,.31)),run=seg(p,.36,.62),dn=seg(p,.68,.93);
  const dnE=dn<.5?2*dn*dn:1-Math.pow(-2*dn+2,2)/2;
  trUp.style.strokeDashoffset=LU*(1-up);trUpG.style.strokeDashoffset=LU*(1-up);
  trDn.style.strokeDashoffset=LDn*(1-dnE);trDnG.style.strokeDashoffset=LDn*(1-dnE);
  trUp.style.opacity=trUpG.style.opacity=1-seg(p,.6,.75)*.7;
  earthG.setAttribute('transform',`rotate(${ROT*ease(seg(p,.34,.66))} ${LE.cx} ${LE.cy})`);
  drift=seg(p,.34,.66)*W()*.25;
  /* vehicle */
  let pos=null,ang=0,hot=0;
  if(p<=.12){const q=trUp.getPointAtLength(0),q2=trUp.getPointAtLength(3);pos=q;ang=Math.atan2(q2.y-q.y,q2.x-q.x)*180/Math.PI;}
  else if(p>.12&&p<.31){const q=trUp.getPointAtLength(LU*up),q2=trUp.getPointAtLength(Math.min(LU,LU*up+2));pos=q;ang=Math.atan2(q2.y-q.y,q2.x-q.x)*180/Math.PI;}
  else if(p>=.31&&p<=.68){pos=DOCKED;ang=DANG}
  else if(p>.68&&p<.93){const q=trDn.getPointAtLength(LDn*dnE),q2=trDn.getPointAtLength(Math.min(LDn,LDn*dnE+2));pos=q;const ta=Math.atan2(q2.y-q.y,q2.x-q.x)*180/Math.PI;let d=((ta-DANG+540)%360)-180;ang=DANG+d*ease(seg(dn,.08,.3));hot=Math.sin(Math.PI*clamp((dn-.2)/.65))}
  if(pos){vThor.setAttribute('opacity',1);const sc=p<.5?lerp(1.5,DSC,up):lerp(DSC,1.45,dnE);vThor.setAttribute('transform',`translate(${pos.x} ${pos.y}) rotate(${ang-195.8}) scale(${sc})`);
    thorB.setAttribute('opacity',hot>.15?1:0);thorA.setAttribute('opacity',hot>.15?0:1);plasma.setAttribute('opacity',hot.toFixed(2));
    if(p>.12&&lastPos&&Math.hypot(pos.x-lastPos.x,pos.y-lastPos.y)>1.5&&!RM){emit(pos.x,pos.y,ang,hot>.2);emit(pos.x,pos.y,ang,hot>.2)}lastPos=pos}
  else{vThor.setAttribute('opacity',0);lastPos=null}
  $('#heatwash').style.opacity=(hot*.95).toFixed(2);
  $('#lClouds').style.transform=`translateY(${(1-eOut(seg(p,.74,.95)))*100}%)`;
  /* docking flash */
  const df=seg(p,.3,.36);const fl=$('#dockFlash');fl.setAttribute('r',8+df*70);fl.setAttribute('opacity',df>0&&df<1?(1-df):0);
  /* landing ring */
  const lf=seg(p,.92,.98);$('#siteRing').setAttribute('r',14+lf*50);$('#siteRing').setAttribute('stroke-opacity',(.6*(1-lf)).toFixed(2));
  /* data link while running */
  const link=seg(p,.4,.46)*(1-seg(p,.6,.66));dlink.setAttribute('stroke-opacity',(link*.5).toFixed(2));dlink._on=link;
  /* dial + copy */
  {const ls=$$('.lsteps b');ls.forEach((x,i)=>x.style.transform=`scaleX(${seg(p,SB[i],SB[i+1]).toFixed(3)})`)}
  aUp.setAttribute('d',arcD(2,2+116*seg(p,.12,.33)));aRun.setAttribute('d',arcD(122,122+116*seg(p,.35,.65)));aDn.setAttribute('d',arcD(242,242+116*seg(p,.67,.97)));
  let ph=0;while(ph<6&&p>=SB[ph+1])ph++;const mph=ph<4?0:ph<5?1:2;
  if(ph!==lastPh){const prev=lastPh;lastPh=ph;setT('#dialN','0'+(ph+1));if(prev!=null&&prev>=0&&!RM){const d=ph>prev?1:-1;gsap.fromTo('#dialN',{attr:{y:76+18*d},opacity:0},{attr:{y:76},opacity:1,duration:.55,ease:'expo.out',overwrite:true})}
    phEls.forEach((e,i)=>{const els=$$('.t-label,.t-h2,.t-body',e);if(i===ph){gsap.set(e,{autoAlpha:1});gsap.fromTo(els,{y:22,opacity:0},{y:0,opacity:1,duration:.7,stagger:.07,ease:'expo.out',overwrite:true})}else if(i===prev){gsap.to(els,{y:-14,opacity:0,duration:.3,overwrite:true,onComplete:()=>{if(lastPh!==i)gsap.set(e,{autoAlpha:0})}})}else gsap.set(e,{autoAlpha:0})});
    $$('.lsteps div').forEach((d,i)=>{d.classList.toggle('cur',i===ph);d.classList.toggle('done',i<ph)})}
  setT('#tPh',['Ascent','On station','Re-entry'][mph]);setT('#tVe',mph===1?'Tessera':'Thor');
  setT('#tPa',p<.12?'Loaded':mph===0?'Ascending':mph===1?'In experiment':dn>=1?'Delivered':'Descending');
  setT('#tDa',mph===1?'Live':mph===2?(hot>.3?'Blackout':'Archived'):'Standby');$('#tDa').classList.toggle('hot',mph===1||hot>.3);
}
function loopAmbient(t){const on=lastPh===1;
  scans.forEach((c,i)=>{const k=(t/2400+i/3)%1;c.setAttribute('r',50+k*160);c.setAttribute('stroke-opacity',on&&!RM?((1-k)*.3).toFixed(3):0)});
  pkts.forEach((c,i)=>{const k=(t/2600+i/pkts.length)%1;const q=dlink.getPointAtLength(LL*k);c.setAttribute('cx',q.x);c.setAttribute('cy',q.y);c.setAttribute('opacity',on&&!RM?((dlink._on||0)*Math.sin(Math.PI*k)).toFixed(2):0)});
  stepParts();}

/* ================= no-GSAP fallback ================= */
if(!window.gsap||!window.ScrollTrigger){$('#phs').style.position='static';$$('.ph').forEach(p=>p.style.position='static');const f=t=>{drawStars(t);heroFrame(16);requestAnimationFrame(f)};requestAnimationFrame(f);return}

gsap.registerPlugin(ScrollTrigger);if(window.SplitText)gsap.registerPlugin(SplitText);
renderLoop(0);
const hO=$('#hOrbit'),hOL=hO.getTotalLength();hO.style.strokeDasharray=hOL;
let lenis=null;
if(!RM&&window.Lenis){lenis=new Lenis({lerp:.085,wheelMultiplier:.9});lenis.on('scroll',ScrollTrigger.update);window.__lenis=lenis;gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0)}
window.__skyOn=true;window.__globeOn=true;
ScrollTrigger.create({trigger:'#hero',start:'top bottom',endTrigger:'#science',end:'bottom top',onToggle:x=>{window.__skyA=x.isActive}});window.__skyA=true;
ScrollTrigger.create({trigger:'footer',start:'top bottom',end:'max',onToggle:x=>{window.__skyB=x.isActive}});
ScrollTrigger.create({trigger:'#hero',start:'top bottom',endTrigger:'#science',end:'top top',onToggle:x=>{window.__globeOn=x.isActive}});
gsap.ticker.add((time,dt)=>{const t=performance.now();if(window.__skyA||window.__skyB)drawStars(t);if(window.__skyA)heroFrame(dt);loopAmbient(t)});
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href');const el=id==='#top'?document.body:$(id);if(!el)return;e.preventDefault();lenis?lenis.scrollTo(el,{duration:1.8}):el.scrollIntoView({behavior:RM?'auto':'smooth'})}));

/* nav: theme follows the section under it, hides on scroll down */
const nav=$('#nav');let lastY=0;
ScrollTrigger.create({start:0,end:'max',onUpdate:s=>{const y=s.scroll();nav.classList.toggle('solid',y>40);nav.classList.toggle('hide',y>lastY+2&&y>H()*.9);if(y<lastY-2)nav.classList.remove('hide');lastY=y;
  const a=s.progress*Math.PI*2;$('#hudDot').setAttribute('cx',28+26*Math.cos(a));$('#hudDot').setAttribute('cy',13+10*Math.sin(a));$('#hud').classList.toggle('on',y>H()*.7)}});

/* section transitions: light / orange panels open from an inset card to full bleed */
$$('.reveal').forEach(sec=>gsap.fromTo(sec,{clipPath:()=>`inset(0px ${W()<820?12:Math.round(W()*.045)}px 0px round 28px)`},{clipPath:'inset(0px 0px 0px round 0px)',ease:'none',scrollTrigger:{trigger:sec,start:'top bottom',end:'top 15%',scrub:true,invalidateOnRefresh:true}}));
$$('[data-split]').forEach(h=>{const pinSec=h.closest('.loop,.road');gsap.from($$('.ch',h),{yPercent:90,rotateX:-95,opacity:0,duration:1.3,stagger:.014,ease:'expo.out',scrollTrigger:{trigger:pinSec||h,start:pinSec?'top 40%':'top 85%'}})});


/* ---------- polish: rail, bars, fills, reveals ---------- */
gsap.ticker.add(curTick);
ScrollTrigger.create({start:()=>H()*.6,end:'max',onToggle:s=>$('#rail').classList.toggle('on',s.isActive)});
$$('[data-sh]').forEach(b=>{const tl=gsap.timeline({scrollTrigger:{trigger:b,start:'top 88%'}});tl.from($('.rl',b),{scaleX:0,duration:1.4,ease:'expo.inOut'}).from($$('.sq,.n,.nm',b),{y:10,opacity:0,stagger:.06,duration:.8,ease:'expo.out'},0).from($('.mt',b),{opacity:0,x:-10,duration:.8,ease:'expo.out'},.4)});
$$('[data-fill]').forEach(h=>{const ws=$$('.fw',h);ScrollTrigger.create({trigger:h,start:'top 80%',end:'bottom 45%',scrub:true,onUpdate:s=>{const n=Math.round(s.progress*ws.length);ws.forEach((w,i)=>w.classList.toggle('on',i<n))}})});
$$('.hm').forEach(m=>gsap.from(m,{opacity:0,y:12,duration:1,ease:'expo.out',scrollTrigger:{trigger:m,start:'top 85%'}}));
/* media reveal: wipe up + settle */
$$('.prod').forEach((c,i)=>{gsap.fromTo(c,{clipPath:'inset(100% 0% 0% 0% round 20px)'},{clipPath:'inset(0% 0% 0% 0% round 20px)',duration:1.5,delay:i*.12,ease:'expo.inOut',scrollTrigger:{trigger:c,start:'top 85%'}});$('img',c)&&gsap.from($('img',c),{scale:1.25,duration:2,delay:i*.12,ease:'expo.out',scrollTrigger:{trigger:c,start:'top 85%'}})});

gsap.fromTo('#wm img',{yPercent:60},{yPercent:0,ease:'none',scrollTrigger:{trigger:'#wm',start:'top bottom',end:'bottom bottom',scrub:true}});
/* ---------- hero ---------- */
const intro=gsap.timeline({paused:true,defaults:{ease:'expo.out'}});
intro.from('#heroTitle .ln>span',{yPercent:112,filter:'blur(16px)',opacity:0,duration:1.7,stagger:.12})
 .from('#heroSub',{y:22,opacity:0,duration:1.2,stagger:.08},'-=1.3').from('#hvis',{x:60,opacity:0,duration:2,ease:'expo.out'},'-=1.6')
 .from('#backers .bkrow',{y:16,opacity:0,duration:1},'-=1')
 .from('#hCam,#globe',{opacity:0,duration:2.4},0)
 .from('#hOrbit',{strokeDashoffset:hOL,duration:3.2,ease:'power2.inOut'},.2);


/* preloader: orbit closes as the page loads, then the curtain lifts into the hero intro */
{const pre=$('#pre'),num=$('#preN'),bar=$('#pbar');const SEG=34;bar.innerHTML='<i></i>'.repeat(SEG);const segs=[...bar.children];const o={v:0};
 lenis&&lenis.stop();
 const finish=()=>gsap.timeline().to('.pc1',{opacity:0,y:-16,duration:.5,ease:'power2.in',delay:.25}).to(pre,{yPercent:-100,duration:1.1,ease:'expo.inOut'},'-=.1').add(()=>{pre.remove();lenis&&lenis.start()}).add(()=>intro.play(),'-=.55');
 if(RM){pre.remove();intro.progress(1)}else{gsap.from('.pc1 img',{opacity:0,y:14,duration:.9,ease:'expo.out'});gsap.to(o,{v:1,duration:1.9,ease:'power1.inOut',onUpdate:()=>{const n=Math.round(o.v*SEG);segs.forEach((g,i)=>g.classList.toggle('on',i<n));num.textContent=Math.round(o.v*100)+'%'},onComplete:finish})}}


/* ---------- platform ---------- */



/* ---------- section numbers + figure labels follow page order ---------- */
$$('[data-sh]').forEach(b=>{const sec=b.closest('section');const k=secs.indexOf(sec);if(k>=0)$('.n',b).textContent=String(k+1).padStart(2,'0')});
$$('.hm[data-fig]').forEach(m=>{const k=secs.indexOf(m.closest('section'));m.innerHTML=`Fig. ${String(k+1).padStart(2,'0')}<br>${m.dataset.fig}`});

/* ---------- scramble: technical labels decode as they arrive ---------- */
const GL='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·—';
const scramble=el=>{const t=el.dataset.txt||(el.dataset.txt=el.textContent);let f=0;const n=t.length;const id=setInterval(()=>{f++;el.textContent=[...t].map((c,i)=>c===' '||i<f*n/14?c:GL[Math.random()*GL.length|0]).join('');if(f>=14){clearInterval(id);el.textContent=t}},38)};
if(false)$$('.sh .nm,.sh .mt,.t-mono:not(.hm):not(.mcard .t-mono)').forEach(el=>{if(el.children.length)return;ScrollTrigger.create({trigger:el,start:'top 92%',once:true,onEnter:()=>scramble(el)})});

/* ---------- fixed CTA (Endurosat): visible between hero and contact ---------- */
ScrollTrigger.create({trigger:'#why',start:'top 60%',endTrigger:'#contact',end:'top 80%',onToggle:s=>$('#fcta').classList.toggle('on',s.isActive)});

/* ---------- mission data trace ---------- */
{const A=$('#tlmA'),B=$('#tlmB'),T=$('#tlmT'),G=$('#uiG'),N=$('#uiN');let ph=0,mon=false;
  A&&new IntersectionObserver(e=>{mon=e[0].isIntersecting}).observe(A.closest('svg')||A);
  gsap.ticker.add(()=>{if(RM||!mon)return;ph+=.012;let a='',b='';for(let x=0;x<=400;x+=8){const u=x/400;a+=(x?'L':'M')+x+' '+(100-70*u+8*Math.sin(u*9+ph)).toFixed(1);b+=(x?'L':'M')+x+' '+(40+10*Math.sin(u*14-ph*1.4)+5*Math.sin(u*31+ph)).toFixed(1)}A.setAttribute('d',a);B.setAttribute('d',b);T.textContent=(20.4+Math.sin(ph*1.3)*.15).toFixed(2)+' °C';G.textContent='+'+(62+Math.sin(ph*.4)*3).toFixed(1)+'%';const sec=59-Math.floor(ph*8)%60;N.textContent='00:'+String(sec).padStart(2,'0')});
}
/* ---------- WHY: dot globe (Endurosat) reached by pulling back from the hero (Vast) ---------- */
{const cv=$('#globe'),g=cv.getContext('2d');let dpr=1,w=0,h=0;
 const N=9000,P=[];const ga=Math.PI*(3-Math.sqrt(5));
 const hsh=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
 const vn=(x,y,z)=>{const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,f=t=>t*t*(3-2*t);let v=0;for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){v+=hsh(xi+a,yi+b,zi+c)*(a?f(xf):1-f(xf))*(b?f(yf):1-f(yf))*(c?f(zf):1-f(zf))}return v};
 const fbm=(x,y,z)=>vn(x*1.6,y*1.6,z*1.6)*.55+vn(x*3.4,y*3.4,z*3.4)*.28+vn(x*7,y*7,z*7)*.17;
 for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),t=ga*i;const x=Math.cos(t)*r,z=Math.sin(t)*r;P.push([x,y,z,fbm(x+3,y+3,z+3)>.47])}
 const size=()=>{dpr=Math.min(devicePixelRatio||1,2);w=cv.clientWidth;h=cv.clientHeight;cv.width=w*dpr;cv.height=h*dpr};size();addEventListener('resize',size);
 const earthImg=new Image();earthImg.src='assets/earth-limb.webp';const tesImg=new Image();tesImg.src='assets/tessera-small.webp';
 const heroCircle=()=>{const sc=Math.max(w/1600,h/900),ox=w<700?w-1600*sc:(w-1600*sc)/2,oy=(h-900*sc)/2;return{x:ox+HE.cx*sc,y:oy+HE.cy*sc,r:HE.r*sc}};
 const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const st={pull:0,rot:0,ph:0};window.__globe=st;
 const tilt=.38,ct=Math.cos(tilt),stt=Math.sin(tilt);
 const proj=(x,y,z,a)=>{const ca=Math.cos(a),sa=Math.sin(a);const X=x*ca+z*sa,Z=-x*sa+z*ca;const Y=y*ct-Z*stt,Z2=y*stt+Z*ct;return[X,Y,Z2]};
 const frame=()=>{if(!window.__globeOn&&w)return;if(cv.clientWidth!==w||cv.clientHeight!==h)size();if(!w)return;const t=performance.now()/1000;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
   const mob=w<820,k=st.pull;window.__gPull=k;
   const tab=w<1200&&!mob,R0=Math.min(w,h)*(mob?.36:tab?.33:.37);
   const hc=heroCircle(),ek=sm(0,1,k),X1=mob?w*.5:tab?w*.75:w*.73,Y1=mob?h*.3:h*.5;
   const R=Math.exp(lerp(Math.log(hc.r),Math.log(R0),ek)),cx=lerp(hc.x,X1,ek),cy=lerp(hc.y-hc.r,Y1-R0,ek)+R; /* the horizon (top of the disc) travels smoothly while the radius shrinks */
   const tex=1-sm(.15,.6,k),dots=sm(.25,.8,k);
   const a=st.rot+(RM?0:t*.05);
   /* atmosphere */
   const ag=Math.min(R*.18,70),gr=g.createRadialGradient(cx,cy,R-ag*.2,cx,cy,R+ag);gr.addColorStop(0,'rgba(124,196,255,.24)');gr.addColorStop(1,'rgba(124,196,255,0)');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,R+ag,0,Math.PI*2);g.fill();
   {const bg=g.createRadialGradient(cx-R*.35,cy-R*.35,R*.1,cx,cy,R);bg.addColorStop(0,'rgba(22,30,38,.98)');bg.addColorStop(1,'rgba(6,8,8,.98)');g.fillStyle=bg;g.beginPath();g.arc(cx,cy,R,0,Math.PI*2);g.fill()}
   if(tex>0&&earthImg.complete){const kk=R/LIMB.r,ix=cx-LIMB.cx*kk,iy=cy-LIMB.cy*kk,iw=LIMB.w*kk,ih=LIMB.h*kk;
     /* photo earth on an offscreen layer, faded from the limb inward so it melts into the globe (no hard edges) */
     if(!window.__oc){window.__oc=document.createElement('canvas')}const oc=window.__oc;if(oc.width!==cv.width||oc.height!==cv.height){oc.width=cv.width;oc.height=cv.height}
     const o=oc.getContext('2d');o.setTransform(dpr,0,0,dpr,0,0);o.globalCompositeOperation='source-over';o.clearRect(0,0,w,h);
     o.drawImage(earthImg,ix,iy,iw,ih);
     const depth=Math.min(R*.22,Math.max(260,h*.5)),mg=o.createRadialGradient(cx,cy,Math.max(0,R-depth),cx,cy,R);mg.addColorStop(0,'rgba(0,0,0,0)');mg.addColorStop(.55,'rgba(0,0,0,.85)');mg.addColorStop(1,'rgba(0,0,0,1)');
     o.globalCompositeOperation='destination-in';o.fillStyle=mg;o.fillRect(0,0,w,h);
     const vg=o.createLinearGradient(0,iy+ih*.55,0,iy+ih);vg.addColorStop(0,'rgba(0,0,0,1)');vg.addColorStop(1,'rgba(0,0,0,0)');o.fillStyle=vg;o.fillRect(0,0,w,h);o.globalCompositeOperation='source-over';
     g.save();g.beginPath();g.arc(cx,cy,R,0,Math.PI*2);g.clip();g.globalAlpha=tex;g.setTransform(1,0,0,1,0,0);g.drawImage(oc,0,0);g.restore();g.globalAlpha=1}
   g.globalAlpha=dots;
   for(const p of P){const[X,Y,Z]=proj(p[0],p[1],p[2],a);if(Z<0)continue;const light=Math.max(0,X*-.55+Y*.35+Z*.75);const edge=Math.min(1,Z*3);
     const al=(p[3]?.3+.7*light:.08+.2*light)*edge;if(al<.03)continue;const s=(p[3]?1.7:1.1)*(.55+Z*.55);
     g.fillStyle=p[3]?`rgba(241,241,236,${al.toFixed(3)})`:`rgba(150,190,230,${al.toFixed(3)})`;g.beginPath();g.arc(cx+X*R,cy-Y*R,s/2,0,6.283);g.fill()}
   g.globalAlpha=1;
   /* lit rim */
   const rg=g.createLinearGradient(cx-R,cy-R,cx+R,cy+R);rg.addColorStop(0,'rgba(140,200,255,.75)');rg.addColorStop(.5,'rgba(140,200,255,.12)');rg.addColorStop(1,'rgba(140,200,255,0)');g.strokeStyle=rg;g.lineWidth=1.4;g.beginPath();g.arc(cx,cy,R,0,6.283);g.stroke();
   /* orbit ring + Tessera marker */
   g.globalAlpha=sm(.6,1,k);
   const oi=.5,ro=1.32,seg=160;const pts=[];for(let i=0;i<=seg;i++){const u=i/seg*Math.PI*2;let x=Math.cos(u)*ro,y=Math.sin(u)*ro*Math.sin(oi),z=Math.sin(u)*ro*Math.cos(oi);const q=proj(x,y,z,.6);pts.push(q)}
   g.lineWidth=1;for(let i=0;i<seg;i++){const[q1,q2]=[pts[i],pts[i+1]];const behind=q1[2]<0&&Math.hypot(q1[0],q1[1])<1;g.strokeStyle=behind?'rgba(241,241,236,0)':`rgba(241,241,236,${(q1[2]<0?.07:.12+.3*Math.min(1,q1[2]/1.2)).toFixed(3)})`;g.beginPath();g.moveTo(cx+q1[0]*R,cy-q1[1]*R);g.lineTo(cx+q2[0]*R,cy-q2[1]*R);g.stroke()}
   const u=(mob?2.45:2.95)+(RM?0:Math.sin(t*.22)*.035)+st.ph*.06;   /* Tessera holds its place on the orbit and drifts gently, instead of circling */const q=proj(Math.cos(u)*ro,Math.sin(u)*ro*Math.sin(oi),Math.sin(u)*ro*Math.cos(oi),.6);const hid=q[2]<0&&Math.hypot(q[0],q[1])<1;
   {const bob=RM?0:Math.sin(t*.9)*R*.012,x=cx+q[0]*R,y=cy-q[1]*R+bob,tw=Math.max(84,R*.4)*(.75+.25*q[2]);
     /* a soft light around the station so it reads against the night side */
     if(!hid&&k>.6){const gl=g.createRadialGradient(x,y,0,x,y,tw*.9);gl.addColorStop(0,`rgba(140,200,255,${(.16*sm(.6,1,k)).toFixed(3)})`);gl.addColorStop(1,'rgba(140,200,255,0)');g.fillStyle=gl;g.beginPath();g.arc(x,y,tw*.9,0,6.283);g.fill()}
     window.__gMark={x,y,w:tw,on:!hid,k,al:0,fx:X1+q[0]*R0,fy:Y1-q[1]*R0,fw:Math.max(84,R0*.4)*(.75+.25*q[2])};
     if(!hid&&k>.72){const al=sm(.72,1,k);g.save();g.globalAlpha=al;
       /* deck callout, compact: node on the module, short leader, rule as wide as the label */
       const nx=x+tw*.13,ny=y-tw*.09;window.__gMark.nx=nx;window.__gMark.ny=ny;window.__gMark.al=al;
       g.font='500 10px Söhne, Inter Tight, sans-serif';if('letterSpacing' in g)g.letterSpacing='3px';const lw=g.measureText('TESSERA').width;
       const ax=nx+tw*.42,ay=ny-tw*.34,ex=ax+lw+6;
       g.strokeStyle='rgba(241,241,236,.6)';g.beginPath();g.moveTo(nx+7,ny-7);g.lineTo(ax,ay);g.lineTo(ex,ay);g.stroke();
       g.fillStyle='rgba(241,241,236,.95)';g.fillText('TESSERA',ax+3,ay-7);if('letterSpacing' in g)g.letterSpacing='0px';
       g.restore()}}
   g.globalAlpha=1;
   /* solution: Thor transfer arcs from the surface to the ring */
   if(st.sol>0){const s2=st.sol;for(let j=0;j<3;j++){const v=(t*.35+j/3)%1;const lat=.25-j*.2,lon=-.6+j*.5;const sx=Math.cos(lat)*Math.sin(lon),sy=Math.sin(lat),sz=Math.cos(lat)*Math.cos(lon);const e=proj(sx,sy,sz,a);const f=q;g.strokeStyle=`rgba(229,96,42,${(.55*s2).toFixed(2)})`;g.setLineDash([2,5]);g.beginPath();g.moveTo(cx+e[0]*R,cy-e[1]*R);g.quadraticCurveTo(cx+(e[0]+f[0])/2*R*1.25,cy-(e[1]+f[1])/2*R*1.25,cx+f[0]*R,cy-f[1]*R);g.stroke();g.setLineDash([]);const bx=(1-v)*(1-v)*e[0]+2*(1-v)*v*(e[0]+f[0])/2*1.25+v*v*f[0],by=(1-v)*(1-v)*e[1]+2*(1-v)*v*(e[1]+f[1])/2*1.25+v*v*f[1];g.fillStyle=`rgba(241,241,236,${s2.toFixed(2)})`;g.beginPath();g.arc(cx+bx*R,cy-by*R,2.2,0,Math.PI*2);g.fill()}}
 };
 st.sol=0;gsap.ticker.add(frame);
 /* hero pulls back into the globe as the chapter scrolls in */
 gsap.to(st,{pull:1,ease:'none',scrollTrigger:{trigger:'#why',start:'top bottom',end:'top top',scrub:true}});
 gsap.fromTo('#why .wui',{autoAlpha:0},{autoAlpha:1,ease:'power2.in',scrollTrigger:{trigger:'#why',start:'top 35%',end:'top top',scrub:true}});
 const fw=$$('#why [data-fw]').map(p=>{p.innerHTML=p.textContent.trim().split(/\s+/).map(w=>`<span class="fw">${w}</span>`).join(' ');return $$('.fw',p)});
 const sts=[$('#st0'),$('#st1')],steps=$$('#wsteps span');gsap.set(sts[1],{opacity:0,y:30});let wk=0;
 const WLEN=2.4;
 ScrollTrigger.create({trigger:'#why',start:'top top',end:()=>'+='+H()*(WLEN+1),pin:true,pinSpacing:true,refreshPriority:3,scrub:true,onLeave:()=>gsap.set(cv,{autoAlpha:0}),onEnterBack:()=>gsap.set(cv,{autoAlpha:1}),onUpdate:s=>{const T=s.progress*(WLEN+1),p=Math.min(1,T/WLEN),c=clamp(T-WLEN);
   const f0=seg(p,.02,.4),f1=seg(p,.55,.92);fw[0].forEach((w,i)=>w.classList.toggle('on',i<f0*fw[0].length));fw[1].forEach((w,i)=>w.classList.toggle('on',i<f1*fw[1].length));
   const k=p>.48?1:0;if(k!==wk){wk=k;gsap.to(sts[1-k],{opacity:0,y:-30,duration:.5,overwrite:true});gsap.to(sts[k],{opacity:1,y:0,duration:.8,ease:'expo.out',overwrite:true});steps.forEach((e,i)=>e.classList.toggle('on',i===k))}
   st.rot=p*1.4;st.ph=p*2;st.sol=seg(p,.5,.7);
   gsap.set('#why .sts,#why .wf',{opacity:1-c*.8,y:-c*60});gsap.set('#globe',{scale:1-c*.1,opacity:1-c*.6})}});
}
/* ---------- choreography between sections ---------- */
/* hero stays put and recedes while the platform sheet slides over it */
gsap.set('#hero',{transformOrigin:'50% 70%'});
ScrollTrigger.create({trigger:'#hero',start:'top top',end:()=>'+='+H(),pin:true,pinSpacing:false,refreshPriority:4,
  onUpdate:s=>{const p=s.progress;gsap.set('#hero',{scale:1-.38*p,borderRadius:Math.min(1,p*3)*36/(1-.38*p),autoAlpha:1-Math.pow(Math.min(1,p/.8),1.6)})},
  onLeave:()=>gsap.set('#hero',{autoAlpha:0}),onEnterBack:()=>gsap.set('#hero',{autoAlpha:1})});
/* platform holds at its end; the loop opens through it as a circular portal into space */
/* loop entry: pixel staircase in craft.js */
gsap.fromTo('#lsvg',{scale:1.35},{scale:1,ease:'none',scrollTrigger:{trigger:'#loop',start:'top bottom',end:'top top',scrub:true}});
/* the drawing sheet rises over the loop, from card to full bleed */
/* products entry: background shift in craft.js */
/* CTA: an orange portal opens from the orbiting dot */
gsap.fromTo('#contact',{clipPath:'circle(3% at 82% 45%)'},{clipPath:'circle(150% at 82% 45%)',ease:'power2.in',scrollTrigger:{trigger:'#contact',start:'top 95%',end:'top 10%',scrub:true}});
/* kinetic band */

/* media lean with scroll velocity */
{const els=$$('.prod,.pc');const setS=gsap.quickSetter(els,'skewY','deg');const cl=gsap.utils.clamp(-5,5);const px={v:0};gsap.set(els,{transformOrigin:'50% 50%',force3D:true});
 ScrollTrigger.create({onUpdate:self=>{if(RM)return;const v=cl(self.getVelocity()/-400);if(Math.abs(v)>Math.abs(px.v)){px.v=v;gsap.to(px,{v:0,duration:.9,ease:'power3',overwrite:true,onUpdate:()=>setS(px.v)})}}})}
/* ---------- loop (pinned) ---------- */
const LOOPLEN=9,COVER=1;
renderLoop(0);gsap.set('#loop .ui',{opacity:0,y:28});
const loopST=ScrollTrigger.create({trigger:'#loop',start:'top top',end:()=>'+='+H()*(LOOPLEN+COVER),pin:true,scrub:.6,onUpdate:s=>{const t=s.progress*(LOOPLEN+COVER);renderLoop(Math.min(1,t/LOOPLEN));window.__loopT=Math.min(1,t/LOOPLEN)*7;window.__loop3d&&window.__loop3d.set(window.__loopT);const k=clamp(t-LOOPLEN);const ui=seg(t,.04,.32);gsap.set('#loop .ui',{opacity:ui*(1-k*.8),y:(1-ui)*28-k*60});gsap.set('#lsvg',{scale:1-k*.08,transformOrigin:'50% 40%'});gsap.set('#l3d',{opacity:1-k,scale:1-k*.05,transformOrigin:'60% 55%'});gsap.set('#loop .lsteps,#loop .lbot',{opacity:1-k})}});

/* ---------- science ---------- */
$$('[data-cmp]').forEach((c,i)=>ScrollTrigger.create({trigger:c,start:'top 72%',once:true,onEnter:()=>{const o={v:90};gsap.to(o,{v:50,duration:1.8,delay:i*.15,ease:'expo.out',onUpdate:()=>c._set(o.v.toFixed(1))})}}));


/* ---------- applications: rows draw in, left index follows ---------- */
gsap.matchMedia().add('(min-width:901px)',()=>{const cs=$$('.acard');cs.forEach((c,i)=>{if(i===cs.length-1)return;gsap.fromTo(c,{scale:1,filter:'brightness(1)'},{scale:.93-.02*(cs.length-2-i),filter:'brightness(.8)',ease:'none',scrollTrigger:{trigger:cs[i+1],start:'top bottom',end:()=>'top '+(96+(i+1)*16)+'px',scrub:true}})});
  cs.forEach(c=>gsap.from($$('.arow',c),{y:22,opacity:0,stagger:.06,duration:.9,ease:'expo.out',scrollTrigger:{trigger:c,start:'top 70%'}}))});

/* ---------- products + access ---------- */
gsap.from('.hpvc,.hpvd',{y:60,opacity:0,duration:1.3,stagger:.1,ease:'expo.out',scrollTrigger:{trigger:'.hpvg',start:'top 85%'}});
gsap.from('.haxr',{y:24,opacity:0,duration:1,stagger:.07,ease:'expo.out',scrollTrigger:{trigger:'.haxt',start:'top 85%'}});
/* ---------- team + cta ---------- */
/* contact: Tessera orbits the headline, passing behind and in front of it */
{const t=$('#cTes'),sec=$('#contact'),h=$('#cth');let ang=2.2,vis=false,boost=0;
 ScrollTrigger.create({trigger:sec,start:'top bottom',end:'bottom top',onToggle:s=>vis=s.isActive,onUpdate:s=>{boost=Math.min(.06,Math.abs(s.getVelocity())/60000)}});
 gsap.ticker.add((tm,dt)=>{if(!vis)return;ang+=(RM?0:.00016*dt)+boost;boost*=.92;const r=h.getBoundingClientRect(),sr=sec.getBoundingClientRect();
  const cx=r.left+r.width*.5-sr.left,cy=r.top+r.height*.52-sr.top,rx=Math.min(sr.width*.47,r.width*.62),ry=r.height*.62,sn=Math.sin(ang),c=Math.cos(ang);
  const k=(sn+1)/2,sc=(W()<700?.36:.5)+.42*k;
  const o=window.__cOff||{x:0,y:0,r:0};t.style.transform=`translate3d(${(cx+rx*c+o.x).toFixed(1)}px,${(cy+ry*sn+o.y).toFixed(1)}px,0) translate(-50%,-50%) scale(${sc.toFixed(3)}) rotate(${(c*-14+o.r).toFixed(1)}deg)`;
  t.parentNode.style.zIndex=sn>0?4:1;t.style.filter=`drop-shadow(0 ${30*k}px ${40*k}px rgba(60,20,0,.35)) brightness(${(.86+.14*k).toFixed(3)})`})}
/* magnetic button */
{const b=$('#cbtn');if(b&&matchMedia('(hover:hover)').matches){b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();gsap.to(b,{x:(e.clientX-r.left-r.width/2)*.28,y:(e.clientY-r.top-r.height/2)*.28,duration:.6,ease:'power3.out'})});b.addEventListener('pointerleave',()=>gsap.to(b,{x:0,y:0,duration:.9,ease:'elastic.out(1,.4)'}))}}

gsap.from('.mr',{y:50,opacity:0,duration:1.2,stagger:.1,ease:'expo.out',scrollTrigger:{trigger:'.mrows',start:'top 85%'}});

let curSec=-1;const activeSec=()=>{const c=H()/2;let k=0;secs.forEach((sec,i)=>{const r=sec.getBoundingClientRect();if(r.top<=c&&r.bottom>c)k=i});if(k!==curSec){curSec=k;railA.forEach((a,i)=>a.classList.toggle('on',i===k));$('#hudSec').textContent=secs[k].dataset.sec}};
{let n=0;gsap.ticker.add(()=>{if(++n%6===0)activeSec()})}
/* triggers that depend on pinned sections are created last, so their positions include the pin spacing */
/* menu colour follows whatever section is under it; read from the page, so pinned sections can't throw it off */
{let n=0,last='';gsap.ticker.add(()=>{if(++n%4)return;const el=document.elementsFromPoint(innerWidth/2,38).find(e=>!nav.contains(e)&&e.closest('[data-theme]'));const sec=el&&el.closest('[data-theme]');const t=sec?sec.dataset.theme:'dark';if(t===last)return;last=t;nav.classList.toggle('light',t==='light');nav.classList.toggle('dark',t!=='light');document.documentElement.classList.toggle('onlight',t==='light')})}
ScrollTrigger.sort();
addEventListener('load',()=>{ScrollTrigger.sort();ScrollTrigger.refresh()});
})();
