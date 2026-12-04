import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_RECIPE,
  PRESET_IDS,
  TAU,
  countSelfIntersections,
  createArtwork,
  measureArtwork,
  normalizeRecipe,
  paperDimensions,
  pendulumComponents,
  presetRecipe,
  traceBaseCurve
} from '../src/harmonograph.js';

function compactRecipe(id) {
  const recipe = presetRecipe(id);
  recipe.samples = 768;
  return normalizeRecipe(recipe);
}

for (const id of PRESET_IDS) {
  test(`physics is bit deterministic for ${id}`, () => {
    const recipe = compactRecipe(id);
    const first = traceBaseCurve(recipe);
    const second = traceBaseCurve(recipe);
    assert.equal(first.points.length, second.points.length);
    assert.deepEqual(first.points[0], second.points[0]);
    assert.deepEqual(first.points[377], second.points[377]);
    assert.deepEqual(first.points[first.points.length - 1], second.points[second.points.length - 1]);
    assert.equal(first.startEnvelope, second.startEnvelope);
    assert.equal(first.endEnvelope, second.endEnvelope);
  });
}

for (const id of PRESET_IDS) {
  test(`all coordinates and widths are finite for ${id}`, () => {
    const artwork = createArtwork(compactRecipe(id));
    for (const stroke of artwork.strokes) {
      for (const point of stroke.points) {
        assert.equal(Number.isFinite(point.x), true);
        assert.equal(Number.isFinite(point.y), true);
        assert.equal(Number.isFinite(point.widthMm), true);
        assert.equal(Number.isFinite(point.envelope), true);
      }
    }
  });
}

for (const id of PRESET_IDS) {
  test(`damping envelope converges for ${id}`, () => {
    const trace = traceBaseCurve(compactRecipe(id));
    assert.ok(trace.endEnvelope < trace.startEnvelope);
    assert.ok(trace.endEnvelope >= 0);
    assert.ok(trace.startEnvelope <= 1);
  });
}

for (const id of PRESET_IDS) {
  test(`normalized geometry stays inside the unit design box for ${id}`, () => {
    const trace = traceBaseCurve(compactRecipe(id));
    for (const point of trace.points) {
      assert.ok(Math.abs(point.x) <= 1.000001, `x ${point.x}`);
      assert.ok(Math.abs(point.y) <= 1.000001, `y ${point.y}`);
    }
  });
}

for (const id of PRESET_IDS) {
  test(`stroke count matches fold count for ${id}`, () => {
    const recipe = compactRecipe(id);
    const artwork = createArtwork(recipe);
    const expected = recipe.inkMode === 'riso' ? recipe.folds * 2 : recipe.folds;
    assert.equal(artwork.strokes.length, expected);
    assert.equal(new Set(artwork.strokes.map((stroke) => stroke.id)).size, expected);
  });
}

for (const id of PRESET_IDS) {
  test(`production metrics are positive and finite for ${id}`, () => {
    const artwork = createArtwork(compactRecipe(id));
    const metrics = measureArtwork(artwork);
    assert.equal(Number.isFinite(metrics.lengthMm), true);
    assert.ok(metrics.lengthMm > 0);
    assert.equal(Number.isInteger(metrics.selfIntersections), true);
    assert.ok(metrics.selfIntersections >= 0);
    assert.equal(metrics.penLifts, artwork.strokes.length - 1);
    assert.equal(metrics.pointCount, 768);
  });
}

test('zero damping keeps the normalized pendulum envelope constant', () => {
  const recipe = normalizeRecipe({
    ...DEFAULT_RECIPE,
    damping: [0, 0, 0, 0],
    samples: 768
  });
  const start = pendulumComponents(recipe, 0).envelope;
  const middle = pendulumComponents(recipe, 12.5).envelope;
  const end = pendulumComponents(recipe, 40).envelope;
  assert.equal(start, 1);
  assert.equal(middle, 1);
  assert.equal(end, 1);
});

test('higher damping converges more strongly than lower damping', () => {
  const base = normalizeRecipe({ ...DEFAULT_RECIPE, samples: 768 });
  const low = traceBaseCurve(normalizeRecipe({ ...base, damping: [0.002, 0.002, 0.002, 0.002] }));
  const high = traceBaseCurve(normalizeRecipe({ ...base, damping: [0.07, 0.07, 0.07, 0.07] }));
  assert.ok(high.endEnvelope < low.endEnvelope);
});

test('changing the seed changes deterministic micro phases', () => {
  const first = traceBaseCurve(normalizeRecipe({ ...compactRecipe('cathedral'), seed: 100 }));
  const second = traceBaseCurve(normalizeRecipe({ ...compactRecipe('cathedral'), seed: 101 }));
  assert.notEqual(first.points[200].x, second.points[200].x);
});

