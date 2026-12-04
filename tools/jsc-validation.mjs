import { PRESET_IDS, createArtwork, measureArtwork, normalizeRecipe, paperDimensions, presetRecipe, traceBaseCurve } from '../src/harmonograph.js';
import { PALETTE_IDS, hexToRgb01, paletteLayerColors, resolvePalette } from '../src/palette.js';
import { buildSvg, svgByteLength, svgContainsOnlyFiniteNumbers } from '../src/svg-export.js';
import { decodeBookmark, encodeBookmark, isValidBookmark } from '../src/bookmark.js';
import { fingerprintRecipe } from '../src/fingerprint.js';
import { sha256Hex } from '../src/sha256.js';

let passed = 0;

function check(condition, label) {
  if (!condition) {
    throw new Error(`Validation failed: ${label}`);
  }
  passed += 1;
}

check(sha256Hex('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'sha256 abc');
check(sha256Hex('') === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'sha256 empty');

for (const id of PRESET_IDS) {
  const recipe = presetRecipe(id);
  recipe.samples = 768;
  const first = traceBaseCurve(recipe);
  const second = traceBaseCurve(recipe);
  check(first.points[300].x === second.points[300].x && first.points[300].y === second.points[300].y, `determinism ${id}`);
  check(first.endEnvelope < first.startEnvelope, `damping ${id}`);
  const artwork = createArtwork(recipe);
  const metrics = measureArtwork(artwork);
  check(Number.isFinite(metrics.lengthMm) && metrics.lengthMm > 0, `metrics ${id}`);
  const bookmark = encodeBookmark(recipe);
  const restored = decodeBookmark(bookmark);
  check(fingerprintRecipe(restored) === fingerprintRecipe(recipe), `bookmark ${id}`);
}

for (const id of PALETTE_IDS) {
  const palette = resolvePalette(id);
  check(/^#[0-9a-f]{6}$/.test(palette.paper), `paper hex ${id}`);
  for (const color of paletteLayerColors(id, 'color')) {
    const rgb = hexToRgb01(color);
    check(rgb.every((channel) => channel >= 0 && channel <= 1), `print gamut ${id}`);
  }
}

const cathedral = presetRecipe('cathedral');
cathedral.samples = 768;
const svg = buildSvg(cathedral);
check(svg.includes('width="210mm"'), 'a4 width');
check(svg.includes('height="297mm"'), 'a4 height');
check(svg.includes('viewBox="0 0 210 297"'), 'a4 viewBox');
check(svgContainsOnlyFiniteNumbers(svg), 'finite svg');
check(svgByteLength(svg) > 1000, 'svg bytes');
check((svg.match(/Z"\/>/g) || []).length === cathedral.folds, 'closed outlines');

const plotter = buildSvg(cathedral, { plotterOnly: true });
check(plotter.includes('id="plotter-centerlines"'), 'plotter group');
check(!plotter.includes('id="tapered-ink"'), 'plotter omits fills');
check(!plotter.includes('<rect '), 'plotter omits paper rectangle');
check(!/NaN|Infinity/.test(plotter), 'plotter finite');

const riso = normalizeRecipe({ ...cathedral, inkMode: 'riso', folds: 2 });
const risoArtwork = createArtwork(riso);
check(risoArtwork.strokes.length === 4, 'riso stroke count');
check(new Set(risoArtwork.strokes.map((stroke) => stroke.layerIndex)).size === 2, 'riso layers');

const letter = paperDimensions(normalizeRecipe({ paper: 'letter', orientation: 'landscape' }));
check(letter.widthMm === 279.4 && letter.heightMm === 215.9, 'letter landscape');

check(!isValidBookmark('#ll=not-valid-json'), 'hostile bookmark');
check(!isValidBookmark('#ll=AB'), 'base64 padding rejection');

print(`JSC validation passed: ${passed} checks`);
