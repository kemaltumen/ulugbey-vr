"""Headless Blender pipeline for the M0 diagnostic PBR token.

This asset validates modeling, UVs, PBR, GLB export, preview, and reporting.
It is not a production historical instrument.
"""
from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Vector


ASSET_ID = "m0_diagnostic_pbr_token"
STONE = (0xC2 / 255.0, 0xA7 / 255.0, 0x7D / 255.0, 1.0)
BRASS = (0xB5 / 255.0, 0x8A / 255.0, 0x49 / 255.0, 1.0)
NIGHT = (0x09 / 255.0, 0x13 / 255.0, 0x21 / 255.0, 1.0)


def project_root() -> Path:
    env_root = os.environ.get("ULUGBEY_ROOT")
    if env_root:
        return Path(env_root)
    return Path(__file__).resolve().parents[2]


def reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = "PNG"
    world = bpy.data.worlds.new("M0World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = NIGHT
    bg.inputs[1].default_value = 0.4


def new_pbr_material(name: str, color, metallic: float, roughness: float, image_prefix: str, out_dir: Path):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    tex_coord = nodes.new("ShaderNodeTexCoord")
    noise = nodes.new("ShaderNodeTexNoise")
    ramp = nodes.new("ShaderNodeValToRGB")
    bump = nodes.new("ShaderNodeBump")
    output.location = (400, 0)
    bsdf.location = (150, 0)
    bump.location = (-50, -160)
    ramp.location = (-50, 40)
    noise.location = (-280, 40)
    tex_coord.location = (-500, 40)

    noise.inputs["Scale"].default_value = 18.0
    noise.inputs["Detail"].default_value = 8.0
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[1].position = 0.75
    bump.inputs["Strength"].default_value = 0.08

    links.new(tex_coord.outputs["UV"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])

    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    albedo = bake_solid_image(f"{image_prefix}_albedo", color)
    roughness_img = bake_noise_image(f"{image_prefix}_roughness", roughness)
    normal_img = bake_normal_image(f"{image_prefix}_normal")

    albedo_path = out_dir / f"{image_prefix}_albedo.png"
    roughness_path = out_dir / f"{image_prefix}_roughness.png"
    normal_path = out_dir / f"{image_prefix}_normal.png"
    save_image(albedo, albedo_path)
    save_image(roughness_img, roughness_path)
    save_image(normal_img, normal_path)

    albedo_node = nodes.new("ShaderNodeTexImage")
    rough_node = nodes.new("ShaderNodeTexImage")
    normal_tex = nodes.new("ShaderNodeTexImage")
    normal_map = nodes.new("ShaderNodeNormalMap")
    albedo_node.image = albedo
    rough_node.image = roughness_img
    normal_tex.image = normal_img
    rough_node.image.colorspace_settings.name = "Non-Color"
    normal_tex.image.colorspace_settings.name = "Non-Color"
    albedo_node.location = (-280, 260)
    rough_node.location = (-280, -20)
    normal_tex.location = (-280, -280)
    normal_map.location = (-50, -280)
    links.new(albedo_node.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(rough_node.outputs["Color"], bsdf.inputs["Roughness"])
    links.new(normal_tex.outputs["Color"], normal_map.inputs["Color"])
    links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])

    return mat, {
        "albedo": str(albedo_path),
        "roughness": str(roughness_path),
        "normal": str(normal_path),
    }


