/* The Loop · engineering-drawing renderer (three.js). Loaded only when the Loop section is near. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $=s=>document.querySelector(s);
/* ================= renderer: engineering drawing ================= */
const LINE=new THREE.Color(0xF2F2EE),FILL=new THREE.Color(0x000000),ACCENT=new THREE.Color(0xE5602A);
const cv=$('#l3d'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio));R.setClearColor(0x000000,1);R.localClippingEnabled=true;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(16,1,.05,4000);
scene.add(new THREE.HemisphereLight(0x8899aa,0x050608,.55));const key=new THREE.DirectionalLight(0xffffff,.9);key.position.set(-3,5,4);scene.add(key);
// normal + depth pass for silhouettes of smooth surfaces (per-mesh material so section cuts apply)
let nRT=new THREE.WebGLRenderTarget(4,4,{depthTexture:new THREE.DepthTexture(4,4)});
const NVS='varying vec3 vN;\n#include <clipping_planes_pars_vertex>\nvoid main(){vN=normalize(normalMatrix*normal);vec4 mvPosition=modelViewMatrix*vec4(position,1.);\n#include <clipping_planes_vertex>\ngl_Position=projectionMatrix*mvPosition;}';
const NFS='varying vec3 vN;\n#include <clipping_planes_pars_fragment>\nvoid main(){\n#include <clipping_planes_fragment>\ngl_FragColor=vec4(normalize(vN)*.5+.5,1.);}';
const OUT={uniforms:{tDiffuse:{value:null},tN:{value:null},tD:{value:null},res:{value:new THREE.Vector2(1,1)},near:{value:.05},far:{value:4000},uCol:{value:LINE},uStr:{value:.95}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse,tN,tD;uniform vec2 res;uniform float near,far,uStr;uniform vec3 uCol;varying vec2 vUv;
 float lin(float d){float z=d*2.-1.;return (2.*near*far)/(far+near-z*(far-near));}
 void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 px=1.25/res;float d0r=texture2D(tD,vUv).x,d0=lin(d0r),b0=step(.99999,d0r);vec3 n0=texture2D(tN,vUv).xyz*2.-1.;float e=0.;
  for(int i=0;i<4;i++){vec2 o=i==0?vec2(px.x,0.):i==1?vec2(-px.x,0.):i==2?vec2(0.,px.y):vec2(0.,-px.y);float dr=texture2D(tD,vUv+o).x,d=lin(dr),b=step(.99999,dr);vec3 n=texture2D(tN,vUv+o).xyz*2.-1.;
   e=max(e,abs(b-b0)*.85);if(b<.5&&b0<.5){e=max(e,smoothstep(.02,.05,abs(d-d0)/min(d,d0))*.65);e=max(e,smoothstep(.25,.45,1.-dot(n,n0))*.35);}}
  gl_FragColor=vec4(mix(c.rgb,uCol,clamp(e,0.,1.)*uStr),1.);}`};
const composer=new EffectComposer(R,new THREE.WebGLRenderTarget(1,1,{samples:4,type:THREE.HalfFloatType}));composer.addPass(new RenderPass(scene,cam));const outline=new ShaderPass(OUT);composer.addPass(outline);composer.addPass(new OutputPass());
let W=0,H=0;function resize(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h||(w===W&&h===H))return;W=w;H=h;const dp=Math.min(2,devicePixelRatio);R.setPixelRatio(dp);R.setSize(w,h,false);composer.setPixelRatio(dp);composer.setSize(w,h);
  const W2=Math.round(w*dp),H2=Math.round(h*dp);nRT.depthTexture.dispose();nRT.dispose();nRT=new THREE.WebGLRenderTarget(W2,H2,{depthTexture:new THREE.DepthTexture(W2,H2)});
  FATS.forEach(m=>m.resolution.set(w,h));outline.uniforms.tN.value=nRT.texture;outline.uniforms.tD.value=nRT.depthTexture;outline.uniforms.res.value.set(W2,H2);cam.aspect=w/h;if(w>900)cam.setViewOffset(w,h,-w*.14,0,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix()}
const meshes=[];
function renderNormals(){R.setRenderTarget(nRT);R.setClearColor(0,0);R.clear();const saved=[];
  const ghost=[];for(const m of meshes){if(!m.userData.nm)continue;if(m.material.opacity<.05&&m.visible){m.visible=false;ghost.push(m);continue}saved.push([m,m.material]);m.material=m.userData.nm;m.userData.nm.clippingPlanes=saved[saved.length-1][1].clippingPlanes;m.userData.nm.side=saved[saved.length-1][1].side}
  const hid=[];scene.traverse(o=>{if((o.isLine||o.isLineSegments2||o.isPoints||o.isSprite)&&o.visible){o.visible=false;hid.push(o)}});
  R.render(scene,cam);for(const [m,mat] of saved)m.material=mat;for(const m of ghost)m.visible=true;for(const o of hid)o.visible=true;R.setRenderTarget(null);R.setClearColor(0,1)}

/* ================= drawing a part ================= */
const FATS=[];/* every fat-line material, so resize can update their resolution */
const EDGE=()=>{const m=new LineMaterial({color:LINE,transparent:true,opacity:.92,linewidth:1.0,worldUnits:false,depthWrite:false});m.resolution.set(innerWidth,innerHeight);FATS.push(m);return m};
/* edges from a welded copy: UV and normal splits no longer leave loose stubs */
const weldEdges=(geo,thresh)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',geo.attributes.position);if(geo.index)g.setIndex(geo.index);return new THREE.EdgesGeometry(mergeVertices(g,1e-4),thresh)};
const HID=()=>new THREE.LineDashedMaterial({color:LINE,transparent:true,opacity:.16,dashSize:.016,gapSize:.012,depthWrite:false,depthFunc:THREE.GreaterDepth});
const SEAM=f=>new THREE.LineBasicMaterial({color:LINE,transparent:true,opacity:f?.16:.55,depthWrite:false});
function part(geo,{fill=FILL,thresh=32,seam=null,fine=0,clip=null,side=THREE.FrontSide}={}){
  /* flat black faces, as in a hidden-line drawing: only the lines carry the form */
  const mat=new THREE.MeshBasicMaterial({color:fill.getHex()===FILL.getHex()?0x000000:fill,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:3,clippingPlanes:clip,side});
  const m=new THREE.Mesh(geo,mat);const eg=thresh>=180?new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([],3)):weldEdges(geo,thresh);
  const e=new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(eg),EDGE());e.material.clippingPlanes=clip;e.material.clipping=true;m.add(e);/* hidden dashed lines removed: they read as broken edges */
  if(seam){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(seam,3));const s=new THREE.LineSegments(g,SEAM(fine));s.material.clippingPlanes=clip;m.add(s)}
  m.userData.nm=new THREE.ShaderMaterial({vertexShader:NVS,fragmentShader:NFS,clipping:true});meshes.push(m);return m}
// opacity of a whole assembly (fade in/out of drawings)
function alpha(g,a){g.visible=a>.01;g.traverse(o=>{if(!o.material)return;const mm=o.material;if(mm.userData.a0===undefined)mm.userData.a0=mm.opacity;mm.transparent=true;
  if(o.isMesh&&!o.isLine&&!o.isLineSegments2){mm.opacity=a;mm.depthWrite=a>.6}else mm.opacity=mm.userData.a0*a})}
// one line material for helper drawings (centrelines, dimensions, horizon...)
const lineMat=(op=.5,dashed=false)=>dashed?new THREE.LineDashedMaterial({color:LINE,transparent:true,opacity:op,dashSize:.06,gapSize:.03,depthWrite:false}):new THREE.LineBasicMaterial({color:LINE,transparent:true,opacity:op,depthWrite:false});
function polyline(pts,op,dashed){const g=new THREE.BufferGeometry().setFromPoints(pts);const l=new THREE.Line(g,lineMat(op,dashed));if(dashed)l.computeLineDistances();return l}
function segs(pts,op,dashed){const g=new THREE.BufferGeometry().setFromPoints(pts);const l=new THREE.LineSegments(g,lineMat(op,dashed));if(dashed)l.computeLineDistances();return l}
function tag(txt,h=.05,op=.8){const c=document.createElement('canvas'),x=c.getContext('2d');const F='500 40px "Geist Mono", ui-monospace, monospace';x.font=F;const w=Math.ceil(x.measureText(txt).width)+16;c.width=w;c.height=56;x.font=F;x.fillStyle='#9DB0C3';x.textBaseline='middle';x.fillText(txt,8,30);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,opacity:op}));s.scale.set(h*w/56,h,1);s.renderOrder=9;return s}
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

/* ================= timing helpers ================= */
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sg=(t,a,b)=>cl((t-a)/(b-a)),E=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,L=(a,b,k)=>a+(b-a)*k,lv=(a,b,k)=>a.clone().lerp(b,k);
const Q=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z));

/* ================= world ================= */
const LEN=1.67;
const thorPivot=new THREE.Group();scene.add(thorPivot);
const thorG=new THREE.Group();thorG.position.x=-LEN/2;thorPivot.add(thorG);           // model space: probe tip at x=0, body along +x
const P={};['NOSE','FWD','MID','AFTU','AFTL','INNER'].forEach(k=>{P[k]=new THREE.Group();thorG.add(P[k])});
const hatchPivot=new THREE.Group();thorG.add(hatchPivot);
const cas=new THREE.Group();thorG.add(cas);
const grip=new THREE.Group();scene.add(grip);
const ship=new THREE.Group();scene.add(ship);const door=new THREE.Group();ship.add(door);
/* Super Heavy under the Ship, as the real vehicle flies: 33 Raptors, grid fins, a vented hot-staging ring,
   and the tower it launches from. Drawn here in the same line language as the rest of the Loop. */
const BH=12.3,BR=.62,HSRH=.5;
const ringSeam=(r,ys,n=48)=>{const a=[];ys.forEach(y=>{for(let i=0;i<n;i++){const t0=i/n*Math.PI*2,t1=(i+1)/n*Math.PI*2;a.push(Math.cos(t0)*r,y,Math.sin(t0)*r,Math.cos(t1)*r,y,Math.sin(t1)*r)}});return a};
const booster=new THREE.Group();scene.add(booster);
{const ys=[];for(let y=.6;y<BH-.2;y+=.6)ys.push(y-BH/2);
 const body=part(new THREE.CylinderGeometry(BR,BR,BH,64,1,true),{seam:ringSeam(BR*1.002,ys),side:THREE.DoubleSide});body.position.y=BH/2;booster.add(body);
 // hot-staging ring: an open lattice of vents between booster and ship
 const vents=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2,c=Math.cos(a)*BR*1.003,s2=Math.sin(a)*BR*1.003;vents.push(c,.08,s2,c,HSRH-.08,s2)}
 const hsr=part(new THREE.CylinderGeometry(BR,BR,HSRH,64,1,true),{seam:vents,side:THREE.DoubleSide});hsr.position.y=BH+HSRH/2;hsr.geometry.translate(0,0,0);booster.add(hsr);
 hsr.children.forEach(c=>{if(c.isLineSegments)c.position.y=-HSRH/2});
 // four grid fins near the top
 for(let k=0;k<4;k++){const a=k/4*Math.PI*2+Math.PI/4;const f=part(new THREE.BoxGeometry(.46,.035,.34));f.position.set(Math.cos(a)*(BR+.23),BH-.75,Math.sin(a)*(BR+.23));f.rotation.y=-a;booster.add(f)}
 // 33 engines: 3 centre, 10 inner ring, 20 outer ring
 const bell=new THREE.ConeGeometry(.085,.32,14,1,true);const put=(x,z)=>{const e=part(bell,{thresh:40,side:THREE.DoubleSide});e.position.set(x,-.16,z);booster.add(e)};
 [[3,.14],[10,.34],[20,.53]].forEach(([n,r])=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2+(n===3?.3:0);put(Math.cos(a)*r,Math.sin(a)*r)}});
 const plate=part(new THREE.CircleGeometry(BR,64));plate.rotation.x=Math.PI/2;plate.position.y=.001;booster.add(plate)}
const boosterExhaust=new THREE.Group();scene.add(boosterExhaust);
for(let i=0;i<26;i++){const a=i/26*Math.PI*2,r=.5;const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(Math.cos(a)*r*.7,-.35,Math.sin(a)*r*.7),V(Math.cos(a)*r*2.4,-8,Math.sin(a)*r*2.4)]),new THREE.LineDashedMaterial({color:ACCENT,transparent:true,opacity:0,dashSize:.4,gapSize:.25,depthWrite:false}));l.computeLineDistances();boosterExhaust.add(l)}
// hot staging: the Ship lights its engines while still sitting on the booster; the flash vents out of the ring
const stageFlash=new THREE.Group();scene.add(stageFlash);
for(let i=0;i<24;i++){const a=i/24*Math.PI*2;const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(Math.cos(a)*BR,0,Math.sin(a)*BR),V(Math.cos(a)*(BR+1.6),-.4,Math.sin(a)*(BR+1.6))]),new THREE.LineDashedMaterial({color:ACCENT,transparent:true,opacity:0,dashSize:.12,gapSize:.08,depthWrite:false}));l.computeLineDistances();stageFlash.add(l)}
// the launch tower beside the stack, with its chopstick arms
const tower=new THREE.Group();scene.add(tower);
{const TH=27,W=1.1,pts=[];const sq=[[-W/2,-W/2],[W/2,-W/2],[W/2,W/2],[-W/2,W/2]];
 sq.forEach(([x,z])=>pts.push(V(x,0,z),V(x,TH,z)));
 for(let y=0;y<TH;y+=1.5){for(let k=0;k<4;k++){const [x0,z0]=sq[k],[x1,z1]=sq[(k+1)%4];pts.push(V(x0,y,z0),V(x1,y,z1),V(x0,y,z0),V(x1,y+1.5,z1))}}
 // chopsticks, reaching toward the vehicle
 [[TH-6,.3],[TH-6,-.3]].forEach(([y,z])=>pts.push(V(-W/2,y,z),V(-W/2-2.2,y,z*2.6),V(-W/2,y+.25,z),V(-W/2-2.2,y+.25,z*2.6)));
 // quick-disconnect arm to the ship
 pts.push(V(-W/2,TH-9.5,0),V(-W/2-1.1,TH-9.5,0));
 // the pad
 pts.push(V(-6,0,0),V(6,0,0));
 const g=new THREE.BufferGeometry().setFromPoints(pts);tower.add(new THREE.LineSegments(g,lineMat(.42)))}

const tess=new THREE.Group();scene.add(tess);const robot=new THREE.Group();tess.add(robot);const latches=[];
const chute=new THREE.Group(),drogue=new THREE.Group();scene.add(chute,drogue);
// cut planes (world space)
const thorCut=new THREE.Plane(V(0,0,-1),10),shipCut=new THREE.Plane(V(0,0,-1),10),tessCut=new THREE.Plane(V(1,0,0),10);
// helper drawings
const helpers=new THREE.Group();scene.add(helpers);
const centre=polyline([V(-1.25,0,0),V(1.25,0,0)],.35,true);thorPivot.add(centre);
const dimG=new THREE.Group();thorPivot.add(dimG);
{const y=-.36,tk=.025;dimG.add(segs([V(-LEN/2,-.2,0),V(-LEN/2,y-.04,0),V(LEN/2,-.12,0),V(LEN/2,y-.04,0),V(-LEN/2-.06,y,0),V(LEN/2+.06,y,0),V(-LEN/2-tk,y-tk,0),V(-LEN/2+tk,y+tk,0),V(LEN/2-tk,y-tk,0),V(LEN/2+tk,y+tk,0)],.45));
 const t=tag('THOR  ·  L 1:20',.042,.7);t.position.set(0,y-.07,0);dimG.add(t)}
const callouts=new THREE.Group();thorPivot.add(callouts);
const CALL=[[ 'NOSE · PROBE',V(-.78,.0,0),V(-.95,.42,0)],['FWD SECTION',V(-.35,.09,0),V(-.5,.55,0)],['PAYLOAD BAY',V(.16,.17,0),V(.1,.62,0)],['RCS · TANKS',V(.42,.12,0),V(.5,.55,0)],['AFT FLAPS',V(.75,.05,0),V(.95,.42,0)]];
for(const [txt,a,b] of CALL){callouts.add(segs([a,b,b,b.clone().add(V(.08,0,0))],.4));const t=tag(txt,.034,.75);t.center.set(0,.5);t.position.copy(b).add(V(.1,0,0));callouts.add(t)}
const secTag=tag('SECTION  A–A',.05,.8);scene.add(secTag);const secTag2=tag('SECTION  B–B',.11,.8);scene.add(secTag2);
// horizon / earth limb, water
const earth=new THREE.Group();scene.add(earth);
{const R0=320,pts=[];for(let i=0;i<=360;i++){const a=i/360*Math.PI*2;pts.push(V(Math.cos(a)*R0,Math.sin(a)*R0,0))}earth.add(polyline(pts,.55));
 const pts2=[];for(let i=0;i<=360;i++){const a=i/360*Math.PI*2;pts2.push(V(Math.cos(a)*R0*1.012,Math.sin(a)*R0*1.012,0))}earth.add(polyline(pts2,.18));
}
const water=new THREE.Group();scene.add(water);const waves=[];
for(let j=0;j<14;j++){const pts=[];for(let i=0;i<=120;i++)pts.push(V(-24+i*.4,0,1.5-j*j*.12));const l=polyline(pts,.16*(1-j/16));waves.push(l);water.add(l)}
const rings=[0,1].map(()=>{const p=[];for(let i=0;i<=72;i++){const a=i/72*Math.PI*2;p.push(V(Math.cos(a),0,Math.sin(a)))}const l=polyline(p,.6);scene.add(l);return l});
// plasma: streamlines wrapping the nose and trailing back (lines, not glow)
const plasma=new THREE.Group();thorPivot.add(plasma);const flows=[];
for(let i=0;i<14;i++){const a=i/14*Math.PI*2,pts=[];for(let k=0;k<=40;k++){const s=k/40;const r=.05+.26*Math.pow(s,.55);pts.push(V(-LEN/2-.06+s*2.6,Math.cos(a)*r*.75,Math.sin(a)*r))}
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineDashedMaterial({color:ACCENT,transparent:true,opacity:0,dashSize:.08,gapSize:.05,depthWrite:false}));l.computeLineDistances();flows.push(l);plasma.add(l)}
// exhaust: dashed lines under the engines
const exhaust=new THREE.Group();scene.add(exhaust);
for(let i=0;i<18;i++){const a=i/18*Math.PI*2,r=.45;const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(Math.cos(a)*r*.6,-.5,Math.sin(a)*r*.6),V(Math.cos(a)*r*1.6,-5,Math.sin(a)*r*1.6)]),new THREE.LineDashedMaterial({color:ACCENT,transparent:true,opacity:0,dashSize:.3,gapSize:.2,depthWrite:false}));l.computeLineDistances();exhaust.add(l)}
// risers (suspension lines + riser)
const risers=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(24*3),3)),lineMat(.5));risers.frustumCulled=false;scene.add(risers);
// launch clamps in the bay (they hold Thor during ascent)
const clamps=new THREE.Group();ship.add(clamps);

/* ================= models ================= */
let READY=false,HATCH_HINGE=V(),BAY=V(),xcBay=0,flBay=0;
const draco=new DRACOLoader().setDecoderPath('/draco/');
const gltfLoader=new GLTFLoader().setDRACOLoader(draco);
Promise.all([gltfLoader.loadAsync('/models/loop.glb'),fetch('/models/loop-seams.json').then(r=>r.json())]).then(([gl,seams])=>{
  const N=n=>gl.scene.getObjectByName(n);
  function adopt(node,target,opt={}){node.updateMatrixWorld(true);const inv=node.matrixWorld.clone().invert();const out=[];
    node.traverse(m=>{if(!m.isMesh)return;const sid=m.userData.sid;const curved=/^(ship_door|t_hatch|canopy)/.test(m.name);const p=part(m.geometry,{...opt,thresh:curved?181:(opt.thresh||32),seam:sid!==undefined?seams[sid]:null,fine:m.userData.fine});p.name=m.name;
      new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld).decompose(p.position,p.quaternion,p.scale);target.add(p);out.push(p)});return out}
  const TC=[thorCut];
  const DS=THREE.DoubleSide;adopt(N('T_NOSE'),P.NOSE,{clip:TC,side:DS});adopt(N('T_FWD'),P.FWD,{clip:TC,side:DS});adopt(N('T_MID'),P.MID,{clip:TC,side:DS});adopt(N('T_AFTU'),P.AFTU,{clip:TC,side:DS});adopt(N('T_AFTL'),P.AFTL,{clip:TC,side:DS});
  adopt(N('T_INNER'),P.INNER);
  // hatch: children of T_HATCH were exported relative to the hinge
  const hn=N('T_HATCH');adopt(hn,hatchPivot,{clip:TC});
  adopt(N('CAS'),cas,{fill:new THREE.Color(0x15181c)});
  adopt(N('GRIP'),grip);
  adopt(N('SHIP'),ship,{clip:[shipCut],thresh:38,side:THREE.DoubleSide});adopt(N('DOOR'),door,{clip:[shipCut]});door.position.set(-.45,9*.58,.62);
  adopt(N('TESS'),tess,{clip:[tessCut],side:THREE.DoubleSide});adopt(N('ROBOT'),robot);
  adopt(N('CHUTE'),chute,{fill:new THREE.Color(0x14171a),side:THREE.DoubleSide});adopt(N('DROGUE'),drogue,{fill:new THREE.Color(0x14171a),side:THREE.DoubleSide});
  // latches around the universal port (tess local: port axis +x)
  const Lr=.66*.6,Lx=1.3+.17;for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8;const g=new THREE.Group();g.position.set(Lx,0,0);g.rotation.x=a;tess.add(g);
    const p=new THREE.Group();p.position.set(0,Lr+.03,0);g.add(p);const q=new THREE.Group();q.rotation.z=-Math.PI/2;p.add(q);adopt(N('LATCH'),q);latches.push(p)}
  // clamps: two arms from the bay wall gripping Thor's hull
  for(const y of [-.45,.45])for(const s of [-1,1]){const arm=part(new THREE.BoxGeometry(.38,.035,.05));arm.position.set(s*.37,9*.58+y,0);clamps.add(arm);const pad=part(new THREE.BoxGeometry(.03,.07,.12));pad.position.set(s*.17,9*.58+y,0);clamps.add(pad)}
  READY=true;window.__modelsReady=true}).catch(e=>{console.error(e)});

/* hatch hinge and bay positions in Thor model space (three axes: x along body, y up, z lateral) */
const HINGE=V(.5*LEN,.119,0),CAS_IN=V(((.5*LEN+.02)+(.68*LEN-.02))/2,-.03+.013+.045+.0,0);

/* ================= choreography ================= */
const camPos=V(0,0,10),camTgt=V(),wantP=V(),wantT=V();let fov=16;
const TESS0=V(0,0,0);
function setPivot(p,q){thorPivot.position.copy(p);thorPivot.quaternion.copy(q);thorPivot.updateMatrixWorld(true)}
const qSide=Q(0,Math.PI,0);                 // nose toward +x on screen when seen from +z
const qUp=Q(0,0,-Math.PI/2).premultiply(Q(0,0,0));
const qToZ=Q(0,Math.PI/2,0);                // nose toward +z
const BAYW=()=>ship.localToWorld(V(0,9*.58,0));

function frame(t){
  const plate=Math.min(6,Math.floor(t));
  /* ---------- defaults ---------- */
  let thorA=1,shipA=0,tessA=0,gripA=0,earthA=0,waterA=0,dimA=0,callA=0,secA=0,sec2A=0,cutT=10,cutS=10,cutX=10;
  // exploded offsets (P1)
  const ex=1-E(sg(t,.5,.95));
  P.NOSE.position.set(-.55*ex,0,0);P.FWD.position.set(-.25*ex,0,0);P.MID.position.set(0,0,0);P.AFTU.position.set(.38*ex,.16*ex,0);P.AFTL.position.set(.38*ex,-.16*ex,0);
  P.INNER.position.set(0,-.42*ex,0);hatchPivot.position.copy(HINGE).add(V(0,.32*ex,0));
  if(READY&&t<1.0){const ORD=[P.INNER,P.MID,P.FWD,P.NOSE,P.AFTU,P.AFTL,hatchPivot];
    ORD.forEach((g,k)=>{const a=E(sg(t,.04+k*.055,.16+k*.055));alpha(g,a);g.position.y+=(1-a)*.12})}
  else if(READY&&!window.__thorShown){[P.INNER,P.MID,P.FWD,P.NOSE,P.AFTU,P.AFTL,hatchPivot].forEach(g=>alpha(g,1));window.__thorShown=true}
  if(t<1.0)window.__thorShown=false;
  /* ---------- Thor path ---------- */
  let tp=V(),tq=qSide.clone();
  if(t<2.0){tp.set(0,0,0);tq=qSide.clone()}
  // P3: Thor stands up inside the Starship bay; the ship is drawn around it and climbs
  const sp=V(0,-9*.58,0),climb=Math.pow(sg(t,2.45,3.0),2)*14;
  ship.position.copy(sp).add(V(0,climb,0));ship.rotation.set(0,0,0);
  /* the stack: booster under the ship until hot staging at 2.78, then it flips and falls back */
  const SEP=2.78,ground=sp.y-HSRH-BH;
  const climbAt=tt=>Math.pow(sg(tt,2.45,3.0),2)*14;
  booster.rotation.set(0,0,0);
  if(t<SEP){booster.position.set(0,sp.y+climbAt(t)-HSRH-BH,0)}
  else{const dt=t-SEP,y0=sp.y+climbAt(SEP)-HSRH-BH;const fl=E(sg(t,SEP+.02,SEP+.2));
    booster.position.set(-dt*5,y0+dt*6-dt*dt*70,0);booster.rotation.z=fl*Math.PI*.92;booster.position.y+=Math.sin(fl*Math.PI)*BH*.0}
  tower.position.set(1.95,ground,0);
  if(t>=2.0&&t<3.15){const k=E(sg(t,2.0,2.3));tp=lv(V(),BAYW(),k);tq=qSide.clone().slerp(Q(0,0,-Math.PI/2),k)}
  // P4: door opens, Thor slides out (+z), the ship drifts away, Thor turns toward Tessera and docks
  const dOpen=E(sg(t,3.0,3.15));door.rotation.y=-dOpen*1.9;
  const out=E(sg(t,3.15,3.4)),drift=E(sg(t,3.35,3.8));
  ship.position.add(V(-drift*6,-drift*2,0));
  TESS0.set(0,BAYW().y*0+14+0,0);
  const tessPos=V(.4,ship.position.y*0+14,5.2);tess.position.copy(tessPos);tess.rotation.set(0,Math.PI/2,0);tess.updateMatrixWorld(true);
  const dock=tess.localToWorld(V(1.3+.12,0,0));               // where the probe tip seats
  const tipOff=LEN/2;
  if(t>=3.15){
    const bay=V(0,14,0);                                       // bay position when it stops climbing (ship at sp+14)
    const outP=bay.clone().add(V(0,0,1.1*out));
    const qA=Q(0,0,-Math.PI/2),qB=qToZ.clone();
    if(t<3.95){const k=E(sg(t,3.4,3.95));const stand=dock.clone().add(V(0,0,-tipOff-.25));tp=lv(outP,stand,k);tq=qA.clone().slerp(qB,E(sg(t,3.35,3.65)));
      if(t>3.8){tp=lv(stand,dock.clone().add(V(0,0,-tipOff)),E(sg(t,3.8,3.95)))}}
    else if(t<5.05){tp=dock.clone().add(V(0,0,-tipOff));tq=qB.clone()}
    else{const back=dock.clone().add(V(0,0,-tipOff-1.4*E(sg(t,5.05,5.35))));
      if(t<5.35){tp=back;tq=qB.clone()}
      else{ // reentry: Thor turns retrograde and falls toward the limb; stays centred, the world moves
        const k=sg(t,5.35,6.0);tp=back.clone().add(V(0,-k*k*6,0));tq=qB.clone().slerp(Q(0,-Math.PI/2,.32),E(sg(t,5.35,5.6)));
        if(t>6.0){const d=sg(t,6.0,6.95);tp=back.clone().add(V(0,-6-d*3.2,0));tq=Q(0,-Math.PI/2,.32).slerp(Q(0,-Math.PI/2,0),E(sg(t,6.0,6.25)))}}}}
  setPivot(tp,tq);
  /* ---------- P1/P2 details ---------- */
  dimA=sg(t,.82,.95)*(1-sg(t,1.0,1.15))+sg(t,1.2,1.35)*(1-sg(t,1.9,2.0));callA=sg(t,.86,.94)*(1-sg(t,.97,1.05));
  // P2 section: cut the near half, open hatch, overhead loader lowers the cassette into the rails
  cutT=(t<1.0||t>2.0)?1e3:L(.6,0,E(sg(t,1.02,1.22)))+L(0,.6,E(sg(t,1.88,2.0)));secA=sg(t,1.15,1.3)*(1-sg(t,1.85,1.95));
  hatchPivot.rotation.z=E(sg(t,1.22,1.34))*(1-E(sg(t,1.78,1.88)))*1.35;
  const casW=thorG.localToWorld(CAS_IN.clone());
  const above=casW.clone().add(V(0,1.0,0));
  let gpos;if(t<1.3)gpos=above.clone().add(V(0,.6,0));else if(t<1.62)gpos=lv(above,casW,E(sg(t,1.3,1.62)));else gpos=lv(casW,above.clone().add(V(0,.6,0)),E(sg(t,1.66,1.86)));
  gripA=sg(t,1.18,1.3)*(1-sg(t,1.8,1.9));grip.position.copy(gpos).add(V(0,-.045,0));
  grip.children.forEach(c=>{if(c.name&&c.name.startsWith('g_finger')){const s=Math.sign(c.position.x)||1;c.position.x=s*(.14+.03*sg(t,1.62,1.66))}});
  // the cassette: rides the gripper, then sits in the bay (and later travels into Tessera)
  cas.visible=t>1.15&&t<2.0||t>4.05&&t<5.0;
  if(t<1.62){const wl=grip.position.clone().add(V(0,.045,0));cas.position.copy(thorG.worldToLocal(wl))}else cas.position.copy(CAS_IN);
  /* ---------- P3 ship ---------- */
  shipA=sg(t,2.05,2.35)*(1-sg(t,3.55,3.8));cutS=L(10,0,E(sg(t,2.1,2.35)))+L(0,10,E(sg(t,2.9,3.0)));
  sec2A=sg(t,2.25,2.4)*(1-sg(t,2.75,2.85));
  const boosterA=sg(t,2.05,2.35)*(1-sg(t,2.95,3.08)),towerA=sg(t,2.25,2.42)*(1-sg(t,2.72,2.85));
  if(READY)alpha(booster,boosterA);tower.visible=towerA>.01;tower.children.forEach(l=>l.material.opacity=.42*towerA);
  boosterExhaust.position.copy(booster.position);boosterExhaust.rotation.copy(booster.rotation);
  const bburn=sg(t,2.42,2.5)*(1-sg(t,2.77,2.8));boosterExhaust.children.forEach((l,i)=>{l.material.opacity=bburn*(i%2?0:.32);l.material.dashOffset=-t*48-i});
  stageFlash.position.set(ship.position.x,ship.position.y-HSRH*.5,ship.position.z);const fl2=sg(t,2.75,2.78)*(1-sg(t,2.8,2.86));stageFlash.children.forEach((l,i)=>{l.material.opacity=fl2*.45;l.material.dashOffset=-t*30-i});
  exhaust.position.copy(ship.position);const burn=sg(t,2.76,2.79)*(1-sg(t,3.0,3.1));exhaust.children.forEach((l,i)=>{l.material.opacity=burn*.55;l.material.dashOffset=-t*40-i})
  clamps.children.forEach(c=>c.position.z=.32+.0*0);
  /* ---------- P4/P5 Tessera ---------- */
  tessA=sg(t,3.25,3.45);
  const lk=E(sg(t,3.92,4.02))*(1-E(sg(t,5.0,5.06)));latches.forEach(p=>p.rotation.z=L(-.1,-1.25,lk));
  cutX=L(10,0,E(sg(t,4.12,4.3)))+L(0,10,E(sg(t,4.88,5.0)));
  // robot carries the cassette from the port to the crystallisation drum and back
  const rob=robot;rob.position.set(.25,.66*Math.cos(Math.PI/8)*.62,-.18);
  if(t>4.05&&t<5.0){const tunnel=V(1.3-.2,0,0),drum=V(-1.0,0,0);let rx=1.0;
    if(t<4.3)rx=L(.25,1.0,E(sg(t,4.05,4.2)));else if(t<4.55)rx=L(1.0,-.85,E(sg(t,4.3,4.55)));else if(t<4.75)rx=-.85;else rx=L(-.85,1.0,E(sg(t,4.75,4.92)));
    rob.position.x=rx;rob.updateMatrixWorld(true);const gw=rob.localToWorld(V(0,-.78,.16));
    const portW=tess.localToWorld(V(1.3+.1,0,0));
    let cw;if(t<4.2){cw=lv(thorG.localToWorld(CAS_IN.clone()),portW,E(sg(t,4.05,4.2)))}else if(t<4.92)cw=gw;else cw=lv(portW,thorG.localToWorld(CAS_IN.clone()),E(sg(t,4.92,5.0)));
    cas.position.copy(thorG.worldToLocal(cw.clone()))}
  /* ---------- P6/P7 ---------- */
  earthA=sg(t,2.6,2.9)*(1-sg(t,6.0,6.2));earth.position.set(camTgt.x,camTgt.y-320.7,camTgt.z);earth.lookAt(camPos.x,earth.position.y,camPos.z);
  waterA=sg(t,6.05,6.3);water.position.set(thorPivot.position.x,thorPivot.position.y-.1-(1-sg(t,6.0,6.95))*3.2,thorPivot.position.z);water.rotation.y=Math.atan2(camPos.x-thorPivot.position.x,camPos.z-thorPivot.position.z);
  waves.forEach((l,j)=>{l.material.opacity=waterA*.16*(1-j/16);const a=l.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,.025*Math.sin(i*.4+j*.9+t*7));a.needsUpdate=true});
  const pl=Math.sin(Math.PI*sg(t,5.55,6.05));flows.forEach((l,i)=>{l.material.opacity=pl*.5;l.material.dashOffset=-t*6-i*.3});plasma.rotation.x=t*.3;
  // parachutes: drogue, then main; Thor hangs level under the confluence
  const top=thorPivot.localToWorld(V(.05,.14,0)),dg=E(sg(t,6.05,6.2))*(1-sg(t,6.34,6.42)),mn=E(sg(t,6.3,6.55));
  drogue.position.copy(top).add(V(0,.25+.9*dg,0));drogue.scale.setScalar(.2+.8*dg);alpha(drogue,dg);
  chute.position.copy(top).add(V(0,.25+1.5*mn,0));chute.scale.setScalar(.06+.94*mn);alpha(chute,sg(t,6.3,6.36));
  if(t>6.86){const k=E(sg(t,6.86,7));chute.position.add(V(-.6*k,-1.3*k,0));chute.scale.y*=1-.6*k}
  {const a=risers.geometry.attributes.position,useMain=t>6.32,src=useMain?chute:drogue,rr=useMain?1.25:.32;const conf=top.clone().add(V(0,useMain?.2+.5*mn:.12+.3*dg,0));
   for(let i=0;i<10;i++){const ang=i/10*Math.PI*2,rim=src.localToWorld(V(Math.cos(ang)*rr,.18,Math.sin(ang)*rr));a.setXYZ(i*2,conf.x,conf.y,conf.z);a.setXYZ(i*2+1,rim.x,rim.y,rim.z)}
   a.setXYZ(20,conf.x,conf.y,conf.z);a.setXYZ(21,top.x,top.y,top.z);a.needsUpdate=true;risers.geometry.setDrawRange(0,22);risers.material.opacity=Math.max(dg,useMain?sg(t,6.3,6.36):0)*.5}
  {const k=sg(t,6.86,7.0),wp=V(thorPivot.position.x,water.position.y+.01,thorPivot.position.z);rings.forEach((r,i)=>{r.position.copy(wp);r.scale.setScalar((i?.2:.3)+(i?1.4:2.4)*k);r.material.opacity=(1-k)*(t>6.86?.55:0)})}
  /* ---------- apply visibility ---------- */
  thorCut.constant=cutT;                                            // keep z <= c: the half toward the camera is cut away
  shipCut.normal.set(0,0,-1);shipCut.constant=cutS+ship.position.z;
  tessCut.normal.set(1,0,0);tessCut.constant=cutX-tess.position.x;   // keep x >= tx: the near half is cut away
  if(READY){alpha(ship,shipA);alpha(tess,tessA);alpha(grip,gripA)}
  P.INNER.visible=t<.95||(t>1.0&&t<2.0);
  dimA=0;callA=0;secA=0;sec2A=0;   /* no dimension lines, callouts or section tags in any scene */
  dimG.visible=dimA>.01;dimG.traverse(o=>{if(o.material)o.material.opacity=(o.isSprite?.7:.45)*dimA});
  callouts.visible=callA>.01;callouts.traverse(o=>{if(o.material)o.material.opacity=(o.isSprite?.75:.4)*callA});
  centre.material.opacity=.3*Math.max(dimA,sg(t,.0,.06)*(1-sg(t,1.0,1.1)));centre.scale.x=Math.max(.001,E(sg(t,0,.1)));
  secTag.material.opacity=secA*.8;secTag.position.copy(thorPivot.localToWorld(V(0,.42,0)));
  secTag2.material.opacity=sec2A*.8;secTag2.position.copy(ship.localToWorld(V(0,9*.58-1.9,0)));
  earth.visible=earthA>.01;earth.children.forEach((l,i)=>l.material.opacity=earthA*(i===0?.55:i===1?.18:.07));
  water.visible=waterA>.01;
  /* ---------- camera ---------- */
  const T=thorPivot.position;const STK=ship.position.clone().add(V(0,-3.2,0)),HSR=ship.position.clone().add(V(0,-1.2,0));
  const K=[ // [t, target, offset, fov]
   [0,T,V(2.2,1.45,6.8),16],[.9,T,V(1.6,1.1,5.6),16],
   [1.15,T,V(0,.3,6.4),12],[1.95,T,V(0,.3,6.4),12],
   [2.3,T,V(1.4,.6,12),16],[2.45,STK,V(9,1.5,64),22],[2.7,STK,V(9,1.5,64),22],[2.84,HSR,V(5,1,30),18],[2.97,T,V(2.5,-.5,22),18],
   [3.15,T,V(-9,1.6,1.8),16],[3.45,T,V(-8.5,1.8,2.4),16],
   [3.75,lv(T,tessPos,.45),V(-7.5,2.4,2.5),16],[4.05,lv(T,tessPos,.45),V(-7.5,2.2,3.0),15],
   [4.3,tessPos,V(-7.6,2.2,1.0),15],[4.95,tessPos,V(-7.6,2.2,1.0),15],
   [5.3,lv(T,tessPos,.4),V(-7.5,1.8,-2.0),16],[5.6,T,V(-4.2,1.3,-3.0),16],[6.0,T,V(-4,1.0,-3.4),16],
   [6.4,T.clone().add(V(0,1.0,0)),V(-8,1.2,-6.5),18],[7,T.clone().add(V(0,.9,0)),V(-8.5,1.6,-7),18]];
  let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const A=K[i],B=K[i+1],u=E(sg(t,A[0],B[0]));
  wantT.copy(lv(A[1],B[1],u));wantP.copy(wantT).add(lv(A[2],B[2],u));const wf=L(A[3],B[3],u);
  camPos.lerp(wantP,.2);camTgt.lerp(wantT,.22);fov+=(wf-fov)*.2;cam.fov=fov;cam.updateProjectionMatrix();cam.position.copy(camPos);cam.lookAt(camTgt);
}

/* ================= driven by the site's pinned loop section ================= */
let target=0,vis=false;const st={t:0};
new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(document.getElementById('loop'));
window.__loop3d={set(v){target=v}};if(window.__loopT!=null)target=window.__loopT;
function draw(){resize();renderNormals();composer.render()}
gsap.ticker.add(()=>{if(!vis)return;{const d=target-st.t;st.t+=d*(Math.abs(d)>.4?.3:.17)}   /* keep the picture with the words: catch up fast after a big scroll */frame(Math.min(6.999,st.t));draw()});
