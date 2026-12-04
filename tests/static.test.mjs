import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

function readProjectFile(path) {
  return readFileSync(join(root, path), 'utf8');
}

function readBinary(path) {
  return readFileSync(join(root, path));
}

const requiredFiles = [
  'README.md',
  'index.html',
  'styles.css',
  'serve.mjs',
  'package.json',
  'INSTRUCTABLE_TUTORIAL.md',
  'src/harmonograph.js',
  'src/palette.js',
  'src/svg-export.js',
  'src/sha256.js',
  'src/fingerprint.js',
  'src/bookmark.js',
  'src/app.js',
  'tools/generate_assets.py',
  'tools/jsc-validation.mjs',
  'tools/jsc_node_harness.py',
  'tools/jsc-dom-smoke.mjs',
  'assets/instructables-hero.png',
  'assets/gallery-sheet.png'
];

for (const file of requiredFiles) {
  test(`required project file exists: ${file}`, () => {
    assert.equal(existsSync(join(root, file)), true);
  });
}

test('package uses the requested zero dependency test command', () => {
  const packageJson = JSON.parse(readProjectFile('package.json'));
  assert.equal(packageJson.scripts.test, 'node --test tests/*.test.mjs');
});

test('package has zero runtime dependencies', () => {
  const packageJson = JSON.parse(readProjectFile('package.json'));
  assert.deepEqual(packageJson.dependencies, {});
});

test('package has zero development dependencies', () => {
  const packageJson = JSON.parse(readProjectFile('package.json'));
  assert.deepEqual(packageJson.devDependencies, {});
});

test('package is an ES module package', () => {
  const packageJson = JSON.parse(readProjectFile('package.json'));
  assert.equal(packageJson.type, 'module');
});

const html = readProjectFile('index.html');
const css = readProjectFile('styles.css');
const app = readProjectFile('src/app.js');
const server = readProjectFile('serve.mjs');
const tutorial = readProjectFile('INSTRUCTABLE_TUTORIAL.md');
const readme = readProjectFile('README.md');

const cspMatch = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
test('HTML declares a Content Security Policy meta tag', () => {
  assert.ok(cspMatch);
});

const requiredCspDirectives = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "object-src 'none'",
  "connect-src 'none'",
  "font-src 'none'",
  "media-src 'none'",
  "worker-src 'none'",
  "base-uri 'none'",
  "form-action 'none'"
];

for (const directive of requiredCspDirectives) {
  test(`CSP includes ${directive}`, () => {
    assert.ok(cspMatch);
    assert.equal(cspMatch[1].includes(directive), true);
  });
}

test('meta CSP omits frame ancestors because browsers ignore it there', () => {
  assert.ok(cspMatch);
  assert.equal(cspMatch[1].includes('frame-ancestors'), false);
  assert.equal(server.includes('frame-ancestors \'none\''), true);
  assert.equal(server.includes('content-security-policy'), true);
});

test('HTML declares a local SVG favicon', () => {
  assert.equal(html.includes('<link rel="icon" type="image/svg+xml" href="./favicon.svg">'), true);
});

test('customized recipes replace the stale preset label', () => {
  assert.equal(app.includes('customOption.value = \'custom\''), true);
  assert.equal(app.includes("elements.presetSelect.value = 'custom'"), true);
  assert.equal(app.includes('PRESET_IDS.includes(elements.presetSelect.value)'), true);
});

test('judge demo status is protected from draw progress updates', () => {
  assert.equal(app.includes('state.demoActive = true'), true);
  assert.equal(app.includes('Demo running, ${remaining}s remaining'), true);
  assert.equal(app.includes('setRenderStatus(allPassed ?'), true);
});

test('local server reports the bound ephemeral port', () => {
  assert.equal(server.includes('server.address()?.port || port'), true);
});

test('headings stand without eyebrow or lede copy', () => {
  assert.equal(html.includes('class="eyebrow"'), false);
  assert.equal(html.includes('class="lede"'), false);
  assert.equal(css.includes('.eyebrow'), false);
  assert.equal(css.includes('.lede'), false);
});

test('HTML uses a module script from local source only', () => {
  assert.equal(html.includes('<script type="module" src="./src/app.js"></script>'), true);
  assert.equal(/<script(?![^>]*src=)/i.test(html), false);
});

test('HTML contains no inline style element or style attribute', () => {
  assert.equal(/<style/i.test(html), false);
  assert.equal(/\sstyle\s*=/i.test(html), false);
});

test('HTML contains no javascript URL or inline event handler', () => {
  assert.equal(/javascript:/i.test(html), false);
  assert.equal(/<[^>]+\son[a-z]+\s*=/i.test(html), false);
});

test('app source contains no innerHTML or outerHTML assignment', () => {
  assert.equal(app.includes('innerHTML'), false);
  assert.equal(app.includes('outerHTML'), false);
});

test('HTML and app source contain no CDN or external asset references', () => {
  const combined = `${html}\n${css}\n${app}`;
  assert.equal(/cdn\.|unpkg|jsdelivr|googleapis|cdnjs/i.test(combined), false);
});

