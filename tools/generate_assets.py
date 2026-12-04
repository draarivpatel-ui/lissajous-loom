#!/usr/bin/env python3
"""Generate the procedural LissajousLoom instructables artwork with only the Python standard library."""

import math
import os
import struct
import zlib

TAU = math.pi * 2
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSET_DIR = os.path.join(ROOT, 'assets')
SS = 2


def clamp(value, low=0.0, high=1.0):
    return min(high, max(low, value))


def linear_to_srgb(value):
    if value <= 0.0031308:
        return 12.92 * value
    return 1.055 * (value ** (1 / 2.4)) - 0.055


def oklch_to_srgb(lightness, chroma, hue_degrees):
    hue = math.radians(hue_degrees)
    a = chroma * math.cos(hue)
    b = chroma * math.sin(hue)
    lp = lightness + 0.3963377774 * a + 0.2158037573 * b
    mp = lightness - 0.1055613458 * a - 0.0638541729 * b
    sp = lightness - 0.0894841775 * a - 1.2914855480 * b
    l = lp ** 3
    m = mp ** 3
    s = sp ** 3
    red = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    green = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    blue = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return [linear_to_srgb(red), linear_to_srgb(green), linear_to_srgb(blue)]


def in_gamut(rgb):
    return all(-0.000001 <= channel <= 1.000001 for channel in rgb)


def oklch_print_safe(lightness, chroma, hue):
    if in_gamut(oklch_to_srgb(lightness, chroma, hue)):
        rgb = oklch_to_srgb(lightness, chroma, hue)
    else:
        low = 0.0
        high = chroma
        rgb = oklch_to_srgb(lightness, 0.0, hue)
        for _ in range(24):
            middle = (low + high) / 2
            candidate = oklch_to_srgb(lightness, middle, hue)
            if in_gamut(candidate):
                rgb = candidate
                low = middle
            else:
                high = middle
    return tuple(clamp(channel) for channel in rgb)


def rgb_hex(lightness, chroma, hue):
    rgb = oklch_print_safe(lightness, chroma, hue)
    return tuple(int(round(channel * 255)) for channel in rgb)


def hex_rgb(text):
    text = text.lstrip('#')
    return tuple(int(text[index:index + 2], 16) for index in (0, 2, 4))


def mix_rgb(first, second, amount):
    return tuple(int(round(first[index] + (second[index] - first[index]) * amount)) for index in range(3))


def smoothstep(value):
    return value * value * (3 - 2 * value)


def color(lightness, chroma, hue):
    return rgb_hex(lightness, chroma, hue)


PALETTES = {
    'cathedral': {
        'paper': color(0.955, 0.018, 92),
        'inks': [color(0.34, 0.09, 270), color(0.42, 0.13, 350), color(0.48, 0.12, 55), color(0.38, 0.09, 185)],
        'mono': hex_rgb('171a22')
    },
    'copper': {
        'paper': color(0.94, 0.025, 82),
        'inks': [color(0.43, 0.12, 48), color(0.33, 0.07, 30), color(0.43, 0.09, 170), color(0.58, 0.11, 74)],
        'mono': hex_rgb('241a12')
    },
    'solar': {
        'paper': color(0.96, 0.02, 96),
        'inks': [color(0.38, 0.1, 250), color(0.52, 0.16, 70), color(0.46, 0.15, 20), color(0.36, 0.08, 210)],
        'mono': hex_rgb('191919')
    },
    'inkwave': {
        'paper': color(0.965, 0.012, 92),
        'inks': [hex_rgb('171a22'), hex_rgb('263044'), hex_rgb('3d4658'), hex_rgb('171a22')],
        'mono': hex_rgb('111318')
    },
    'starlight': {
        'paper': color(0.945, 0.018, 100),
        'inks': [color(0.32, 0.1, 275), color(0.46, 0.13, 205), color(0.58, 0.13, 82), color(0.4, 0.12, 325)],
        'mono': hex_rgb('101626')
    },
    'botanical': {
        'paper': color(0.955, 0.018, 96),
        'inks': [color(0.36, 0.1, 155), color(0.46, 0.12, 130), color(0.42, 0.1, 92), color(0.34, 0.08, 210)],
        'mono': hex_rgb('142017')
    }
}


