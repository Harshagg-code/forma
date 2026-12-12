"""
Convert Microsoft Rocketbox (MIT) avatars and animations to web-ready GLB. Dev tool only (not part of the app build).

  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/rocketbox-to-glb.py -- \
      --rocketbox /path/to/Microsoft-Rocketbox --out public/models/avatars [--only name,name]

For each avatar FBX: relink textures to ../Textures/<basename> (the FBX points at D:/temp/...), resize to 1024,
keep only the AK_* (ARKit) shape keys, export GLB with WebP textures and no animations. Hair/lash materials are alpha
blend, skin and clothes opaque. The four clips (idle, walk, talk, look) go into clips.glb (female set) and clips_male.glb (male set) on the Bip01 skeleton.
"""
import bpy, os, sys, shutil

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default

RB = arg('--rocketbox')
OUT = arg('--out')
ONLY = set(arg('--only', '').split(',')) - {''}
MAX_TEX = 1024

AV = 'Assets/Avatars/'
# (output name, folder, fbx file). Heroes use the *_facial.fbx (blend shapes); the crowd uses the plain fbx.
AVATARS = [
    ('hero_female', AV + 'Adults/Female_Adult_01', 'Female_Adult_01_facial.fbx'),
    ('hero_male', AV + 'Adults/Male_Adult_01', 'Male_Adult_01_facial.fbx'),
    ('crowd_business_f01', AV + 'Professions/Business_Female_01', 'Business_Female_01.fbx'),
    ('crowd_business_m01', AV + 'Professions/Business_Male_01', 'Business_Male_01.fbx'),
    ('crowd_female_02', AV + 'Adults/Female_Adult_02', 'Female_Adult_02.fbx'),
    ('crowd_female_03', AV + 'Adults/Female_Adult_03', 'Female_Adult_03.fbx'),
    ('crowd_male_02', AV + 'Adults/Male_Adult_02', 'Male_Adult_02.fbx'),
    ('crowd_male_03', AV + 'Adults/Male_Adult_03', 'Male_Adult_03.fbx'),
]
AN = 'Assets/Animations/'
def clip_set(p):
    # p = 'f' or 'm': the female and male Rocketbox motion sets (same skeleton, different style)
    return [
        ('idle', AN + f'all_animations_max_motextr_static/{p}_idle_neutral_01.max.fbx'),
        ('walk', AN + f'all_animations_max_motextr_xy/{p}_walk_neutral_01.max.fbx'),
        ('talk', AN + f'all_animations_max_motextr_static/{p}_gestic_talk_neutral_01.max.fbx'),
        ('look', AN + f'all_animations_max_motextr_static/{p}_idle_look_around_01.max.fbx'),
    ]
CLIP_SETS = [('clips.glb', clip_set('f')), ('clips_male.glb', clip_set('m'))]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def fix_materials(folder_tex):
    """relink images to ../Textures/<basename>, resize, set alpha modes"""
    for img in list(bpy.data.images):
        base = os.path.basename(img.filepath.replace('\\', '/'))
        if not base:
            continue
        path = os.path.join(folder_tex, base)
        if os.path.exists(path):
            img.filepath = path
            img.reload()
        else:
            print('MISSING TEXTURE', base)
        if img.size[0] > MAX_TEX or img.size[1] > MAX_TEX:
            img.scale(MAX_TEX, MAX_TEX)
    for mat in bpy.data.materials:
        blended = any(k in mat.name.lower() for k in ('opacity', 'hair', 'lash'))
        mat.blend_method = 'BLEND' if blended else 'OPAQUE'
        if hasattr(mat, 'surface_render_method'):
            mat.surface_render_method = 'BLENDED' if blended else 'DITHERED'
        mat.use_backface_culling = False if blended else True
        if blended and mat.use_nodes:
            # alpha from the colour texture's alpha channel, so the exporter writes alphaMode BLEND
            nt = mat.node_tree
            bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            tex = next((n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image), None)
            if bsdf and tex and not bsdf.inputs['Alpha'].is_linked:
                nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
        # drop the specular map link: glTF cannot carry it and it would only bloat the export
        if mat.use_nodes:
            for n in list(mat.node_tree.nodes):
                if n.type == 'TEX_IMAGE' and n.image and 'specular' in n.image.name.lower():
                    mat.node_tree.nodes.remove(n)


def keep_ak_shape_keys():
    for ob in bpy.data.objects:
        if ob.type != 'MESH' or not ob.data.shape_keys:
            continue
        keys = ob.data.shape_keys.key_blocks
        for k in list(keys):
            if k.name.startswith('blendShape1.'):
                k.name = k.name[len('blendShape1.'):]
        for k in list(ob.data.shape_keys.key_blocks):
            if k.name != 'Basis' and not k.name.startswith('AK_'):
                ob.shape_key_remove(k)


def export(path, **kw):
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', export_image_format='WEBP', export_image_quality=80,
        export_materials='EXPORT', export_cameras=False, export_lights=False, export_yup=True,
        export_vertex_color='NONE', export_meshopt_compression_enable=True, **kw,
    )


def convert_avatar(name, folder, fbx):
    reset()
    root = os.path.join(RB, folder)
    bpy.ops.import_scene.fbx(filepath=os.path.join(root, 'Export', fbx))
    fix_materials(os.path.join(root, 'Textures'))
    keep_ak_shape_keys()
    # no animations in the avatar files
    for a in list(bpy.data.actions):
        bpy.data.actions.remove(a)
    for ob in bpy.data.objects:
        if ob.animation_data:
            ob.animation_data_clear()
    out = os.path.join(OUT, name + '.glb')
    export(out, export_animations=False, export_morph=True, export_morph_normal=False, export_skins=True)
    print('WROTE', out, os.path.getsize(out))


def convert_clips(out_name, clips):
    reset()
    arms = []
    for name, rel in clips:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.fbx(filepath=os.path.join(RB, rel))
        new = [o for o in bpy.data.objects if o not in before]
        arm = next(o for o in new if o.type == 'ARMATURE')
        act = arm.animation_data.action
        act.name = name
        act.use_fake_user = True
        arms.append((arm, act, new))
    keep, _, _ = arms[0]
    for arm, act, new in arms[1:]:
        for o in new:
            bpy.data.objects.remove(o, do_unlink=True)
    for ob in list(bpy.data.objects):
        if ob.type == 'MESH':
            bpy.data.objects.remove(ob, do_unlink=True)
    # one NLA track per clip on the kept armature so each exports as a separate named animation
    keep.animation_data_clear()
    keep.animation_data_create()
    for name, _ in clips:
        act = bpy.data.actions[name]
        tr = keep.animation_data.nla_tracks.new()
        tr.name = name
        st = tr.strips.new(name, int(act.frame_range[0]), act)
        st.name = name
    bpy.ops.object.select_all(action='DESELECT')
    keep.select_set(True)
    bpy.context.view_layer.objects.active = keep
    out = os.path.join(OUT, out_name)
    export(out, use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
           export_frame_step=2, export_optimize_animation_size=True, export_skins=True)
    print('WROTE', out, os.path.getsize(out))


os.makedirs(OUT, exist_ok=True)
for name, folder, fbx in AVATARS:
    if ONLY and name not in ONLY:
        continue
    convert_avatar(name, folder, fbx)
for out_name, clips in CLIP_SETS:
    if not ONLY or 'clips' in ONLY:
        convert_clips(out_name, clips)
shutil.copy(os.path.join(RB, 'LICENSE.md'), os.path.join(OUT, 'LICENSE-Rocketbox.md'))
