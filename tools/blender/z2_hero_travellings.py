"""Z2 Auto — hero travellings in Blender (Cycles).

Studio: black cyclorama, white softbox strips, deep-red rim light, faint emerald kicker.
Four slow lateral travellings over a car: side sweep, wheel detail, shoulder line, front three-quarter.

Only use a car you have the right to use commercially (a purchased licence, or a car photographed/scanned with the
owner's permission). Emblems are hidden by default: the site must not suggest a link to any car maker.

Run (Blender 4.2 or newer):
  blender -b -P tools/blender/z2_hero_travellings.py -- --car /path/car.glb --out renders --res 1920x1080 --samples 128
Preview quickly:
  blender -b -P tools/blender/z2_hero_travellings.py -- --car car.glb --out renders --res 960x540 --samples 32 --frames 48
Then encode (printed at the end):
  ffmpeg -framerate 24 -i renders/shot1/%04d.png -c:v libvpx-vp9 -b:v 0 -crf 34 -an renders/hero-1.webm

Not tested by Claude (no Blender in Claude's environment). Written against the Blender 4.2 Python API.
"""
import bpy, sys, math, os, argparse
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--car', required=True, help='.glb/.gltf/.fbx/.obj/.blend with the car')
ap.add_argument('--out', default='renders')
ap.add_argument('--res', default='1920x1080')
ap.add_argument('--samples', type=int, default=128)
ap.add_argument('--frames', type=int, default=144, help='frames per shot (24 fps)')
ap.add_argument('--keep-badges', action='store_true', help='do not hide emblem/badge/logo/plate meshes')
ap.add_argument('--black-paint', action='store_true', help='force the body paint to deep black clearcoat')
ap.add_argument('--shots', default='1,2,3,4')
a = ap.parse_args(argv)
W, H = (int(x) for x in a.res.lower().split('x'))
RED, GREEN = (0.533, 0.006, 0.014), (0.004, 0.19, 0.07)   # linear sRGB of #C1121F and #0B7A4B

# ---------- clean scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- import the car ----------
ext = os.path.splitext(a.car)[1].lower()
if ext in ('.glb', '.gltf'): bpy.ops.import_scene.gltf(filepath=a.car)
elif ext == '.fbx': bpy.ops.import_scene.fbx(filepath=a.car)
elif ext == '.obj': bpy.ops.wm.obj_import(filepath=a.car)
elif ext == '.blend':
    with bpy.data.libraries.load(a.car) as (src, dst): dst.objects = src.objects
    for o in dst.objects:
        if o: sc.collection.objects.link(o)
else: raise SystemExit('Unsupported car file: ' + ext)

meshes = [o for o in sc.objects if o.type == 'MESH']
BADGE = ('badge', 'emblem', 'logo', 'plate', 'manufacturer', 'decal', 'licen')
if not a.keep_badges:
    for o in meshes:
        names = [o.name.lower()] + [s.material.name.lower() for s in o.material_slots if s.material]
        if any(k in n for n in names for k in BADGE):
            o.hide_render = True; o.hide_viewport = True
            print('hidden (badge):', o.name)

