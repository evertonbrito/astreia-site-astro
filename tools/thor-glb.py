import bpy, bmesh
bpy.ops.wm.open_mainfile(filepath='/home/claude/b3d/tessera-reference.blend')
sc=bpy.data.scenes['ASTREIA • Thor Look Development']; bpy.context.window.scene=sc
src=bpy.data.objects['Thor XR-1 • supplied CAD and livery']
CUTS=[-1.2,-0.72,-0.42,-0.02,0.48,1.2]; NAMES=['nose','forward','centre','bay','aft']
cap=bpy.data.materials.new('cap'); cap.use_nodes=True; cb=cap.node_tree.nodes['Principled BSDF']
cb.inputs['Base Color'].default_value=(.16,.16,.17,1); cb.inputs['Metallic'].default_value=.6; cb.inputs['Roughness'].default_value=.45
outs=[]
for i,n in enumerate(NAMES):
    o=src.copy(); o.data=src.data.copy(); o.name=n; sc.collection.objects.link(o)
    o.data.materials.append(cap); ci=len(o.data.materials)-1
    bm=bmesh.new(); bm.from_mesh(o.data)
    for x,keep_pos in ((CUTS[i],True),(CUTS[i+1],False)):
        if abs(x)>=1.1: continue
        g=bm.verts[:]+bm.edges[:]+bm.faces[:]
        r=bmesh.ops.bisect_plane(bm,geom=g,plane_co=(x,0,0),plane_no=(1,0,0),clear_inner=keep_pos,clear_outer=not keep_pos)
        cut=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
        f=bmesh.ops.holes_fill(bm,edges=cut,sides=0)
        for fa in f['faces']: fa.material_index=ci
    bm.to_mesh(o.data); bm.free(); o.parent=None; o.matrix_world=src.matrix_world.copy(); outs.append(o)
for ob in sc.objects: ob.select_set(False)
for o in outs: o.select_set(True)
bpy.context.view_layer.objects.active=outs[0]
bpy.ops.export_scene.gltf(filepath='/home/claude/x3d/thor-xp.glb',export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT',export_yup=True,export_image_format='JPEG',export_jpeg_quality=86)
print('exported')