def save_image(image: bpy.types.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.filepath_raw = str(path)
    image.file_format = "PNG"
    image.save()


def bake_solid_image(name: str, color) -> bpy.types.Image:
    image = bpy.data.images.new(name, width=512, height=512)
    pixels = [0.0] * (512 * 512 * 4)
    for i in range(512 * 512):
        n = 0.96 + 0.04 * math.sin(i * 0.013)
        pixels[i * 4 + 0] = min(1.0, color[0] * n)
        pixels[i * 4 + 1] = min(1.0, color[1] * n)
        pixels[i * 4 + 2] = min(1.0, color[2] * n)
        pixels[i * 4 + 3] = 1.0
    image.pixels = pixels
    return image


def bake_noise_image(name: str, base: float) -> bpy.types.Image:
    image = bpy.data.images.new(name, width=512, height=512)
    pixels = [0.0] * (512 * 512 * 4)
    for y in range(512):
        for x in range(512):
            i = y * 512 + x
            n = 0.5 + 0.5 * math.sin(x * 0.17) * math.cos(y * 0.11)
            value = min(1.0, max(0.04, base + (n - 0.5) * 0.18))
            pixels[i * 4 + 0] = value
            pixels[i * 4 + 1] = value
            pixels[i * 4 + 2] = value
            pixels[i * 4 + 3] = 1.0
    image.pixels = pixels
    image.colorspace_settings.name = "Non-Color"
    return image


def bake_normal_image(name: str) -> bpy.types.Image:
    image = bpy.data.images.new(name, width=512, height=512)
    pixels = [0.0] * (512 * 512 * 4)
    for y in range(512):
        for x in range(512):
            i = y * 512 + x
            nx = 0.5 + 0.08 * math.sin(x * 0.21)
            ny = 0.5 + 0.08 * math.cos(y * 0.19)
            pixels[i * 4 + 0] = nx
            pixels[i * 4 + 1] = ny
            pixels[i * 4 + 2] = 1.0
            pixels[i * 4 + 3] = 1.0
    image.pixels = pixels
    image.colorspace_settings.name = "Non-Color"
    return image


def unwrap(obj: bpy.types.Object) -> dict:
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")
    mesh = obj.data
    uv_layer = mesh.uv_layers.active
    if uv_layer is None:
        raise RuntimeError(f"{obj.name} has no UV map")
    us = [loop.uv.x for loop in uv_layer.data]
    vs = [loop.uv.y for loop in uv_layer.data]
    outside = sum(1 for u, v in zip(us, vs) if u < -0.001 or u > 1.001 or v < -0.001 or v > 1.001)
    return {
        "object": obj.name,
        "uv_loops": len(uv_layer.data),
        "u_range": [min(us), max(us)] if us else [0, 0],
        "v_range": [min(vs), max(vs)] if vs else [0, 0],
        "loops_outside_0_1": outside,
        "ok": outside == 0 and len(uv_layer.data) > 0,
    }


def mesh_stats(obj: bpy.types.Object) -> dict:
    mesh = obj.data
    mesh.calc_loop_triangles()
    return {
        "name": obj.name,
        "vertices": len(mesh.vertices),
        "triangles": len(mesh.loop_triangles),
        "materials": [slot.material.name if slot.material else None for slot in obj.material_slots],
    }


def add_camera_and_light() -> None:
    cam_data = bpy.data.cameras.new("PreviewCamera")
    cam = bpy.data.objects.new("PreviewCamera", cam_data)
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    cam.location = (0.55, -0.72, 0.48)
    direction = Vector((0.0, 0.0, 0.16)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    light_data = bpy.data.lights.new("PreviewKey", type="AREA")
    light_data.energy = 650
    light_data.color = (0.953, 0.784, 0.537)
    light_data.size = 0.6
    light = bpy.data.objects.new("PreviewKey", light_data)
    bpy.context.scene.collection.objects.link(light)
    light.location = (0.6, -0.4, 0.9)

    fill_data = bpy.data.lights.new("PreviewFill", type="AREA")
    fill_data.energy = 180
    fill_data.size = 1.0
    fill = bpy.data.objects.new("PreviewFill", fill_data)
    bpy.context.scene.collection.objects.link(fill)
    fill.location = (-0.7, -0.2, 0.5)


def look_at(cam: bpy.types.Object, target: Vector) -> None:
    direction = target - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def render_views(preview_dir: Path) -> list[str]:
    preview_dir.mkdir(parents=True, exist_ok=True)
    cam = bpy.context.scene.camera
    target = Vector((0.0, 0.0, 0.16))
    views = {
        "front": Vector((0.0, -0.85, 0.42)),
        "three_quarter": Vector((0.55, -0.72, 0.48)),
        "side": Vector((0.9, 0.0, 0.36)),
        "top": Vector((0.0, -0.05, 1.05)),
    }
    paths = []
    for name, location in views.items():
        cam.location = location
        look_at(cam, target)
        path = preview_dir / f"{ASSET_ID}_{name}.png"
        bpy.context.scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        paths.append(str(path))
    return paths


def write_contact_sheet(preview_paths: list[str], out_path: Path) -> None:
    images = [bpy.data.images.load(path) for path in preview_paths]
    width, height = images[0].size
    sheet = bpy.data.images.new(f"{ASSET_ID}_contact", width=width * 2, height=height * 2)
    pixels = [0.0] * (width * 2 * height * 2 * 4)
    placements = [(0, height), (width, height), (0, 0), (width, 0)]
    for image, (ox, oy) in zip(images, placements):
        src = list(image.pixels)
        for y in range(height):
            for x in range(width):
                si = (y * width + x) * 4
                di = ((oy + y) * width * 2 + (ox + x)) * 4
                pixels[di : di + 4] = src[si : si + 4]
    sheet.pixels = pixels
    save_image(sheet, out_path)


def export_glb(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    kwargs = dict(
        filepath=str(path),
        export_format="GLB",
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
    )
    try:
        bpy.ops.export_scene.gltf(
            **kwargs,
            export_draco_mesh_compression_enable=True,
        )
        return
    except TypeError:
        bpy.ops.export_scene.gltf(**kwargs)


def main() -> None:
    root = project_root()
    source_dir = root / "assets" / "source"
    texture_dir = root / "assets" / "generated" / "textures"
    preview_dir = root / "reports" / "assets"
    model_dir = root / "public" / "models"
    source_dir.mkdir(parents=True, exist_ok=True)
    texture_dir.mkdir(parents=True, exist_ok=True)
    preview_dir.mkdir(parents=True, exist_ok=True)
    model_dir.mkdir(parents=True, exist_ok=True)

    reset_scene()
    stone_mat, stone_maps = new_pbr_material("NaturalStone", STONE, 0.02, 0.86, "stone", texture_dir)
    brass_mat, brass_maps = new_pbr_material("AgedBrass", BRASS, 0.92, 0.34, "brass", texture_dir)

    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.16, depth=0.04, location=(0.0, 0.0, 0.02))
    base = bpy.context.active_object
    base.name = "diagnostic_stone_base"
    base.data.materials.append(stone_mat)

    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.11, depth=0.018, location=(0.0, 0.0, 0.049))
    disk = bpy.context.active_object
    disk.name = "diagnostic_brass_disk"
    disk.data.materials.append(brass_mat)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.09,
        minor_radius=0.012,
        major_segments=48,
        minor_segments=16,
        location=(0.0, 0.0, 0.072),
    )
    ring = bpy.context.active_object
    ring.name = "diagnostic_brass_ring"
    ring.data.materials.append(brass_mat)

    uv_reports = [unwrap(base), unwrap(disk), unwrap(ring)]
    stats = [mesh_stats(base), mesh_stats(disk), mesh_stats(ring)]

    add_camera_and_light()
    preview_paths = render_views(preview_dir)
    contact_path = preview_dir / f"{ASSET_ID}_contact_sheet.png"
    write_contact_sheet(preview_paths, contact_path)

    blend_path = source_dir / f"{ASSET_ID}.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    glb_path = model_dir / f"{ASSET_ID}.glb"
    export_glb(glb_path)

    report = {
        "assetId": ASSET_ID,
        "role": "diagnostic-pipeline-validation",
        "productionReady": False,
        "blender": bpy.app.version_string,
        "units": "meters",
        "license": "original-project-generated",
        "provenance": "Procedurally generated in-repo by tools/blender/generate_diagnostic_asset.py",
        "glb": str(glb_path),
        "blend": str(blend_path),
        "fileSizeBytes": glb_path.stat().st_size if glb_path.exists() else 0,
        "meshes": stats,
        "uv": uv_reports,
        "textures": {"stone": stone_maps, "brass": brass_maps},
        "previews": preview_paths,
        "contactSheet": str(contact_path),
        "triangleTotal": sum(item["triangles"] for item in stats),
        "notes": [
            "Diagnostic geometry only. Not a historical instrument.",
            "KTX2/Basis conversion was not applied in M0 because no toktx/basisu toolchain was present.",
            "Mesh Draco compression was requested from the Blender glTF exporter when supported.",
        ],
    }
    report_path = preview_dir / f"{ASSET_ID}_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"ok": True, "glb": str(glb_path), "report": str(report_path)}))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # pragma: no cover - Blender process surface
        print(f"PIPELINE_ERROR: {exc}", file=sys.stderr)
        raise