if a.black_paint:
    for mat in bpy.data.materials:
        n = mat.name.lower()
        if mat.use_nodes and any(k in n for k in ('paint', 'body', 'coloured', 'carpaint')):
            b = next((nd for nd in mat.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED'), None)
            if b:
                b.inputs['Base Color'].default_value = (0.004, 0.004, 0.005, 1)
                b.inputs['Metallic'].default_value = 0.5
                b.inputs['Roughness'].default_value = 0.28
                b.inputs['Coat Weight'].default_value = 1.0
                b.inputs['Coat Roughness'].default_value = 0.03

# ---------- measure the car ----------
pts = [o.matrix_world @ Vector(c) for o in meshes if not o.hide_render for c in o.bound_box]
mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
# sit on the floor
for o in sc.objects:
    if o.parent is None: o.location.z -= mn.z
mx.z -= mn.z; mn.z = 0
size = mx - mn; ctr = (mn + mx) / 2
along_x = size.x >= size.y
L, Wd, Ht = (size.x, size.y, size.z) if along_x else (size.y, size.x, size.z)
def P(u, v, z):
    """car frame: u along the length (-.5 rear .. +.5 front guess), v across (+ = camera side), z up (metres)"""
    return Vector((ctr.x + u * L, ctr.y + v, z)) if along_x else Vector((ctr.x + v, ctr.y + u * L, z))
print(f'car size L={L:.2f} W={Wd:.2f} H={Ht:.2f}')

# ---------- studio ----------
w = bpy.data.worlds.new('Z2 black'); w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 0
sc.world = w

def mat(name, color, rough, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    return m

bpy.ops.mesh.primitive_plane_add(size=80, location=(ctr.x, ctr.y, 0))
floor = bpy.context.active_object; floor.name = 'Z2 floor'
floor.data.materials.append(mat('Z2 concrete', (0.006, 0.007, 0.0075), 0.38, coat=0.2))

def area(name, size_xy, location, rotation, color, power, shape='RECTANGLE'):
    d = bpy.data.lights.new(name, 'AREA'); d.shape = shape; d.size, d.size_y = size_xy
    d.color = color; d.energy = power
    o = bpy.data.objects.new(name, d); sc.collection.objects.link(o)
    o.location = location; o.rotation_euler = rotation
    try: o.visible_camera = False
    except AttributeError: pass
    return o

# overhead strips run along the car: they draw the highlight lines on the paint
for i, (off, pw, wdt) in enumerate(((-.35, 900, .35), (.45, 600, .22))):
    area(f'Z2 top strip {i}', (L * 1.6, wdt) if along_x else (wdt, L * 1.6), P(0, off, Ht + 1.8), (0, 0, 0), (1, 1, 1), pw)
# horizontal line at body height in front of the camera side: a light line along the shoulder
strip = area('Z2 side line', (L * 2.2, .08) if along_x else (.08, L * 2.2), P(0, Wd / 2 + 3.2, Ht * .72),
             (math.radians(90), 0, 0) if along_x else (math.radians(90), 0, math.radians(90)), (1, 1, 1), 350)
area('Z2 red rim', (1.2, 3.0), P(-.75, -(Wd / 2 + 2.2), 1.3), (math.radians(70), 0, math.radians(200 if along_x else 290)), RED, 1200)
area('Z2 red floor line', (L * 2, .2) if along_x else (.2, L * 2), P(0, -(Wd / 2 + 4), .3), (math.radians(90), 0, math.radians(180)), RED, 300)
area('Z2 emerald kicker', (.5, 1.8), P(.7, Wd / 2 + 2.5, .6), (math.radians(80), 0, math.radians(20)), GREEN, 60)

# ---------- render settings ----------
sc.render.engine = 'CYCLES'
sc.cycles.samples = a.samples; sc.cycles.use_denoising = True
try: sc.cycles.device = 'GPU'
except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.fps = 24
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.35
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Punchy'
except TypeError: pass
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '8'
sc.render.film_transparent = False

# ---------- travellings ----------
F = a.frames
def cam(name, lens, fstop):
    c = bpy.data.cameras.new(name); c.lens = lens; c.dof.use_dof = True; c.dof.aperture_fstop = fstop
    o = bpy.data.objects.new(name, c); sc.collection.objects.link(o); return o
def look(obj, target):
    obj.rotation_euler = (target - obj.location).to_track_quat('-Z', 'Y').to_euler()

side = Wd / 2
SHOTS = {
    # side sweep: low, parallel to the body, from front wheel to rear wheel
    1: dict(lens=50, f=2.8, a=(.42, side + 1.5, .38), b=(-.12, side + 1.5, .42), ta=(.40, 0, .45), tb=(-.14, 0, .47)),
    # wheel detail: front wheel, close, slow slide
    2: dict(lens=85, f=2.0, a=(.38, side + 1.1, .36), b=(.30, side + 1.05, .40), ta=(.34, side * .9, .34), tb=(.32, side * .9, .34)),
    # shoulder line: grazing view along the body, rear to front, the side light line runs along the curve
    3: dict(lens=35, f=4.0, a=(-.62, side + .45, Ht * .92), b=(-.30, side + .5, Ht * .95), ta=(.35, side * .8, Ht * .7), tb=(.55, side * .8, Ht * .68)),
    # front three-quarter towards the headlight
    4: dict(lens=70, f=2.4, a=(.78, side + .9, .72), b=(.70, side + .75, .70), ta=(.48, side * .55, .62), tb=(.47, side * .5, .62)),
}
os.makedirs(a.out, exist_ok=True)
for k in [int(s) for s in a.shots.split(',')]:
    s = SHOTS[k]; c = cam(f'Z2 shot {k}', s['lens'], s['f'])
    focus = bpy.data.objects.new(f'Z2 focus {k}', None); sc.collection.objects.link(focus); c.data.dof.focus_object = focus
    for frame, pos, tgt in ((1, s['a'], s['ta']), (F, s['b'], s['tb'])):
        c.location = P(*pos); focus.location = P(*tgt); look(c, focus.location)
        c.keyframe_insert('location', frame=frame); c.keyframe_insert('rotation_euler', frame=frame); focus.keyframe_insert('location', frame=frame)
    # ease in/out for a dolly feel
    for o in (c, focus):
        if o.animation_data and o.animation_data.action:
            for fc in o.animation_data.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = 'SINE'; kp.easing = 'EASE_IN_OUT'
    # light sweep on shot 3: the side line slides along the car
    if k == 3:
        base = strip.location.copy(); d = Vector((L * .5, 0, 0)) if along_x else Vector((0, L * .5, 0))
        strip.location = base - d; strip.keyframe_insert('location', frame=1)
        strip.location = base + d; strip.keyframe_insert('location', frame=F)
    sc.camera = c; sc.frame_start, sc.frame_end = 1, F
    sc.render.filepath = os.path.join(os.path.abspath(a.out), f'shot{k}', '')
    print(f'rendering shot {k} -> {sc.render.filepath}')
    bpy.ops.render.render(animation=True)

print('\nEncode for the web (WebM + MP4 fallback, small enough for the hero):')
for k in [int(s) for s in a.shots.split(',')]:
    src = os.path.join(a.out, f'shot{k}', '%04d.png')
    print(f'ffmpeg -framerate 24 -i {src} -vf scale=1920:-2 -c:v libvpx-vp9 -b:v 0 -crf 34 -an {a.out}/hero-{k}.webm')
    print(f'ffmpeg -framerate 24 -i {src} -vf scale=1920:-2 -c:v libx264 -preset veryfast -crf 24 -pix_fmt yuv420p -movflags +faststart -an {a.out}/hero-{k}.mp4')
