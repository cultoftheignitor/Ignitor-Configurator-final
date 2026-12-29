// One description of how a guitar is stacked, shared by the on-screen preview
// and the "Download PNG" export. Every image in public/images is CANVAS_W x CANVAS_H
// and drawn at (0, 0), so a layer only needs to say what to draw and how to blend it.

export const CANVAS_W = 2133;
export const CANVAS_H = 4000;

export const pickupOptions = {
  none: { label: "No Pickup", image: null },
  emg81: { label: "EMG 81", image: "/images/bridge-pickup-emg81.png" },
  emg85: { label: "EMG 85", image: "/images/bridge-pickup-emg85.png" },
  // Drawn only for the 7-string; a 6-string shows an EMG 81 instead.
  emg707: { label: "EMG 707", image: "/images/bridge-pickup-emg707.png", sevenStringOnly: true, sixStringFallback: "emg81" },
  chrome: { label: "Chrome", image: "/images/bridge-pickup-chrome.png" },
  gold: { label: "Gold", image: "/images/bridge-pickup-gold.png" },
  // Open-coil pickups can also be mounted without a ring: `<position>-pickup-<key>-ringless.png`.
  black: { label: "Black", image: "/images/bridge-pickup-black.png", hasRingless: true },
  white: { label: "White", image: "/images/bridge-pickup-white.png", hasRingless: true },
  creme: { label: "Creme", image: "/images/bridge-pickup-creme.png", hasRingless: true },
  zebra: { label: "Zebra", image: "/images/bridge-pickup-zebra.png", hasRingless: true },
  // Rail humbuckers: one steel blade per coil instead of pole pieces.
  "rail-black": { label: "Rail Black", image: "/images/bridge-pickup-rail-black.png", hasRingless: true },
  "rail-white": { label: "Rail White", image: "/images/bridge-pickup-rail-white.png", hasRingless: true },
  "rail-creme": { label: "Rail Creme", image: "/images/bridge-pickup-rail-creme.png", hasRingless: true },
  "rail-zebra": { label: "Rail Zebra", image: "/images/bridge-pickup-rail-zebra.png", hasRingless: true },
};

/** The [key, option] pairs to offer in every pickup position. */
export function pickupChoices(strings) {
  return Object.entries(pickupOptions).filter(([, o]) => !o.sevenStringOnly || strings === 7);
}

/** The image of a pickup in a position, without its mounting ring if asked for and available. */
function pickupImage(position, key, ringless) {
  return `/images/${position}-pickup-${key}${ringless && pickupOptions[key].hasRingless ? "-ringless" : ""}.png`;
}

/** The settings to change when switching to `strings` strings, replacing pickups that count can't have. */
export function stringCountPatch(cfg, strings) {
  const patch = { strings };
  for (const key of ["neckPickup", "middlePickup", "bridgePickup"]) {
    const option = pickupOptions[cfg[key]];
    if (option.sevenStringOnly && strings !== 7) patch[key] = option.sixStringFallback;
  }
  return patch;
}

export const burstToneOptions = { 2: "Two-Tone", 3: "Three-Tone" };

/**
 * The layers of a burst, bottom to top. Two-tone fades the edge colour straight into the
 * centre; three-tone fades it through a middle colour, using `<prefix>-burst-middle.png`
 * and the narrower `<prefix>-burst-edge.png`.
 */
function burstLayers(key, prefix, tones, edgeColor, middleColor) {
  if (tones !== 3) return [{ key, color: edgeColor, mask: `${prefix}-burst.png` }];
  return [
    { key: `${key}-middle`, color: middleColor, mask: `${prefix}-burst-middle.png` },
    { key, color: edgeColor, mask: `${prefix}-burst-edge.png` },
  ];
}

export const stringerWoodOptions = {
  dark: { label: "Dark (See-Through)" }, // see-through, so the finish shows; the others are solid wood
  walnut: { label: "Walnut" },
  maple: { label: "Maple" },
};

