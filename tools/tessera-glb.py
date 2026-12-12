import bpy, mathutils, time
bpy.ops.wm.open_mainfile(filepath='/home/claude/tess/studio6.blend')
sc=bpy.context.scene; ob=bpy.data.objects
def find(p): return [o for o in ob if o.name.startswith(p)]
def meshes(root):
    out=[]; st=[root]
    while st:
        x=st.pop(); st+=list(x.children)
        if x.type=='MESH' and x.visible_get(): out.append(x)
    return out
G={'wings.1':['40.00 ASM – Solar wing deployed <1>'],'wings.2':['40.00 ASM – Solar wing deployed <2>'],
   'docking.1':['80.01 ASM – Driven iris door <1>','85.45','85.49'],'docking.2':['80.01 ASM – Driven iris door <2>','85.43','85.47'],
   'rcs.1':['51.00'],'rcs.2':['52.00'],'rcs.3':['53.00'],'rcs.4':['54.00'],'radiator':['85.52']}
GM={k:sum((meshes(find(p)[0]) for p in v),[]) for k,v in G.items()}
taken={o.name for v in GM.values() for o in v}
GM['structure']=[o for o in meshes(find('10.00 ASM – Vehicle deployed')[0]) if o.name not in taken]
TARGET={'structure':110000,'wings.1':13000,'wings.2':13000,'docking.1':18000,'docking.2':18000,'rcs.1':3000,'rcs.2':3000,'rcs.3':3000,'rcs.4':3000,'radiator':6000}
# decimate every source object first (one depsgraph pass), so the joined meshes stay small in memory
import bmesh
for k,ms in GM.items():
    tot=sum(len(o.data.polygons) for o in ms); R=min(1.0,TARGET[k]/max(1,tot))
    for o in ms:
        n=len(o.data.polygons)
        if R<1 and n>150:
            d=o.modifiers.new('dec','DECIMATE'); d.ratio=max(R,150/n); d.use_collapse_triangulate=True
dg=bpy.context.evaluated_depsgraph_get()
outs=[]
for k,ms in GM.items():
    t0=time.time(); bm=bmesh.new(); mats=[]
    for o in ms:
        ev=o.evaluated_get(dg); me=ev.to_mesh(); me.transform(o.matrix_world)
        idx=[]
        for sl in o.material_slots:
            m=sl.material
            if m not in mats: mats.append(m)
            idx.append(mats.index(m))
        off=len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        for f in bm.faces[off:]: f.material_index = idx[f.material_index] if idx and f.material_index < len(idx) else 0
        ev.to_mesh_clear()
    me=bpy.data.meshes.new(k+'_m'); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    new=bpy.data.objects.new(k,me); sc.collection.objects.link(new); outs.append(new)
    print(k,len(ms),'objs ->',len(me.polygons),'faces',round(time.time()-t0,1),'s',flush=True)
for o in sc.objects: o.select_set(False)
for o in outs: o.select_set(True)
bpy.context.view_layer.objects.active=outs[0]
bpy.ops.export_scene.gltf(filepath='/home/claude/x3d/tessera-xp.glb',export_format='GLB',use_selection=True,export_apply=False,
  export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=7,export_draco_position_quantization=14,export_draco_normal_quantization=10,
  export_materials='EXPORT',export_yup=True,export_cameras=False,export_lights=False,export_extras=False)
print('exported')
