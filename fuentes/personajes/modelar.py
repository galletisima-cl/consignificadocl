# python3 modelar.py el|ella salida.glb   — personaje original estilo juguete (metabolas suaves), con el esqueleto y animaciones CC0 de KayKit
import bpy, bmesh, sys, math
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree
Q, OUT = sys.argv[1], sys.argv[2]
GM = '/home/claude/gm/game-models/'
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=GM + 'tools/reference/Mannequin_Medium.glb')
ARM = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); ARM.name = 'personaje'
maniq = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('Mannequin')]
for o in bpy.data.objects:
    if o.type == 'MESH' and o not in maniq: bpy.data.objects.remove(o)
# --- maniquí unido, para copiar los pesos (skin weights) por superficie más cercana
dg = bpy.context.evaluated_depsgraph_get()
bmM = bmesh.new(); grupos = []
for o in maniq:
    for g in o.vertex_groups:
        if g.name not in grupos: grupos.append(g.name)
pesos = []
for o in maniq:
    m = o.data; off = len(bmM.verts); mw = o.matrix_world
    for v in m.vertices:
        bmM.verts.new(mw @ v.co); d = {}
        for ge in v.groups: d[o.vertex_groups[ge.group].name] = ge.weight
        pesos.append(d)
    bmM.verts.ensure_lookup_table()
    for p in m.polygons: bmM.faces.new([bmM.verts[off + i] for i in p.vertices])
bmM.faces.ensure_lookup_table(); bvhM = BVHTree.FromBMesh(bmM)
for o in maniq: bpy.data.objects.remove(o)

