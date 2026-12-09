/* Motion layer: SplitText, Flip, Draggable, Inertia, ScrambleText, CustomEase. */
/* =====================================================================
   MOTION v7 · GSAP 3.13 plugins: SplitText, Flip, Draggable, Inertia,
   ScrambleText, CustomEase. One signature ease, used everywhere.
   ===================================================================== */
(()=>{
if(!window.SplitText)return;
gsap.registerPlugin(ScrollTrigger,SplitText,Flip,Draggable,InertiaPlugin,ScrambleTextPlugin,CustomEase);
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,HOVER=matchMedia('(hover:hover)').matches;
CustomEase.create('ast','M0,0 C0.12,0.72 0.18,1 1,1');
const lenis=()=>window.__lenis;
if(RM)return;
const ready=document.fonts?document.fonts.ready:Promise.resolve();
ready.then(()=>{

/* 1 · paragraphs rise line by line, out of a mask */
$$('.sec .t-lead,.sci .head .b,.fr .fb p,.adv p,.mr .ml p,.cta .r .t-lead,.acard.v2 .arow p,.apps .head .t-lead').forEach(el=>{
  SplitText.create(el,{type:'lines',mask:'lines',autoSplit:true,linesClass:'ln7',onSplit:self=>gsap.from(self.lines,{yPercent:110,duration:1.25,stagger:.07,ease:'ast',scrollTrigger:{trigger:el,start:'top 90%',once:true}})})});

/* 2 · labels decode */
/* label scramble off (clean v1) */false&&$$('.eb,.ri,.t-label:not(.hero .t-label)').forEach(el=>{if(el.children.length)return;const t=el.textContent;ScrollTrigger.create({trigger:el,start:'top 92%',once:true,onEnter:()=>gsap.to(el,{duration:1.1,scrambleText:{text:t,chars:'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·',speed:.5,revealDelay:.15}})})});

/* 3 · big type: chars stand up from the baseline */
const standUp=(sel,trig,opt={})=>$$(sel).forEach(el=>{SplitText.create(el,{type:'chars,words',mask:'words',autoSplit:true,onSplit:self=>gsap.from(self.chars,{yPercent:115,rotate:6,duration:1.3,stagger:.018,ease:'ast',scrollTrigger:{trigger:trig?trig(el):el,start:'top 82%',once:true},...opt})})});
standUp('.acard.v2 .dn',el=>el.closest('.acard'));
standUp('.acard.v2 .aix',el=>el.closest('.acard'));

/* 4 · founders: names build, then wave on hover */
$$('.fr').forEach(row=>{const n=$('.fn',row);const sp=SplitText.create(n,{type:'chars,words',mask:'words'});
  gsap.from(sp.chars,{yPercent:115,duration:1.4,stagger:.022,ease:'ast',scrollTrigger:{trigger:row,start:'top 85%',once:true}});
  if(HOVER)row.addEventListener('mouseenter',()=>gsap.fromTo(sp.chars,{yPercent:0},{yPercent:-18,duration:.22,ease:'power2.out',stagger:{each:.018},yoyo:true,repeat:1,overwrite:true}))});

/* 5 · milestones: statements light up char by char with the scroll */
$$('.mr .mv b').forEach(b=>{const sp=SplitText.create(b,{type:'chars,words',mask:'words'});gsap.from(sp.chars,{yPercent:110,duration:1.2,stagger:.02,ease:'ast',scrollTrigger:{trigger:b,start:'top 88%',once:true}})});

/* 6 · contact headline: scrubbed 3D type as the portal opens */
{const sp=SplitText.create('#cth span',{type:'chars,words',mask:'words'});gsap.killTweensOf('#cth span');gsap.set('#cth span',{opacity:1,y:0});
 gsap.from(sp.chars,{yPercent:120,rotationX:-80,transformOrigin:'50% 100% -40',stagger:{each:.03},ease:'none',scrollTrigger:{trigger:'#contact',start:'top 50%',end:'top 15%',scrub:.6}})}

/* 7 · images open like a shutter, and drift inside their frames */
const shutter=(frame,img,r)=>{gsap.fromTo(frame,{clipPath:`inset(100% 0% 0% 0% round ${r}px)`},{clipPath:`inset(0% 0% 0% 0% round ${r}px)`,duration:1.6,ease:'expo.inOut',scrollTrigger:{trigger:frame,start:'top 86%',once:true}});
  if(img)gsap.fromTo(img,{scale:1.4},{scale:1.08,duration:2,ease:'ast',scrollTrigger:{trigger:frame,start:'top 86%',once:true}})};

$$('.acard.v2 .avis').forEach(f=>shutter(f,$('img',f),16));
$$('.cmp img,.acard.v2 .avis img').forEach(im=>gsap.fromTo(im,{yPercent:-5},{yPercent:5,ease:'none',scrollTrigger:{trigger:im.parentNode,start:'top bottom',end:'bottom top',scrub:true}}));

/* 8 · the band: an endless marquee driven by scroll velocity */
{const rows=$$('.bt');const st={v:0,dir:1};const pos=rows.map(()=>0);const skew=gsap.quickTo('.band .bt','skewX',{duration:.5,ease:'power3'});
 let on=false;ScrollTrigger.create({trigger:'.band',start:'top bottom',end:'bottom top',onToggle:s=>on=s.isActive,onUpdate:s=>{const v=s.getVelocity();st.dir=s.direction;st.v=gsap.utils.clamp(-2600,2600,v);skew(gsap.utils.clamp(-12,12,v/-220))}});
 gsap.ticker.add((t,dt)=>{if(!on)return;st.v*=.93;rows.forEach((r,i)=>{const half=r.scrollWidth/2,d=+r.dataset.dir;pos[i]-=(0.06+Math.abs(st.v)/1400)*dt*d*st.dir*(i?1.25:1);pos[i]=gsap.utils.wrap(-half,0,pos[i]);r.style.transform=`translate3d(${pos[i]}px,0,0) skewX(${gsap.getProperty(r,'skewX')||0}deg)`})});
 ScrollTrigger.addEventListener('refresh',()=>{})}

/* 9 · hero: the station answers the pointer */
if(HOVER){const h=$('#hvis');const qx=gsap.quickTo(h,'x',{duration:1.4,ease:'power3'}),qy=gsap.quickTo(h,'y',{duration:1.4,ease:'power3'}),qr=gsap.quickTo(h,'rotation',{duration:1.6,ease:'power3'});
 addEventListener('pointermove',e=>{if(scrollY>innerHeight)return;const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;qx(x*-34);qy(y*-22);qr(x*-3)})}

/* 10 · cursor ring stretches with pointer speed */
if(HOVER){const ring=$('#cur b');let lx=0,ly=0,vx=0,vy=0;addEventListener('pointermove',e=>{vx=e.clientX-lx;vy=e.clientY-ly;lx=e.clientX;ly=e.clientY});
 gsap.ticker.add(()=>{vx*=.82;vy*=.82;const sp=Math.min(1,Math.hypot(vx,vy)/60);ring.style.rotate=Math.atan2(vy,vx)+'rad';ring.style.scale=`${1+sp*.55} ${1-sp*.3}`})}

/* 11 · contact: grab the station and throw it, it finds its orbit again */
{const img=$('#cTes');const off=window.__cOff={x:0,y:0,r:0};const proxy=document.createElement('div');proxy.style.cssText='position:absolute;width:1px;height:1px;left:0;top:0;pointer-events:none';document.body.appendChild(proxy);
 img.style.pointerEvents='auto';img.style.cursor='grab';img.dataset.cursor='Throw';
 let back=null;
 Draggable.create(proxy,{trigger:img,type:'x,y',inertia:true,
   onPress(){back&&back.kill();gsap.set(proxy,{x:off.x,y:off.y});this.update();img.style.cursor='grabbing';lenis()&&lenis().stop()},
   onDrag(){off.x=this.x;off.y=this.y;off.r=gsap.utils.clamp(-40,40,InertiaPlugin.getVelocity(proxy,'x')/40)},
   onThrowUpdate(){off.x=this.x;off.y=this.y;off.r*=.96},
   onRelease(){img.style.cursor='grab';lenis()&&lenis().start()},
   onThrowComplete(){back=gsap.to(off,{x:0,y:0,r:0,duration:2.2,ease:'elastic.out(1,.45)'})},
   inertiaParams:{x:{velocity:'auto',resistance:220},y:{velocity:'auto',resistance:220}}})}

/* 12 · applications: tap an image, it grows to fill the screen (Flip) */
{const ov=document.createElement('div');ov.className='lb7';ov.innerHTML='<div class="lbbg"></div><figure class="lbf"></figure><p class="lbc"></p>';document.body.appendChild(ov);let open=null;
 const close=()=>{if(!open)return;const {img,home}=open;const st=Flip.getState(img);home.prepend(img);gsap.to(ov,{autoAlpha:0,duration:.5,delay:.2});Flip.from(st,{duration:.9,ease:'expo.inOut',scale:true,absolute:true});open=null;lenis()&&lenis().start()};
 $$('.acard.v2 .avis').forEach(f=>{const img=$('img',f);if(!img)return;f.dataset.cursor='View';f.style.cursor='zoom-in';
  f.addEventListener('click',()=>{if(open)return close();const st=Flip.getState(img);$('.lbc',ov).textContent=$('figcaption span',f)?.textContent||'';$('.lbf',ov).appendChild(img);gsap.to(ov,{autoAlpha:1,duration:.4});Flip.from(st,{duration:1,ease:'expo.inOut',scale:true,absolute:true});open={img,home:f};lenis()&&lenis().stop()})});
 ov.addEventListener('click',close);addEventListener('keydown',e=>e.key==='Escape'&&close())}

/* 13 · magnetic pull on every button */
if(HOVER)$$('.btn,.mc .cap a,.nav .btn').forEach(b=>{const qx=gsap.quickTo(b,'x',{duration:.5,ease:'power3'}),qy=gsap.quickTo(b,'y',{duration:.5,ease:'power3'});
 b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();qx((e.clientX-r.left-r.width/2)*.3);qy((e.clientY-r.top-r.height/2)*.3)});b.addEventListener('pointerleave',()=>{qx(0);qy(0)})});


/* 14 · hero exit: letters lift out of their lines, copy and backers follow */
{const lines=$$('#heroTitle .ln>span');const chars=lines.flatMap(l=>SplitText.create(l,{type:'chars'}).chars);
 const tl=gsap.timeline({scrollTrigger:{start:0,end:()=>innerHeight*.7,scrub:.6}});
 tl.to(chars,{yPercent:-118,rotationX:-70,transformOrigin:'50% 0%',opacity:0,stagger:{each:.012,from:'start'},ease:'power2.in',duration:.6},0)
   .to('#heroSub',{yPercent:-60,opacity:0,ease:'power2.in',duration:.35},.05)
   .to('#backers .bkl,#backers .lg',{y:-30,opacity:0,stagger:.04,ease:'power2.in',duration:.3},0)}

/* 15 · one Tessera: the hero station flies into its orbit around the globe */
{const hv=$('#hvis img'),fly=$('#tFly'),cv=$('#globe');const asp=hv.naturalHeight/hv.naturalWidth||478/1010;const E=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
 gsap.ticker.add(()=>{const k=window.__gPull||0,m=window.__gMark;
  if(k<=.002||!m||cv.style.visibility==='hidden'){fly.style.opacity=0;$('#tNode').style.opacity=0;hv.style.opacity=cv.style.visibility==='hidden'?0:1;if(k<=.002)hv.style.opacity=1;return}
  hv.style.opacity=0;const r=hv.getBoundingClientRect();const t=E(Math.min(1,k/.92));
  const bl=Math.min(1,Math.max(0,(k-.88)/.12)),TX=m.fx+(m.x-m.fx)*bl,TY=m.fy+(m.y-m.fy)*bl,TW=m.fw+(m.w-m.fw)*bl;const x=r.left+r.width/2+(TX-(r.left+r.width/2))*t,y=r.top+r.height/2+(TY-(r.top+r.height/2))*t,w=r.width+(TW-r.width)*t,rot=-.12*t+Math.sin(performance.now()/2600)*.025*t;   /* a slow sway once it is in orbit */
  const back=!m.on?Math.min(1,t*1.4):0;
  fly.style.width=w+'px';fly.style.transform=`translate3d(${(x-w/2).toFixed(1)}px,${(y-w*asp/2).toFixed(1)}px,0) rotate(${rot}rad)`;fly.style.opacity=(1-back).toFixed(3);const nd=$('#tNode');if(m.on&&m.al>0&&m.nx){nd.style.opacity=m.al.toFixed(3);nd.style.transform=`translate3d(${m.nx.toFixed(1)}px,${m.ny.toFixed(1)}px,0)`}else nd.style.opacity=0})}

/* 16 · use-case wall (from the deck): tilted rows sliding against each other */
{const U=['Glass fibers','Biochemistry','Electronics','Ritonavir crystals','Semiconductors','Polymorphs','Film electrodes','ZBLAN fibers','Protein crystals','Detectors','Drug microcapsules','Antibody crystals','3D organoids','Photonic filters','Cultures','Pharma','Retinal films','IR laser media','X-ray detectors','Drug suspensions','Bioinks','Liver organoids','Cardiac tissue','Scintillators','Zinc telluride','Tissue scaffolds','Microbeads','Optical gratings','Printed cartilage','Drug particles','IR lenses','Lysozyme crystals','IFN crystals','Laser windows','Light guides','Assay tissues','ZnSeTe crystals','Thin films','Crystal growth','Alloy foams','Quantum dots','Graphene','Vaccine crystals','Stem cells','Insulin crystals','Zinc selenide','Gallium arsenide','Laser crystals','Optical preforms','Magnetic alloys','Ceramic coatings','Layered films','Fluoride glass','Alloy castings'];
 const IC=['<circle cx="8" cy="8" r="5.5"/>','<path d="M8 2.5l5.5 10h-11z"/>','<rect x="3" y="3" width="10" height="10" rx="1.5"/>','<path d="M8 2l5.2 3v6L8 14l-5.2-3V5z"/>','<path d="M2 8h12M8 2v12"/>','<path d="M3 11c2-6 4 2 5-3s3-3 5-2"/>','<circle cx="5" cy="6" r="2.2"/><circle cx="11" cy="6" r="2.2"/><circle cx="8" cy="11" r="2.2"/>','<path d="M5 2v4l-3 7h12l-3-7V2M4.5 2h7"/>'];
 const box=$('#uwall .uwi');const ROWS=6,per=9;let n=0;
 box.innerHTML=Array.from({length:ROWS},(_,r)=>`<div class="ur" data-d="${r%2?1:-1}">`+Array.from({length:per*2},(_,i)=>{const t=U[(r*per+i)%U.length];return `<span class="uc"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3">${IC[(r*3+i)%IC.length]}</svg>${t}</span>`}).join('')+'</div>').join('');
 $$('#uwall .ur').forEach((r,i)=>{const d=+r.dataset.d;gsap.fromTo(r,{xPercent:d>0?-22:-4},{xPercent:d>0?-4:-22,ease:'none',scrollTrigger:{trigger:'#uwall',start:'top bottom',end:'bottom top',scrub:.8}})});
 gsap.from('#uwall .uc',{opacity:0,y:30,stagger:{each:.006,from:'random'},duration:.9,ease:'ast',scrollTrigger:{trigger:'#uwall',start:'top 80%',once:true}})}

ScrollTrigger.refresh();
});
})();
