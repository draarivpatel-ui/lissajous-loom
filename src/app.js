import {
  PRESETS,
  PRESET_IDS,
  TAU,
  createArtwork,
  fitTransform,
  measureArtwork,
  normalizeRecipe,
  paperDimensions,
  presetRecipe,
  traceBaseCurve
} from './harmonograph.js';
import { PALETTE_IDS, palettePaper, resolvePalette, sampleInk } from './palette.js';
import { buildSvg, svgByteLength, svgContainsOnlyFiniteNumbers } from './svg-export.js';
import { decodeBookmark, encodeBookmark } from './bookmark.js';
import { canonicalRecipeString, fingerprintRecipe } from './fingerprint.js';
import { sha256Hex } from './sha256.js';

const elements = {
  canvas: document.querySelector('#art-canvas'),
  artworkTitle: document.querySelector('#artwork-title'),
  artworkSubtitle: document.querySelector('#artwork-subtitle'),
  renderStatus: document.querySelector('#render-status'),
  pauseToggle: document.querySelector('#pause-toggle'),
  instantRender: document.querySelector('#instant-render'),
  replayDrawing: document.querySelector('#replay-drawing'),
  demoRun: document.querySelector('#demo-run'),
  controlsForm: document.querySelector('#controls-form'),
  presetSelect: document.querySelector('#preset-select'),
  modeSelect: document.querySelector('#mode-select'),
  paperSelect: document.querySelector('#paper-select'),
  orientationSelect: document.querySelector('#orientation-select'),
  seedInput: document.querySelector('#seed-input'),
  paletteSelect: document.querySelector('#palette-select'),
  inkModeSelect: document.querySelector('#ink-mode-select'),
  frequencyControls: document.querySelector('#frequency-controls'),
  phaseControls: document.querySelector('#phase-controls'),
  dampingControls: document.querySelector('#damping-controls'),
  strokeControls: document.querySelector('#stroke-controls'),
  guillocheControls: document.querySelector('#guilloche-controls'),
  metricLength: document.querySelector('#metric-length'),
  metricIntersections: document.querySelector('#metric-intersections'),
  metricPenLifts: document.querySelector('#metric-pen-lifts'),
  metricSvgBytes: document.querySelector('#metric-svg-bytes'),
  fingerprintOutput: document.querySelector('#fingerprint-output'),
  exportSvg: document.querySelector('#export-svg'),
  exportPlotterSvg: document.querySelector('#export-plotter-svg'),
  exportPng: document.querySelector('#export-png'),
  copyBookmark: document.querySelector('#copy-bookmark'),
  exportStatus: document.querySelector('#export-status'),
  galleryGrid: document.querySelector('#gallery-grid'),
  runSelfTests: document.querySelector('#run-self-tests'),
  selfTestList: document.querySelector('#self-test-list')
};

for (const [name, element] of Object.entries(elements)) {
  if (!element) {
    throw new Error(`Missing required interface element: ${name}`);
  }
}

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const rangeControlRegistry = [];

const state = {
  recipe: presetRecipe('cathedral'),
  activePreset: 'cathedral',
  progress: reducedMotionQuery.matches ? 1 : 0,
  playing: false,
  animationId: 0,
  lastFrameTime: 0,
  canvasKey: '',
  metricsTimer: 0,
  demoToken: 0,
  demoActive: false,
  demoCountdown: 0,
  statusHoldUntil: 0
};

let cachedArtworkKey = '';
let cachedArtwork = null;
let cachedSvgKey = '';
let cachedSvgText = '';

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function formatMillimeters(value) {
  return `${Math.round(value).toLocaleString('en-US')} mm`;
}

function formatInteger(value) {
  return Math.round(value).toLocaleString('en-US');
}

function recipeKey(recipe = state.recipe) {
  return canonicalRecipeString(recipe);
}

function getArtwork() {
  const key = recipeKey();
  if (key !== cachedArtworkKey || !cachedArtwork) {
    cachedArtwork = createArtwork(state.recipe);
    cachedArtworkKey = key;
  }
  return cachedArtwork;
}

