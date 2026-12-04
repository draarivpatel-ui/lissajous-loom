import { normalizeRecipe } from './harmonograph.js';
import { sha256Hex } from './sha256.js';

export function quantizeNumber(value, digits = 5) {
  if (!Number.isFinite(value)) {
    throw new TypeError('Cannot fingerprint a non finite number');
  }
  const quantized = Number(value.toFixed(digits));
  return Object.is(quantized, -0) ? 0 : quantized;
}

export function stableStringify(value) {
  if (value === null) {
    return 'null';
  }
  if (typeof value === 'number') {
    return JSON.stringify(quantizeNumber(value));
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  throw new TypeError('Unsupported value in canonical recipe');
}

export function canonicalizeRecipe(input) {
  const recipe = normalizeRecipe(input);
  return {
    version: recipe.version,
    seed: recipe.seed,
    mode: recipe.mode,
    frequencies: recipe.frequencies.map((value) => quantizeNumber(value)),
    phases: recipe.phases.map((value) => quantizeNumber(value)),
    damping: recipe.damping.map((value) => quantizeNumber(value)),
    amplitudes: recipe.amplitudes.map((value) => quantizeNumber(value)),
    duration: quantizeNumber(recipe.duration),
    samples: recipe.samples,
    taper: quantizeNumber(recipe.taper),
    folds: recipe.folds,
    paper: recipe.paper,
    orientation: recipe.orientation,
    marginMm: quantizeNumber(recipe.marginMm),
    lineWidthMm: quantizeNumber(recipe.lineWidthMm),
    palette: recipe.palette,
    inkMode: recipe.inkMode,
    rotation: quantizeNumber(recipe.rotation),
    guilloche: {
      baseRadius: quantizeNumber(recipe.guilloche.baseRadius),
      ringModulation: quantizeNumber(recipe.guilloche.ringModulation),
      waveMix: quantizeNumber(recipe.guilloche.waveMix)
    }
  };
}

export function canonicalRecipeString(input) {
  return stableStringify(canonicalizeRecipe(input));
}

export function fingerprintRecipe(input) {
  return sha256Hex(canonicalRecipeString(input));
}