def recipe(name, seed, mode, frequencies, phases, damping, amplitudes, duration, samples, taper, folds,
           paper, line_width, palette, rotation, base_radius=0.58, ring_modulation=0.24, wave_mix=0.35):
    return {
        'name': name,
        'seed': seed,
        'mode': mode,
        'frequencies': frequencies,
        'phases': phases,
        'damping': damping,
        'amplitudes': amplitudes,
        'duration': duration,
        'samples': samples,
        'taper': taper,
        'folds': folds,
        'paper': paper,
        'line_width': line_width,
        'palette': palette,
        'rotation': math.radians(rotation),
        'base_radius': base_radius,
        'ring_modulation': ring_modulation,
        'wave_mix': wave_mix
    }


PRESETS = {
    'cathedral': recipe('Cathedral Rose', 4101, 'rotary', [1, 1.5, 0.5, 2.5],
                        [0, math.pi / 2, math.pi / 4, math.pi / 2], [0.055, 0.047, 0.041, 0.06],
                        [1, 0.82, 0.76, 0.42], 24, 3600, 0.68, 6, 'a4', 0.3, 'cathedral', 4),
    'copper': recipe('Copper Guilloche', 7303, 'guilloche', [1.4, 0.84, 0.56, 2.24],
                     [0.2, 1.35, 0.72, 2.18], [0.026, 0.032, 0.036, 0.023],
                     [0.92, 0.66, 0.84, 0.48], 38, 4200, 0.46, 1, 'letter', 0.24, 'copper', 0,
                     0.6, 0.29, 0.42),
    'astrolabe': recipe('Solar Astrolabe', 9907, 'rotary', [0.9, 1.5, 0.6, 2.1],
                        [0.1, 1.05, 0.55, 1.9], [0.05, 0.045, 0.055, 0.045],
                        [0.94, 0.72, 0.88, 0.5], 24, 3600, 0.55, 8, 'square', 0.25, 'solar', 2),
    'inkwave': recipe('Ink Wave', 2211, 'lateral', [0.5, 1, 1.5, 2],
                      [0, 0.4, 1.2, 1.8], [0.04, 0.033, 0.028, 0.036],
                      [1, 0.74, 0.7, 0.46], 26, 3200, 0.74, 1, 'a4', 0.34, 'inkwave', 0),
    'starlight': recipe('Starlight Knot', 6427, 'rotary', [1.2, 2.1, 0.9, 2.7],
                        [0.3, 1.7, 0.9, 2.4], [0.05, 0.058, 0.052, 0.046],
                        [0.88, 0.64, 0.92, 0.44], 24, 3800, 0.58, 5, 'square', 0.24, 'starlight', 9),
    'botanical': recipe('Botanical Spirals', 5150, 'guilloche', [0.8, 2, 1.2, 3.2],
                        [0.15, 0.8, 1.4, 2.2], [0.034, 0.025, 0.031, 0.028],
                        [0.86, 0.78, 0.72, 0.52], 34, 4000, 0.5, 3, 'a4', 0.27, 'botanical', 12,
                        0.54, 0.31, 0.38)
}


def unsigned32(value):
    return value & 0xffffffff


def imul32(a, b):
    return unsigned32(unsigned32(a) * unsigned32(b))


def seeded_jitter(seed, index):
    x = unsigned32(seed) ^ imul32(index + 1, 0x9e3779b1)
    x ^= x >> 16
    x = imul32(x, 0x21f0aaad)
    x ^= x >> 15
    x = imul32(x, 0x735a2d97)
    x ^= x >> 15
    return ((x & 0xffffffff) / 4294967296 - 0.5) * 0.002


def pendulum(recipe, t):
    f1, f2, f3, f4 = recipe['frequencies']
    p1, p2, p3, p4 = recipe['phases']
    d1, d2, d3, d4 = recipe['damping']
    a1, a2, a3, a4 = recipe['amplitudes']
    norm = abs(a1) + abs(a2) + abs(a3) + abs(a4) or 1.0
    e1 = math.exp(-d1 * t)
    e2 = math.exp(-d2 * t)
    e3 = math.exp(-d3 * t)
    e4 = math.exp(-d4 * t)
    x = (a1 * math.sin(TAU * f1 * t + p1 + seeded_jitter(recipe['seed'], 0)) * e1 +
         a2 * math.sin(TAU * f2 * t + p2 + seeded_jitter(recipe['seed'], 1)) * e2) / norm
    y = (a3 * math.sin(TAU * f3 * t + p3 + seeded_jitter(recipe['seed'], 2)) * e3 +
         a4 * math.sin(TAU * f4 * t + p4 + seeded_jitter(recipe['seed'], 3)) * e4) / norm
    envelope = (abs(a1) * e1 + abs(a2) * e2 + abs(a3) * e3 + abs(a4) * e4) / norm
    return x, y, envelope


