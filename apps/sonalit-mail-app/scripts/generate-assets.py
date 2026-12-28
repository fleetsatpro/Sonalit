#!/usr/bin/env python3
"""Generate deterministic Sonalit Mail Android launcher and splash assets."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import math

ROOT = Path(__file__).resolve().parents[1] / "assets"
ROOT.mkdir(parents=True, exist_ok=True)

def gradient(size, base=(7, 12, 21), glow=(36, 93, 125), center=(0.35, 0.25)):
    w, h = size
    image = Image.new("RGB", size)
    pixels = image.load()
    cx, cy = w * center[0], h * center[1]
    radius = max(w, h) * 0.9
    for y in range(h):
        for x in range(w):
            distance = math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / radius
            strength = max(0, 1 - distance) ** 2 * 0.65
            pixels[x, y] = tuple(int(base[i] * (1-strength) + glow[i] * strength) for i in range(3))
    return image

def draw_mark(draw, box, scale=1.0):
    x0, y0, x1, y1 = box
    width, height = x1-x0, y1-y0
    # A custom angular S / folded-envelope mark.
    stroke = max(5, int(width * 0.055))
    gold = (255, 191, 133, 255)
    cyan = (142, 230, 255, 235)
    p = [
        (x0 + .76*width, y0 + .24*height),
        (x0 + .62*width, y0 + .16*height),
        (x0 + .35*width, y0 + .16*height),
        (x0 + .22*width, y0 + .28*height),
        (x0 + .22*width, y0 + .40*height),
        (x0 + .34*width, y0 + .48*height),
        (x0 + .67*width, y0 + .59*height),
        (x0 + .78*width, y0 + .68*height),
        (x0 + .78*width, y0 + .78*height),
        (x0 + .65*width, y0 + .88*height),
        (x0 + .36*width, y0 + .88*height),
        (x0 + .22*width, y0 + .80*height),
    ]
    draw.line(p, fill=gold, width=stroke, joint="curve")
    draw.line([(x0+.28*width,y0+.31*height),(x0+.5*width,y0+.47*height),(x0+.73*width,y0+.30*height)],
              fill=cyan, width=max(3, stroke//2), joint="curve")
    draw.arc((x0-.11*width,y0-.11*height,x1+.11*width,y1+.11*height), 202, 328,
             fill=(142,230,255,130), width=max(2,stroke//5))

# Launcher icon: dense rounded-square mark, high contrast at small sizes.
S = 1024
icon = gradient((S,S), (7,12,22), (27,70,96), (.28,.24)).convert("RGBA")
draw = ImageDraw.Draw(icon, "RGBA")
draw.rounded_rectangle((42,42,S-42,S-42), radius=232, fill=(8,15,27,255),
                       outline=(142,230,255,100), width=8)
draw.ellipse((120,105,900,885), outline=(142,230,255,48), width=7)
draw.ellipse((185,170,835,820), outline=(255,173,104,30), width=5)
draw_mark(draw, (180,170,844,840))
icon.save(ROOT / "icon.png", optimize=True)

# Native splash with the same identity and no rasterized text (the HTML splash
# supplies animated typography, while Capacitor handles the first native frame).
S = 2732
splash = gradient((S,S), (5,9,17), (25,61,89), (.22,.18)).convert("RGBA")
draw = ImageDraw.Draw(splash, "RGBA")
draw.ellipse((250,220,2450,2420), outline=(142,230,255,25), width=8)
draw.ellipse((430,400,2270,2240), outline=(183,155,255,22), width=5)
draw_mark(draw, (1010,980,1722,1692))
splash.save(ROOT / "splash.png", optimize=True)
