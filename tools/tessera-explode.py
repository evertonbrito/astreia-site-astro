import bpy, math, mathutils, sys, json, time
from bpy_extras.object_utils import world_to_camera_view as w2c
a=sys.argv[sys.argv.index('--')+1:]
ES=[float(x) for x in a[0].split(',')]; FOC=a[5].split(',') if len(a)>5 else ['']; W,H,S=int(a[1]),int(a[2]),int(a[3]); OUT=a[4]
bpy.ops.wm.open_mainfile(filepath='/home/claude/tess/studio6.blend')
sc=bpy.context.scene; cam=sc.camera; ob=bpy.data.objects
def find(p): return [o for o in ob if o.name.startswith(p)]
V=mathutils.Vector
# part -> (empties, offset at e=1, phase start)
P=[('structure',[],V((0,0,0)),0),
   ('wings',[(find('40.00 ASM – Solar wing deployed <1>')[0],V((1.5,0,0))),(find('40.00 ASM – Solar wing deployed <2>')[0],V((-1.5,0,0)))],None,0.0),
   ('docking',[(find('80.01 ASM – Driven iris door <1>')[0],V((0,0,1.9))),(find('85.45')[0],V((0,0,1.9))),(find('85.49')[0],V((0,0,1.9))),
               (find('80.01 ASM – Driven iris door <2>')[0],V((0,0,-1.9))),(find('85.43')[0],V((0,0,-1.9))),(find('85.47')[0],V((0,0,-1.9)))],None,0.1),
   ('rcs',[(find('51.00')[0],V((0,.8,.3))),(find('53.00')[0],V((0,.8,-.3))),(find('52.00')[0],V((0,-.8,.3))),(find('54.00')[0],V((0,-.8,-.3)))],None,0.2),
   ('radiator',[(find('85.52')[0],V((-1.3,-.6,0)))],None,0.3),
   ('plates',[(find('50.10')[0],V((.0,-1.7,0)))],None,0.4)]
base={}
for n,L,_,_ in P:
    for o,_ in L: base[o.name]=o.matrix_world.copy()
def meshes(root):
    out=[]; st=[root]
    while st:
        x=st.pop(); st+=list(x.children)
        if x.type=='MESH' and x.visible_get(): out.append(x)
    return out
struct=find('20.00 ASM – Primary structure <1>')[0]
GM={'structure':meshes(struct)}
for n,L,_,_ in P[1:]: GM[n]=sum((meshes(o) for o,_ in L),[])
taken={o.name for n in GM if n!='structure' for o in GM[n]}
GM['structure']=[o for o in meshes(find('10.00 ASM – Vehicle deployed')[0]) if o.name not in taken]
def ease(x): x=max(0,min(1,x)); return x*x*(3-2*x)
center=V((0,0,1.8))
def aim(az,el,d):
    A,E=math.radians(az),math.radians(el)
    cam.location=center+V((math.cos(E)*math.sin(A),-math.cos(E)*math.cos(A),math.sin(E)))*d
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100
sc.cycles.samples=S; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.03; sc.cycles.use_denoising=True; sc.cycles.max_bounces=3
sc.render.film_transparent=True
gh=bpy.data.materials.new('ghost'); gh.use_nodes=True; bs=gh.node_tree.nodes['Principled BSDF']
bs.inputs['Base Color'].default_value=(.86,.87,.88,1); bs.inputs['Roughness'].default_value=.9; bs.inputs['Alpha'].default_value=.16
def ghost(n,on):
    for o in GM[n]:
        for sl in o.material_slots:
            if on: sl.link='OBJECT'; sl.material=gh
            else: sl.link='DATA'
meta=[]
for e,foc in [(e,f) for e in ES for f in FOC]:
    for n,L,_,ph in P:
        k=ease((e-ph)/0.6) if L else 0
        for o,off in L:
            m=base[o.name].copy(); m.translation=base[o.name].translation+off*k; o.matrix_world=m
    bpy.context.view_layer.update()
    aim(30+12*e,20+8*e,26+10*e)
    anc={}
    for n,ms in GM.items():
        lo=V((9e9,)*3); hi=V((-9e9,)*3)
        for o in ms:
            for v in o.bound_box:
                w=o.matrix_world@V(v); lo=V(map(min,lo,w)); hi=V(map(max,hi,w))
        c=w2c(sc,cam,(lo+hi)/2); anc[n]=[round(c.x,4),round(1-c.y,4)]
    meta.append({'e':e,'a':anc})
    for n in GM: ghost(n, bool(foc) and n!=foc)
    meta[-1]['f']=foc
    t0=time.time(); sc.render.filepath=f'{OUT}/e{int(round(e*1000)):04d}{foc}.png'; bpy.ops.render.render(write_still=True); print('done',e,round(time.time()-t0,1),flush=True)
json.dump(meta,open(f'{OUT}/meta.json','w'))