def mode_position(recipe, t):
    x, y, envelope = pendulum(recipe, t)
    if recipe['mode'] == 'lateral':
        return x, y, envelope
    if recipe['mode'] == 'rotary':
        spin_rate = 0.032 * (recipe['frequencies'][2] + recipe['frequencies'][3])
        theta = TAU * spin_rate * t + recipe['phases'][3] * 0.17
        c = math.cos(theta)
        s = math.sin(theta)
        return x * c - y * s, x * s + y * c, envelope
    theta = TAU * recipe['frequencies'][0] * t + recipe['phases'][0] + recipe['wave_mix'] * y
    carrier = 0.66 + 0.34 * envelope
    radius = recipe['base_radius'] * carrier + recipe['ring_modulation'] * x
    return radius * math.cos(theta), radius * math.sin(theta), envelope


def trace_base(recipe):
    count = recipe['samples']
    points = []
    dt = recipe['duration'] / (count - 1)
    min_x = float('inf')
    max_x = float('-inf')
    min_y = float('inf')
    max_y = float('-inf')
    for index in range(count):
        t = index * dt
        progress = index / (count - 1)
        x, y, envelope = mode_position(recipe, t)
        taper_factor = 1 - recipe['taper'] * progress
        envelope_width = 0.72 + 0.28 * envelope
        width_mm = max(0.025, recipe['line_width'] * taper_factor * envelope_width)
        points.append([x, y, progress, width_mm])
        min_x = min(min_x, x)
        max_x = max(max_x, x)
        min_y = min(min_y, y)
        max_y = max(max_y, y)
    width = max(1e-9, max_x - min_x)
    height = max(1e-9, max_y - min_y)
    scale = 2 / max(width, height)
    cx = (min_x + max_x) / 2
    cy = (min_y + max_y) / 2
    for point in points:
        point[0] = (point[0] - cx) * scale
        point[1] = (point[1] - cy) * scale
    return points


def rotate_points(points, angle, scale=1.0):
    c = math.cos(angle)
    s = math.sin(angle)
    return [[(p[0] * c - p[1] * s) * scale, (p[0] * s + p[1] * c) * scale, p[2], p[3]] for p in points]


def folded_strokes(recipe):
    base = trace_base(recipe)
    strokes = []
    for fold in range(recipe['folds']):
        angle = recipe['rotation'] + TAU * fold / recipe['folds']
        strokes.append(rotate_points(base, angle))
    maximum_abs = 0.0
    for stroke in strokes:
        for point in stroke:
            maximum_abs = max(maximum_abs, abs(point[0]), abs(point[1]))
    if maximum_abs > 1.0:
        safety_scale = 1.0 / maximum_abs
        for stroke in strokes:
            for point in stroke:
                point[0] *= safety_scale
                point[1] *= safety_scale
    return strokes


class Raster:
    def __init__(self, width, height, background):
        self.width = width
        self.height = height
        self.pixels = bytearray(bytes(background) * (width * height))

    def blend_pixel(self, x, y, color_value, alpha):
        if x < 0 or y < 0 or x >= self.width or y >= self.height or alpha <= 0:
            return
        index = (y * self.width + x) * 3
        inverse = 1.0 - alpha
        self.pixels[index] = int(self.pixels[index] * inverse + color_value[0] * alpha)
        self.pixels[index + 1] = int(self.pixels[index + 1] * inverse + color_value[1] * alpha)
        self.pixels[index + 2] = int(self.pixels[index + 2] * inverse + color_value[2] * alpha)

    def draw_segment(self, x0, y0, x1, y1, width, color_value, alpha=1.0):
        radius = max(0.35, width / 2.0)
        min_x = max(0, int(math.floor(min(x0, x1) - radius - 1)))
        max_x = min(self.width - 1, int(math.ceil(max(x0, x1) + radius + 1)))
        min_y = max(0, int(math.floor(min(y0, y1) - radius - 1)))
        max_y = min(self.height - 1, int(math.ceil(max(y0, y1) + radius + 1)))
        dx = x1 - x0
        dy = y1 - y0
        length_sq = dx * dx + dy * dy
        for py in range(min_y, max_y + 1):
            sample_y = py + 0.5
            for px in range(min_x, max_x + 1):
                sample_x = px + 0.5
                if length_sq < 1e-12:
                    distance = math.hypot(sample_x - x0, sample_y - y0)
                else:
                    u = ((sample_x - x0) * dx + (sample_y - y0) * dy) / length_sq
                    u = clamp(u)
                    closest_x = x0 + u * dx
                    closest_y = y0 + u * dy
                    distance = math.hypot(sample_x - closest_x, sample_y - closest_y)
                coverage = clamp(radius + 0.5 - distance) * alpha
                if coverage > 0:
                    self.blend_pixel(px, py, color_value, coverage)

    def draw_rect(self, x, y, width, height, color_value, alpha=1.0):
        x0 = max(0, int(math.floor(x)))
        y0 = max(0, int(math.floor(y)))
        x1 = min(self.width, int(math.ceil(x + width)))
        y1 = min(self.height, int(math.ceil(y + height)))
        for py in range(y0, y1):
            for px in range(x0, x1):
                self.blend_pixel(px, py, color_value, alpha)

    def downsample(self, factor):
        out_width = self.width // factor
        out_height = self.height // factor
        output = bytearray(out_width * out_height * 3)
        for y in range(out_height):
            for x in range(out_width):
                red = green = blue = 0
                for sy in range(factor):
                    for sx in range(factor):
                        index = ((y * factor + sy) * self.width + x * factor + sx) * 3
                        red += self.pixels[index]
                        green += self.pixels[index + 1]
                        blue += self.pixels[index + 2]
                count = factor * factor
                out_index = (y * out_width + x) * 3
                output[out_index] = red // count
                output[out_index + 1] = green // count
                output[out_index + 2] = blue // count
        return output, out_width, out_height


