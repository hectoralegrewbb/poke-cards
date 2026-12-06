#!/usr/bin/env python3
"""Genera assets/fx/*.png (tiras horizontales de frames) a partir de los packs de efectos.
Uso: python3 tools/buildMoveFx.py <carpeta con Effect_* (vfx_free_pack)> <carpeta "Pixelart Spells/PNG Files">
Las dimensiones de cada tira se declaran en web/ui/moveFxData.js (frames y tamaño); este script debe coincidir."""
import glob, os, re, sys
from PIL import Image

vfxDir, spellDir = sys.argv[1], sys.argv[2]
out = os.path.join(os.path.dirname(__file__), "..", "assets", "fx")
os.makedirs(out, exist_ok=True)

# nombre de salida -> (carpeta Effect_*, tamaño final del frame, cada cuántos frames se toma uno)
impacts = {
  "smallHit": ("Effect_SmallHit", 128, 2), "impact": ("Effect_Impact", 128, 2), "bigHit": ("Effect_BigHit", 160, 2),
  "magma": ("Effect_Magma", 128, 2), "powerChords": ("Effect_PowerChords", 128, 2), "worm": ("Effect_Worm", 128, 2),
  "anima": ("Effect_Anima", 128, 2), "tentacles": ("Effect_Tentacles", 128, 2), "explosion2": ("Effect_Explosion2", 128, 2),
  "explosion": ("Effect_Explosion", 160, 2), "hyperspeed": ("Effect_Hyperspeed", 128, 2), "wheel": ("Effect_Wheel", 112, 2),
  "vortex": ("Effect_TheVortex", 128, 2), "eldenRing": ("Effect_EldenRing", 128, 2), "electricShield": ("Effect_ElectricShield", 112, 2),
  "constellation": ("Effect_Constellation", 128, 2), "charged": ("Effect_Charged", 128, 2), "puff": ("Effect_PuffAndStars", 96, 2),
}

def hasContent(frame):
    return frame.getchannel("A").getbbox() is not None

manifest = {"impacts": {}, "spells": {}}

def buildImpact(name, folder, size, step):
    path = sorted(glob.glob(f"{vfxDir}/{folder}/30fps/Spritesheets/*.png"))[0]
    fw, fh = map(int, re.search(r"_(\d+)x(\d+)\.png$", path).groups())
    sheet = Image.open(path).convert("RGBA")
    cols, rows = sheet.width // fw, sheet.height // fh
    frames = []
    for index in range(cols * rows):
        x, y = (index % cols) * fw, (index // cols) * fh
        frames.append(sheet.crop((x, y, x + fw, y + fh)))
    while frames and not hasContent(frames[-1]): frames.pop()          # frames vacíos al final
    frames = frames[::step]
    scale = size / max(fw, fh)
    w, h = round(fw * scale), round(fh * scale)
    strip = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        strip.paste(frame.resize((w, h), Image.LANCZOS), (i * w, 0))
    strip = strip.quantize(colors=128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    strip.save(f"{out}/{name}.png", optimize=True)
    manifest["impacts"][name] = {"frames": len(frames), "w": w, "h": h}
    print(f"{name}: {len(frames)} frames de {w}x{h} -> {os.path.getsize(f'{out}/{name}.png') // 1024} KB")

for name, (folder, size, step) in impacts.items(): buildImpact(name, folder, size, step)

# Proyectiles y escudo/salpicadura: se copian tal cual (pixel art nativo, se escala en CSS).
spells = {
  "orbWhite": "Bolt Of Purity", "orbPurple": "Magic Orb", "orbDark": "Darkness Orb", "boltDark": "Darkness Bolt",
  "boltArcane": "Arcane Bolt", "boltStar": "Pure Bolt 2", "boltLight": "Light Bolt", "fireball": "Fireball", "firebomb": "Firebomb",
  "iceLance": "Ice Lance", "plant": "Plant Missle", "rock": "Rock Sling", "splash": "Splash", "waterBolt": "Water Bolt",
  "waterBlast": "Water Blast", "wind": "Wind Bolt", "shield": "Pixelart Shield", "sparks": "Magic Sparks"
}
for name, source in spells.items():
    image = Image.open(f"{spellDir}/{source}.png").convert("RGBA")
    image.save(f"{out}/{name}.png", optimize=True)
    manifest["spells"][name] = {"frames": image.width // image.height if image.width % image.height == 0 else 1, "w": image.height, "h": image.height}
print("proyectiles:", len(spells))

import json
header = "// Generado por tools/buildMoveFx.py: no editar a mano. Tamaño y cantidad de frames de cada tira de assets/fx.\n"
open(os.path.join(os.path.dirname(__file__), "..", "web", "ui", "moveFxSheets.js"), "w").write(header + "export const fxSheets = " + json.dumps({**manifest["impacts"], **manifest["spells"]}, indent=1) + ";\n")