test('same seed reproduces the same micro phases', () => {
  const first = traceBaseCurve(normalizeRecipe({ ...compactRecipe('cathedral'), seed: 100 }));
  const second = traceBaseCurve(normalizeRecipe({ ...compactRecipe('cathedral'), seed: 100 }));
  assert.equal(first.points[200].x, second.points[200].x);
  assert.equal(first.points[200].y, second.points[200].y);
});

test('lateral rotary and guilloche modes produce distinct geometry', () => {
  const shared = compactRecipe('cathedral');
  const lateral = traceBaseCurve(normalizeRecipe({ ...shared, mode: 'lateral' }));
  const rotary = traceBaseCurve(normalizeRecipe({ ...shared, mode: 'rotary' }));
  const guilloche = traceBaseCurve(normalizeRecipe({ ...shared, mode: 'guilloche' }));
  const index = 350;
  assert.notEqual(lateral.points[index].x, rotary.points[index].x);
  assert.notEqual(rotary.points[index].x, guilloche.points[index].x);
  assert.notEqual(lateral.points[index].y, guilloche.points[index].y);
});

test('positive taper makes the final stroke narrower than the initial stroke', () => {
  const trace = traceBaseCurve(compactRecipe('cathedral'));
  assert.ok(trace.points[trace.points.length - 1].widthMm < trace.points[0].widthMm);
});

test('stroke widths never fall below the positive floor', () => {
  const trace = traceBaseCurve(compactRecipe('inkwave'));
  for (const point of trace.points) {
    assert.ok(point.widthMm >= 0.025);
  }
});

test('fold angles are spaced by tau divided by folds', () => {
  const recipe = normalizeRecipe({ ...compactRecipe('cathedral'), folds: 4, rotation: 0 });
  const artwork = createArtwork(recipe);
  for (let index = 0; index < 4; index += 1) {
    assert.ok(Math.abs(artwork.strokes[index].angleRadians - index * TAU / 4) < 1e-12);
  }
});

test('risograph mode doubles strokes and exposes exactly two layers', () => {
  const recipe = normalizeRecipe({ ...compactRecipe('cathedral'), inkMode: 'riso', folds: 3 });
  const artwork = createArtwork(recipe);
  assert.equal(artwork.strokes.length, 6);
  assert.deepEqual([...new Set(artwork.strokes.map((stroke) => stroke.layerIndex))].sort(), [0, 1]);
});

test('risograph companion layer is intentionally misregistered', () => {
  const recipe = normalizeRecipe({ ...compactRecipe('cathedral'), inkMode: 'riso', folds: 1 });
  const artwork = createArtwork(recipe);
  const first = artwork.strokes[0].points[300];
  const second = artwork.strokes[1].points[300];
  assert.notEqual(first.x, second.x);
  assert.ok(Math.hypot(first.x - second.x, first.y - second.y) < 0.03);
});

test('A4 portrait dimensions are exact millimeters', () => {
  const dimensions = paperDimensions(normalizeRecipe({ paper: 'a4', orientation: 'portrait' }));
  assert.equal(dimensions.widthMm, 210);
  assert.equal(dimensions.heightMm, 297);
});

test('A4 landscape dimensions swap exactly', () => {
  const dimensions = paperDimensions(normalizeRecipe({ paper: 'a4', orientation: 'landscape' }));
  assert.equal(dimensions.widthMm, 297);
  assert.equal(dimensions.heightMm, 210);
});

test('US Letter portrait dimensions are exact millimeters', () => {
  const dimensions = paperDimensions(normalizeRecipe({ paper: 'letter', orientation: 'portrait' }));
  assert.equal(dimensions.widthMm, 215.9);
  assert.equal(dimensions.heightMm, 279.4);
});

test('US Letter landscape dimensions swap exactly', () => {
  const dimensions = paperDimensions(normalizeRecipe({ paper: 'letter', orientation: 'landscape' }));
  assert.equal(dimensions.widthMm, 279.4);
  assert.equal(dimensions.heightMm, 215.9);
});

test('square paper remains square in both orientations', () => {
  const portrait = paperDimensions(normalizeRecipe({ paper: 'square', orientation: 'portrait' }));
  const landscape = paperDimensions(normalizeRecipe({ paper: 'square', orientation: 'landscape' }));
  assert.equal(portrait.widthMm, 254);
  assert.equal(portrait.heightMm, 254);
  assert.equal(landscape.widthMm, 254);
  assert.equal(landscape.heightMm, 254);
});

test('normalization clamps frequency ratios into the safe range', () => {
  const recipe = normalizeRecipe({ frequencies: [-20, 0, 12.5, 999] });
  assert.equal(recipe.frequencies[0], 0.25);
  assert.equal(recipe.frequencies[1], 0.25);
  assert.equal(recipe.frequencies[2], 12);
  assert.equal(recipe.frequencies[3], 12);
});