function getSvgText() {
  const key = recipeKey();
  if (key !== cachedSvgKey || !cachedSvgText) {
    cachedSvgText = buildSvg(state.recipe);
    cachedSvgKey = key;
  }
  return cachedSvgText;
}

function makeProjector(recipe, width, height, insetScale = 1) {
  const dimensions = paperDimensions(recipe);
  const fit = fitTransform(recipe, dimensions);
  const baseScale = Math.min(width / dimensions.widthMm, height / dimensions.heightMm) * insetScale;
  const offsetX = (width - dimensions.widthMm * baseScale) / 2;
  const offsetY = (height - dimensions.heightMm * baseScale) / 2;
  return {
    pxPerMm: baseScale,
    point(point) {
      return [
        offsetX + (fit.cx + point.x * fit.scale) * baseScale,
        offsetY + (fit.cy + point.y * fit.scale) * baseScale
      ];
    },
    widthMm(value) {
      return value * baseScale;
    },
    paperRect: [
      offsetX,
      offsetY,
      dimensions.widthMm * baseScale,
      dimensions.heightMm * baseScale
    ]
  };
}

function seededUnit(seed, index) {
  let x = (seed >>> 0) ^ Math.imul(index + 19, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

function drawPaperGrain(context, paperRect, seed) {
  const [x, y, width, height] = paperRect;
  context.save();
  context.globalAlpha = 0.08;
  context.fillStyle = '#6f6047';
  const flecks = Math.max(80, Math.floor((width * height) / 18000));
  for (let index = 0; index < flecks; index += 1) {
    const px = x + seededUnit(seed, index * 2) * width;
    const py = y + seededUnit(seed, index * 2 + 1) * height;
    const size = 0.45 + seededUnit(seed, index + 900) * 1.1;
    context.fillRect(px, py, size, size * 0.55);
  }
  context.restore();
}

function strokeColor(recipe, stroke, progress) {
  if (recipe.inkMode === 'riso') {
    return sampleInk(recipe.palette, progress, stroke.layerIndex, 'riso');
  }
  return sampleInk(recipe.palette, progress, stroke.layerIndex, recipe.inkMode);
}

function drawStroke(context, stroke, recipe, projector, progress) {
  const sourceCount = stroke.points.length;
  const visibleEnd = Math.max(2, Math.floor((sourceCount - 1) * clamp01(progress)) + 1);
  const chunkCount = 42;
  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.globalCompositeOperation = recipe.inkMode === 'riso' ? 'multiply' : 'source-over';
  context.globalAlpha = recipe.inkMode === 'riso' ? 0.78 : 0.93;

  for (let chunk = 0; chunk < chunkCount; chunk += 1) {
    const start = Math.floor((visibleEnd - 1) * chunk / chunkCount);
    const end = Math.floor((visibleEnd - 1) * (chunk + 1) / chunkCount);
    if (end <= start) {
      continue;
    }
    const first = stroke.points[start];
    const [firstX, firstY] = projector.point(first);
    context.beginPath();
    context.moveTo(firstX, firstY);
    for (let index = start + 1; index <= end; index += 1) {
      const [x, y] = projector.point(stroke.points[index]);
      context.lineTo(x, y);
    }
    const middle = stroke.points[Math.min(end, sourceCount - 1)];
    context.lineWidth = Math.max(0.38, projector.widthMm(middle.widthMm));
    context.strokeStyle = strokeColor(recipe, stroke, middle.progress);
    context.stroke();
  }
  context.restore();
}

function drawArtworkOnContext(context, width, height, recipe, progress, options = {}) {
  const insetScale = options.insetScale || 1;
  const projector = makeProjector(recipe, width, height, insetScale);
  const palette = resolvePalette(recipe.palette);
  const [paperX, paperY, paperWidth, paperHeight] = projector.paperRect;

  context.save();
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#e6dcc8';
  context.fillRect(0, 0, width, height);
  context.fillStyle = palette.paper || palettePaper(recipe.palette);
  context.fillRect(paperX, paperY, paperWidth, paperHeight);
  drawPaperGrain(context, projector.paperRect, recipe.seed);

  const artwork = options.artwork || createArtwork(recipe);
  for (const stroke of artwork.strokes) {
    drawStroke(context, stroke, recipe, projector, progress);
  }

  context.strokeStyle = 'rgba(54, 45, 32, 0.22)';
  context.lineWidth = Math.max(1, projector.pxPerMm * 0.22);
  context.strokeRect(paperX + 0.5, paperY + 0.5, paperWidth - 1, paperHeight - 1);
  context.restore();
}

function ensureCanvasSize() {
  const dimensions = paperDimensions(state.recipe);
  const width = 1400;
  const height = Math.round(width * dimensions.heightMm / dimensions.widthMm);
  const key = `${width}x${height}`;
  if (state.canvasKey !== key) {
    elements.canvas.width = width;
    elements.canvas.height = height;
    state.canvasKey = key;
  }
}

function updatePauseCopy() {
  elements.pauseToggle.textContent = state.playing ? 'Pause drawing' : 'Resume drawing';
}

function setRenderStatus(message, holdMs = 0) {
  elements.renderStatus.textContent = message;
  state.statusHoldUntil = holdMs > 0 ? performance.now() + holdMs : 0;
}

function renderMainCanvas(progress = state.progress) {
  ensureCanvasSize();
  const context = elements.canvas.getContext('2d');
  drawArtworkOnContext(context, elements.canvas.width, elements.canvas.height, state.recipe, progress, {
    artwork: getArtwork()
  });
  if (!state.demoActive && performance.now() >= state.statusHoldUntil) {
    const percent = Math.round(clamp01(progress) * 100);
    elements.renderStatus.textContent = progress >= 1 ? 'Render complete' : `Drawing ${percent}%`;
  }
}

function stopAnimation() {
  if (state.animationId) {
    window.cancelAnimationFrame(state.animationId);
    state.animationId = 0;
  }
  state.playing = false;
  updatePauseCopy();
}

function startAnimation() {
  stopAnimation();
  if (reducedMotionQuery.matches) {
    state.progress = 1;
    renderMainCanvas(1);
    updatePauseCopy();
    return;
  }
  state.progress = 0;
  state.playing = true;
  state.lastFrameTime = performance.now();
  const playbackMs = 6800;
  const frame = (now) => {
    if (!state.playing) {
      return;
    }
    const elapsed = Math.max(0, now - state.lastFrameTime);
    state.lastFrameTime = now;
    state.progress = clamp01(state.progress + elapsed / playbackMs);
    renderMainCanvas(state.progress);
    if (state.progress >= 1) {
      state.playing = false;
      state.animationId = 0;
      updatePauseCopy();
      return;
    }
    state.animationId = window.requestAnimationFrame(frame);
  };
  updatePauseCopy();
  state.animationId = window.requestAnimationFrame(frame);
}

function scheduleMetrics(delay = 120) {
  window.clearTimeout(state.metricsTimer);
  state.metricsTimer = window.setTimeout(updateMetrics, delay);
}

function updateMetrics() {
  const artwork = getArtwork();
  const metrics = measureArtwork(artwork);
  const svgText = getSvgText();
  elements.metricLength.textContent = formatMillimeters(metrics.lengthMm);
  elements.metricIntersections.textContent = formatInteger(metrics.selfIntersections);
  elements.metricPenLifts.textContent = formatInteger(metrics.penLifts);
  elements.metricSvgBytes.textContent = formatInteger(svgByteLength(svgText));
  elements.fingerprintOutput.textContent = fingerprintRecipe(state.recipe);
}

function updateTitle() {
  const recipe = state.recipe;
  elements.artworkTitle.textContent = recipe.name;
  const modeLabel = recipe.mode === 'guilloche' ? 'Lissajous guilloche' : `Damped ${recipe.mode} harmonograph`;
  elements.artworkSubtitle.textContent = `${modeLabel}, seed ${recipe.seed}, ${recipe.folds} fold symmetry`;
}

function formatRangeValue(value, digits) {
  return Number(value).toFixed(digits);
}

function mutateRecipe(mutator, options = {}) {
  const draft = normalizeRecipe(state.recipe);
  mutator(draft);
  state.recipe = normalizeRecipe(draft);
  state.activePreset = '';
  if (!elements.presetSelect.querySelector('option[value="custom"]')) {
    const customOption = document.createElement('option');
    customOption.value = 'custom';
    customOption.textContent = 'Custom recipe';
    elements.presetSelect.append(customOption);
  }
  elements.presetSelect.value = 'custom';
  elements.presetSelect.querySelector('option[value="shared"]')?.remove();
  updateTitle();
  setControlsFromRecipe();
  if (options.animate) {
    startAnimation();
  } else {
    stopAnimation();
    state.progress = 1;
    renderMainCanvas(1);
  }
  scheduleMetrics();
}

function createRangeControl(container, spec) {
  const label = document.createElement('label');
  label.className = 'range-row';
  label.htmlFor = spec.id;

  const text = document.createElement('span');
  text.textContent = spec.label;

  const input = document.createElement('input');
  input.type = 'range';
  input.id = spec.id;
  input.name = spec.id;
  input.min = String(spec.min);
  input.max = String(spec.max);
  input.step = String(spec.step);

  const output = document.createElement('output');
  output.className = 'range-value';
  output.id = `${spec.id}-value`;
  output.setAttribute('for', spec.id);

  input.addEventListener('input', () => {
    output.textContent = formatRangeValue(input.value, spec.digits);
    mutateRecipe((recipe) => {
      spec.set(recipe, Number(input.value));
    });
  });

  label.append(text, input, output);
  container.append(label);
  rangeControlRegistry.push({ input, output, spec });
}

function buildControls() {
  for (let index = 0; index < 4; index += 1) {
    createRangeControl(elements.frequencyControls, {
      id: `frequency-${index + 1}`,
      label: `f${index + 1} frequency ratio`,
      min: 0.25,
      max: 12,
      step: 0.01,
      digits: 2,
      get: (recipe) => recipe.frequencies[index],
      set: (recipe, value) => {
        recipe.frequencies[index] = value;
      }
    });
  }
  for (let index = 0; index < 4; index += 1) {
    createRangeControl(elements.phaseControls, {
      id: `phase-${index + 1}`,
      label: `p${index + 1} phase offset`,
      min: 0,
      max: TAU,
      step: 0.001,
      digits: 2,
      get: (recipe) => recipe.phases[index],
      set: (recipe, value) => {
        recipe.phases[index] = value;
      }
    });
  }
  for (let index = 0; index < 4; index += 1) {
    createRangeControl(elements.dampingControls, {
      id: `damping-${index + 1}`,
      label: `d${index + 1} damping coefficient`,
      min: 0,
      max: 0.08,
      step: 0.001,
      digits: 3,
      get: (recipe) => recipe.damping[index],
      set: (recipe, value) => {
        recipe.damping[index] = value;
      }
    });
  }

  const strokeSpecs = [
    ['folds-input', 'Symmetry folds', 1, 12, 1, 0, (recipe) => recipe.folds, (recipe, value) => {
      recipe.folds = value;
    }],
    ['duration-input', 'Simulation seconds', 8, 90, 1, 0, (recipe) => recipe.duration, (recipe, value) => {
      recipe.duration = value;
    }],
    ['taper-input', 'Stroke taper', 0, 0.95, 0.01, 2, (recipe) => recipe.taper, (recipe, value) => {
      recipe.taper = value;
    }],
    ['line-width-input', 'Line width mm', 0.08, 1.2, 0.01, 2, (recipe) => recipe.lineWidthMm, (recipe, value) => {
      recipe.lineWidthMm = value;
    }],
    ['margin-input', 'Margin mm', 6, 30, 0.5, 1, (recipe) => recipe.marginMm, (recipe, value) => {
      recipe.marginMm = value;
    }],
    ['rotation-input', 'Rotation degrees', 0, 360, 1, 0, (recipe) => recipe.rotation, (recipe, value) => {
      recipe.rotation = value;
    }]
  ];
  for (const [id, label, min, max, step, digits, get, set] of strokeSpecs) {
    createRangeControl(elements.strokeControls, { id, label, min, max, step, digits, get, set });
  }

  const guillocheSpecs = [
    ['base-radius-input', 'Base radius', 0.3, 0.82, 0.01, 2, (recipe) => recipe.guilloche.baseRadius, (recipe, value) => {
      recipe.guilloche.baseRadius = value;
    }],
    ['ring-modulation-input', 'Ring modulation', 0.02, 0.48, 0.01, 2, (recipe) => recipe.guilloche.ringModulation, (recipe, value) => {
      recipe.guilloche.ringModulation = value;
    }],
    ['wave-mix-input', 'Angular wave mix', 0, 0.8, 0.01, 2, (recipe) => recipe.guilloche.waveMix, (recipe, value) => {
      recipe.guilloche.waveMix = value;
    }]
  ];
  for (const [id, label, min, max, step, digits, get, set] of guillocheSpecs) {
    createRangeControl(elements.guillocheControls, { id, label, min, max, step, digits, get, set });
  }
}

function setControlsFromRecipe() {
  const recipe = state.recipe;
  elements.modeSelect.value = recipe.mode;
  elements.paperSelect.value = recipe.paper;
  elements.orientationSelect.value = recipe.orientation;
  elements.seedInput.value = String(recipe.seed);
  elements.paletteSelect.value = PALETTE_IDS.includes(recipe.palette) ? recipe.palette : 'cathedral';
  elements.inkModeSelect.value = recipe.inkMode;
  for (const control of rangeControlRegistry) {
    const value = control.spec.get(recipe);
    control.input.value = String(value);
    control.output.textContent = formatRangeValue(value, control.spec.digits);
  }
}

function updateGalleryPressed() {
  const cards = elements.galleryGrid.querySelectorAll('[data-preset]');
  for (const card of cards) {
    card.setAttribute('aria-pressed', card.dataset.preset === state.activePreset ? 'true' : 'false');
  }
}

function loadPreset(id, options = {}) {
  if (!PRESET_IDS.includes(id)) {
    return;
  }
  state.recipe = presetRecipe(id);
  state.activePreset = id;
  for (const ephemeralValue of ['custom', 'shared']) {
    elements.presetSelect.querySelector(`option[value="${ephemeralValue}"]`)?.remove();
  }
  elements.presetSelect.value = id;
  updateTitle();
  setControlsFromRecipe();
  updateGalleryPressed();
  if (options.animate === false) {
    stopAnimation();
    state.progress = 1;
    renderMainCanvas(1);
  } else {
    startAnimation();
  }
  scheduleMetrics(0);
}

function drawGalleryThumbnails() {
  const cards = elements.galleryGrid.querySelectorAll('[data-preset]');
  for (const card of cards) {
    const id = card.dataset.preset;
    const canvas = card.querySelector('canvas');
    const context = canvas.getContext('2d');
    const recipe = presetRecipe(id);
    recipe.samples = 1600;
    drawArtworkOnContext(context, canvas.width, canvas.height, recipe, 1, { insetScale: 0.94 });
  }
}

function safeFileStem() {
  return state.recipe.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'lissajous-loom';
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportPrintSvg() {
  const svgText = buildSvg(state.recipe);
  downloadBlob(`${safeFileStem()}-print.svg`, new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }));
  elements.exportStatus.textContent = `Print SVG exported at ${formatInteger(svgByteLength(svgText))} bytes.`;
}

function exportPlotterSvg() {
  const svgText = buildSvg(state.recipe, { plotterOnly: true });
  downloadBlob(`${safeFileStem()}-plotter.svg`, new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }));
  elements.exportStatus.textContent = `Plotter SVG exported at ${formatInteger(svgByteLength(svgText))} bytes.`;
}