// Every body shape has its own set of layers, named `<prefix>-flat.png`, `-burst.png`,
// `-texture-<wood>.png`, `-beveled.png` and `-binding.svg`, plus its own stringers:
// `<stringers>.png` (dark), `<stringers>-<wood>.png` and the body's bursts cut to them, `<stringers>-burst*.png`.
// `controlsOffset` moves the knobs and switch to where they sit on that body.
export const bodyShapeOptions = {
  ignitor: {
    label: "Ignitor",
    prefix: "/images/body",
    stringers: "/images/stringers",
    controlsOffset: { dx: 22, dy: 54 },
  },
  warlock: {
    label: "Warlock",
    prefix: "/images/warlock-body",
    stringers: "/images/warlock-body-stringers",
    controlsOffset: { dx: 55, dy: 75 },
  },
};

// Pickups, bridge and controls are drawn slightly smaller than their images on every body,
// resized around the end of the fretboard. The strings image is drawn to match that spacing.
const HARDWARE_SCALE = { x: 972, y: 2374, factor: 0.935 };
const STRINGS_IMAGE = "/images/warlock-strings.png";

export const stringCountOptions = { 6: "6 Strings", 7: "7 Strings" };

// The 7-string has its own versions of the parts below, under the same file names in
// images/7-string. The other parts are shared: the headstock artwork is enlarged around the
// nut to fit the wider neck, and the guitar sits lower to make room for it.
const SEVEN_STRING = {
  ownImages: new Set([
    "body-flat", "stringers", "stringers-burst", "stringers-burst-middle", "tone-holes", "headstock-binding", "pegs", "tuners", "fretboard", "fretboard-binding",
    "inlays", "bridge-pickup", "middle-pickup", "neck-pickup", "strings", "nut", "bridge",
  ]),
  headstockScale: { x: 1008.45, y: 720, factor: 1.13589 },
  offsetY: 80,
  // These cover the whole canvas, or are already drawn at the lower position.
  notOffset: new Set(["body-color", "body-flat", "pegs", "tuners"]),
};

function toSevenString(layer) {
  const own = (path) => path && path.replace("/images/", "/images/7-string/");
  const out = { ...layer };
  if (SEVEN_STRING.ownImages.has(layer.key)) {
    if (layer.src) out.src = own(layer.src);
    if (layer.mask) out.mask = own(layer.mask);
  }
  if (layer.key.startsWith("headstock-") || layer.key === "logo") out.scale = SEVEN_STRING.headstockScale;
  if (!SEVEN_STRING.notOffset.has(layer.key)) out.offsetY = SEVEN_STRING.offsetY;
  return out;
}

export const headstockTextureOptions = {
  solid: null,
  plain: "/images/headstock-texture-plain.png",
  quilt: "/images/headstock-texture-quilt.png",
  flamed: "/images/headstock-texture-flamed.png",
};

export const inlayOptions = {
  none: null,
  largeDiamondsMOP: "/images/inlays-large-diamonds-mop.png",
  largeDiamondsBlack: "/images/inlays-large-diamonds-black.svg",
  smallDiamondsMOP: "/images/inlays-small-diamonds-mop.png",
  smallDiamondsBlack: "/images/inlays-small-diamonds-black.svg",
  spearheadsMOP: "/images/inlays-spearheads-mop.png",
  spearheadsBlack: "/images/inlays-spearheads-black.svg",
};

export const headstockOptions = {
  widow: { label: "Widow", image: "/images/headstock-widow.png" },
  beast: { label: "Beast", image: "/images/headstock-beast.png" },
  classic: { label: "Classic", image: "/images/headstock-classic.png" },
  asm: { label: "ASM", image: "/images/headstock-asm.png" },
  "asm-reverse": { label: "ASM Reverse", image: "/images/headstock-asm-reverse.png" },
  pointy: { label: "Pointy", image: "/images/headstock-pointy.png" },
  "pointy-reverse": { label: "Pointy Reverse", image: "/images/headstock-pointy-reverse.png" },
  curved: { label: "Curved", image: "/images/headstock-curved.png" },
  "curved-reverse": { label: "Curved Reverse", image: "/images/headstock-curved-reverse.png" },
};

