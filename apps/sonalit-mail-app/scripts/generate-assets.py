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
    stroke = max(7, int(width * 0.052))
    path = [
        (x0 + .90*width, y0 + .22*height),
        (x0 + .44*width, y0 + .22*height),
        (x0 + .27*width, y0 + .35*height),
        (x0 + .25*width, y0 + .47*height),
        (x0 + .35*width, y0 + .55*height),
        (x0 + .62*width, y0 + .65*height),
        (x0 + .73*width, y0 + .75*height),
        (x0 + .67*width, y0 + .86*height),
        (x0 + .43*width, y0 + .88*height),
        (x0 + .18*width, y0 + .88*height),
    ]
    # Three metallic passes create a machined chrome S with a dark precision edge.
    draw.line(path, fill=(3, 7, 13, 255), width=stroke + 14, joint="curve")
    draw.line(path, fill=(105, 119, 137, 255), width=stroke + 5, joint="curve")
    draw.line(path, fill=(224, 233, 243, 255), width=stroke, joint="curve")
    draw.line(path[:4], fill=(255, 255, 255, 230), width=max(3, stroke // 3), joint="curve")
    draw.line(path[6:], fill=(255, 249, 232, 220), width=max(3, stroke // 3), joint="curve")

    # The orange route is physically integrated into the S, terminating at a signal node.
    route = [
        (x0 + .34*width, y0 + .47*height),
        (x0 + .43*width, y0 + .42*height),
        (x0 + .57*width, y0 + .50*height),
        (x0 + .73*width, y0 + .60*height),
    ]
    draw.line(route, fill=(255, 118, 24, 255), width=max(5, stroke // 4), joint="curve")
    draw.line(route, fill=(255, 210, 112, 245), width=max(2, stroke // 8), joint="curve")
    node_x, node_y = route[1]
    r = max(7, stroke // 3)
    draw.ellipse((node_x-r*1.8, node_y-r*1.8, node_x+r*1.8, node_y+r*1.8), fill=(255, 143, 26, 100))
    draw.ellipse((node_x-r, node_y-r, node_x+r, node_y+r), fill=(255, 170, 34, 255), outline=(255, 240, 183, 255), width=3)

    # Mail is a small metallic seal attached to the S's outbound terminal.
    ex, ey = x0 + .69*width, y0 + .43*height
    ew, eh = .25*width, .20*height
    draw.rounded_rectangle((ex, ey, ex+ew, ey+eh), radius=max(7, int(width*.025)),
                           fill=(12, 25, 39, 255), outline=(255, 157, 55, 255), width=max(4, stroke//6))
    draw.line([(ex+ew*.10,ey+eh*.18),(ex+ew*.50,ey+eh*.58),(ex+ew*.90,ey+eh*.18)],
              fill=(255, 243, 214, 255), width=max(4,stroke//7), joint="curve")
    draw.arc((x0-.10*width,y0-.10*height,x1+.10*width,y1+.10*height), 202, 330,
             fill=(142,230,255,150), width=max(2,stroke//7))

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
