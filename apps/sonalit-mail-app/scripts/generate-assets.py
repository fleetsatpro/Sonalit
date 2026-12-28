#!/usr/bin/env python3
"""Generate deterministic Sonalit Mail artwork from the original brand emblem."""
from base64 import b64decode
from io import BytesIO
from pathlib import Path
import math
import struct
import wave

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1] / "assets"
WWW = Path(__file__).resolve().parents[1] / "www"
ROOT.mkdir(parents=True, exist_ok=True)
WWW.mkdir(parents=True, exist_ok=True)

SOURCE = ROOT / "sonalit-emblem.webp.b64"
if not SOURCE.is_file():
    raise SystemExit("Original Sonalit emblem source is missing.")
raw = b64decode(SOURCE.read_text(encoding="ascii").strip(), validate=True)
logo = Image.open(BytesIO(raw)).convert("RGB")


logo.save(WWW / "sonalit-emblem.webp", "WEBP", quality=90, method=6)

# Android status-bar glyph: a transparent, monochrome silhouette of the same mark.
status_mask = ImageOps.grayscale(logo).point(lambda value: 255 if value >= 72 else 0)
status_bounds = status_mask.getbbox()
if status_bounds is None:
    raise SystemExit("Original Sonalit emblem contains no visible status glyph.")
status_mask = status_mask.crop(status_bounds)
status_mask.thumbnail((72, 72), Image.Resampling.LANCZOS)
status_icon = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
status_position = ((96 - status_mask.width) // 2, (96 - status_mask.height) // 2)
status_icon.paste((255, 255, 255, 255), status_position, status_mask)
status_icon.save(ROOT / "ic_stat_sonalit.png", optimize=True)

def write_notification_tone(path, notes, sample_rate=44100):
    """Write a short, original notification cue as a mono PCM WAV file."""
    frames = []
    for frequency, duration in notes:
        count = int(sample_rate * duration)
        for index in range(count):
            t = index / sample_rate
            fade_in = min(1.0, t / 0.012)
            fade_out = min(1.0, (duration - t) / 0.045)
            envelope = max(0.0, min(fade_in, fade_out))
            fundamental = math.sin(2.0 * math.pi * frequency * t)
            harmonic = math.sin(2.0 * math.pi * frequency * 2.0 * t) * 0.16
            sample = int(32767 * 0.28 * envelope * (fundamental + harmonic))
            frames.append(struct.pack("<h", max(-32767, min(32767, sample))))
    with wave.open(str(path), "wb") as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(sample_rate)
        output.writeframes(b"".join(frames))

# Different, recognisable cues for the two operational mailboxes.
write_notification_tone(ROOT / "sonalit_ops.wav", [(520, 0.105), (760, 0.105), (980, 0.16)])
write_notification_tone(ROOT / "sonalit_support.wav", [(880, 0.13), (660, 0.22)])

def gradient(size, base=(4, 7, 12), glow=(26, 48, 64), center=(0.5, 0.42)):
    width, height = size
    image = Image.new("RGB", size)
    pixels = image.load()
    cx, cy = width * center[0], height * center[1]
    radius = max(width, height) * 0.78
    for y in range(height):
        for x in range(width):
            distance = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / radius
            strength = max(0.0, 1.0 - distance) ** 2 * 0.58
            pixels[x, y] = tuple(
                int(base[channel] * (1 - strength) + glow[channel] * strength)
                for channel in range(3)
            )
    return image

def composite_original_mark(canvas, box):
    x0, y0, x1, y1 = box
    mark = logo.resize((x1 - x0, y1 - y0), Image.Resampling.LANCZOS)
    under = canvas.crop(box).convert("RGB")
    # The source has a black field. Screen blending lets that field disappear
    # into the app's own black surface while preserving the real chrome and ember.
    blended = ImageChops.screen(under, mark)
    if canvas.mode == "RGBA":
        blended = blended.convert("RGBA")
    canvas.paste(blended, box)

# Adaptive Android launcher asset. The original supplied mark remains the hero.
size = 1024
icon = gradient((size, size), base=(4, 7, 12), glow=(22, 43, 57)).convert("RGBA")
mask = Image.new("L", (size, size), 0)
mask_draw = ImageDraw.Draw(mask)
mask_draw.rounded_rectangle((24, 24, size - 24, size - 24), radius=224, fill=255)
icon_draw = ImageDraw.Draw(icon, "RGBA")
icon_draw.ellipse((92, 92, 932, 932), outline=(154, 194, 216, 42), width=5)
icon_draw.ellipse((142, 142, 882, 882), outline=(255, 152, 62, 24), width=3)
composite_original_mark(icon, (88, 122, 936, 902))
icon.putalpha(mask)
icon.save(ROOT / "icon.png", optimize=True)

# Native launch frame: the same mark, with a restrained instrument-field halo.
splash_size = 2732
splash = gradient((splash_size, splash_size), base=(3, 5, 9), glow=(14, 28, 39), center=(0.5, 0.46)).convert("RGBA")
draw = ImageDraw.Draw(splash, "RGBA")
draw.ellipse((315, 290, 2417, 2392), outline=(154, 194, 216, 32), width=8)
draw.ellipse((505, 480, 2227, 2202), outline=(255, 153, 65, 25), width=5)
composite_original_mark(splash, (660, 770, 2072, 2050))
splash.save(ROOT / "splash.png", optimize=True)