export const fretboardOptions = {
  ebony: { label: "Ebony", image: "/images/ebony-fretboard.png" },
  maple: { label: "Maple", image: "/images/maple-fretboard.png" },
  rosewood: { label: "Rosewood", image: "/images/rosewood-fretboard.png" },
  roasted: { label: "Roasted Flamed Maple", image: "/images/roasted-flamed-maple-fretboard.png" },
};

export const logoOptions = {
  rwhite: { label: "R White" },
  rblack: { label: "R Black" },
  swhite: { label: "Script White" },
  sblack: { label: "Script Black" },
};

export const controlsOptions = {
  v: { chrome: "/images/controls-v-chrome.png", gold: "/images/controls-v-gold.png", black: "/images/controls-v-black.png", gunmetal: "/images/controls-v-gunmetal.png" },
  vs: { chrome: "/images/controls-vs-chrome.png", gold: "/images/controls-vs-gold.png", black: "/images/controls-vs-black.png", gunmetal: "/images/controls-vs-gunmetal.png" },
  vst: { chrome: "/images/controls-vst-chrome.png", gold: "/images/controls-vst-gold.png", black: "/images/controls-vst-black.png", gunmetal: "/images/controls-vst-gunmetal.png" },
};

export const tuningPegOptions = { chrome: "Chrome", gold: "Gold", black: "Black", gunmetal: "Gunmetal" };

// Flat-colour logos are traced to SVG; "rwhite" has a pearl texture and stays a PNG.
const VECTOR_LOGOS = new Set(["swhite", "sblack", "rblack"]);

// Opacity of the wood-grain texture laid over body and headstock colours.
const TEXTURE_OPACITY = 0.7;

// The bridge images also hold the nut. Everything above this line stays with the neck, unscaled.
const NUT_BRIDGE_SPLIT_Y = 1500;

// The bridge pickup image is drawn for the "middle pickup" layout. Without a middle
// pickup it moves up 30px, and the slanted option moves it a further 30px up and 1px
// left and tilts it 13 degrees around the pickup's centre.
const BRIDGE_PICKUP_PIVOT = { x: 950, y: 2816 };

export function bridgePickupTransform(cfg) {
  if (cfg.middlePickup !== "none") return null;
  const slanted = cfg.bridgePickupAngle === "slanted";
  return {
    originX: BRIDGE_PICKUP_PIVOT.x,
    originY: BRIDGE_PICKUP_PIVOT.y,
    dx: slanted ? -1 : 0,
    dy: slanted ? -60 : -30,
    rotateDeg: slanted ? 13 : 0,
  };
}

/**
 * Layers, bottom to top. Each layer is one of:
 *   { key, color, mask? }                          a flat colour, optionally cut to a mask image
 *   { key, src, mask?, blend?, opacity?, transform?, scale?, rows?, offsetY? } an image, optionally cut to a mask image
 * transform moves/rotates the layer, then scale resizes it around a point; rows [top, bottom]
 * draws only that band of the image. offsetY moves the finished layer down.
 * blend is a CSS mix-blend-mode / canvas composite name ("multiply"); default is normal.
 */