test('normalization keeps exactly four frequency entries', () => {
  const recipe = normalizeRecipe({ frequencies: [1] });
  assert.equal(recipe.frequencies.length, 4);
  assert.equal(recipe.frequencies[1], DEFAULT_RECIPE.frequencies[1]);
});

test('normalization wraps negative phases into positive radians', () => {
  const recipe = normalizeRecipe({ phases: [-Math.PI / 2, 0, TAU + 0.25, -TAU] });
  assert.ok(Math.abs(recipe.phases[0] - (TAU - Math.PI / 2)) < 1e-12);
  assert.equal(recipe.phases[1], 0);
  assert.ok(Math.abs(recipe.phases[2] - 0.25) < 1e-12);
  assert.equal(recipe.phases[3], 0);
});

test('normalization clamps folds to the supported symmetry range', () => {
  assert.equal(normalizeRecipe({ folds: 0 }).folds, 1);
  assert.equal(normalizeRecipe({ folds: 99 }).folds, 12);
  assert.equal(normalizeRecipe({ folds: 5.6 }).folds, 6);
});

test('normalization clamps sample count to deterministic bounds', () => {
  assert.equal(normalizeRecipe({ samples: 10 }).samples, 512);
  assert.equal(normalizeRecipe({ samples: 99999 }).samples, 16000);
  assert.equal(normalizeRecipe({ samples: 1000.4 }).samples, 1000);
});

test('normalization clamps damping and amplitudes', () => {
  const recipe = normalizeRecipe({ damping: [-1, 0.5, 0.02, 0.03], amplitudes: [0, 9, 1, 0.5] });
  assert.equal(recipe.damping[0], 0);
  assert.equal(recipe.damping[1], 0.12);
  assert.equal(recipe.amplitudes[0], 0.05);
  assert.equal(recipe.amplitudes[1], 1.25);
});

test('normalization clamps margins line width duration and taper', () => {
  const recipe = normalizeRecipe({ marginMm: 1, lineWidthMm: 90, duration: 999, taper: 4 });
  assert.equal(recipe.marginMm, 6);
  assert.equal(recipe.lineWidthMm, 1.2);
  assert.equal(recipe.duration, 90);
  assert.equal(recipe.taper, 0.95);
});

test('unknown enum values fall back to safe defaults', () => {
  const recipe = normalizeRecipe({ mode: 'orbit', paper: 'tabloid', orientation: 'diagonal', inkMode: 'glow' });
  assert.equal(recipe.mode, DEFAULT_RECIPE.mode);
  assert.equal(recipe.paper, DEFAULT_RECIPE.paper);
  assert.equal(recipe.orientation, DEFAULT_RECIPE.orientation);
  assert.equal(recipe.inkMode, DEFAULT_RECIPE.inkMode);
});

test('non printable names are removed deterministically', () => {
  const recipe = normalizeRecipe({ name: 'Bad\nName\tWith\x00Controls' });
  assert.equal(recipe.name.includes('\n'), false);
  assert.equal(recipe.name.includes('\x00'), false);
  assert.ok(recipe.name.length <= 48);
});

test('guilloche carrier parameters are clamped', () => {
  const recipe = normalizeRecipe({ guilloche: { baseRadius: 99, ringModulation: -1, waveMix: 99 } });
  assert.equal(recipe.guilloche.baseRadius, 0.82);
  assert.equal(recipe.guilloche.ringModulation, 0.02);
  assert.equal(recipe.guilloche.waveMix, 0.8);
});

test('invalid input object falls back to the complete default recipe', () => {
  const recipe = normalizeRecipe(null);
  assert.equal(recipe.mode, DEFAULT_RECIPE.mode);
  assert.equal(recipe.frequencies.length, 4);
  assert.equal(recipe.samples, DEFAULT_RECIPE.samples);
});

test('a straight open polyline has no self intersections', () => {
  assert.equal(countSelfIntersections([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }]), 0);
});

test('an x shaped polyline has one self intersection', () => {
  assert.equal(countSelfIntersections([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: 1, y: 0 }]), 1);
});

test('a closed rectangle path does not count its closure as a proper crossing', () => {
  assert.equal(countSelfIntersections([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: 0, y: 0 }]), 0);
});

test('collinear touching segments are not counted as proper crossings', () => {
  assert.equal(countSelfIntersections([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0.5, y: 0 }, { x: 2, y: 0 }]), 0);
});

test('artwork measurements are invariant when measured twice', () => {
  const artwork = createArtwork(compactRecipe('inkwave'));
  const first = measureArtwork(artwork);
  const second = measureArtwork(artwork);
  assert.deepEqual(first, second);
});

test('zero damping preserves the envelope at the valid lower boundary', () => {
  const recipe = normalizeRecipe({ ...compactRecipe('cathedral'), damping: [0, 0, 0, 0] });
  const trace = traceBaseCurve(recipe);
  assert.equal(trace.startEnvelope, 1);
  assert.equal(trace.endEnvelope, trace.startEnvelope);
});
