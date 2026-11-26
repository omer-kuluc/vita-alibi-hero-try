# Renders the mp3 player as a stack of transparent layers for the site.
#
#   blender -b <copy-of-mp3-player.blend> --python scripts/render-player.py -- <out_dir> <manifest.json>
#
# Run it on a COPY of the model: nothing is saved, but everything below is
# changed in memory (colours, lighting, rounded edges). The lettering is left
# out on purpose; the site sets it as live text in its own typeface.
#
# Output: body.webp (the slab with the clover rim, and the soft shadows the
# raised parts cast on it), one cropped sprite for the screen and for each
# button, and a manifest giving each sprite's place as fractions of the body.

import json
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

out_dir, manifest_path = sys.argv[sys.argv.index("--") + 1 :][:2]
os.makedirs(out_dir, exist_ok=True)

scene = bpy.context.scene
WIDTH, HEIGHT = 800, 1200

# The site's three colours.
ORANGE = (0xF1, 0x65, 0x2F)
PURPLE = (0x82, 0x62, 0xAD)
PURPLE_DEEP = (0x5A, 0x3F, 0x88)
CREAM = (0xFF, 0xE3, 0xB3)


def linear(channel):
    c = channel / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def paint(material_name, rgb):
    material = bpy.data.materials[material_name]
    shader = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*[linear(c) for c in rgb], 1)
    shader.inputs["Roughness"].default_value = 0.7
    shader.inputs["Specular IOR Level"].default_value = 0.18


def soften_shadow(material_name, strength):
    """Let part of the light through to whatever this material shades.

    The raised parts rest on the body, so the patch under each is in full
    shadow: black. On the site those parts shift as the player turns and the
    patch shows at their edge, so it is kept to a darker orange instead.
    """
    tree = bpy.data.materials[material_name].node_tree
    output = next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL")
    shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    path = tree.nodes.new("ShaderNodeLightPath")
    amount = tree.nodes.new("ShaderNodeMath")
    amount.operation = "MULTIPLY"
    amount.inputs[1].default_value = 1 - strength
    see_through = tree.nodes.new("ShaderNodeBsdfTransparent")
    mix = tree.nodes.new("ShaderNodeMixShader")
    tree.links.new(path.outputs["Is Shadow Ray"], amount.inputs[0])
    tree.links.new(amount.outputs[0], mix.inputs[0])
    tree.links.new(shader.outputs[0], mix.inputs[1])
    tree.links.new(see_through.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], output.inputs["Surface"])


paint("Material", ORANGE)  # body
paint("Material.001", PURPLE)  # buttons
paint("Material.002", PURPLE_DEEP)  # screen
paint("Material.003", CREAM)  # clover rim
soften_shadow("Material.001", 0.5)
soften_shadow("Material.002", 0.5)

body = bpy.data.objects["Mp3 Prism"]
screen = bpy.data.objects["Escape"]
buttons = {name.lower(): bpy.data.objects[name] for name in ("V", "I", "T", "A", "Pause")}
raised = [screen, *buttons.values()]

# Lettering and the volume rocker on the side are drawn by the site.
for obj in bpy.data.objects:
    if obj.type == "FONT" or obj.name == "Volume" or obj.type == "LIGHT":
        obj.hide_render = True


def soften(obj, width):
    bevel = obj.modifiers.new("Soft edges", "BEVEL")
    bevel.width = width
    bevel.segments = 10
    bevel.harden_normals = True
    for polygon in obj.data.polygons:
        polygon.use_smooth = True


soften(body, 0.04)
soften(screen, 0.014)

# --- camera: straight on, framing the body exactly ---------------------
camera_data = bpy.data.cameras.new("Front")
camera_data.type = "ORTHO"
camera_data.ortho_scale = body.dimensions.z
camera = bpy.data.objects.new("Front", camera_data)
scene.collection.objects.link(camera)
centre = Vector((0, body.location.y, body.location.z))
camera.location = centre + Vector((6, 0, 0))
camera.rotation_euler = (centre - camera.location).to_track_quat("-Z", "Y").to_euler()
scene.camera = camera

