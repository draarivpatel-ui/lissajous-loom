export const TAU = Math.PI * 2;

export const PAPER_SIZES = Object.freeze({
  a4: Object.freeze({ label: 'A4', widthMm: 210, heightMm: 297 }),
  letter: Object.freeze({ label: 'US Letter', widthMm: 215.9, heightMm: 279.4 }),
  square: Object.freeze({ label: 'Square', widthMm: 254, heightMm: 254 })
});

export const MODES = Object.freeze(['lateral', 'rotary', 'guilloche']);
export const INK_MODES = Object.freeze(['color', 'mono', 'riso']);
export const ORIENTATIONS = Object.freeze(['portrait', 'landscape']);

export const DEFAULT_RECIPE = Object.freeze({
  version: 1,
  name: 'Custom Study',
  seed: 1201,
  mode: 'rotary',
  frequencies: Object.freeze([2, 3, 1, 5]),
  phases: Object.freeze([0, Math.PI / 2, Math.PI / 4, Math.PI / 2]),
  damping: Object.freeze([0.018, 0.014, 0.011, 0.023]),
  amplitudes: Object.freeze([1, 0.82, 0.76, 0.42]),
  duration: 48,
  samples: 4200,
  taper: 0.62,
  folds: 6,
  paper: 'a4',
  orientation: 'portrait',
  marginMm: 15,
  lineWidthMm: 0.28,
  palette: 'cathedral',
  inkMode: 'color',
  rotation: 0,
  guilloche: Object.freeze({
    baseRadius: 0.58,
    ringModulation: 0.24,
    waveMix: 0.35
  })
});

