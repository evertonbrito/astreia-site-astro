import bpy, math, mathutils, sys, time
a=sys.argv[sys.argv.index('--')+1:]
N=int(a[0]); W,H,S=int(a[1]),int(a[2]),int(a[3]); OUT=a[4]; az,el,roll,d=map(float,a[5].split(','))
bpy.ops.wm.open_mainfile(filepath='/home/claude/tess/studio6.blend')
sc=bpy.context.scene; cam=sc.camera; V=mathutils.Vector
coll=bpy.data.collections['Tessera assembly']; P=4.0
for k in range(1,N):
    e=bpy.data.objects.new(f'mod{k}',None); e.instance_type='COLLECTION'; e.instance_collection=coll
    e.location=(0,0,k*P); e.rotation_euler=(0,0,0); sc.collection.objects.link(e)
center=V((0,0,1.83+(N-1)*P/2))
A,E=math.radians(az),math.radians(el)
cam.location=center+V((math.cos(E)*math.sin(A),-math.cos(E)*math.cos(A),math.sin(E)))*d
cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler(); cam.rotation_euler.rotate_axis('Z',math.radians(roll))
cam.data.clip_end=1000
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100
sc.cycles.samples=S; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.03; sc.cycles.use_denoising=True; sc.cycles.max_bounces=3
sc.render.film_transparent=True
t0=time.time(); sc.render.filepath=f'{OUT}/n{N}.png'; bpy.ops.render.render(write_still=True); print('done',N,round(time.time()-t0,1),flush=True)