# --- light: one large soft source over an even fill ---------------------
key_data = bpy.data.lights.new("Key", "AREA")
key_data.size = 6
key_data.energy = 260
key = bpy.data.objects.new("Key", key_data)
scene.collection.objects.link(key)
key.location = (5.5, -2.4, 3.8)
key.rotation_euler = (centre - key.location).to_track_quat("-Z", "Y").to_euler()

world = scene.world or bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
for link in list(background.inputs["Color"].links):
    world.node_tree.links.remove(link)
background.inputs["Color"].default_value = (1, 1, 1, 1)
background.inputs["Strength"].default_value = 0.62

# --- render settings --------------------------------------------------
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = WIDTH
scene.render.resolution_y = HEIGHT
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.render.image_settings.color_mode = "RGBA"


def render(path, samples, visible, border=None, percentage=100, file_format="WEBP"):
    """Render with only `visible` seen by the camera; the rest still cast shadows."""
    for obj in [body, bpy.data.objects["Buttons"], *raised]:
        obj.visible_camera = obj in visible
    scene.cycles.samples = samples
    scene.render.resolution_percentage = percentage
    scene.render.image_settings.file_format = file_format
    if file_format == "WEBP":
        scene.render.image_settings.quality = 90
    scene.render.use_border = border is not None
    scene.render.use_crop_to_border = border is not None
    if border:
        scene.render.border_min_x, scene.render.border_max_x = border[0], border[1]
        scene.render.border_min_y, scene.render.border_max_y = border[2], border[3]
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


base = [body, bpy.data.objects["Buttons"]]

# --- calibrate: the flat of the body should come out as the site's orange --
probe = os.path.join(out_dir, "_probe.png")
render(probe, 48, base, percentage=25, file_format="PNG")
image = bpy.data.images.load(probe)
w, h = image.size
px, py = int(w * 0.06), int(h * 0.5)  # plain body, left of the clover
r, g, b = list(image.pixels)[(py * w + px) * 4 :][:3]
measured = sum(linear(c * 255) for c in (r, g, b))
wanted = sum(linear(c) for c in ORANGE)
gain = wanted / measured
key_data.energy *= gain
background.inputs["Strength"].default_value *= gain
bpy.data.images.remove(image)
os.remove(probe)
print("PLAYER gain %.3f" % gain)


def frame_of(obj, margin=0.006):
    """Where an object sits in the frame: Blender's border and CSS fractions."""
    points = [world_to_camera_view(scene, camera, obj.matrix_world @ Vector(c)) for c in obj.bound_box]
    x0 = max(0, min(p.x for p in points) - margin)
    x1 = min(1, max(p.x for p in points) + margin)
    y0 = max(0, min(p.y for p in points) - margin * WIDTH / HEIGHT)
    y1 = min(1, max(p.y for p in points) + margin * WIDTH / HEIGHT)
    # Snap to whole pixels, so the sprite lines up with the body exactly.
    x0, x1 = round(x0 * WIDTH) / WIDTH, round(x1 * WIDTH) / WIDTH
    y0, y1 = round(y0 * HEIGHT) / HEIGHT, round(y1 * HEIGHT) / HEIGHT
    return (x0, x1, y0, y1), {
        "left": round(x0, 5),
        "top": round(1 - y1, 5),
        "width": round(x1 - x0, 5),
        "height": round(y1 - y0, 5),
    }


manifest = {"width": WIDTH, "height": HEIGHT, "thickness": round(body.dimensions.x / body.dimensions.y, 5)}

render(os.path.join(out_dir, "body.webp"), 192, base)

for name, obj in {"screen": screen, **buttons}.items():
    border, rect = frame_of(obj)
    render(os.path.join(out_dir, name + ".webp"), 192, [obj], border=border)
    # how far it stands proud of the body's face, as a share of the body's width
    front = max((obj.matrix_world @ Vector(c)).x for c in obj.bound_box)
    rect["raise"] = round((front - (body.location.x + body.dimensions.x / 2)) / body.dimensions.y, 5)
    manifest[name] = rect

with open(manifest_path, "w") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")
print("PLAYER done")