export const PRESETS = Object.freeze({
  cathedral: Object.freeze({
    ...DEFAULT_RECIPE,
    name: 'Cathedral Rose',
    seed: 4101,
    mode: 'rotary',
    frequencies: Object.freeze([1, 1.5, 0.5, 2.5]),
    phases: Object.freeze([0, Math.PI / 2, Math.PI / 4, Math.PI / 2]),
    damping: Object.freeze([0.055, 0.047, 0.041, 0.06]),
    amplitudes: Object.freeze([1, 0.82, 0.76, 0.42]),
    duration: 24,
    samples: 5200,
    taper: 0.68,
    folds: 6,
    paper: 'a4',
    orientation: 'portrait',
    marginMm: 16,
    lineWidthMm: 0.3,
    palette: 'cathedral',
    inkMode: 'color',
    rotation: 4
  }),
  copper: Object.freeze({
    ...DEFAULT_RECIPE,
    name: 'Copper Guilloche',
    seed: 7303,
    mode: 'guilloche',
    frequencies: Object.freeze([1.4, 0.84, 0.56, 2.24]),
    phases: Object.freeze([0.2, 1.35, 0.72, 2.18]),
    damping: Object.freeze([0.026, 0.032, 0.036, 0.023]),
    amplitudes: Object.freeze([0.92, 0.66, 0.84, 0.48]),
    duration: 38,
    samples: 6200,
    taper: 0.46,
    folds: 1,
    paper: 'letter',
    orientation: 'landscape',
    marginMm: 17,
    lineWidthMm: 0.24,
    palette: 'copper',
    inkMode: 'color',
    rotation: 0,
    guilloche: Object.freeze({
      baseRadius: 0.6,
      ringModulation: 0.29,
      waveMix: 0.42
    })
  }),
  astrolabe: Object.freeze({
    ...DEFAULT_RECIPE,
    name: 'Solar Astrolabe',
    seed: 9907,
    mode: 'rotary',
    frequencies: Object.freeze([0.9, 1.5, 0.6, 2.1]),
    phases: Object.freeze([0.1, 1.05, 0.55, 1.9]),
    damping: Object.freeze([0.05, 0.045, 0.055, 0.045]),
    amplitudes: Object.freeze([0.94, 0.72, 0.88, 0.5]),
    duration: 24,
    samples: 5200,
    taper: 0.55,
    folds: 8,
    paper: 'square',
    orientation: 'portrait',
    marginMm: 18,
    lineWidthMm: 0.25,
    palette: 'solar',
    inkMode: 'color',
    rotation: 2
  }),
  inkwave: Object.freeze({
    ...DEFAULT_RECIPE,
    name: 'Ink Wave',
    seed: 2211,
    mode: 'lateral',
    frequencies: Object.freeze([0.5, 1, 1.5, 2]),
    phases: Object.freeze([0, 0.4, 1.2, 1.8]),
    damping: Object.freeze([0.04, 0.033, 0.028, 0.036]),
    amplitudes: Object.freeze([1, 0.74, 0.7, 0.46]),
    duration: 26,
    samples: 4600,
    taper: 0.74,
    folds: 1,
    paper: 'a4',
    orientation: 'landscape',
    marginMm: 15,
    lineWidthMm: 0.34,
    palette: 'inkwave',
    inkMode: 'mono',
    rotation: 0
  }),
  starlight: Object.freeze({
    ...DEFAULT_RECIPE,
    name: 'Starlight Knot',
    seed: 6427,
    mode: 'rotary',
    frequencies: Object.freeze([1.2, 2.1, 0.9, 2.7]),
    phases: Object.freeze([0.3, 1.7, 0.9, 2.4]),
    damping: Object.freeze([0.05, 0.058, 0.052, 0.046]),
    amplitudes: Object.freeze([0.88, 0.64, 0.92, 0.44]),
    duration: 24,
    samples: 5600,
    taper: 0.58,
    folds: 5,
    paper: 'square',
    orientation: 'portrait',
    marginMm: 17,
    lineWidthMm: 0.24,
    palette: 'starlight',
    inkMode: 'color',
    rotation: 9
  }),
  botanical: Object.freeze({
    ...DEFAULT_RECIPE,
    name: 'Botanical Spirals',
    seed: 5150,
    mode: 'guilloche',
    frequencies: Object.freeze([0.8, 2, 1.2, 3.2]),
    phases: Object.freeze([0.15, 0.8, 1.4, 2.2]),
    damping: Object.freeze([0.034, 0.025, 0.031, 0.028]),
    amplitudes: Object.freeze([0.86, 0.78, 0.72, 0.52]),
    duration: 34,
    samples: 6000,
    taper: 0.5,
    folds: 3,
    paper: 'a4',
    orientation: 'portrait',
    marginMm: 16,
    lineWidthMm: 0.27,
    palette: 'botanical',
    inkMode: 'color',
    rotation: 12,
    guilloche: Object.freeze({
      baseRadius: 0.54,
      ringModulation: 0.31,
      waveMix: 0.38
    })
  })
});

export const PRESET_IDS = Object.freeze(Object.keys(PRESETS));

function finiteNumber(value, fallback, minimum, maximum) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.min(maximum, Math.max(minimum, number));
}

function finiteInteger(value, fallback, minimum, maximum) {
  return Math.round(finiteNumber(value, fallback, minimum, maximum));
}

function cleanName(value, fallback) {
  if (typeof value !== 'string') {
    return fallback;
  }
  const cleaned = value.replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim();
  return cleaned.length > 0 ? cleaned.slice(0, 48) : fallback;
}