COL = {}
def mat(n, c, r=0.6):
    if n in COL: return COL[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    h = c.lstrip('#'); b.inputs['Base Color'].default_value = [ (int(h[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4)] + [1]
    b.inputs['Roughness'].default_value = r; COL[n] = m; return m
K = 1 / 0.57
def bola(c, R, neg=False): return ('BALL', c, R * K, (1, 1, 1), None, neg)
def elip(c, r, rot=None, neg=False): mx = max(r); return ('ELLIPSOID', c, mx / 0.556, tuple(x / mx for x in r), rot, neg)
def caps(a, b, R):
    a, b = Vector(a), Vector(b); d = b - a; q = Vector((1, 0, 0)).rotation_difference(d.normalized())
    return ('CAPSULE', tuple((a + b) / 2), R * K, (d.length / 2, 1, 1), q, False)
piezas = []
def pieza(nombre, elems, material, res=0.012, caras=4000, rigida=None, pesos_mix=None):
    mb = bpy.data.metaballs.new(nombre); mb.resolution = res; mb.threshold = 0.6
    for t, c, r, s, rot, neg in elems:
        e = mb.elements.new(type=t); e.co = c; e.radius = r; e.size_x, e.size_y, e.size_z = s; e.stiffness = 2; e.use_negative = neg
        if rot: e.rotation = rot
    o = bpy.data.objects.new(nombre + 'MB', mb); S.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bpy.data.metaballs.remove(mb)
    ob = bpy.data.objects.new(nombre, me); S.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=res * 0.3)
    for _ in range(2): bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(me); bm.free()
    n = len(me.polygons)
    if n > caras:
        md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = caras / n; bpy.context.view_layer.objects.active = ob
        me2 = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = me2
    for p in ob.data.polygons: p.use_smooth = True
    ob.data.materials.append(material); piezas.append((ob, rigida, pesos_mix)); return ob
def rayo(ob, x, z, y0=-2):
    bv = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get()); h = bv.ray_cast(Vector((x, y0, z)), Vector((0, 1, 0)))
    return h[0], h[1]

el = Q == 'el'
P = dict(
    piel='#f3c29f', pelo='#4a2c1d' if el else '#6b3a22', ropa='#ff8c12' if el else '#f1e4cc', ropa2='#2f5f9e' if el else '#5b2a5e',
    zap='#f5efe4' if el else '#b23a48', suela='#6b3f26' if el else '#f5efe4', iris='#3b6fb5' if el else '#4a8a5c')
HZ = 1.56
# --- cabeza (piel): cráneo, mejillas, mentón, nariz grande y orejas
cab = [elip((0, -0.01, HZ), (0.305, 0.29, 0.33)), bola((0.13, -0.15, HZ - 0.10), 0.15), bola((-0.13, -0.15, HZ - 0.10), 0.15), bola((0, -0.12, HZ - 0.18), 0.15),
       caps((0, 0.02, 1.18), (0, 0.02, 1.32), 0.09),
       bola((0, -0.30, HZ - 0.04), 0.075 if el else 0.055),
       elip((0.30, 0.01, HZ - 0.01), (0.05, 0.065, 0.085)), elip((-0.30, 0.01, HZ - 0.01), (0.05, 0.065, 0.085))]
cabeza = pieza('cabeza', cab, mat('piel', P['piel'], 0.62), caras=3500, rigida='head')
# --- cara: ojos grandes con brillo, cejas y sonrisa, puestos sobre la superficie con rayos
cara_neg, cara_iris, cara_blanco, cara_brillo, boca, pupila = [], [], [], [], [], []
for s in (1, -1):
    x = 0.115 * s; hy, n = rayo(cabeza, x, HZ + 0.04)
    cara_blanco.append(elip((x, hy.y + 0.012, HZ + 0.045), (0.068, 0.04, 0.088)))
    cara_iris.append(elip((x - 0.008 * s, hy.y - 0.012, HZ + 0.03), (0.042, 0.022, 0.058)))
    pupila.append(elip((x - 0.008 * s, hy.y - 0.026, HZ + 0.03), (0.022, 0.012, 0.032)))
    cara_brillo.append(bola((x - 0.024 * s, hy.y - 0.04, HZ + 0.06), 0.013))
    hc, _ = rayo(cabeza, x, HZ + 0.16)
    cara_neg.append(caps((x - 0.05 * s, hc.y + 0.006, HZ + 0.15 + (0.0 if el else 0.01)), (x + 0.045 * s, hc.y + 0.006, HZ + 0.165 if el else HZ + 0.15), 0.018 if el else 0.011))
    if not el:  # pestañas
        cara_neg.append(caps((x + 0.06 * s, hy.y - 0.0, HZ + 0.11), (x + 0.085 * s, hy.y + 0.01, HZ + 0.13), 0.012))
for i in range(9):
    t = (i / 8 - 0.5) * 2; x = t * 0.075; z = HZ - 0.165 + 0.035 * t * t
    hb, _ = rayo(cabeza, x, z); boca.append(bola((x, hb.y + 0.006, z), 0.016))
pieza('ojos', cara_blanco, mat('ojo', '#ffffff', 0.15), res=0.006, caras=1200, rigida='head')
pieza('iris', cara_iris, mat('iris', P['iris'], 0.2), res=0.005, caras=800, rigida='head')
pieza('negro', cara_neg, mat('negro', '#1d1414', 0.35), res=0.005, caras=1500, rigida='head')
pieza('pupila', pupila, mat('negro', '#1d1414', 0.35), res=0.005, caras=500, rigida='head')
pieza('brillo', cara_brillo, mat('brillo', '#ffffff', 0.05), res=0.004, caras=300, rigida='head')
rub = []
for s in (1, -1):
    hr, _ = rayo(cabeza, 0.19 * s, HZ - 0.07); rub.append(elip((0.19 * s, hr.y + 0.012, HZ - 0.07), (0.055, 0.02, 0.035)))
pieza('rubor', rub, mat('rubor', '#f29a95', 0.6), res=0.005, caras=400, rigida='head')
pieza('boca', boca, mat('boca', '#8a3434', 0.4), res=0.005, caras=500, rigida='head')
# --- pelo: casquete con tallado de la cara (metabola negativa) y mechones
if el:
    pel = [elip((0, 0.04, HZ + 0.1), (0.33, 0.315, 0.285)), elip((0, 0.11, HZ - 0.06), (0.31, 0.24, 0.2)), bola((0, -0.06, HZ + 0.27), 0.17),
           bola((-0.13, -0.22, HZ + 0.25), 0.09), bola((0.02, -0.25, HZ + 0.27), 0.1), bola((0.16, -0.2, HZ + 0.24), 0.085), bola((0.1, -0.13, HZ + 0.33), 0.1),
           elip((0.0, -0.36, HZ - 0.06), (0.5, 0.3, 0.3), neg=True)]
else:
    pel = [elip((0, 0.05, HZ + 0.08), (0.345, 0.33, 0.30)), elip((0, 0.1, HZ - 0.06), (0.33, 0.23, 0.23)),
           bola((-0.17, -0.2, HZ + 0.2), 0.11), bola((-0.05, -0.25, HZ + 0.24), 0.1), bola((0.08, -0.24, HZ + 0.25), 0.1), bola((0.2, -0.19, HZ + 0.19), 0.1),
           bola((0.29, -0.06, HZ - 0.05), 0.09), bola((-0.29, -0.06, HZ - 0.05), 0.09), bola((0, 0.06, HZ + 0.37), 0.12),
           elip((0.0, -0.37, HZ - 0.07), (0.5, 0.3, 0.29), neg=True)]
pieza('pelo', pel, mat('pelo', P['pelo'], 0.42), caras=3200, rigida='head')
if not el: pieza('cinta', [elip((0.11, 0.0, HZ + 0.36), (0.07, 0.05, 0.045), Quaternion((0, 1, 0), -0.6)), elip((-0.0, 0.03, HZ + 0.39), (0.07, 0.05, 0.045), Quaternion((0, 1, 0), 0.6))], mat('cinta', '#ff8c12', 0.4), res=0.008, caras=600, rigida='head')
# --- brazos y manos (manos grandes, tipo guante)
manos = []
for s in (1, -1):
    manos += [caps((0.36 * s, 0, 1.11), (0.72 * s, 0, 1.11), 0.062), elip((0.85 * s, -0.01, 1.105), (0.11, 0.075, 0.095)), bola((0.80 * s, -0.085, 1.125), 0.045)]
pieza('manos', manos, mat('piel', P['piel']), caras=2200)
# --- ropa
tor = [elip((0, 0, 0.83), (0.27, 0.21, 0.30)), elip((0, 0, 1.02), (0.29, 0.215, 0.17)), caps((0, 0.02, 1.14), (0, 0.02, 1.2), 0.11)]
for s in (1, -1): tor += [bola((0.24 * s, 0, 1.09), 0.12), caps((0.24 * s, 0, 1.11), ((0.44 if el else 0.73) * s, 0, 1.11), 0.105 if el else 0.088)]
pieza('ropa', tor, mat('ropa', P['ropa'], 0.75), caras=3000)
if el:
    pieza('pantalon', [elip((0, 0, 0.55), (0.255, 0.195, 0.13))] + [caps((0.15 * s, 0, 0.53), (0.17 * s, -0.01, 0.17), 0.10) for s in (1, -1)], mat('ropa2', P['ropa2'], 0.7), caras=2500)
else:
    pieza('falda', [elip((0, 0, 0.62), (0.255, 0.2, 0.09)), elip((0, 0, 0.5), (0.3, 0.25, 0.12)), elip((0, -0.005, 0.38), (0.35, 0.29, 0.07))], mat('ropa2', P['ropa2'], 0.65), caras=2500, pesos_mix=0.35)
    pieza('piernas', [caps((0.15 * s, 0, 0.42), (0.17 * s, -0.01, 0.16), 0.062) for s in (1, -1)], mat('piel', P['piel']), caras=2000)
zap, sue = [], []
for s in (1, -1):
    zap += [elip((0.17 * s, -0.06, 0.095), (0.115, 0.185, 0.095)), caps((0.17 * s, 0.0, 0.15), (0.17 * s, 0.0, 0.2), 0.08)]
    sue += [elip((0.17 * s, -0.06, 0.03), (0.125, 0.195, 0.04))]
pieza('zapatos', zap, mat('zap', P['zap'], 0.5), caras=2500)
pieza('suelas', sue, mat('suela', P['suela'], 0.7), caras=1200)
# --- parpadeo: forma (shape key / morph target) que cierra cada ojo hacia su centro
for ob, _, _ in piezas:
    if ob.name not in ('ojos', 'iris', 'pupila', 'brillo'): continue
    ob.shape_key_add(name='Basis'); k = ob.shape_key_add(name='parpadeo'); zc = HZ + 0.04
    for i, v in enumerate(ob.data.vertices): co = k.data[i].co; co.z = zc + (co.z - zc) * 0.06 - 0.012; co.y += 0.006
# --- pesos
for ob, rig, mix in piezas:
    for g in grupos: ob.vertex_groups.new(name=g)
    for v in ob.data.vertices:
        if rig: ob.vertex_groups[rig].add([v.index], 1.0, 'REPLACE'); continue
        loc, nor, fi, dist = bvhM.find_nearest(v.co); f = bmM.faces[fi]; vs = [x.co for x in f.verts]
        # pesos interpolados por distancia inversa a los vértices de la cara más cercana
        ws = [1 / (1e-5 + (loc - c).length) for c in vs]; tw = sum(ws); acc = {}
        for x, w in zip(f.verts, ws):
            for g, val in pesos[x.index].items(): acc[g] = acc.get(g, 0) + val * w / tw
        if mix: acc = {g: val * (1 - mix) for g, val in acc.items()}; acc['hips'] = acc.get('hips', 0) + mix
        for g, val in acc.items():
            if val > 0.01: ob.vertex_groups[g].add([v.index], val, 'REPLACE')
    if not rig:
        vecinos = [[] for _ in ob.data.vertices]
        for e in ob.data.edges: a, b = e.vertices; vecinos[a].append(b); vecinos[b].append(a)
        W = [{ob.vertex_groups[g.group].name: g.weight for g in v.groups} for v in ob.data.vertices]
        for _ in range(8):
            N = []
            for i, d in enumerate(W):
                acc = dict((g, w * 0.5) for g, w in d.items())
                for j in vecinos[i]:
                    for g, w in W[j].items(): acc[g] = acc.get(g, 0) + w * 0.5 / max(1, len(vecinos[i]))
                N.append(acc)
            W = N
        for i, d in enumerate(W):
            t = sum(d.values()) or 1
            for g in grupos: ob.vertex_groups[g].remove([i])
            for g, w in d.items():
                if w / t > 0.01: ob.vertex_groups[g].add([i], w / t, 'REPLACE')
    ob.parent = ARM; m = ob.modifiers.new('arm', 'ARMATURE'); m.object = ARM
# --- animaciones de KayKit (CC0) como pistas NLA con nombres en español
ANIM = {'caminar': ('MovementBasic', 'Walking_A'), 'espera': ('General', 'Idle_A'), 'saludo': ('General', 'Interact')}
ARM.animation_data_create()
for nombre, (arch, clip) in ANIM.items():
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=GM + f'library/animations/Rig_Medium_{arch}.glb')
    act = bpy.data.actions.get(clip); assert act, clip
    act = act.copy(); act.name = nombre
    for o in set(bpy.data.objects) - antes: bpy.data.objects.remove(o)
    tr = ARM.animation_data.nla_tracks.new(); tr.name = nombre; st = tr.strips.new(nombre, 0, act)
    try:
        if act.slots: st.action_slot = act.slots[0]
    except Exception as e: print('slot', e)
    print(nombre, act.frame_range[:])
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.parent != ARM: bpy.data.objects.remove(o)
print('caras', sum(len(o.data.polygons) for o, _, _ in piezas))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animation_mode='NLA_TRACKS', export_yup=True, export_apply=False, export_tangents=False, export_optimize_animation_size=True)
