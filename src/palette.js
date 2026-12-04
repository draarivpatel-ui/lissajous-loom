function cube(value) {
  return value * value * value;
}

function linearToSrgb(value) {
  if (value <= 0.0031308) {
    return 12.92 * value;
  }
  return 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
}

export function oklchToSrgb01(lightness, chroma, hueDegrees) {
  const hue = hueDegrees * Math.PI / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const lPrime = lightness + 0.3963377774 * a + 0.2158037573 * b;
  const mPrime = lightness - 0.1055613458 * a - 0.0638541729 * b;
  const sPrime = lightness - 0.0894841775 * a - 1.2914855480 * b;
  const l = cube(lPrime);
  const m = cube(mPrime);
  const s = cube(sPrime);
  const linearRed = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const linearGreen = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const linearBlue = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return [linearToSrgb(linearRed), linearToSrgb(linearGreen), linearToSrgb(linearBlue)];
}

function insideSrgb(rgb) {
  return rgb.every((channel) => channel >= -0.000001 && channel <= 1.000001);
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

export function oklchPrintSafe01(lightness, chroma, hueDegrees) {
  let low = 0;
  let high = chroma;
  let best = oklchToSrgb01(lightness, 0, hueDegrees);
  if (insideSrgb(oklchToSrgb01(lightness, chroma, hueDegrees))) {
    best = oklchToSrgb01(lightness, chroma, hueDegrees);
  } else {
    for (let step = 0; step < 24; step += 1) {
      const middle = (low + high) / 2;
      const candidate = oklchToSrgb01(lightness, middle, hueDegrees);
      if (insideSrgb(candidate)) {
        best = candidate;
        low = middle;
      } else {
        high = middle;
      }
    }
  }
  return best.map(clamp01);
}

export function rgb01ToHex(rgb) {
  return `#${rgb.map((channel) => Math.round(clamp01(channel) * 255).toString(16).padStart(2, '0')).join('')}`;
}

export function hexToRgb01(hex) {
  if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) {
    throw new TypeError('Expected a six digit hex color');
  }
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
}

export function oklchHex(lightness, chroma, hueDegrees) {
  return rgb01ToHex(oklchPrintSafe01(lightness, chroma, hueDegrees));
}

function color(lightness, chroma, hue) {
  return oklchHex(lightness, chroma, hue);
}

export const PALETTES = Object.freeze({
  cathedral: Object.freeze({
    id: 'cathedral',
    label: 'Cathedral mineral inks',
    paper: color(0.955, 0.018, 92),
    inks: Object.freeze([
      color(0.34, 0.09, 270),
      color(0.42, 0.13, 350),
      color(0.48, 0.12, 55),
      color(0.38, 0.09, 185)
    ]),
    riso: Object.freeze([color(0.58, 0.21, 350), color(0.48, 0.13, 245)]),
    mono: '#171a22'
  }),
  copper: Object.freeze({
    id: 'copper',
    label: 'Copper and verdigris',
    paper: color(0.94, 0.025, 82),
    inks: Object.freeze([
      color(0.43, 0.12, 48),
      color(0.33, 0.07, 30),
      color(0.43, 0.09, 170),
      color(0.58, 0.11, 74)
    ]),
    riso: Object.freeze([color(0.56, 0.18, 30), color(0.46, 0.11, 190)]),
    mono: '#241a12'
  }),
  solar: Object.freeze({
    id: 'solar',
    label: 'Solar archive inks',
    paper: color(0.96, 0.02, 96),
    inks: Object.freeze([
      color(0.38, 0.1, 250),
      color(0.52, 0.16, 70),
      color(0.46, 0.15, 20),
      color(0.36, 0.08, 210)
    ]),
    riso: Object.freeze([color(0.58, 0.2, 18), color(0.48, 0.12, 230)]),
    mono: '#191919'
  }),
  inkwave: Object.freeze({
    id: 'inkwave',
    label: 'Single pen black ink',
    paper: color(0.965, 0.012, 92),
    inks: Object.freeze(['#171a22', '#263044', '#3d4658', '#171a22']),
    riso: Object.freeze(['#171a22', '#5c6470']),
    mono: '#111318'
  }),
  starlight: Object.freeze({
    id: 'starlight',
    label: 'Starlight jewel inks',
    paper: color(0.945, 0.018, 100),
    inks: Object.freeze([
      color(0.32, 0.1, 275),
      color(0.46, 0.13, 205),
      color(0.58, 0.13, 82),
      color(0.4, 0.12, 325)
    ]),
    riso: Object.freeze([color(0.56, 0.19, 330), color(0.45, 0.12, 225)]),
    mono: '#101626'
  }),
  botanical: Object.freeze({
    id: 'botanical',
    label: 'Botanical leaf inks',
    paper: color(0.955, 0.018, 96),
    inks: Object.freeze([
      color(0.36, 0.1, 155),
      color(0.46, 0.12, 130),
      color(0.42, 0.1, 92),
      color(0.34, 0.08, 210)
    ]),
    riso: Object.freeze([color(0.56, 0.18, 145), color(0.48, 0.13, 250)]),
    mono: '#142017'
  }),
  riso: Object.freeze({
    id: 'riso',
    label: 'Risograph pink and blue',
    paper: color(0.955, 0.025, 80),
    inks: Object.freeze([
      color(0.6, 0.22, 350),
      color(0.48, 0.14, 245),
      color(0.6, 0.22, 350),
      color(0.48, 0.14, 245)
    ]),
    riso: Object.freeze([color(0.6, 0.22, 350), color(0.48, 0.14, 245)]),
    mono: '#20232a'
  })
});

export const PALETTE_IDS = Object.freeze(Object.keys(PALETTES));

export function resolvePalette(id) {
  if (Object.prototype.hasOwnProperty.call(PALETTES, id)) {
    return PALETTES[id];
  }
  return PALETTES.cathedral;
}

function positiveModulo(value, modulus) {
  return ((value % modulus) + modulus) % modulus;
}

function blendHex(firstHex, secondHex, amount) {
  const first = hexToRgb01(firstHex);
  const second = hexToRgb01(secondHex);
  const mixed = first.map((channel, index) => channel + (second[index] - channel) * amount);
  return rgb01ToHex(mixed);
}

function smoothstep(value) {
  return value * value * (3 - 2 * value);
}

export function sampleInk(paletteId, t, layerIndex = 0, inkMode = 'color') {
  const palette = resolvePalette(paletteId);
  if (inkMode === 'mono') {
    return palette.mono;
  }
  if (inkMode === 'riso') {
    return palette.riso[Math.abs(layerIndex) % palette.riso.length];
  }
  const inks = palette.inks;
  const position = positiveModulo(t, 1) * inks.length;
  const index = Math.floor(position) % inks.length;
  const nextIndex = (index + 1) % inks.length;
  const amount = smoothstep(position - Math.floor(position));
  return blendHex(inks[index], inks[nextIndex], amount);
}

export function paletteLayerColors(paletteId, inkMode = 'color') {
  const palette = resolvePalette(paletteId);
  if (inkMode === 'mono') {
    return [palette.mono];
  }
  if (inkMode === 'riso') {
    return [...palette.riso];
  }
  return [...palette.inks];
}

export function palettePaper(paletteId) {
  return resolvePalette(paletteId).paper;
}
