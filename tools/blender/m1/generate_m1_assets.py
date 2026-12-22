"""Headless Blender production pipeline for M1 terrace assets A01-A11."""
from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector


def project_root() -> Path:
    env = os.environ.get("ULUGBEY_ROOT")
    if env:
        return Path(env)
    return Path(__file__).resolve().parents[3]


ROOT = project_root()
TEX = ROOT / "public" / "textures" / "m1"
MODELS = ROOT / "public" / "models" / "m1"
LIGHTMAPS = ROOT / "public" / "lightmaps" / "m1"
PREVIEWS = ROOT / "reports" / "m1" / "visuals"
SOURCE = ROOT / "assets" / "source" / "m1"


def reset() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 640
    scene.render.resolution_y = 400
    scene.render.image_settings.file_format = "PNG"
    world = bpy.data.worlds.new("M1World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.035, 0.055, 0.09, 1)
    bg.inputs[1].default_value = 0.35


EXT = TEX / "external"


def load_img(name: str):
    candidates = [TEX / name, EXT / name]
    stem = Path(name).stem
    candidates.extend(
        [
            EXT / f"{stem}.jpg",
            EXT / f"{stem}.png",
        ]
    )
    for path in candidates:
        if path.exists():
            return bpy.data.images.load(str(path))
    return None


def pbr(name: str, albedo: str, roughness: str, normal: str, metallic: float, metal_map: str | None = None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    out.location = (400, 0)
    bsdf.location = (120, 0)
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    img = load_img(albedo)
    if img:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = img
        tex.location = (-280, 160)
        links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    rimg = load_img(roughness)
    if rimg:
        rtex = nodes.new("ShaderNodeTexImage")
        rtex.image = rimg
        rtex.image.colorspace_settings.name = "Non-Color"
        rtex.location = (-280, -20)
        links.new(rtex.outputs["Color"], bsdf.inputs["Roughness"])
    nimg = load_img(normal)
    if nimg:
        ntex = nodes.new("ShaderNodeTexImage")
        ntex.image = nimg
        ntex.image.colorspace_settings.name = "Non-Color"
        ntex.location = (-520, -220)
        nrm = nodes.new("ShaderNodeNormalMap")
        nrm.location = (-240, -220)
        links.new(ntex.outputs["Color"], nrm.inputs["Color"])
        links.new(nrm.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Metallic"].default_value = metallic
    if metal_map:
        mimg = load_img(metal_map)
        if mimg:
            mtex = nodes.new("ShaderNodeTexImage")
            mtex.image = mimg
            mtex.image.colorspace_settings.name = "Non-Color"
            links.new(mtex.outputs["Color"], bsdf.inputs["Metallic"])
    return mat


def shade(obj, smooth=True) -> None:
    mesh = obj.data
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
    if hasattr(mesh, "use_auto_smooth"):
        mesh.use_auto_smooth = True
        mesh.auto_smooth_angle = math.radians(40)


def unwrap(obj) -> None:
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)


def unwrap_cylinder(obj) -> None:
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cylinder_project(direction="ALIGN_TO_OBJECT", scale_to_bounds=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)


def add_uv2(obj) -> None:
    mesh = obj.data
    if "UVMapLight" not in mesh.uv_layers:
        mesh.uv_layers.new(name="UVMapLight")
    mesh.uv_layers.active = mesh.uv_layers["UVMapLight"]
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.03)
    bpy.ops.object.mode_set(mode="OBJECT")
    mesh.uv_layers.active = mesh.uv_layers[0]
    obj.select_set(False)


def bevel(obj, width=0.012, segments=2) -> None:
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def assign(obj, mat) -> None:
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def mesh_from_bm(name: str, bm) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def box(name, sx, sy, sz, loc, mat) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    assign(obj, mat)
    bevel(obj, min(0.02, min(sx, sy, sz) * 0.08), 2)
    shade(obj)
    unwrap(obj)
    return obj


def lathe(name, profile, segments, mat, loc=(0, 0, 0)) -> bpy.types.Object:
    bm = bmesh.new()
    rings = []
    for z, r in profile:
        ring = []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for j in range(segments):
            v1 = rings[i][j]
            v2 = rings[i][(j + 1) % segments]
            v3 = rings[i + 1][(j + 1) % segments]
            v4 = rings[i + 1][j]
            bm.faces.new((v1, v2, v3, v4))
    if profile[0][1] > 0.001:
        bm.faces.new(list(reversed(rings[0])))
    if profile[-1][1] > 0.001:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = mesh_from_bm(name, bm)
    obj.location = loc
    assign(obj, mat)
    shade(obj)
    unwrap_cylinder(obj)
    return obj


def pointed_arch(name, span, rise, thickness, depth, mat, loc) -> bpy.types.Object:
    """Two-centered pointed arch extruded as a solid masonry ring. Interpretive Timurid profile."""
    bm = bmesh.new()
    half = span / 2.0
    radius = math.hypot(half, rise)
    steps = 28
    outer = []
    inner = []
    for i in range(steps + 1):
        t = i / steps
        if t <= 0.5:
            u = t * 2
            ang = math.pi - u * math.acos(min(1.0, half / radius))
            cx = half
            x = cx + radius * math.cos(ang)
            z = radius * math.sin(ang)
        else:
            u = (t - 0.5) * 2
            ang = math.acos(min(1.0, half / radius)) * (1 - u)
            cx = -half
            x = cx + radius * math.cos(ang)
            z = radius * math.sin(ang)
        outer.append((x * (1 + thickness / span), z + thickness * 0.35))
        inner.append((x * (1 - thickness / max(span, 0.2)), max(0.0, z - thickness * 0.15)))
    def ring(pts, y):
        return [bm.verts.new((p[0], y, p[1])) for p in pts]
    fo, fi = ring(outer, -depth / 2), ring(inner, -depth / 2)
    bo, bi = ring(outer, depth / 2), ring(inner, depth / 2)
    n = len(outer)
    for i in range(n - 1):
        bm.faces.new((fo[i], fo[i + 1], bo[i + 1], bo[i]))
        bm.faces.new((fi[i + 1], fi[i], bi[i], bi[i + 1]))
        bm.faces.new((fo[i], fi[i], fi[i + 1], fo[i + 1]))
        bm.faces.new((bo[i + 1], bi[i + 1], bi[i], bo[i]))
    bm.faces.new((fo[0], bo[0], bi[0], fi[0]))
    bm.faces.new((fo[-1], fi[-1], bi[-1], bo[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = mesh_from_bm(name, bm)
    obj.location = loc
    assign(obj, mat)
    shade(obj)
    unwrap(obj)
    return obj


def join(name, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    objects[0].name = name
    return objects[0]


def tri_count(obj) -> int:
    mesh = obj.data
    mesh.calc_loop_triangles()
    return len(mesh.loop_triangles)


def export_selected(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    kwargs = dict(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_image_format="JPEG",
        export_jpeg_quality=82,
    )
    try:
        bpy.ops.export_scene.gltf(**kwargs, export_draco_mesh_compression_enable=False)
    except TypeError:
        kwargs.pop("export_image_format", None)
        kwargs.pop("export_jpeg_quality", None)
        bpy.ops.export_scene.gltf(**kwargs)


def look_at(cam, target) -> None:
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def render_asset(objs, path: Path, cam_loc, target) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = cam_loc
    look_at(cam, target)
    bpy.context.scene.camera = cam
    light_data = bpy.data.lights.new("PreviewKey", "AREA")
    light_data.energy = 780
    light_data.color = (1.0, 0.86, 0.68)
    light_data.size = 2.5
    light = bpy.data.objects.new("PreviewKey", light_data)
    bpy.context.collection.objects.link(light)
    light.location = (2.4, -2.2, 3.2)
    fill_data = bpy.data.lights.new("PreviewFill", "AREA")
    fill_data.energy = 260
    fill_data.color = (0.45, 0.55, 0.75)
    fill_data.size = 4
    fill = bpy.data.objects.new("PreviewFill", fill_data)
    bpy.context.collection.objects.link(fill)
    fill.location = (-2.5, 1.8, 2.4)
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.objects.remove(light, do_unlink=True)
    bpy.data.objects.remove(fill, do_unlink=True)


def hide_all():
    for obj in bpy.context.scene.objects:
        obj.hide_render = True
        obj.hide_set(True)


def show(objs):
    hide_all()
    for obj in objs:
        obj.hide_render = False
        obj.hide_set(False)


def stats_for(asset_id, objs, glb: Path, preview: Path, dims):
    tris = 0
    mats = set()
    for obj in objs:
        if obj.type == "MESH":
            tris += tri_count(obj)
            for slot in obj.material_slots:
                if slot.material:
                    mats.add(slot.material.name)
    return {
        "assetId": asset_id,
        "source": "tools/blender/m1/generate_m1_assets.py",
        "provenance": "Parametric Blender geometry with project-generated PBR maps. Interpretive reconstruction.",
        "license": "original-project-generated",
        "dimensionsMeters": dims,
        "triangleCount": tris,
        "materialCount": len(mats),
        "textureResolution": "1024-2048",
        "exportBytes": glb.stat().st_size if glb.exists() else 0,
        "preview": str(preview.relative_to(ROOT)).replace("\\", "/"),
        "glb": str(glb.relative_to(ROOT)).replace("\\", "/"),
        "productionReady": False,
        "visualAcceptance": "NOT TESTED",
        "notes": "Engineering export complete. Premium visual acceptance belongs to the user.",
    }


def build_terrace(mats):
    parts = []
    floor = box("TerraceFloor", 12.0, 8.0, 0.18, (0, 0, -0.09), mats["limestone"])
    parts.append(floor)
    for i, x in enumerate([-4.5, -1.5, 1.5, 4.5]):
        slab = box(f"FloorInlay{i}", 2.7, 7.4, 0.02, (x, 0, 0.01), mats["marble"] if i % 2 == 0 else mats["limestone"])
        parts.append(slab)
    back = box("BackWall", 12.0, 0.42, 4.6, (0, 3.8, 2.3), mats["limestone"])
    parts.append(back)
    left = box("LeftWall", 0.42, 7.6, 3.4, (-5.8, 0.1, 1.7), mats["brick"])
    right = box("RightWall", 0.42, 7.6, 3.4, (5.8, 0.1, 1.7), mats["brick"])
    parts.extend([left, right])
    tile_band = box("BackTileBand", 11.4, 0.06, 0.85, (0, 3.56, 3.55), mats["ceramic"])
    parts.append(tile_band)
    return join("A01_ObservationTerrace", parts)


def build_arches(mats):
    arches = []
    for i, x in enumerate([-3.6, 0.0, 3.6]):
        arch = pointed_arch(f"Arch{i}", 2.8, 2.35, 0.28, 0.46, mats["limestone"], (x, 3.55, 1.55))
        arches.append(arch)
        inner_tile = pointed_arch(f"ArchTile{i}", 2.45, 2.05, 0.08, 0.08, mats["ceramic"], (x, 3.32, 1.62))
        arches.append(inner_tile)
    return join("A02_TimuridArches", arches)


def unwrap_tile(obj) -> None:
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=1.85, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)


def build_tiles(mats):
    panels = []
    for i, x in enumerate([-4.6, -2.3, 0.0, 2.3, 4.6]):
        panel = box(f"TilePanel{i}", 1.9, 0.05, 1.15, (x, 3.54, 2.55), mats["ceramic"])
        unwrap_tile(panel)
        panels.append(panel)
    for i, y in enumerate([-2.4, 0.0, 2.2]):
        left = box(f"LeftTile{i}", 0.05, 1.6, 1.05, (-5.56, y, 2.35), mats["ceramic"])
        right = box(f"RightTile{i}", 0.05, 1.6, 1.05, (5.56, y, 2.35), mats["ceramic"])
        unwrap_tile(left)
        unwrap_tile(right)
        panels.extend([left, right])
    return join("A03_CeramicTiles", panels)


def build_columns(mats):
    cols = []
    profile = [
        (0.00, 0.28),
        (0.08, 0.30),
        (0.16, 0.24),
        (0.28, 0.20),
        (3.05, 0.18),
        (3.18, 0.24),
        (3.32, 0.30),
        (3.48, 0.26),
        (3.62, 0.32),
    ]
    for i, x in enumerate([-5.05, -1.8, 1.8, 5.05]):
        cols.append(box(f"ColumnBase{i}", 0.62, 0.62, 0.18, (x, 3.15, 0.09), mats["marble"]))
        cols.append(lathe(f"Column{i}", profile, 32, mats["dressed"], (x, 3.15, 0.16)))
        cols.append(box(f"ColumnFrontBase{i}", 0.62, 0.62, 0.18, (x, -3.15, 0.09), mats["marble"]))
        cols.append(lathe(f"ColumnFront{i}", profile, 32, mats["dressed"], (x, -3.15, 0.16)))
    return join("A04_StoneColumns", cols)


def build_balustrade(mats):
    parts = [box("BalusterRail", 11.4, 0.16, 0.08, (0, -3.85, 1.02), mats["limestone"])]
    parts.append(box("BalusterBase", 11.4, 0.18, 0.10, (0, -3.85, 0.08), mats["limestone"]))
    profile = [
        (0.10, 0.07),
        (0.18, 0.09),
        (0.32, 0.05),
        (0.55, 0.08),
        (0.78, 0.05),
        (0.94, 0.07),
        (1.02, 0.06),
    ]
    x = -5.4
    idx = 0
    while x <= 5.4:
        parts.append(lathe(f"Baluster{idx}", profile, 16, mats["dressed"], (x, -3.85, 0.0)))
        x += 0.36
        idx += 1
    return join("A05_StoneBalustrade", parts)


def build_doors(mats):
    parts = []
    for side, x in (("L", -0.72), ("R", 0.72)):
        leaf = box(f"DoorLeaf{side}", 1.35, 0.10, 2.55, (x, 3.52, 1.28), mats["wood"])
        parts.append(leaf)
        for k, z in enumerate((0.48, 1.18, 1.88)):
            parts.append(box(f"DoorPanel{side}{k}", 1.08, 0.05, 0.52, (x, 3.445, z), mats["wood"]))
            parts.append(box(f"DoorFrame{side}{k}", 1.16, 0.028, 0.60, (x, 3.43, z), mats["wood"]))
            for s, dx in enumerate((-0.28, 0.0, 0.28)):
                star = box(f"DoorStar{side}{k}{s}", 0.16, 0.018, 0.16, (x + dx, 3.445, z), mats["wood"])
                star.rotation_euler[1] = math.radians(45)
                parts.append(star)
        parts.append(lathe(f"DoorBoss{side}", [(0, 0.05), (0.03, 0.06), (0.05, 0.02)], 16, mats["brass"], (x, 3.45, 1.28)))
        parts.append(lathe(f"DoorHingeA{side}", [(0, 0.018), (0.18, 0.018)], 10, mats["brass"], (x + (0.58 if side == "L" else -0.58), 3.47, 0.45)))
        parts.append(lathe(f"DoorHingeB{side}", [(0, 0.018), (0.18, 0.018)], 10, mats["brass"], (x + (0.58 if side == "L" else -0.58), 3.47, 2.05)))
    parts.append(box("DoorLintel", 3.1, 0.18, 0.22, (0, 3.5, 2.68), mats["limestone"]))
    parts.append(pointed_arch("DoorArch", 2.9, 1.15, 0.16, 0.22, mats["limestone"], (0, 3.48, 2.55)))
    return join("A06_CarvedDoors", parts)


def build_lanterns(mats):
    parts = []
    positions = [(-3.6, 2.4, 3.15), (0.0, 2.4, 3.15), (3.6, 2.4, 3.15), (-2.2, -1.4, 2.55), (2.2, -1.4, 2.55)]
    for i, loc in enumerate(positions):
        body = lathe(
            f"LanternBody{i}",
            [(0.00, 0.05), (0.03, 0.09), (0.08, 0.11), (0.26, 0.12), (0.32, 0.08), (0.38, 0.04)],
            24,
            mats["brass"],
            loc,
        )
        glass = lathe(
            f"LanternGlass{i}",
            [(0.08, 0.085), (0.26, 0.085)],
            16,
            mats["lantern"],
            loc,
        )
        ring = lathe(f"LanternRing{i}", [(0.36, 0.025), (0.44, 0.025)], 16, mats["brass"], loc)
        chain = lathe(f"LanternChain{i}", [(0.44, 0.012), (0.92, 0.012)], 10, mats["brass"], loc)
        cap = lathe(f"LanternCap{i}", [(0.90, 0.04), (0.96, 0.055), (1.00, 0.02)], 12, mats["brass"], loc)
        parts.extend([body, glass, ring, chain, cap])
        for b in range(6):
            ang = b * math.pi / 3
            bar = box(
                f"LanternBar{i}{b}",
                0.012,
                0.012,
                0.20,
                (loc[0] + 0.10 * math.cos(ang), loc[1] + 0.10 * math.sin(ang), loc[2] + 0.17),
                mats["brass"],
            )
            parts.append(bar)
    return join("A07_BrassLanterns", parts)


def build_table(mats):
    parts = [
        box("TableTop", 1.7, 0.85, 0.06, (0, 0, 0.76), mats["wood"]),
        box("TableApron", 1.58, 0.74, 0.08, (0, 0, 0.70), mats["wood"]),
    ]
    for i, (x, y) in enumerate([(-0.72, -0.32), (0.72, -0.32), (-0.72, 0.32), (0.72, 0.32)]):
        parts.append(
            lathe(
                f"TableLeg{i}",
                [(0.00, 0.045), (0.08, 0.05), (0.62, 0.038), (0.70, 0.05)],
                14,
                mats["wood"],
                (x, y, 0.0),
            )
        )
    return join("A08_Worktable", parts)


def build_astrolabe(mats):
    # Educational reconstruction, ~28 cm diameter for close VR inspection.
    root = bpy.data.objects.new("A09_Astrolabe", None)
    bpy.context.collection.objects.link(root)
    mater = lathe("Mater", [(0.000, 0.140), (0.008, 0.142), (0.012, 0.138), (0.014, 0.120)], 64, mats["brass"])
    limb = lathe("Limb", [(0.012, 0.142), (0.018, 0.145), (0.020, 0.128)], 72, mats["brass"])
    plate = lathe("Plate", [(0.014, 0.118), (0.017, 0.118)], 64, mats["brass"])
    rete = lathe("ReteRing", [(0.018, 0.116), (0.021, 0.116), (0.022, 0.100)], 64, mats["brass"])
    ecliptic = lathe("ReteEcliptic", [(0.020, 0.072), (0.023, 0.072), (0.023, 0.064)], 48, mats["brass"])
    ecliptic.location = (0.012, 0.008, 0)
    pointers = [rete, ecliptic]
    for i, ang in enumerate([0.15, 0.7, 1.2, 1.85, 2.4, 2.95, 3.5, 4.1, 4.7, 5.3, 5.85]):
        radius = 0.045 + 0.035 * ((i % 3) / 2)
        bpy.ops.mesh.primitive_cone_add(
            vertices=8,
            radius1=0.005,
            radius2=0.001,
            depth=0.026,
            location=(radius * math.cos(ang), radius * math.sin(ang), 0.028),
        )
        p = bpy.context.active_object
        p.name = f"RetePointer{i}"
        p.rotation_euler = (math.radians(90), 0, ang)
        assign(p, mats["brass"])
        pointers.append(p)
        spoke = box(
            f"ReteSpoke{i}",
            radius,
            0.0035,
            0.0025,
            (0.5 * radius * math.cos(ang), 0.5 * radius * math.sin(ang), 0.021),
            mats["brass"],
        )
        spoke.rotation_euler[2] = ang
        pointers.append(spoke)
    rete_joined = join("Rete", pointers)
    alidade = box("Alidade", 0.26, 0.012, 0.004, (0, 0, 0.026), mats["brass"])
    pivot = lathe("Pivot", [(0.000, 0.008), (0.030, 0.008), (0.034, 0.012)], 20, mats["brass"])
    ring = lathe("SuspensionRing", [(0.000, 0.018), (0.004, 0.022), (0.000, 0.018)], 20, mats["brass"], (0, 0.155, 0.02))
    throne = box("Throne", 0.03, 0.02, 0.018, (0, 0.145, 0.016), mats["brass"])
    ticks = []
    for deg in range(0, 360, 5):
        a = math.radians(deg)
        length = 0.012 if deg % 15 else 0.018
        tick = box(
            f"Tick{deg}",
            0.0022,
            length,
            0.002,
            (math.sin(a) * 0.136, math.cos(a) * 0.136, 0.021),
            mats["brass"],
        )
        tick.rotation_euler[2] = -a
        ticks.append(tick)
    limb_marks = join("LimbGraduations", ticks)
    parts = [mater, limb, plate, rete_joined, alidade, pivot, ring, throne, limb_marks]
    for obj in parts:
        obj.parent = root
        unwrap(obj)
    return root, parts


def build_manuscripts(mats):
    parts = []
    specs = [(-0.38, 0.10, 10, True), (-0.08, -0.14, -8, False), (0.34, 0.06, 16, True)]
    for i, (x, y, rz, opened) in enumerate(specs):
        cover = box(f"Cover{i}", 0.30, 0.22, 0.008, (x, y, 0.792), mats["wood"])
        cover.rotation_euler[2] = math.radians(rz)
        parts.append(cover)
        if opened:
            left = box(f"PageL{i}", 0.135, 0.20, 0.004, (x - 0.07, y, 0.802), mats["parchment"])
            right = box(f"PageR{i}", 0.135, 0.20, 0.004, (x + 0.07, y, 0.802), mats["parchment"])
            spine = box(f"Spine{i}", 0.012, 0.20, 0.012, (x, y, 0.800), mats["wood"])
            for page in (left, right, spine):
                page.rotation_euler[2] = math.radians(rz)
                parts.append(page)
        else:
            stack = []
            for leaf in range(5):
                page = box(
                    f"ClosedPage{i}{leaf}",
                    0.27,
                    0.195,
                    0.0024,
                    (x, y, 0.798 + leaf * 0.0026),
                    mats["parchment"],
                )
                page.rotation_euler[2] = math.radians(rz)
                stack.append(page)
            parts.extend(stack)
    quill = lathe("Quill", [(0.00, 0.004), (0.16, 0.003), (0.18, 0.001)], 8, mats["wood"], (0.18, -0.22, 0.80))
    quill.rotation_euler[1] = math.radians(78)
    parts.append(quill)
    return join("A10_Manuscripts", parts)


def build_skyline(mats):
    parts = []
    rng_x = [-22, -15, -8, -1, 6, 13, 20]
    for i, x in enumerate(rng_x):
        h = 5.2 + (i % 3) * 1.1
        y = 34 + (i % 2) * 1.6
        parts.append(box(f"SkyBlock{i}", 3.6, 3.0, h, (x, y, h / 2), mats["limestone"]))
        parts.append(box(f"SkyCornice{i}", 3.8, 3.2, 0.18, (x, y, h + 0.08), mats["dressed"]))
        parts.append(pointed_arch(f"SkyIwan{i}", 1.7, 1.35, 0.16, 0.22, mats["ceramic"], (x, y - 1.55, 0.55)))
        parts.append(box(f"SkyTileBand{i}", 3.2, 0.08, 0.42, (x, y - 1.52, h - 0.55), mats["ceramic"]))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1.42, location=(x, y, h + 0.35))
        dome = bpy.context.active_object
        dome.name = f"SkyDome{i}"
        dome.scale[2] = 0.82 if i % 2 == 0 else 0.7
        bpy.ops.object.transform_apply(scale=True)
        assign(dome, mats["ceramic"] if i % 2 == 0 else mats["marble"])
        shade(dome)
        unwrap(dome)
        parts.append(dome)
        parts.append(
            lathe(
                f"SkyDrum{i}",
                [(h - 0.05, 1.18), (h + 0.42, 1.18)],
                24,
                mats["dressed"],
                (x, y, 0),
            )
        )
        if i % 2 == 0:
            parts.append(
                lathe(
                    f"Minaret{i}",
                    [
                        (0, 0.38),
                        (0.4, 0.34),
                        (h + 1.8, 0.28),
                        (h + 2.3, 0.42),
                        (h + 2.7, 0.26),
                        (h + 4.6, 0.22),
                        (h + 5.0, 0.34),
                        (h + 5.8, 0.08),
                        (h + 6.2, 0.03),
                    ],
                    20,
                    mats["limestone"],
                    (x + 2.2, y - 0.9, 0),
                )
            )
            parts.append(box(f"MinaretBand{i}", 0.72, 0.72, 0.16, (x + 2.2, y - 0.9, h + 2.5), mats["ceramic"]))
    return join("A11_DistantSkyline", parts)


def bake_lightmap(obj, path: Path) -> bool:
    add_uv2(obj)
    img = bpy.data.images.new(f"{obj.name}_lightmap", 512, 512)
    clay = bpy.data.materials.new(f"{obj.name}_bake_clay")
    clay.use_nodes = True
    original = [slot.material for slot in obj.material_slots]
    if not original:
        return False
    for slot in obj.material_slots:
        slot.material = clay
    nodes = clay.node_tree.nodes
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    nodes.active = tex
    bpy.context.scene.cycles.bake_type = "AO"
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    try:
        bpy.ops.object.bake(type="AO", margin=4, use_clear=True)
        path.parent.mkdir(parents=True, exist_ok=True)
        img.filepath_raw = str(path)
        img.file_format = "PNG"
        img.save()
        return True
    except Exception as exc:
        print("BAKE_FAIL", obj.name, exc)
        return False
    finally:
        for slot, material in zip(obj.material_slots, original):
            slot.material = material


def main() -> None:
    for folder in (MODELS, LIGHTMAPS, PREVIEWS, SOURCE):
        folder.mkdir(parents=True, exist_ok=True)
    reset()
    mats = {
        "limestone": pbr("Limestone", "sandstone_blocks_05_Diffuse.jpg", "sandstone_blocks_05_Rough.jpg", "sandstone_blocks_05_nor_gl.jpg", 0.0),
        "marble": pbr("Marble", "marble_01_Diffuse.jpg", "marble_01_Rough.jpg", "marble_01_nor_gl.jpg", 0.0),
        "dressed": pbr("DressedStone", "limestone_albedo.png", "limestone_roughness.png", "limestone_normal.png", 0.0),
        "ceramic": pbr("GlazedCeramic", "ceramic_albedo.png", "ceramic_roughness.png", "ceramic_normal.png", 0.0),
        "brick": pbr("Brick", "brick_albedo.png", "brick_roughness.png", "brick_normal.png", 0.0),
        "wood": pbr("CarvedWood", "wood_table_worn_Diffuse.jpg", "wood_table_worn_Rough.jpg", "wood_table_worn_nor_gl.jpg", 0.0),
        "brass": pbr("AgedBrass", "brass_albedo.png", "brass_roughness.png", "brass_normal.png", 0.92, "brass_metalness.png"),
        "parchment": pbr("Parchment", "parchment_albedo.png", "parchment_roughness.png", "parchment_normal.png", 0.0),
        "lantern": pbr("LanternGlow", "brass_albedo.png", "brass_roughness.png", "brass_normal.png", 0.1),
    }
    lantern_bsdf = mats["lantern"].node_tree.nodes.get("Principled BSDF") or [
        n for n in mats["lantern"].node_tree.nodes if n.type == "BSDF_PRINCIPLED"
    ][0]
    lantern_bsdf.inputs["Emission Color"].default_value = (0.95, 0.72, 0.42, 1)
    lantern_bsdf.inputs["Emission Strength"].default_value = 12.0

    builders = [
        ("A01", build_terrace, {"cam": (8.5, -9.5, 4.2), "target": (0, 0, 1.4), "dims": [12.0, 8.0, 4.6]}),
        ("A02", build_arches, {"cam": (0, -1.2, 2.6), "target": (0, 3.5, 2.4), "dims": [10.0, 0.5, 4.0]}),
        ("A03", build_tiles, {"cam": (0, 1.2, 2.6), "target": (0, 3.5, 2.5), "dims": [11.2, 7.2, 1.2]}),
        ("A04", build_columns, {"cam": (7.2, -6.5, 2.8), "target": (0, 0, 1.8), "dims": [10.4, 6.6, 3.6]}),
        ("A05", build_balustrade, {"cam": (0, -6.4, 1.6), "target": (0, -3.8, 0.6), "dims": [11.4, 0.3, 1.1]}),
        ("A06", build_doors, {"cam": (0, 1.4, 1.6), "target": (0, 3.5, 1.4), "dims": [3.1, 0.2, 2.7]}),
        ("A07", build_lanterns, {"cam": (1.1, 0.6, 3.55), "target": (0.0, 2.4, 3.2), "dims": [7.2, 3.8, 1.1]}),
        ("A08", build_table, {"cam": (1.8, -1.6, 1.3), "target": (0, 0, 0.7), "dims": [1.7, 0.85, 0.79]}),
        ("A10", build_manuscripts, {"cam": (0.55, -0.55, 1.05), "target": (0, 0, 0.8), "dims": [0.9, 0.45, 0.06]}),
        ("A11", build_skyline, {"cam": (0, 14, 7.5), "target": (0, 34, 5.5), "dims": [42, 8, 12]}),
    ]

    inventory = []
    baked = {}
    built = {}
    for asset_id, builder, view in builders:
        obj = builder(mats)
        built[asset_id] = [obj]
        show([obj])
        preview = PREVIEWS / f"{asset_id}_blender.png"
        render_asset([obj], preview, view["cam"], view["target"])
        lm = LIGHTMAPS / f"{asset_id.lower()}_ao.png"
        baked[asset_id] = bake_lightmap(obj, lm)
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        glb = MODELS / f"{asset_id.lower()}.glb"
        export_selected(glb)
        inventory.append(stats_for(asset_id, [obj], glb, preview, view["dims"]))
        inventory[-1]["lightmap"] = str(lm.relative_to(ROOT)).replace("\\", "/") if baked[asset_id] else None
        inventory[-1]["validation"] = "exported" if glb.exists() else "missing"

    root, parts = build_astrolabe(mats)
    built["A09"] = [root] + parts
    show(parts)
    preview = PREVIEWS / "A09_blender.png"
    render_asset(parts, preview, (0.28, -0.32, 0.22), (0, 0, 0.02))
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for p in parts:
        p.select_set(True)
    glb = MODELS / "a09.glb"
    export_selected(glb)
    inventory.append(stats_for("A09", parts, glb, preview, [0.29, 0.29, 0.04]))
    inventory[-1]["namedNodes"] = [p.name for p in parts]
    inventory[-1]["validation"] = "exported" if glb.exists() else "missing"
    inventory[-1]["notes"] = "Educational brass astrolabe reconstruction. Not claimed as a measured historical instrument."

    # Combined environment beauty render
    hide_all()
    env_objs = []
    for key in ("A01", "A02", "A03", "A04", "A05", "A06", "A07", "A11"):
        env_objs.extend(built[key])
    table = built["A08"][0]
    table.location = (-1.6, -0.4, 0)
    env_objs.append(table)
    ms = built["A10"][0]
    ms.location = (-1.6, -0.4, 0)
    env_objs.append(ms)
    for obj in env_objs:
        obj.hide_render = False
        obj.hide_set(False)
    beauty = PREVIEWS / "m1_environment_blender.png"
    render_asset(env_objs, beauty, (7.8, -8.6, 3.6), (0, 0.4, 1.5))
    beauty2 = PREVIEWS / "m1_observation_blender.png"
    render_asset(env_objs, beauty2, (0.0, -1.4, 1.65), (0.0, -18.0, 8.0))

    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE / "m1_production.blend"))
    report = {
        "pipeline": "tools/blender/m1/generate_m1_assets.py",
        "blender": bpy.app.version_string,
        "assets": inventory,
        "lightmaps": baked,
        "beauty": [
            str(beauty.relative_to(ROOT)).replace("\\", "/"),
            str(beauty2.relative_to(ROOT)).replace("\\", "/"),
        ],
        "ktx2": "unavailable; PNG maps retained",
        "productionReady": False,
    }
    (ROOT / "reports" / "m1" / "blender_pipeline_report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    print(json.dumps({"ok": True, "assets": len(inventory)}))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"PIPELINE_ERROR: {exc}", file=sys.stderr)
        raise