def write_png(path, width, height, pixels):
    rows = []
    stride = width * 3
    for y in range(height):
        rows.append(b'\x00' + bytes(pixels[y * stride:(y + 1) * stride]))
    raw = b''.join(rows)

    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xffffffff)

    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(raw, 9))
    png += chunk(b'IEND', b'')
    with open(path, 'wb') as output:
        output.write(png)


def sample_ink(palette_id, progress, mono=False):
    palette = PALETTES[palette_id]
    if mono:
        return palette['mono']
    inks = palette['inks']
    position = (progress % 1.0) * len(inks)
    index = int(math.floor(position)) % len(inks)
    next_index = (index + 1) % len(inks)
    amount = smoothstep(position - math.floor(position))
    return mix_rgb(inks[index], inks[next_index], amount)


def project_points(points, rect):
    x, y, width, height = rect
    scale = min(width, height) * 0.47
    cx = x + width / 2
    cy = y + height / 2
    return [(cx + p[0] * scale, cy + p[1] * scale, p[2], p[3]) for p in points]


def draw_strokes(raster, recipe, rect, base_width, alpha=0.9):
    strokes = folded_strokes(recipe)
    mono = recipe['palette'] == 'inkwave'
    for stroke in strokes:
        projected = project_points(stroke, rect)
        for index in range(1, len(projected)):
            x0, y0, progress0, width0 = projected[index - 1]
            x1, y1, progress1, width1 = projected[index]
            progress = (progress0 + progress1) / 2
            width_factor = ((width0 + width1) / 2) / recipe['line_width']
            color_value = sample_ink(recipe['palette'], progress, mono)
            raster.draw_segment(x0, y0, x1, y1, base_width * width_factor, color_value, alpha)


def add_paper_texture(raster, seed, rect, count=900):
    x, y, width, height = rect
    state = seed or 1
    dark = (103, 91, 67)
    light = (255, 252, 241)
    for index in range(count):
        state = (1103515245 * state + 12345) & 0x7fffffff
        px = x + (state / 0x7fffffff) * width
        state = (1103515245 * state + 12345) & 0x7fffffff
        py = y + (state / 0x7fffffff) * height
        state = (1103515245 * state + 12345) & 0x7fffffff
        size = 0.5 + (state / 0x7fffffff) * 1.4
        color_value = dark if index % 3 else light
        raster.draw_rect(px, py, size, size * 0.55, color_value, 0.045)