function exportPng() {
  const dimensions = paperDimensions(state.recipe);
  const width = 2400;
  const height = Math.round(width * dimensions.heightMm / dimensions.widthMm);
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const context = offscreen.getContext('2d');
  drawArtworkOnContext(context, width, height, state.recipe, 1);
  elements.exportStatus.textContent = 'Rendering high resolution PNG locally.';
  offscreen.toBlob((blob) => {
    if (!blob) {
      elements.exportStatus.textContent = 'PNG export failed in this browser.';
      return;
    }
    downloadBlob(`${safeFileStem()}-2400px.png`, blob);
    elements.exportStatus.textContent = `PNG exported at ${width} by ${height} pixels.`;
  }, 'image/png');
}

async function copyBookmark() {
  const bookmark = encodeBookmark(state.recipe);
  const url = `${window.location.href.split('#')[0]}${bookmark}`;
  try {
    window.history.replaceState(null, '', bookmark);
  } catch (error) {
    // Hash replacement is optional on some local file browsers.
  }
  try {
    await navigator.clipboard.writeText(url);
    elements.exportStatus.textContent = 'Share bookmark copied to the clipboard.';
  } catch (error) {
    elements.exportStatus.textContent = `Bookmark ready in the address bar: ${bookmark}`;
  }
}