export function buildLayers(cfg) {
  const body = bodyShapeOptions[cfg.bodyShape] ?? bodyShapeOptions.ignitor;
  const hs = cfg.headstockStyle;
  const headstockMask = `/images/${hs}-headstock-alpha.svg`;
  const headstockTexture = cfg.headstockMatches ? cfg.bodyTexture : cfg.headstockTexture;
  const scale = HARDWARE_SCALE;
  const layers = [];
  const add = (cond, layer) => cond && layers.push(layer);

  // Body
  add(true, { key: "body-color", color: cfg.bodyColor });
  add(true, { key: "body-flat", src: `${body.prefix}-flat.png` });
  if (cfg.bodyBurst) {
    layers.push(...burstLayers("body-burst", body.prefix, cfg.bodyBurstTones, cfg.bodyBurstColor, cfg.bodyBurstMiddleColor));
  }
  add(cfg.bodyTexture !== "solid", {
    key: "body-texture",
    src: `${body.prefix}-texture-${cfg.bodyTexture}.png`,
    blend: "multiply",
    opacity: TEXTURE_OPACITY,
  });
  // Dark stringers shade the finish. Walnut and maple cover its colour and grain, so the burst goes over them.
  const stringerWood = cfg.stringerWood ?? "dark";
  if (cfg.stringers && stringerWood !== "dark") {
    layers.push({ key: "stringers", src: `${body.stringers}-${stringerWood}.png` });
    if (cfg.bodyBurst) {
      layers.push(...burstLayers("stringers-burst", body.stringers, cfg.bodyBurstTones, cfg.bodyBurstColor, cfg.bodyBurstMiddleColor));
    }
  }
  add(cfg.bodyStyle === "beveled", { key: "body-bevel", src: `${body.prefix}-beveled.png` });
  add(cfg.stringers && stringerWood === "dark", { key: "stringers", src: `${body.stringers}.png` });
  add(cfg.bodyBinding && cfg.bodyStyle !== "beveled", {
    key: "body-binding",
    color: cfg.bodyBindingColor,
    mask: `${body.prefix}-binding.svg`,
  });
  // Tone holes are a 7-string option, so their images exist only in images/7-string.
  add(cfg.toneHoles && cfg.strings === 7, { key: "tone-holes", src: `${body.prefix}-tone-holes.svg` });

  // Headstock
  add(true, {
    key: "headstock-color",
    color: cfg.headstockMatches ? cfg.bodyColor : cfg.headstockColor,
    mask: headstockMask,
  });
  if (cfg.headstockBurst) {
    layers.push(
      ...burstLayers("headstock-burst", `/images/${hs}-headstock`, cfg.headstockBurstTones, cfg.headstockBurstColor, cfg.headstockBurstMiddleColor)
    );
  }
  add(headstockTexture !== "solid", {
    key: "headstock-texture",
    src: headstockTextureOptions[headstockTexture],
    mask: headstockMask,
    blend: "multiply",
    opacity: TEXTURE_OPACITY,
  });
  add(true, { key: "headstock-overlay", src: headstockOptions[hs].image });
  add(cfg.headstockBinding, {
    key: "headstock-binding",
    color: cfg.headstockBindingColor,
    mask: `/images/${hs}-headstock-binding.svg`,
  });
  add(true, { key: "logo", src: `/images/${hs}-logo-${cfg.logo}.${VECTOR_LOGOS.has(cfg.logo) ? "svg" : "png"}` });
  add(true, { key: "pegs", src: `/images/${hs}-pegs-${cfg.tuningPegColor}.png` });
  add(true, { key: "tuners", src: `/images/${hs}-tuners-${cfg.tuningPegColor}.png` });

  // Neck
  add(true, { key: "fretboard", src: fretboardOptions[cfg.fretboardStyle].image });
  add(cfg.fretboardBinding, {
    key: "fretboard-binding",
    color: cfg.fretboardBindingColor,
    mask: "/images/fretboard-binding.svg",
  });
  add(cfg.inlayStyle !== "none", { key: "inlays", src: inlayOptions[cfg.inlayStyle] });

  // Pickups and hardware
  add(cfg.bridgePickup !== "none", {
    key: "bridge-pickup",
    src: pickupImage("bridge", cfg.bridgePickup, cfg.bridgePickupRingless),
    transform: bridgePickupTransform(cfg),
    scale,
  });
  add(cfg.middlePickup !== "none", { key: "middle-pickup", src: pickupImage("middle", cfg.middlePickup, cfg.middlePickupRingless), scale });
  add(cfg.neckPickup !== "none", { key: "neck-pickup", src: pickupImage("neck", cfg.neckPickup, cfg.neckPickupRingless), scale });
  add(cfg.controls, {
    key: "controls",
    src: controlsOptions[cfg.controls]?.[cfg.controlsStyle],
    transform: { originX: 0, originY: 0, rotateDeg: 0, ...body.controlsOffset },
    scale,
  });
  add(true, { key: "strings", src: STRINGS_IMAGE });
  const bridge = cfg.bridge && `/images/bridge-${cfg.bridge.toLowerCase().replace(" ", "-")}.png`;
  add(bridge, { key: "nut", src: bridge, rows: [0, NUT_BRIDGE_SPLIT_Y] });
  add(bridge, { key: "bridge", src: bridge, scale, rows: [NUT_BRIDGE_SPLIT_Y, CANVAS_H] });

  const drawn = layers.filter((l) => l.color || l.src);
  return cfg.strings === 7 ? drawn.map(toSevenString) : drawn;
}