test('HTML has document language and viewport metadata', () => {
  assert.equal(html.includes('<html lang="en">'), true);
  assert.equal(html.includes('name="viewport"'), true);
});

test('HTML has a keyboard skip link targeting the studio', () => {
  assert.equal(html.includes('class="skip-link" href="#studio"'), true);
  assert.equal(html.includes('id="studio"'), true);
});

test('main canvas is exposed as an image with an accessible label', () => {
  assert.equal(html.includes('role="img"'), true);
  assert.equal(html.includes('aria-label="Generated harmonograph artwork"'), true);
  assert.equal(html.includes('aria-describedby="canvas-help"'), true);
});

test('live status regions use aria-live', () => {
  assert.equal((html.match(/aria-live="polite"/g) || []).length >= 3, true);
});

test('gallery contains exactly six clickable preset cards', () => {
  assert.equal((html.match(/class="gallery-card"/g) || []).length, 6);
  assert.equal((html.match(/data-preset=/g) || []).length, 6);
});

test('static controls use explicit labels', () => {
  for (const id of ['preset-select', 'mode-select', 'paper-select', 'orientation-select', 'seed-input', 'palette-select', 'ink-mode-select']) {
    assert.equal(html.includes(`for="${id}"`), true, id);
  }
});

test('generated range controls are wrapped in labels and associated by id', () => {
  assert.equal(app.includes("document.createElement('label')"), true);
  assert.equal(app.includes('label.htmlFor = spec.id'), true);
  assert.equal(app.includes("input.type = 'range'"), true);
});

test('motion reduction is supported in CSS and JavaScript', () => {
  assert.equal(css.includes('prefers-reduced-motion'), true);
  assert.equal(app.includes('prefers-reduced-motion: reduce'), true);
});

test('self test battery accepts the valid undamped edge case', () => {
  assert.equal(app.includes('state.recipe.damping.every'), true);
  assert.equal(app.includes('artwork.endEnvelope === artwork.startEnvelope'), true);
});

test('judge demo button exists and uses type button', () => {
  assert.equal(html.includes('id="demo-run" type="button"'), true);
});

test('judge demo exposes an early cancel path and cleans its countdown', () => {
  assert.equal(app.includes("active ? 'Cancel judge demo' : 'Run 30s judge demo'"), true);
  assert.equal(app.includes('function cancelJudgeDemo()'), true);
  assert.equal(app.includes('window.clearInterval(state.demoCountdown)'), true);
  assert.equal(app.includes("setRenderStatus('Judge demo canceled. Press Run 30s judge demo to restart.', 6000)"), true);
});

test('shared bookmarks are reapplied when the hash changes in the same tab', () => {
  assert.equal(app.includes("window.addEventListener('hashchange'"), true);
  assert.equal(app.includes('loadRecipeFromHash(true)'), true);
  assert.equal(app.includes('setControlsFromRecipe()'), true);
  assert.equal(app.includes('renderMainCanvas(1)'), true);
});

test('export buttons exist for print SVG plotter SVG PNG and bookmark', () => {
  for (const id of ['export-svg', 'export-plotter-svg', 'export-png', 'copy-bookmark']) {
    assert.equal(html.includes(`id="${id}"`), true, id);
  }
});

test('self test section is keyboard operable and uses an ordered list', () => {
  assert.equal(html.includes('id="run-self-tests" type="button"'), true);
  assert.equal(html.includes('<ol id="self-test-list"'), true);
});

test('CSS includes visible keyboard focus styling', () => {
  assert.equal(css.includes(':focus-visible'), true);
});

test('CSS uses local system font stacks only', () => {
  assert.equal(css.includes('@font-face'), false);
  assert.equal(css.includes('@import'), false);
});

test('server protects against document root traversal', () => {
  assert.equal(server.includes('filePath !== root'), true);
  assert.equal(server.includes('root + sep'), true);
});

test('server binds only to the loopback interface', () => {
  assert.equal(server.includes("server.listen(port, '127.0.0.1'"), true);
});

test('narrow phones receive a fitted hero title size', () => {
  const mobileStart = css.indexOf('@media (max-width: 620px)');
  const reducedMotionStart = css.indexOf('@media (prefers-reduced-motion: reduce)');
  assert.notEqual(mobileStart, -1);
  assert.notEqual(reducedMotionStart, -1);
  const mobileCss = css.slice(mobileStart, reducedMotionStart);
  assert.match(mobileCss, /h1\s*\{[^}]*font-size:\s*clamp\(2\.45rem,\s*12\.5vw,\s*3\.4rem\)/);
});

