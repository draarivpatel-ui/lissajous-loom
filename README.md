# LissajousLoom

LissajousLoom is a zero dependency, offline browser studio for deterministic harmonograph generative art. It simulates four damped pendulum channels, renders Lissajous and guilloche compositions in the browser, and exports exact millimeter vector files for printing or pen plotting.

## Status and honesty boundary

This repository contains procedural digital artwork and software only. The included PNGs are generated digital previews, not photographs of physical objects. There is no claim that a physical print, pen plot, laser engraving, laser cut, vinyl cut, or other fabricated object has been produced or tested. `INSTRUCTABLE_TUTORIAL.md` is fabrication guidance for the reader, not evidence of completed fabrication. This repository does not upload, publish, deploy, register, or submit anything.

## What is included

- An offline interactive studio in `index.html`, `styles.css`, and `src/app.js`.
- Lateral harmonograph, rotary harmonograph, and Lissajous guilloche modes.
- Six seeded presets: Cathedral Rose, Copper Guilloche, Solar Astrolabe, Ink Wave, Starlight Knot, and Botanical Spirals.
- Independent controls for four frequency ratios, four phase offsets, four damping coefficients, duration, taper, symmetry folds, rotation, paper, margins, line width, palette, ink mode, and guilloche carrier parameters.
- A4, US Letter, and square paper geometry in exact millimeters, with portrait and landscape orientation.
- Print SVG export using closed tapered ink outlines.
- Plotter SVG export using open single stroke centerlines with round joins and caps.
- High resolution PNG export rendered locally by the browser.
- Share bookmarks using the local `#ll=` base64url recipe codec.
- A zero dependency SHA-256 recipe fingerprint and deterministic production metrics.
- A strict offline Content Security Policy and an optional loopback-only static server.

## Math model

The lateral harmonograph position is the normalized sum of two damped sine channels per axis:

```text
x(t) = (A1 sin(2 pi f1 t + p1) exp(-d1 t) + A2 sin(2 pi f2 t + p2) exp(-d2 t)) / norm
y(t) = (A3 sin(2 pi f3 t + p3) exp(-d3 t) + A4 sin(2 pi f4 t + p4) exp(-d4 t)) / norm
```

`norm` is the sum of the four absolute amplitudes. Small deterministic seed-dependent phase offsets make different seeds reproducibly distinct. Rotary mode rotates the lateral position over time. Guilloche mode uses the pendulum signal to modulate the radius and angle of a rosette carrier. Symmetry folds rotate copies of the base curve around the page center.

## Requirements

- Node.js 18 or newer for the optional local server and test suite.
- A modern browser for the studio itself.
- No npm install is required. Runtime and development dependency lists are empty.

## Run locally

```sh
npm run serve
```

Then open `http://localhost:4173/`. The server binds only to `127.0.0.1`, serves files from this project folder, sends a restrictive Content Security Policy, and permits no network connections from the page.

Do not open `index.html` through a `file://` address. Browsers can block ES module scripts on local file pages. If Node is unavailable, `python3 -m http.server 8000` is an acceptable local static-server fallback, as described in `INSTRUCTABLE_TUTORIAL.md`.

## Test

```sh
npm test
```

Equivalent direct command:

```sh
node --test tests/*.test.mjs
```

The suite covers deterministic four pendulum physics, damping edge cases, geometry bounds, production metrics, exact paper dimensions, print and plotter SVG structure, finite numeric streams, bookmark round trips, hostile bookmark rejection, SHA-256 known answers, static security and privacy constraints, accessibility structure, mobile CSS rules, tutorial honesty boundaries, zero dependencies, and generated PNG dimensions.

## Repository layout

```text
index.html                  offline interactive studio shell
styles.css                  responsive presentation and reduced-motion support
serve.mjs                   optional loopback-only zero dependency static server
src/harmonograph.js         pendulum math, normalization, tracing, symmetry, and metrics
src/palette.js              local print-oriented color system
src/svg-export.js           exact millimeter print SVG and plotter SVG generation
src/bookmark.js             validated #ll= share-bookmark codec
src/sha256.js               zero dependency SHA-256 implementation
src/fingerprint.js          canonical recipe serialization and fingerprinting
src/app.js                  browser interface, animation, demo, exports, and self tests
tests/                      node:test suite
tools/                      asset generation and JavaScriptCore validation helpers
assets/                     generated digital preview images
docs/                       generated documentation screenshots
INSTRUCTABLE_TUTORIAL.md    detailed reader-facing tutorial draft
```

## Export boundary

The vector and raster exports are production files prepared for downstream tools. They are not proof that downstream fabrication occurred. Any physical print, plot, cut, engraving, material choice, machine setting, or safety validation must be performed and documented separately before being claimed.
