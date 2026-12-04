# LissajousLoom: Four Pendulum Harmonograph Art You Can Print, Plot, or Engrave

**Contest entry type:** Instructables Art and Sculpture Contest, `$500` digital gift card, operational deadline December 21, 2026 at 11:59 PM PT  
**Live demo placeholder:** [https://aariv.xyz/lissajous-loom/](https://aariv.xyz/lissajous-loom/)  
**Project files:** this folder contains the offline web studio, vector exporter, procedural artwork, and test suite.

![LissajousLoom hero artwork](assets/instructables-hero.png)

## What you will make

LissajousLoom is a browser based generative art and vector export studio. It simulates a damped four pendulum harmonograph, renders the resulting Lissajous and guilloche curves as crisp artwork, and exports production files you can take to a printer, pen plotter, vinyl cutter, or laser engraver.

This tutorial does not claim that a physical laser cut or plotted object was produced. Instead, it gives you a complete, honest, reproducible digital workflow plus exact millimeter vector SVG geometry prepared for printing, pen plotters, laser cutters, and risograph-oriented layer experiments. You can run the studio offline, design your own composition, and fabricate it with the equipment you have access to.

By the end you will have:

1. A finished harmonograph art print design.
2. A print ready SVG with exact millimeter dimensions.
3. A single stroke SVG with exact millimeter vector geometry prepared for pen plotters.
4. A high resolution PNG for print or contest documentation.
5. A shareable recipe bookmark with a deterministic SHA-256 fingerprint.

## Supplies

### Required

- A computer with a modern browser.
- The LissajousLoom project folder, extracted from the attached `lissajous-loom-source.zip` or copied from the project repository.
- No internet connection after the files are present.
- No npm install, external fonts, external scripts, or cloud service.

### Optional production tools

- A pen plotter with a fine liner or archival pigment pen.
- An inkjet or giclee printer that can use heavyweight paper.
- A vinyl cutter for stencil or adhesive vinyl interpretations.
- A laser engraver or laser cutter with appropriate ventilation and material safety training.
- A4, US Letter, or square paper stock.
- A frame with a museum style mat.

### Suggested materials

- 250 to 350 gsm cotton rag paper for inkjet printing.
- 160 to 220 gsm smooth Bristol for pen plotting.
- Archival black, sepia, blue, or red pigment pens.
- Acid free mat board and backing.

## Step 1: Understand the harmonograph idea

A harmonograph is a drawing machine powered by pendulums. In a classic lateral harmonograph, one or more pendulums move a pen while another pendulum system moves the paper. The pen position is the sum of decaying sine waves.

LissajousLoom uses four pendulum channels:

- `f1` and `f2` feed the x axis lateral motion.
- `f3` and `f4` feed the y axis lateral motion.
- `p1` through `p4` shift the phase of each pendulum.
- `d1` through `d4` control exponential damping.
- The amplitudes control how strongly each pendulum contributes.

The simplified lateral equations are:

```text
x(t) = A1 sin(2 pi f1 t + p1) exp(-d1 t) + A2 sin(2 pi f2 t + p2) exp(-d2 t)
y(t) = A3 sin(2 pi f3 t + p3) exp(-d3 t) + A4 sin(2 pi f4 t + p4) exp(-d4 t)
```

The rotary mode rotates that lateral motion slowly, like a turning harmonograph table. The guilloche mode uses one pendulum pair as a radial modulation and the other pair as angular modulation, creating rosette patterns related to banknote engraving.

Because damping is exponential, the line starts energetic and gradually settles. This is what gives the artwork its hand made but mathematically ordered character.

## Step 2: Run the offline studio

Run a local static server from inside the project folder. If Node is available, use this command.

```bash
node serve.mjs
```

If Node is not available but Python 3 is, use this command.

```bash
python3 -m http.server 8000
```

Then open the printed local address, or `http://localhost:8000` when using the Python server. The application is static once served. It has a strict offline Content Security Policy and does not make network calls.

Do not open `index.html` directly through a `file://` address. Chrome and Edge block ES module scripts on local file pages, so the studio can appear without its simulation or controls. Node is only used for the optional local server and test suite.

## Step 3: Run the judge demo

Press **Run 30s judge demo**. The demo cycles through four signature presets:

1. Cathedral Rose
2. Copper Guilloche
3. Solar Astrolabe
4. Starlight Knot

The proof panel updates live with:

- Total curve length in millimeters.
- Estimated self intersection count.
- Pen lift count.
- Print SVG byte count.
- SHA-256 recipe fingerprint.

The demo also runs the in page deterministic self test battery. These checks confirm that the physics is repeatable, the SVG dimensions are exact, the bookmark codec round trips, hostile bookmark input is rejected, and exported numeric streams contain no NaN or Infinity values.

## Step 4: Choose a seeded preset

Use the preset menu or click one of the six gallery cards:

- **Cathedral Rose:** a six fold rotary rose with mineral color.
- **Copper Guilloche:** a landscape banknote inspired rosette.
- **Solar Astrolabe:** an eight fold square astronomical diagram.
- **Ink Wave:** a restrained single pen lateral study.
- **Starlight Knot:** a five fold jewel colored knot.
- **Botanical Spirals:** a three fold green guilloche with leaf like rhythm.

Every preset is deterministic. The same seed, frequency ratios, phases, damping, stroke taper, symmetry count, paper, and ink settings always produce the same geometry.

![Six piece harmonograph gallery](assets/gallery-sheet.png)

## Step 5: Design your own print

Start with a preset, then adjust the controls slowly.

### Frequency ratios

Frequency ratios control the large structure.

- Simple integer relationships often make calm closed forms.
- Near integer relationships create slow beats and asymmetry.
- Larger ratios add fine inner detail.

Try changing only `f1` or `f2` first. Small changes can radically alter the composition.

### Phase offsets

Phases rotate or shear the figure without changing its basic rhythm. If two frequency ratios produce a strong shape but the composition feels crowded, adjust `p1` and `p3` before changing anything else.

### Damping coefficients

Damping controls how quickly pendulum energy fades.

- Low damping produces long dense drawings.
- High damping produces open drawings with a visible quiet center.
- Unequal damping creates directional motion and tapering energy.

### Stroke taper

Stroke taper narrows the simulated stroke as time progresses. In the print SVG, the centerline becomes a closed tapered outline. This gives a print-like ink swelling effect while still preserving a separate plotter friendly centerline export.

### Symmetry folds

Symmetry folds rotate copies of the base curve around the center. Use:

- `1` for guilloche or lateral drawings that already feel complete.
- `3` or `5` for organic knots.
- `6` or `8` for rose, tile, or astrolabe structures.

### Paper and margins

Choose A4, US Letter, or square. The SVG uses exact millimeter dimensions. Margins are part of the deterministic recipe, so a shared bookmark reproduces the same printable composition.

## Step 6: Choose an ink system

The palettes are generated in OKLCH and compressed into the printable sRGB gamut. This keeps hue relationships perceptually smooth while avoiding impossible colors.

### Print color mode

Use this mode for inkjet printing and rich layered compositions. Colors follow the curve as it evolves over time.

### Single pen monochrome mode

Use this mode when plotting with one pen or when laser engraving. It removes color decisions and focuses attention on line structure.

### Risograph 2 layer separation mode

This mode creates two slightly misregistered deterministic layers and assigns them to two high chroma print colors. It is inspired by CMYK and risograph production, but it is not a literal CMYK color separation. Use it when you want a handmade print shop feel.

## Step 7: Inspect proof metrics

Before exporting, inspect the metrics panel.

- **Curve length** estimates how much physical line a pen plotter must draw. Very long curves can take hours.
- **Self intersections** estimates visual density. High values can be beautiful on screen but may fill in when plotted with a thick pen.
- **Pen lifts** counts breaks between continuous strokes. Symmetry folds and riso layers increase this count.
- **SVG bytes** gives a quick production complexity signal.
- **SHA-256 fingerprint** uniquely identifies the canonical recipe. Record it in your project notes.

If a plotter drawing looks too dense, reduce duration, increase damping, use fewer folds, or use a thinner pen.

## Step 8: Export the print SVG

Press **Export print SVG**. This file includes:

- Exact `mm` width and height.
- A matching `viewBox` in millimeter units.
- Closed tapered outline paths for visible ink.
- A paper background rectangle.
- Embedded title and recipe fingerprint description.

Use this file for high quality printing, vinyl cutting experiments, or vector editing. Closed paths are useful when a fabrication tool expects filled shapes.

## Step 9: Export the plotter SVG

Press **Export plotter SVG** when using a pen plotter. This export uses open single stroke centerlines with round joins and caps. It omits the tapered filled outlines so the machine follows the intended center path.

Recommended plotter workflow:

1. Import the SVG into your plotter software.
2. Confirm that the document size is unchanged in millimeters.
3. Center or align the drawing as required by your machine.
4. Use a fine pen first, such as 0.2 mm or 0.3 mm.
5. Run a small test crop before committing to a full sheet.
6. Tape the paper flat and avoid vibration.

Estimated plotting time depends on curve length and machine speed. The metrics panel does not estimate time directly. It reports curve length, self intersections, pen lifts, SVG bytes, and the recipe fingerprint, so you can compare the design with your plotter's speed before you begin.

## Step 10: Export a high resolution PNG

Press **Export high resolution PNG**. The browser renders a 2400 pixel wide raster image entirely locally. Use this for:

- Instructables cover images.
- Print documentation.
- Social sharing.
- Quick inkjet printing when vector workflow is unnecessary.
- Comparing color and density before a slower plotter run.

The included `assets/instructables-hero.png` and `assets/gallery-sheet.png` were generated procedurally from the same harmonograph equations with a pure Python standard library rasterizer.

## Step 11: Print and frame well

A harmonograph print benefits from quiet presentation.

### Inkjet printing

- Use matte cotton rag or heavyweight fine art paper.
- Turn off automatic borderless expansion.
- Print at actual size.
- Let ink cure before handling.
- Use a wide mat so the geometry can breathe.

### Pen plotting

- Bristol or smooth hot press paper works well.
- Test ink bleed before the final run.
- Keep pen speed moderate when the curve is dense.
- Consider one color at a time if layering multiple related recipes.

### Vinyl cutting

- Simplify by using monochrome mode and fewer folds.
- Test weedability at small scale.
- Remember that thin connected strokes may be fragile in adhesive vinyl.

### Laser engraving

- Use only materials approved for your machine.
- Follow manufacturer ventilation and fire safety instructions.
- Use the print SVG or PNG as a raster engraving reference.
- Test power and speed on scrap first.
- Never engrave unknown plastics or materials containing chlorine.

## Step 12: Share a deterministic recipe

Press **Copy share bookmark**. The app writes a compact `#ll=` URL fragment and copies the full local bookmark when clipboard permission is available.

The bookmark contains only the recipe parameters. It does not contain personal data, external resources, or executable code. Hostile or malformed payloads are rejected by schema validation, range checks, enum checks, and canonical base64url checks.

Record both the bookmark and the SHA-256 fingerprint in your Instructable. That lets another person verify that they are looking at the same design.

## Troubleshooting

### The drawing looks too crowded

- Reduce duration.
- Increase damping.
- Reduce symmetry folds.
- Choose a simpler frequency ratio.
- Use monochrome mode while composing.

### The plotter output fills in

- Use a thinner pen.
- Choose a recipe with lower curve length.
- Increase paper size.
- Reduce overlapping folds.
- Test at 25 percent duration first.

### The colors look different on paper

- Remember that screen light and paper ink are different media.
- Use the print color mode for inkjet proofing.
- Use riso mode when you want deliberate layer misregistration.
- Print a small strip test before a full sheet.

### The SVG is large

Dense curves naturally produce many path points. You can reduce simulation samples or duration, but keep enough samples for smooth curves. Do not randomly simplify a plotter file without checking corner detail.

## Contest and attribution notes

This project is an original generative art studio and tutorial. It uses mathematical harmonograph equations, deterministic seeded presets, and procedural color systems. The included images are machine generated from those equations.

### Honest AI tool disclosure

AI assistance was used as a programming and drafting assistant during implementation, documentation organization, and test design. Human review covered the artistic parameter choices, project direction, validation workflow, and final production decisions before publication. No physical plotting, laser cutting, or engraving is claimed; those fabrication steps remain optional work for the reader.

## Project summary

LissajousLoom is an offline four pendulum harmonograph studio that turns damped Lissajous physics into deterministic printable art. It exports exact millimeter SVG files for printing or pen plotting, high resolution PNGs, and shareable recipe bookmarks that reproduce the same artwork every time.

## File map

- `index.html` - offline interactive studio.
- `styles.css` - responsive museum style presentation.
- `src/harmonograph.js` - four pendulum physics and symmetry engine.
- `src/palette.js` - OKLCH print safe color system.
- `src/svg-export.js` - exact millimeter vector export.
- `src/bookmark.js` - `#ll=` bookmark codec.
- `src/sha256.js` - zero dependency SHA-256 implementation.
- `src/fingerprint.js` - canonical recipe serialization and fingerprinting.
- `src/app.js` - interface, animation, demo, metrics, and exports.
- `serve.mjs` - optional zero dependency local static server.
- `tests/` - deterministic Node test suite.
- `tools/generate_assets.py` - pure Python procedural image generator.
- `tools/jsc-validation.mjs` - lightweight JavaScriptCore functional validation.
- `tools/jsc_node_harness.py` - fallback harness for core tests when Node is unavailable.
- `tools/jsc-dom-smoke.mjs` - JavaScriptCore DOM smoke harness.
- `assets/instructables-hero.png` - generated hero artwork.
- `assets/gallery-sheet.png` - generated six piece gallery sheet.