FONT = {
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    'C': ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
    'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
    'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    'I': ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
    '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
    '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
    '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
    '/': ['00001', '00001', '00010', '00100', '01000', '10000', '10000'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
}


def draw_text(raster, x, y, text, color_value, scale=3, alpha=0.9):
    cursor = x
    for character in text.upper():
        glyph = FONT.get(character, FONT[' '])
        for row, bits in enumerate(glyph):
            for column, bit in enumerate(bits):
                if bit == '1':
                    raster.draw_rect(cursor + column * scale, y + row * scale, scale, scale, color_value, alpha)
        cursor += 6 * scale


def draw_frame(raster, rect, color_value, thickness, alpha=0.35):
    x, y, width, height = rect
    raster.draw_rect(x, y, width, thickness, color_value, alpha)
    raster.draw_rect(x, y + height - thickness, width, thickness, color_value, alpha)
    raster.draw_rect(x, y, thickness, height, color_value, alpha)
    raster.draw_rect(x + width - thickness, y, thickness, height, color_value, alpha)


def generate_hero():
    width = 1600 * SS
    height = 900 * SS
    paper = PALETTES['cathedral']['paper']
    raster = Raster(width, height, tuple(int(c * 0.94) for c in paper))
    art_rect = (70 * SS, 40 * SS, 820 * SS, 820 * SS)
    raster.draw_rect(art_rect[0], art_rect[1], art_rect[2], art_rect[3], paper, 1.0)
    add_paper_texture(raster, 4101, art_rect, 1200)
    draw_strokes(raster, PRESETS['cathedral'], art_rect, 2.2 * SS, 0.88)
    draw_frame(raster, art_rect, (70, 55, 38), 2 * SS, 0.32)

    ink = (23, 26, 34)
    accent = (143, 74, 47)
    text_x = 965 * SS
    draw_text(raster, text_x, 170 * SS, 'LISSAJOUS', ink, 10 * SS, 0.92)
    draw_text(raster, text_x, 255 * SS, 'LOOM', accent, 10 * SS, 0.94)
    draw_text(raster, text_x, 440 * SS, 'FOUR PENDULUM', ink, 5 * SS, 0.78)
    draw_text(raster, text_x, 495 * SS, 'HARMONOGRAPH STUDIO', ink, 5 * SS, 0.78)
    draw_text(raster, text_x, 610 * SS, 'OFFLINE VECTOR EXPORT', accent, 4 * SS, 0.86)
    draw_text(raster, text_x, 662 * SS, 'SEEDED PRINT RECIPES', accent, 4 * SS, 0.86)
    raster.draw_rect(text_x, 555 * SS, 420 * SS, 3 * SS, accent, 0.75)

    pixels, out_width, out_height = raster.downsample(SS)
    write_png(os.path.join(ASSET_DIR, 'instructables-hero.png'), out_width, out_height, pixels)


def generate_gallery():
    width = 1600 * SS
    height = 1000 * SS
    background = (231, 221, 201)
    raster = Raster(width, height, background)
    order = ['cathedral', 'copper', 'astrolabe', 'inkwave', 'starlight', 'botanical']
    margin_x = 46 * SS
    margin_y = 42 * SS
    gutter = 28 * SS
    cell_w = (width - margin_x * 2 - gutter * 2) // 3
    cell_h = (height - margin_y * 2 - gutter) // 2
    for position, preset_id in enumerate(order):
        column = position % 3
        row = position // 3
        x = margin_x + column * (cell_w + gutter)
        y = margin_y + row * (cell_h + gutter)
        recipe_data = PRESETS[preset_id]
        paper = PALETTES[recipe_data['palette']]['paper']
        raster.draw_rect(x, y, cell_w, cell_h, paper, 1.0)
        art_rect = (x + 10 * SS, y + 8 * SS, cell_w - 20 * SS, cell_h - 62 * SS)
        add_paper_texture(raster, recipe_data['seed'], (x, y, cell_w, cell_h), 280)
        draw_strokes(raster, recipe_data, art_rect, 1.35 * SS, 0.86)
        draw_frame(raster, (x, y, cell_w, cell_h), (68, 55, 39), SS, 0.3)
        label = recipe_data['name']
        draw_text(raster, x + 18 * SS, y + cell_h - 40 * SS, label, (29, 31, 38), 3 * SS, 0.9)
        strip_y = y + cell_h - 14 * SS
        strip_w = (cell_w - 36 * SS) // 4
        for color_index, ink in enumerate(PALETTES[recipe_data['palette']]['inks']):
            raster.draw_rect(x + 18 * SS + color_index * strip_w, strip_y, strip_w - 4 * SS, 6 * SS, ink, 0.95)

    pixels, out_width, out_height = raster.downsample(SS)
    write_png(os.path.join(ASSET_DIR, 'gallery-sheet.png'), out_width, out_height, pixels)


def main():
    os.makedirs(ASSET_DIR, exist_ok=True)
    generate_hero()
    generate_gallery()
    for filename in ('instructables-hero.png', 'gallery-sheet.png'):
        path = os.path.join(ASSET_DIR, filename)
        with open(path, 'rb') as handle:
            signature = handle.read(8)
        if signature != b'\x89PNG\r\n\x1a\n':
            raise RuntimeError('PNG signature verification failed for ' + filename)
        print(filename, os.path.getsize(path))


if __name__ == '__main__':
    main()