/** Download an image without decoding it. Null if it is missing: skip the layer rather than fail the export. */
async function loadFile(path) {
  if (path.endsWith(".svg")) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = path;
    });
  }
  try {
    const response = await fetch(path);
    return response.ok ? await response.blob() : null;
  } catch {
    return null;
  }
}

/**
 * Make a loaded file drawable. Decoded images are large (34 MB for a full-size one), so decode one
 * just before drawing it and pass it to freeImage() right after; phones run out of memory otherwise.
 */
async function decodeImage(file) {
  return file instanceof Blob ? createImageBitmap(file).catch(() => null) : file;
}

export async function loadImage(path) {
  return decodeImage(await loadFile(path));
}

export function freeImage(image) {
  image?.close?.();
}

/** Move, scale, rotate and clip `ctx` so that a layer drawn over the whole canvas lands in its place. */
export function placeLayer(ctx, layer, scale) {
  if (layer.offsetY) ctx.translate(0, layer.offsetY * scale);
  if (layer.scale) {
    const { x, y, factor } = layer.scale;
    ctx.translate(x * scale, y * scale);
    ctx.scale(factor, factor);
    ctx.translate(-x * scale, -y * scale);
  }
  if (layer.rows) {
    const [top, bottom] = layer.rows;
    ctx.beginPath();
    ctx.rect(0, top * scale, CANVAS_W * scale, (bottom - top) * scale);
    ctx.clip();
  }
  const tr = layer.transform;
  if (tr) {
    ctx.translate((tr.originX + tr.dx) * scale, (tr.originY + tr.dy) * scale);
    ctx.rotate((tr.rotateDeg * Math.PI) / 180);
    ctx.translate(-tr.originX * scale, -tr.originY * scale);
  }
}

/** Draw the layers onto a new canvas at `scale` times the native size and return it. */
export async function renderLayersToCanvas(layers, scale = 1) {
  const width = CANVAS_W * scale;
  const height = CANVAS_H * scale;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Fetch every image up front, in parallel.
  const srcs = [...new Set(layers.flatMap((l) => [l.src, l.mask]).filter(Boolean))];
  const files = new Map(await Promise.all(srcs.map(async (s) => [s, await loadFile(s)])));

  for (const layer of layers) {
    const src = layer.src && (await decodeImage(files.get(layer.src)));
    const mask = layer.mask && (await decodeImage(files.get(layer.mask)));
    if (layer.src && !src) continue;
    if (layer.mask && !mask) continue;

    // Build the layer on its own canvas when it needs a fill or a mask.
    let source = src;
    if (layer.color || mask) {
      const tmp = document.createElement("canvas");
      tmp.width = width;
      tmp.height = height;
      const t = tmp.getContext("2d");
      if (layer.color) {
        t.fillStyle = layer.color;
        t.fillRect(0, 0, width, height);
      } else {
        t.drawImage(src, 0, 0, width, height);
      }
      if (mask) {
        t.globalCompositeOperation = "destination-in";
        t.drawImage(mask, 0, 0, width, height);
      }
      source = tmp;
    }

    ctx.save();
    ctx.globalAlpha = layer.opacity ?? 1;
    ctx.globalCompositeOperation = layer.blend ?? "source-over";
    placeLayer(ctx, layer, scale);
    ctx.drawImage(source, 0, 0, width, height);
    ctx.restore();
    if (source !== src) source.width = 0; // free its memory now; phones have little to spare
    freeImage(src);
    freeImage(mask);
  }
  return canvas;
}