test('server uses zero external dependencies and node core modules', () => {
  assert.equal(server.includes("from 'node:http'"), true);
  assert.equal(server.includes("from 'node:fs/promises'"), true);
  assert.equal(/from ['"](?!node:)/.test(server), false);
});

const hygieneFiles = [
  'README.md',
  'index.html',
  'styles.css',
  'serve.mjs',
  'package.json',
  'INSTRUCTABLE_TUTORIAL.md',
  'src/harmonograph.js',
  'src/palette.js',
  'src/svg-export.js',
  'src/sha256.js',
  'src/fingerprint.js',
  'src/bookmark.js',
  'src/app.js',
  'tools/generate_assets.py',
  'tools/jsc-validation.mjs',
  'tools/jsc_node_harness.py',
  'tools/jsc-dom-smoke.mjs',
  'tests/harmonograph.test.mjs',
  'tests/svg-bookmark.test.mjs',
  'tests/static.test.mjs'
];

for (const file of hygieneFiles) {
  test(`typographic hygiene: no en or em dashes in ${file}`, () => {
    const text = readProjectFile(file);
    assert.equal(/[\u2013\u2014]/.test(text), false);
  });
}

for (const file of hygieneFiles) {
  test(`typographic hygiene: no emoji in ${file}`, () => {
    const text = readProjectFile(file);
    assert.equal(/[\u{1f300}-\u{1faff}\u{2600}-\u{27bf}]/u.test(text), false);
  });
}

test('README documents the exact test command and digital-only honesty boundary', () => {
  assert.equal(readme.includes('node --test tests/*.test.mjs'), true);
  assert.equal(readme.includes('generated digital previews, not photographs of physical objects'), true);
  assert.equal(readme.includes('no claim that a physical print, pen plot, laser engraving, laser cut, vinyl cut, or other fabricated object has been produced or tested'), true);
});

test('README accurately scopes the direct studio controls', () => {
  assert.equal(readme.includes('four damping coefficients, duration, taper, symmetry folds'), true);
  assert.equal(readme.includes('amplitudes, duration, samples'), false);
});

test('tutorial includes the required live demo placeholder', () => {
  assert.equal(tutorial.includes('https://aariv.xyz/lissajous-loom/'), true);
});

test('tutorial uses the corrected Art and Sculpture operational deadline', () => {
  assert.equal(tutorial.includes('Instructables Art and Sculpture Contest'), true);
  assert.equal(tutorial.includes('operational deadline December 21, 2026 at 11:59 PM PT'), true);
  assert.equal(tutorial.includes('closes January 4, 2027'), false);
});

test('tutorial explains harmonograph physics', () => {
  assert.equal(tutorial.includes('x(t) = A1 sin(2 pi f1 t + p1) exp(-d1 t)'), true);
  assert.equal(tutorial.includes('four pendulum channels'), true);
});

test('tutorial covers print SVG plotter SVG and PNG export', () => {
  assert.equal(tutorial.includes('Export the print SVG'), true);
  assert.equal(tutorial.includes('Export the plotter SVG'), true);
  assert.equal(tutorial.includes('Export a high resolution PNG'), true);
});

test('tutorial covers framing printing plotting vinyl and laser safety', () => {
  for (const phrase of ['Inkjet printing', 'Pen plotting', 'Vinyl cutting', 'Laser engraving', 'Print and frame well']) {
    assert.equal(tutorial.includes(phrase), true, phrase);
  }
});

test('tutorial includes an honest AI tool disclosure', () => {
  assert.equal(tutorial.includes('Honest AI tool disclosure'), true);
  assert.equal(tutorial.includes('AI assistance was used as a programming and drafting assistant'), true);
});

test('tutorial does not claim completed physical fabrication', () => {
  assert.equal(tutorial.includes('does not claim that a physical laser cut or plotted object was produced'), true);
});

test('tutorial avoids paste ready first person promotional prose', () => {
  assert.equal(/Suggested Instructables cover text|paste[ -]ready/i.test(tutorial), false);
  assert.equal(/I built|I reviewed|I did not/i.test(tutorial), false);
});

test('python asset generator uses only standard library imports', () => {
  const python = readProjectFile('tools/generate_assets.py');
  const imports = python.split('\n').filter((line) => line.startsWith('import ') || line.startsWith('from '));
  assert.deepEqual(imports, ['import math', 'import os', 'import struct', 'import zlib']);
});

function pngDimensions(path) {
  const data = readBinary(path);
  assert.deepEqual([...data.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(data.toString('ascii', 12, 16), 'IHDR');
  return {
    width: data.readUInt32BE(16),
    height: data.readUInt32BE(20),
    bitDepth: data[24],
    colorType: data[25]
  };
}

test('hero PNG has valid signature and exact 1600 by 900 dimensions', () => {
  assert.deepEqual(pngDimensions('assets/instructables-hero.png'), { width: 1600, height: 900, bitDepth: 8, colorType: 2 });
});

test('gallery PNG has valid signature and exact 1600 by 1000 dimensions', () => {
  assert.deepEqual(pngDimensions('assets/gallery-sheet.png'), { width: 1600, height: 1000, bitDepth: 8, colorType: 2 });
});

test('source tree contains no package lock implying hidden dependencies', () => {
  assert.equal(existsSync(join(root, 'package-lock.json')), false);
  assert.equal(existsSync(join(root, 'node_modules')), false);
});