function enumValue(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function numberArray(value, fallback, minimum, maximum) {
  const source = Array.isArray(value) ? value : [];
  const output = [];
  for (let index = 0; index < fallback.length; index += 1) {
    output.push(finiteNumber(source[index], fallback[index], minimum, maximum));
  }
  return output;
}

function phaseArray(value, fallback) {
  const source = Array.isArray(value) ? value : [];
  const output = [];
  for (let index = 0; index < fallback.length; index += 1) {
    const number = Number(source[index]);
    const phase = Number.isFinite(number) ? number : fallback[index];
    output.push(((phase % TAU) + TAU) % TAU);
  }
  return output;
}

export function normalizeRecipe(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const base = DEFAULT_RECIPE;
  const guillocheSource = source.guilloche && typeof source.guilloche === 'object' ? source.guilloche : {};
  const normalized = {
    version: 1,
    name: cleanName(source.name, base.name),
    seed: finiteInteger(source.seed, base.seed, 0, 999999),
    mode: enumValue(source.mode, MODES, base.mode),
    frequencies: numberArray(source.frequencies, base.frequencies, 0.25, 12),
    phases: phaseArray(source.phases, base.phases),
    damping: numberArray(source.damping, base.damping, 0, 0.12),
    amplitudes: numberArray(source.amplitudes, base.amplitudes, 0.05, 1.25),
    duration: finiteNumber(source.duration, base.duration, 8, 90),
    samples: finiteInteger(source.samples, base.samples, 512, 16000),
    taper: finiteNumber(source.taper, base.taper, 0, 0.95),
    folds: finiteInteger(source.folds, base.folds, 1, 12),
    paper: enumValue(source.paper, Object.keys(PAPER_SIZES), base.paper),
    orientation: enumValue(source.orientation, ORIENTATIONS, base.orientation),
    marginMm: finiteNumber(source.marginMm, base.marginMm, 6, 30),
    lineWidthMm: finiteNumber(source.lineWidthMm, base.lineWidthMm, 0.08, 1.2),
    palette: cleanName(source.palette, base.palette).toLowerCase().replace(/\s+/g, '-'),
    inkMode: enumValue(source.inkMode, INK_MODES, base.inkMode),
    rotation: finiteNumber(source.rotation, base.rotation, -360, 360),
    guilloche: {
      baseRadius: finiteNumber(guillocheSource.baseRadius, base.guilloche.baseRadius, 0.3, 0.82),
      ringModulation: finiteNumber(guillocheSource.ringModulation, base.guilloche.ringModulation, 0.02, 0.48),
      waveMix: finiteNumber(guillocheSource.waveMix, base.guilloche.waveMix, 0, 0.8)
    }
  };
  return normalized;
}

export function cloneRecipe(input) {
  return normalizeRecipe(JSON.parse(JSON.stringify(normalizeRecipe(input))));
}

export function presetRecipe(id) {
  if (!Object.prototype.hasOwnProperty.call(PRESETS, id)) {
    throw new RangeError('Unknown preset id');
  }
  return cloneRecipe(PRESETS[id]);
}

export function paperDimensions(input) {
  const recipe = normalizeRecipe(input);
  const size = PAPER_SIZES[recipe.paper];
  let widthMm = size.widthMm;
  let heightMm = size.heightMm;
  if (recipe.orientation === 'landscape' && heightMm > widthMm) {
    const swap = widthMm;
    widthMm = heightMm;
    heightMm = swap;
  }
  if (recipe.orientation === 'portrait' && widthMm > heightMm) {
    const swap = widthMm;
    widthMm = heightMm;
    heightMm = swap;
  }
  return { widthMm, heightMm, label: size.label };
}

function seededJitter(seed, index) {
  let x = (seed >>> 0) ^ Math.imul(index + 1, 0x9e3779b1);
  x ^= x >>> 16;
  x = Math.imul(x, 0x21f0aaad);
  x ^= x >>> 15;
  x = Math.imul(x, 0x735a2d97);
  x ^= x >>> 15;
  return ((x >>> 0) / 4294967296 - 0.5) * 0.002;
}

export function pendulumComponents(input, timeSeconds) {
  const recipe = normalizeRecipe(input);
  const t = finiteNumber(timeSeconds, 0, 0, 1000);
  const [f1, f2, f3, f4] = recipe.frequencies;
  const [p1, p2, p3, p4] = recipe.phases;
  const [d1, d2, d3, d4] = recipe.damping;
  const [a1, a2, a3, a4] = recipe.amplitudes;
  const norm = Math.abs(a1) + Math.abs(a2) + Math.abs(a3) + Math.abs(a4) || 1;
  const e1 = Math.exp(-d1 * t);
  const e2 = Math.exp(-d2 * t);
  const e3 = Math.exp(-d3 * t);
  const e4 = Math.exp(-d4 * t);
  const x = (a1 * Math.sin(TAU * f1 * t + p1 + seededJitter(recipe.seed, 0)) * e1 +
    a2 * Math.sin(TAU * f2 * t + p2 + seededJitter(recipe.seed, 1)) * e2) / norm;
  const y = (a3 * Math.sin(TAU * f3 * t + p3 + seededJitter(recipe.seed, 2)) * e3 +
    a4 * Math.sin(TAU * f4 * t + p4 + seededJitter(recipe.seed, 3)) * e4) / norm;
  const envelope = (Math.abs(a1) * e1 + Math.abs(a2) * e2 + Math.abs(a3) * e3 + Math.abs(a4) * e4) / norm;
  return { x, y, envelope, ex: [e1, e2, e3, e4] };
}

function modePosition(recipe, t) {
  const lateral = pendulumComponents(recipe, t);
  if (recipe.mode === 'lateral') {
    return lateral;
  }
  if (recipe.mode === 'rotary') {
    const spinRate = 0.032 * (recipe.frequencies[2] + recipe.frequencies[3]);
    const theta = TAU * spinRate * t + recipe.phases[3] * 0.17;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return {
      x: lateral.x * c - lateral.y * s,
      y: lateral.x * s + lateral.y * c,
      envelope: lateral.envelope,
      ex: lateral.ex
    };
  }
  const theta = TAU * recipe.frequencies[0] * t + recipe.phases[0] + recipe.guilloche.waveMix * lateral.y;
  const carrier = 0.66 + 0.34 * lateral.envelope;
  const radius = recipe.guilloche.baseRadius * carrier + recipe.guilloche.ringModulation * lateral.x;
  return {
    x: radius * Math.cos(theta),
    y: radius * Math.sin(theta),
    envelope: lateral.envelope,
    ex: lateral.ex
  };
}

export function traceBaseCurve(input) {
  const recipe = normalizeRecipe(input);
  const samples = recipe.samples;
  const points = new Array(samples);
  const dt = recipe.duration / (samples - 1);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let index = 0; index < samples; index += 1) {
    const time = index * dt;
    const progress = index / (samples - 1);
    const position = modePosition(recipe, time);
    const taperFactor = 1 - recipe.taper * progress;
    const envelopeWidth = 0.72 + 0.28 * position.envelope;
    const widthMm = Math.max(0.025, recipe.lineWidthMm * taperFactor * envelopeWidth);
    const point = {
      x: position.x,
      y: position.y,
      t: time,
      progress,
      widthMm,
      envelope: position.envelope
    };
    points[index] = point;
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  }

  const width = Math.max(1e-9, maxX - minX);
  const height = Math.max(1e-9, maxY - minY);
  const scale = 2 / Math.max(width, height);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  for (const point of points) {
    point.x = (point.x - centerX) * scale;
    point.y = (point.y - centerY) * scale;
  }

  return {
    recipe,
    points,
    duration: recipe.duration,
    endEnvelope: points[samples - 1].envelope,
    startEnvelope: points[0].envelope
  };
}

