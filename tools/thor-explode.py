import bpy, bmesh, math, mathutils, sys, json, time
from bpy_extras.object_utils import world_to_camera_view as w2c
a=sys.argv[sys.argv.index('--')+1:]
ES=[float(x) for x in a[0].split(',')]; W,H,S=int(a[1]),int(a[2]),int(a[3]); OUT=a[4]; FOC=a[5].split(',') if len(a)>5 else ['']
VIEW=a[6] if len(a)>6 else '30,22,5.2'
bpy.ops.wm.open_mainfile(filepath='/home/claude/b3d/tessera-reference.blend')
sc=bpy.data.scenes['ASTREIA • Thor Look Development']; bpy.context.window.scene=sc
sc.render.use_compositing=False
try: sc.use_nodes=False
except Exception: pass
src=bpy.data.objects['Thor XR-1 • supplied CAD and livery']
V=mathutils.Vector
CUTS=[-1.2,-0.72,-0.42,-0.02,0.48,1.2]   # local x: nose | forward | centre | payload bay | aft
NAMES=['nose','forward','centre','bay','aft']
cap=bpy.data.materials.new('cap'); cap.use_nodes=True; cb=cap.node_tree.nodes['Principled BSDF']
cb.inputs['Base Color'].default_value=(.16,.16,.17,1); cb.inputs['Metallic'].default_value=.6; cb.inputs['Roughness'].default_value=.45
segs={}
for i,n in enumerate(NAMES):
    o=src.copy(); o.data=src.data.copy(); o.name='seg_'+n; sc.collection.objects.link(o)
    o.data.materials.append(cap); ci=len(o.data.materials)-1
    bm=bmesh.new(); bm.from_mesh(o.data)
    for x,keep_pos in ((CUTS[i],True),(CUTS[i+1],False)):
        if abs(x)>=1.1: continue
        g=bm.verts[:]+bm.edges[:]+bm.faces[:]
        r=bmesh.ops.bisect_plane(bm,geom=g,plane_co=(x,0,0),plane_no=(1,0,0),clear_inner=keep_pos,clear_outer=not keep_pos)
        cut=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
        f=bmesh.ops.holes_fill(bm,edges=cut,sides=0)
        for fa in f['faces']: fa.material_index=ci
    bm.to_mesh(o.data); bm.free()
    segs[n]=o
src.hide_render=True
for ob in sc.objects:
    if ob.name.startswith('Thor •'): ob.hide_render=True
# explode along the hull axis (world x, the object is scaled 1.55)
OFF={'nose':-0.75,'forward':-0.36,'centre':0.0,'bay':0.36,'aft':0.75}
base={n:o.matrix_world.copy() for n,o in segs.items()}
gh=bpy.data.materials.new('ghost'); gh.use_nodes=True; bs=gh.node_tree.nodes['Principled BSDF']
bs.inputs['Base Color'].default_value=(.42,.43,.45,1); bs.inputs['Roughness'].default_value=.8; bs.inputs['Alpha'].default_value=.2
def ghost(o,on):
    for sl in o.material_slots:
        if on: sl.link='OBJECT'; sl.material=gh
        else: sl.link='DATA'
cam=sc.camera; center=V((0,0,0))
az0,el0,d0=map(float,VIEW.split(','))
def aim(az,el,d):
    A,E=math.radians(az),math.radians(el)
    cam.location=center+V((math.cos(E)*math.sin(A),-math.cos(E)*math.cos(A),math.sin(E)))*d
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=S; sc.cycles.use_adaptive_sampling=True; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100; sc.render.film_transparent=True
if sc.world: 
    sc.world.cycles_visibility.camera=False
meta=[]
for e in ES:
  for foc in FOC:
    for n,o in segs.items():
        m=base[n].copy(); m.translation=base[n].translation+V((OFF[n]*e,0,0)); o.matrix_world=m
        ghost(o, bool(foc) and n!=foc)
    bpy.context.view_layer.update(); aim(az0,el0,d0)
    anc={}
    for n,o in segs.items():
        pts=[o.matrix_world@V(v) for v in o.bound_box]; c=sum(pts,V())/8
        p=w2c(sc,cam,c); anc[n]=[round(p.x*100,1),round((1-p.y)*100,1)]
    meta.append({'e':e,'f':foc,'a':anc})
    t0=time.time(); sc.render.filepath=f'{OUT}/e{int(round(e*1000)):04d}{foc}.png'; bpy.ops.render.render(write_still=True); print('done',e,foc,round(time.time()-t0,1),flush=True)
json.dump(meta,open(f'{OUT}/meta.json','w'))
