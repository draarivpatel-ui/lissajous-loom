import test from 'node:test';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { PRESET_IDS, TAU, normalizeRecipe, paperDimensions, presetRecipe } from '../src/harmonograph.js';
import { buildSvg, centerlinePath, escapeXml, formatNumber, svgByteLength, svgContainsOnlyFiniteNumbers, taperedOutlinePath } from '../src/svg-export.js';
import { decodeBookmark, encodeBookmark, isValidBookmark, base64UrlToBytes, bytesToBase64Url } from '../src/bookmark.js';
import { canonicalRecipeString, fingerprintRecipe, stableStringify } from '../src/fingerprint.js';
import { sha256Hex } from '../src/sha256.js';

function compactRecipe(id) {
  const recipe = presetRecipe(id);
  recipe.samples = 768;
  return normalizeRecipe(recipe);
}

function payloadObject(recipe = compactRecipe('cathedral')) {
  const payload = encodeBookmark(recipe).slice(4);
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
}

function bookmarkFromPayload(payload) {
  return `#ll=${Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')}`;
}

function mutatedPayload(mutator) {
  const payload = payloadObject();
  mutator(payload);
  return bookmarkFromPayload(payload);
}

test('SHA-256 empty string known answer', () => {
  assert.equal(sha256Hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
});

test('SHA-256 abc known answer', () => {
  assert.equal(sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('SHA-256 multi block ASCII known answer', () => {
  assert.equal(
    sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
  );
});

test('SHA-256 single zero byte known answer', () => {
  assert.equal(sha256Hex(Uint8Array.from([0])), '6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d');
});

test('stable stringify sorts object keys recursively', () => {
  const first = stableStringify({ z: 1, a: { d: 2, b: 3 } });
  const second = stableStringify({ a: { b: 3, d: 2 }, z: 1 });
  assert.equal(first, second);
  assert.equal(first, '{"a":{"b":3,"d":2},"z":1}');
});

test('recipe fingerprint is deterministic', () => {
  const recipe = compactRecipe('cathedral');
  assert.equal(fingerprintRecipe(recipe), fingerprintRecipe(recipe));
  assert.match(fingerprintRecipe(recipe), /^[0-9a-f]{64}$/);
});

test('recipe fingerprint ignores display name but not physics', () => {
  const recipe = compactRecipe('cathedral');
  const renamed = normalizeRecipe({ ...recipe, name: 'A different display title' });
  const changed = normalizeRecipe({ ...recipe, seed: recipe.seed + 1 });
  assert.equal(fingerprintRecipe(renamed), fingerprintRecipe(recipe));
  assert.notEqual(fingerprintRecipe(changed), fingerprintRecipe(recipe));
});

test('canonical recipe string is stable across object key order', () => {
  const recipe = compactRecipe('copper');
  const reordered = {
    rotation: recipe.rotation,
    seed: recipe.seed,
    frequencies: recipe.frequencies,
    phases: recipe.phases,
    damping: recipe.damping,
    amplitudes: recipe.amplitudes,
    mode: recipe.mode,
    duration: recipe.duration,
    samples: recipe.samples,
    taper: recipe.taper,
    folds: recipe.folds,
    paper: recipe.paper,
    orientation: recipe.orientation,
    marginMm: recipe.marginMm,
    lineWidthMm: recipe.lineWidthMm,
    palette: recipe.palette,
    inkMode: recipe.inkMode,
    guilloche: recipe.guilloche,
    name: recipe.name
  };
  assert.equal(canonicalRecipeString(reordered), canonicalRecipeString(recipe));
});

for (const id of PRESET_IDS) {
  test(`bookmark round trip preserves deterministic fingerprint for ${id}`, () => {
    const recipe = compactRecipe(id);
    const bookmark = encodeBookmark(recipe);
    const restored = decodeBookmark(bookmark);
    assert.equal(fingerprintRecipe(restored), fingerprintRecipe(recipe));
    assert.equal(restored.samples, recipe.samples);
    assert.equal(restored.folds, recipe.folds);
  });
}

test('bookmark uses required prefix and canonical base64url alphabet', () => {
  const bookmark = encodeBookmark(compactRecipe('cathedral'));
  assert.equal(bookmark.startsWith('#ll='), true);
  assert.match(bookmark.slice(4), /^[A-Za-z0-9_-]+$/);
  assert.equal(bookmark.slice(4).includes('+'), false);
  assert.equal(bookmark.slice(4).includes('/'), false);
  assert.equal(bookmark.slice(4).includes('='), false);
});

test('bookmark decoder accepts a full URL fragment', () => {
  const recipe = compactRecipe('botanical');
  const bookmark = encodeBookmark(recipe);
  const restored = decodeBookmark(`https://example.invalid/studio/${bookmark}`);
  assert.equal(fingerprintRecipe(restored), fingerprintRecipe(recipe));
});

test('bookmark validator agrees with decoder for a valid payload', () => {
  const bookmark = encodeBookmark(compactRecipe('starlight'));
  assert.equal(isValidBookmark(bookmark), true);
});

test('base64url byte codec round trips exact byte values', () => {
  const bytes = Uint8Array.from([0, 1, 2, 3, 250, 251, 252, 253, 254, 255]);
  assert.deepEqual([...base64UrlToBytes(bytesToBase64Url(bytes))], [...bytes]);
});

const hostileBookmarks = [
  ['empty string', () => ''],
  ['marker only', () => '#ll='],
  ['whitespace payload', () => '#ll=abcd efgh'],
  ['overlong payload', () => `#ll=${'A'.repeat(1201)}`],
  ['invalid character', () => '#ll=abcd%'],
  ['impossible base64 length', () => '#ll=A'],
  ['non zero padding bits', () => '#ll=AB'],
  ['object rather than array', () => bookmarkFromPayload({ version: 1 })],
  ['short array schema', () => mutatedPayload((payload) => payload.pop())],
  ['extra array schema entry', () => mutatedPayload((payload) => payload.push('extra'))],
  ['unsupported version', () => mutatedPayload((payload) => {
    payload[0] = 2;
  })],
  ['negative seed', () => mutatedPayload((payload) => {
    payload[1] = -1;
  })],
  ['fractional seed', () => mutatedPayload((payload) => {
    payload[1] = 4.5;
  })],
  ['negative mode enum', () => mutatedPayload((payload) => {
    payload[2] = -1;
  })],
  ['large mode enum', () => mutatedPayload((payload) => {
    payload[2] = 99;
  })],
  ['short frequency array', () => mutatedPayload((payload) => {
    payload[3] = [1, 2, 3];
  })],
  ['low frequency', () => mutatedPayload((payload) => {
    payload[3][0] = 0.1;
  })],
  ['high frequency', () => mutatedPayload((payload) => {
    payload[3][0] = 12.1;
  })],
  ['negative phase', () => mutatedPayload((payload) => {
    payload[4][0] = -0.01;
  })],
  ['phase above tau', () => mutatedPayload((payload) => {
    payload[4][0] = TAU + 0.01;
  })],
  ['negative damping', () => mutatedPayload((payload) => {
    payload[5][0] = -0.001;
  })],
  ['high damping', () => mutatedPayload((payload) => {
    payload[5][0] = 0.121;
  })],
  ['low amplitude', () => mutatedPayload((payload) => {
    payload[6][0] = 0.01;
  })],
  ['duration too short', () => mutatedPayload((payload) => {
    payload[7] = 7.99;
  })],
  ['duration too long', () => mutatedPayload((payload) => {
    payload[7] = 90.01;
  })],
  ['samples too low', () => mutatedPayload((payload) => {
    payload[8] = 511;
  })],
  ['samples fractional', () => mutatedPayload((payload) => {
    payload[8] = 768.2;
  })],
  ['taper above range', () => mutatedPayload((payload) => {
    payload[9] = 0.96;
  })],
  ['zero folds', () => mutatedPayload((payload) => {
    payload[10] = 0;
  })],
  ['too many folds', () => mutatedPayload((payload) => {
    payload[10] = 13;
  })],
  ['invalid paper enum', () => mutatedPayload((payload) => {
    payload[11] = 12;
  })],
  ['invalid orientation enum', () => mutatedPayload((payload) => {
    payload[12] = -1;
  })],
  ['small margin', () => mutatedPayload((payload) => {
    payload[13] = 5.9;
  })],
  ['thin line width', () => mutatedPayload((payload) => {
    payload[14] = 0.07;
  })],
  ['unknown palette', () => mutatedPayload((payload) => {
    payload[15] = 'hostile';
  })],
  ['invalid ink enum', () => mutatedPayload((payload) => {
    payload[16] = 9;
  })],
  ['rotation above range', () => mutatedPayload((payload) => {
    payload[17] = 360.01;
  })],
  ['guilloche array too short', () => mutatedPayload((payload) => {
    payload[18] = [0.5, 0.2];
  })],
  ['guilloche radius too low', () => mutatedPayload((payload) => {
    payload[18][0] = 0.2;
  })],
  ['unicode recipe name', () => mutatedPayload((payload) => {
    payload[19] = 'bad\u00e9 unicode';
  })],
  ['overlong recipe name', () => mutatedPayload((payload) => {
    payload[19] = 'x'.repeat(49);
  })]
];

for (const [name, makeBookmark] of hostileBookmarks) {
  test(`hostile bookmark rejected: ${name}`, () => {
    assert.throws(() => decodeBookmark(makeBookmark()));
    assert.equal(isValidBookmark(makeBookmark()), false);
  });
}

test('formatNumber emits deterministic decimal coordinates', () => {
  assert.equal(formatNumber(12.3), '12.3');
  assert.equal(formatNumber(-0), '0');
  assert.equal(formatNumber(1.23456, 3), '1.235');
  assert.throws(() => formatNumber(Number.NaN));
});

test('escapeXml escapes all XML sensitive characters', () => {
  assert.equal(escapeXml('<a&"b\'>'), '&lt;a&amp;&quot;b&apos;&gt;');
});

test('centerline path starts with move and remains open', () => {
  const path = centerlinePath([
    { x: 0, y: 0, widthMm: 0.2 },
    { x: 0.5, y: 0.5, widthMm: 0.2 }
  ], { cx: 10, cy: 10, scale: 10 });
  assert.equal(path.startsWith('M10 10L15 15'), true);
  assert.equal(path.includes('Z'), false);
});

test('tapered outline path is closed', () => {
  const path = taperedOutlinePath([
    { x: 0, y: 0, widthMm: 0.2 },
    { x: 0.5, y: 0.5, widthMm: 0.2 },
    { x: 1, y: 0, widthMm: 0.2 }
  ], { cx: 10, cy: 10, scale: 10 });
  assert.equal(path.startsWith('M'), true);
  assert.equal(path.endsWith('Z'), true);
});

const dimensionCases = [
  ['a4', 'portrait', '210', '297'],
  ['a4', 'landscape', '297', '210'],
  ['letter', 'portrait', '215.9', '279.4'],
  ['letter', 'landscape', '279.4', '215.9'],
  ['square', 'portrait', '254', '254'],
  ['square', 'landscape', '254', '254']
];

for (const [paper, orientation, width, height] of dimensionCases) {
  test(`SVG exact millimeter dimensions for ${paper} ${orientation}`, () => {
    const recipe = normalizeRecipe({ ...compactRecipe('cathedral'), paper, orientation });
    const svg = buildSvg(recipe);
    assert.equal(svg.includes(`width="${width}mm"`), true);
    assert.equal(svg.includes(`height="${height}mm"`), true);
    assert.equal(svg.includes(`viewBox="0 0 ${width} ${height}"`), true);
  });
}

test('print SVG is deterministic byte for byte', () => {
  const recipe = compactRecipe('cathedral');
  assert.equal(buildSvg(recipe), buildSvg(recipe));
});

test('print SVG contains XML namespace title description and paper rectangle', () => {
  const svg = buildSvg(compactRecipe('cathedral'));
  assert.equal(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), true);
  assert.equal(svg.includes('xmlns="http://www.w3.org/2000/svg"'), true);
  assert.equal(svg.includes('<title id="ll-title">'), true);
  assert.equal(svg.includes('<desc id="ll-desc">'), true);
  assert.equal(svg.includes('<rect width='), true);
});

test('print SVG uses closed tapered outline paths', () => {
  const svg = buildSvg(compactRecipe('cathedral'));
  const pathCount = (svg.match(/<path id="fold-/g) || []).length;
  const closedCount = (svg.match(/Z"\/>/g) || []).length;
  assert.ok(pathCount > 0);
  assert.equal(closedCount, pathCount);
});

test('print SVG numeric stream is finite and uses no scientific notation', () => {
  const svg = buildSvg(compactRecipe('copper'));
  assert.equal(svgContainsOnlyFiniteNumbers(svg), true);
  assert.equal(/NaN|Infinity|e[+-][0-9]/i.test(svg), false);
});

test('print SVG coordinates stay inside the physical page', () => {
  const recipe = compactRecipe('cathedral');
  const dimensions = paperDimensions(recipe);
  const svg = buildSvg(recipe);
  const pathMatch = svg.match(/<path id="fold-0-layer-0-outline"[^>]*\sd="([^"]+)"/);
  assert.ok(pathMatch);
  const numbers = pathMatch[1].match(/-?(?:\d+\.?\d*|\.\d+)/g).map(Number);
  assert.equal(numbers.length % 2, 0);
  for (let index = 0; index < numbers.length; index += 2) {
    assert.ok(numbers[index] >= -0.01, `x low ${numbers[index]}`);
    assert.ok(numbers[index] <= dimensions.widthMm + 0.01, `x high ${numbers[index]}`);
    assert.ok(numbers[index + 1] >= -0.01, `y low ${numbers[index + 1]}`);
    assert.ok(numbers[index + 1] <= dimensions.heightMm + 0.01, `y high ${numbers[index + 1]}`);
  }
});

test('plotter SVG has no filled tapered outline group or paper rectangle', () => {
  const svg = buildSvg(compactRecipe('cathedral'), { plotterOnly: true });
  assert.equal(svg.includes('id="tapered-ink"'), false);
  assert.equal(svg.includes('<rect '), false);
  assert.equal(svg.includes('id="plotter-centerlines"'), true);
});

test('plotter SVG paths are single stroke open centerlines', () => {
  const svg = buildSvg(compactRecipe('cathedral'), { plotterOnly: true });
  assert.equal(svg.includes('fill="none"'), true);
  assert.equal(svg.includes('stroke-linecap="round"'), true);
  assert.equal(svg.includes('stroke-linejoin="round"'), true);
  const pathData = [...svg.matchAll(/<path id="fold-[^"]+"[^>]*\sd="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(pathData.length > 0);
  for (const data of pathData) {
    assert.equal(data.includes('Z'), false);
    assert.equal(data.startsWith('M'), true);
  }
});

test('risograph SVG emits doubled layer path count', () => {
  const recipe = normalizeRecipe({ ...compactRecipe('cathedral'), inkMode: 'riso', folds: 2 });
  const svg = buildSvg(recipe);
  const pathCount = (svg.match(/<path id="fold-/g) || []).length;
  assert.equal(pathCount, 4);
  assert.equal(svg.includes('layer-1-outline'), true);
});

test('svg byte length matches UTF-8 byte count', () => {
  const svg = buildSvg(compactRecipe('inkwave'));
  assert.equal(svgByteLength(svg), Buffer.byteLength(svg, 'utf8'));
});

test('all numeric path tokens parse as finite numbers', () => {
  const svg = buildSvg(compactRecipe('botanical'));
  const pathData = [...svg.matchAll(/\sd="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(pathData.length > 0);
  for (const data of pathData) {
    const tokens = data.match(/-?(?:\d+\.?\d*|\.\d+)/g) || [];
    assert.ok(tokens.length > 0);
    for (const token of tokens) {
      assert.equal(Number.isFinite(Number(token)), true);
    }
  }
});