function applySharedRecipe(shared, refresh = true) {
  state.recipe = shared;
  state.activePreset = PRESET_IDS.find((id) => fingerprintRecipe(presetRecipe(id)) === fingerprintRecipe(shared)) || '';
  if (!state.activePreset && !elements.presetSelect.querySelector('option[value="shared"]')) {
    const option = document.createElement('option');
    option.value = 'shared';
    option.textContent = 'Shared recipe';
    elements.presetSelect.append(option);
  }
  if (state.activePreset) {
    elements.presetSelect.querySelector('option[value="shared"]')?.remove();
  }
  elements.presetSelect.value = state.activePreset || 'shared';
  if (!refresh) {
    return;
  }
  updateTitle();
  setControlsFromRecipe();
  updateGalleryPressed();
  stopAnimation();
  state.progress = 1;
  renderMainCanvas(1);
  scheduleMetrics(0);
}

function loadRecipeFromHash(refresh = true) {
  if (!window.location.hash.startsWith('#ll=')) {
    return false;
  }
  try {
    applySharedRecipe(decodeBookmark(window.location.hash), refresh);
    setRenderStatus('Shared bookmark loaded', 6000);
    return true;
  } catch (error) {
    setRenderStatus('Invalid bookmark ignored', 6000);
    return false;
  }
}