function rotateCopy(points, angleRadians, scale = 1) {
  const c = Math.cos(angleRadians);
  const s = Math.sin(angleRadians);
  return points.map((point) => ({
    x: (point.x * c - point.y * s) * scale,
    y: (point.x * s + point.y * c) * scale,
    t: point.t,
    progress: point.progress,
    widthMm: point.widthMm,
    envelope: point.envelope
  }));
}

export function createArtwork(input) {
  const recipe = normalizeRecipe(input);
  const base = traceBaseCurve(recipe);
  const strokes = [];
  const rotationBase = recipe.rotation * Math.PI / 180;
  for (let fold = 0; fold < recipe.folds; fold += 1) {
    const angle = rotationBase + TAU * fold / recipe.folds;
    strokes.push({
      id: `fold-${fold}-layer-0`,
      fold,
      layerIndex: 0,
      angleRadians: angle,
      points: rotateCopy(base.points, angle)
    });
    if (recipe.inkMode === 'riso') {
      strokes.push({
        id: `fold-${fold}-layer-1`,
        fold,
        layerIndex: 1,
        angleRadians: angle + 0.006,
        points: rotateCopy(base.points, angle + 0.006, 0.997)
      });
    }
  }
  let maximumAbs = 0;
  for (const stroke of strokes) {
    for (const point of stroke.points) {
      maximumAbs = Math.max(maximumAbs, Math.abs(point.x), Math.abs(point.y));
    }
  }
  if (maximumAbs > 1) {
    const safetyScale = 1 / maximumAbs;
    for (const stroke of strokes) {
      for (const point of stroke.points) {
        point.x *= safetyScale;
        point.y *= safetyScale;
      }
    }
  }
  return {
    recipe,
    strokes,
    pointCount: base.points.length,
    startEnvelope: base.startEnvelope,
    endEnvelope: base.endEnvelope
  };
}

