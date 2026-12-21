# python3 convertir.py avatar.fbx texturas caminar.fbx espera.fbx salida.glb
import bpy,sys,os,mathutils
from mathutils import Matrix,Quaternion
av,tex,walk,idle,out=sys.argv[1:6]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def imp(f):
    a=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=f); n=[o for o in bpy.data.objects if o not in a]
    return n,next(o for o in n if o.type=='ARMATURE')
nT,T=imp(av); T.animation_data_clear(); S.frame_set(1); bpy.context.view_layer.update()
for o in nT:
    if o.type=='EMPTY': bpy.data.objects.remove(o)
Tm=T.matrix_world.copy(); Tr=Tm.to_quaternion()
for pb in T.pose.bones: pb.matrix_basis=Matrix(); pb.rotation_mode='QUATERNION'
orden=[]
def rec(b): orden.append(b.name); [rec(c) for c in b.children]
[rec(b) for b in T.data.bones if not b.parent]
raiz=orden[0]; print('raiz',raiz)
def pasar(f,nombre,paso):
    n,A=imp(f); act=A.animation_data.action; a,b=map(int,act.frame_range)
    H=next((o for o in n if 'MotionExtraction' in o.name),None)
    act2=bpy.data.actions.new(nombre); T.animation_data_create(); T.animation_data.action=act2
    p0=None; hs=[]
    for i,fr in enumerate(list(range(a,b,paso))+[b]):
        S.frame_set(fr); bpy.context.view_layer.update()
        if H: hs.append(H.matrix_world.translation.copy())
        des={}
        for nm in orden:
            tb=T.data.bones[nm]; pb=T.pose.bones[nm]; ab=A.pose.bones.get(nm)
            pr=tb.parent; rel=(pr.matrix_local.inverted()@tb.matrix_local if pr else tb.matrix_local).to_quaternion()
            base=(des[pr.name] if pr else Quaternion())@rel
            d=(Tr.inverted()@(A.matrix_world@ab.matrix).to_quaternion()) if ab else base
            des[nm]=d; q=base.inverted()@d
            if i and q.dot(pb.rotation_quaternion)<0: q.negate()
            pb.rotation_quaternion=q
            if ab: pb.keyframe_insert('rotation_quaternion',frame=(fr-a))
            if nm==raiz and ab:
                w=(A.matrix_world@ab.matrix).translation; 
                if p0 is None: p0=w.copy()
                h=H.matrix_world.translation if H else mathutils.Vector((0,0,0))
                hz=(Tm@tb.matrix_local).translation
                print(nombre,fr,[round(x,3) for x in w],[round(x,3) for x in h]) if fr in(a,b) else None
                # altura del modelo + variación de la animación; sin avanzar (la posición la pone el cuarto)
                obj=mathutils.Vector((hz.x+(w.x-p0.x)-(h.x-hs[0].x if H else 0),hz.y+(w.y-p0.y)-(h.y-hs[0].y if H else 0),w.z*ESC))
                m=(Tm@tb.matrix_local).inverted()@obj; pb.location=m; pb.keyframe_insert('location',frame=(fr-a))
    if H: print(nombre,'avance',(hs[-1]-hs[0]).length,'m en',(b-a)/30,'s')
    for o in n: bpy.data.objects.remove(o)
    tr=T.animation_data.nla_tracks.new(); tr.name=nombre; tr.strips.new(nombre,0,act2).name=nombre; T.animation_data.action=None
ESC=1.0
pasar(walk,'caminar',2); pasar(idle,'espera',4)
for o in bpy.data.objects:
    if o.type!='MESH': continue
    for m in o.data.materials:
        m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); bs=nt.nodes.new('ShaderNodeBsdfPrincipled'); ou=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(bs.outputs[0],ou.inputs[0])
        im=nt.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.join(os.path.abspath(tex),m.name+'_color.tga')); nt.links.new(im.outputs[0],bs.inputs['Base Color'])
        bs.inputs['Roughness'].default_value=.78; bs.inputs['Metallic'].default_value=0
        if 'opacity' in m.name: nt.links.new(im.outputs[1],bs.inputs['Alpha'])
        print(m.name,im.image.size[:])
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animation_mode='NLA_TRACKS',export_yup=True,export_tangents=False,export_optimize_animation_size=True)