function testDeterministicPhysics() {
  const recipe = presetRecipe('cathedral');
  recipe.samples = 768;
  const first = traceBaseCurve(recipe);
  const second = traceBaseCurve(recipe);
  const index = 173;
  return first.points[index].x === second.points[index].x &&
    first.points[index].y === second.points[index].y &&
    first.endEnvelope === second.endEnvelope;
}

function runSelfTestBattery() {
  const checks = [
    ['SHA-256 known answer for abc', () => sha256Hex('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    ['Physics trace is bit deterministic', testDeterministicPhysics],
    ['Damping envelope converges', () => {
      const artwork = getArtwork();
      const undamped = state.recipe.damping.every((value) => value === 0);
      return undamped ? artwork.endEnvelope === artwork.startEnvelope : artwork.endEnvelope < artwork.startEnvelope;
    }],
    ['Symmetry fold count is exact', () => {
      const artwork = getArtwork();
      const expected = state.recipe.inkMode === 'riso' ? state.recipe.folds * 2 : state.recipe.folds;
      return artwork.strokes.length === expected;
    }],
    ['SVG has exact millimeter dimensions', () => {
      const dimensions = paperDimensions(state.recipe);
      const svgText = getSvgText();
      return svgText.includes(`width="${dimensions.widthMm}mm"`) && svgText.includes(`height="${dimensions.heightMm}mm"`);
    }],
    ['SVG numeric stream has no NaN or Infinity', () => svgContainsOnlyFiniteNumbers(getSvgText())],
    ['Bookmark round trip preserves fingerprint', () => {
      const restored = decodeBookmark(encodeBookmark(state.recipe));
      return fingerprintRecipe(restored) === fingerprintRecipe(state.recipe);
    }],
    ['Hostile bookmark is rejected', () => {
      try {
        decodeBookmark('#ll=not-valid-json');
        return false;
      } catch (error) {
        return true;
      }
    }],
    ['Risograph mode creates two layers', () => {
      const riso = normalizeRecipe({ ...state.recipe, inkMode: 'riso', folds: 2, samples: 768 });
      const layers = new Set(createArtwork(riso).strokes.map((stroke) => stroke.layerIndex));
      return layers.size === 2;
    }],
    ['A4 portrait viewBox is exact', () => {
      const recipe = normalizeRecipe({ ...state.recipe, paper: 'a4', orientation: 'portrait', samples: 768 });
      return buildSvg(recipe).includes('viewBox="0 0 210 297"');
    }]
  ];

  return checks.map(([name, check]) => {
    try {
      return { name, passed: Boolean(check()) };
    } catch (error) {
      return { name, passed: false, error };
    }
  });
}

function renderSelfTestResults(results) {
  const items = results.map((result) => {
    const item = document.createElement('li');
    item.className = result.passed ? 'pass' : 'fail';
    item.textContent = `${result.passed ? 'PASS' : 'FAIL'} - ${result.name}`;
    return item;
  });
  elements.selfTestList.replaceChildren(...items);
  const passed = results.filter((result) => result.passed).length;
  elements.renderStatus.textContent = `Self tests ${passed}/${results.length} passed`;
  return passed === results.length;
}

function runSelfTests() {
  return renderSelfTestResults(runSelfTestBattery());
}

function delay(milliseconds) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

function setDemoButtonActive(active) {
  elements.demoRun.textContent = active ? 'Cancel judge demo' : 'Run 30s judge demo';
  elements.demoRun.setAttribute('aria-pressed', active ? 'true' : 'false');
}

function clearDemoCountdown() {
  if (state.demoCountdown) {
    window.clearInterval(state.demoCountdown);
    state.demoCountdown = 0;
  }
}

function cancelJudgeDemo() {
  if (!state.demoActive) {
    return;
  }
  state.demoToken += 1;
  clearDemoCountdown();
  state.demoActive = false;
  elements.demoRun.disabled = false;
  setDemoButtonActive(false);
  stopAnimation();
  renderMainCanvas(state.progress);
  setRenderStatus('Judge demo canceled. Press Run 30s judge demo to restart.', 6000);
}

async function runJudgeDemo() {
  if (state.demoActive) {
    cancelJudgeDemo();
    return;
  }

  const token = state.demoToken + 1;
  state.demoToken = token;
  elements.demoRun.disabled = false;
  setDemoButtonActive(true);
  state.demoActive = true;
  const started = performance.now();
  state.demoCountdown = window.setInterval(() => {
    const remaining = Math.max(0, Math.ceil((30000 - (performance.now() - started)) / 1000));
    elements.renderStatus.textContent = `Demo running, ${remaining}s remaining`;
  }, 250);

  try {
    const sequence = ['cathedral', 'copper', 'astrolabe', 'starlight'];
    for (let index = 0; index < sequence.length; index += 1) {
      if (state.demoToken !== token) {
        return;
      }
      loadPreset(sequence[index], { animate: true });
      elements.renderStatus.textContent = `Demo ${index + 1}/4: ${PRESETS[sequence[index]].name}`;
      await delay(6200);
    }

    if (state.demoToken !== token) {
      return;
    }
    const allPassed = runSelfTests();
    const elapsed = performance.now() - started;
    if (elapsed < 30000) {
      await delay(30000 - elapsed);
    }
    if (state.demoToken !== token) {
      return;
    }
    clearDemoCountdown();
    state.demoActive = false;
    elements.demoRun.disabled = false;
    setDemoButtonActive(false);
    setRenderStatus(allPassed ? '30s judge demo complete, all checks passed' : '30s judge demo complete, inspect failed checks', 6000);
  } finally {
    if (state.demoToken === token && state.demoActive) {
      clearDemoCountdown();
      state.demoActive = false;
      elements.demoRun.disabled = false;
      setDemoButtonActive(false);
    }
  }
}

function attachEvents() {
  elements.controlsForm.addEventListener('submit', (event) => {
    event.preventDefault();
  });

  elements.presetSelect.addEventListener('change', () => {
    if (PRESET_IDS.includes(elements.presetSelect.value)) {
      loadPreset(elements.presetSelect.value, { animate: true });
    }
  });
  elements.modeSelect.addEventListener('change', () => mutateRecipe((recipe) => {
    recipe.mode = elements.modeSelect.value;
  }));
  elements.paperSelect.addEventListener('change', () => mutateRecipe((recipe) => {
    recipe.paper = elements.paperSelect.value;
  }));
  elements.orientationSelect.addEventListener('change', () => mutateRecipe((recipe) => {
    recipe.orientation = elements.orientationSelect.value;
  }));
  elements.seedInput.addEventListener('input', () => mutateRecipe((recipe) => {
    recipe.seed = Number(elements.seedInput.value);
  }));
  elements.paletteSelect.addEventListener('change', () => mutateRecipe((recipe) => {
    recipe.palette = elements.paletteSelect.value;
  }));
  elements.inkModeSelect.addEventListener('change', () => mutateRecipe((recipe) => {
    recipe.inkMode = elements.inkModeSelect.value;
  }));

  elements.pauseToggle.addEventListener('click', () => {
    if (state.playing) {
      stopAnimation();
      renderMainCanvas(state.progress);
    } else if (!reducedMotionQuery.matches && state.progress < 1) {
      state.playing = true;
      state.lastFrameTime = performance.now();
      updatePauseCopy();
      const frame = (now) => {
        if (!state.playing) {
          return;
        }
        const elapsed = Math.max(0, now - state.lastFrameTime);
        state.lastFrameTime = now;
        state.progress = clamp01(state.progress + elapsed / 6800);
        renderMainCanvas(state.progress);
        if (state.progress >= 1) {
          stopAnimation();
          renderMainCanvas(1);
          return;
        }
        state.animationId = window.requestAnimationFrame(frame);
      };
      state.animationId = window.requestAnimationFrame(frame);
    } else {
      state.progress = 0;
      startAnimation();
    }
  });

  elements.instantRender.addEventListener('click', () => {
    stopAnimation();
    state.progress = 1;
    renderMainCanvas(1);
  });
  elements.replayDrawing.addEventListener('click', startAnimation);
  elements.demoRun.addEventListener('click', runJudgeDemo);
  elements.exportSvg.addEventListener('click', exportPrintSvg);
  elements.exportPlotterSvg.addEventListener('click', exportPlotterSvg);
  elements.exportPng.addEventListener('click', exportPng);
  elements.copyBookmark.addEventListener('click', copyBookmark);
  elements.runSelfTests.addEventListener('click', runSelfTests);

  elements.galleryGrid.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : event.target.parentElement;
    const card = target ? target.closest('[data-preset]') : null;
    if (card) {
      loadPreset(card.dataset.preset, { animate: true });
    }
  });

  window.addEventListener('hashchange', () => {
    if (window.location.hash.startsWith('#ll=')) {
      if (state.demoActive) {
        cancelJudgeDemo();
      }
      loadRecipeFromHash(true);
    }
  });

  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', () => {
      if (reducedMotionQuery.matches) {
        stopAnimation();
        state.progress = 1;
        renderMainCanvas(1);
      }
    });
  }
}

function initialize() {
  buildControls();
  loadRecipeFromHash(false);
  updateTitle();
  setControlsFromRecipe();
  updateGalleryPressed();
  attachEvents();
  drawGalleryThumbnails();
  renderMainCanvas(state.progress);
  if (!reducedMotionQuery.matches) {
    startAnimation();
  }
  updateMetrics();
}

initialize();