export function fitTransform(input, dimensionsInput) {
  const recipe = normalizeRecipe(input);
  const dimensions = dimensionsInput || paperDimensions(recipe);
  const contentWidth = Math.max(1, dimensions.widthMm - recipe.marginMm * 2);
  const contentHeight = Math.max(1, dimensions.heightMm - recipe.marginMm * 2);
  const scale = Math.min(contentWidth, contentHeight) / 2;
  return {
    cx: dimensions.widthMm / 2,
    cy: dimensions.heightMm / 2,
    scale,
    contentWidth,
    contentHeight
  };
}

function cross(ax, ay, bx, by) {
  return ax * by - ay * bx;
}

function properIntersection(a, b, c, d) {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = d.x - c.x;
  const sy = d.y - c.y;
  const denominator = cross(rx, ry, sx, sy);
  if (Math.abs(denominator) < 1e-12) {
    return false;
  }
  const cx = c.x - a.x;
  const cy = c.y - a.y;
  const t = cross(cx, cy, sx, sy) / denominator;
  const u = cross(cx, cy, rx, ry) / denominator;
  const epsilon = 1e-8;
  return t > epsilon && t < 1 - epsilon && u > epsilon && u < 1 - epsilon;
}

function decimatePoints(points, maximum = 540) {
  if (points.length <= maximum) {
    return points;
  }
  const output = [];
  const stride = (points.length - 1) / (maximum - 1);
  for (let index = 0; index < maximum; index += 1) {
    output.push(points[Math.round(index * stride)]);
  }
  return output;
}

export function countSelfIntersections(points) {
  const sampled = decimatePoints(points);
  let count = 0;
  for (let i = 0; i < sampled.length - 1; i += 1) {
    for (let j = i + 2; j < sampled.length - 1; j += 1) {
      if (properIntersection(sampled[i], sampled[i + 1], sampled[j], sampled[j + 1])) {
        count += 1;
      }
    }
  }
  return count;
}

export function measureArtwork(artworkInput, dimensionsInput) {
  const artwork = artworkInput && Array.isArray(artworkInput.strokes) ? artworkInput : createArtwork(artworkInput);
  const dimensions = dimensionsInput || paperDimensions(artwork.recipe);
  const transform = fitTransform(artwork.recipe, dimensions);
  let lengthMm = 0;
  let selfIntersections = 0;
  for (const stroke of artwork.strokes) {
    for (let index = 1; index < stroke.points.length; index += 1) {
      const previous = stroke.points[index - 1];
      const current = stroke.points[index];
      lengthMm += Math.hypot(current.x - previous.x, current.y - previous.y) * transform.scale;
    }
    selfIntersections += countSelfIntersections(stroke.points);
  }
  return {
    lengthMm,
    selfIntersections,
    penLifts: Math.max(0, artwork.strokes.length - 1),
    pointCount: artwork.pointCount,
    strokeCount: artwork.strokes.length,
    durationSeconds: artwork.recipe.duration,
    startEnvelope: artwork.startEnvelope,
    endEnvelope: artwork.endEnvelope
  };
}

export function assertFiniteArtwork(artwork) {
  for (const stroke of artwork.strokes) {
    for (const point of stroke.points) {
      if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || !Number.isFinite(point.widthMm)) {
        throw new TypeError('Artwork contains a non finite coordinate');
      }
    }
  }
  return true;
}
