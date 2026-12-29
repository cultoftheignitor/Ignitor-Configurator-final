import React, { useEffect, useRef } from "react";
import { CANVAS_W, CANVAS_H, freeImage, loadImage, placeLayer } from "./guitarLayers";
import { withSmallImages } from "./smallImages";

// Height of the images in public/images-small. A preview taller than this uses the full-size ones.
const SMALL_IMAGE_H = 2000;

// Each layer's artwork, already cut and placed at preview size, so changing a colour or
// switching guitars doesn't decode the images again. The oldest are dropped first.
const MAX_BITMAPS = 40;
const bitmaps = new Map();
let bitmapSize = "";

function newCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** A layer's artwork at preview size (for a colour layer, its mask), or null if an image is missing. */
async function makeBitmap(layer, width, height) {
  const paths = [layer.src, layer.mask].filter(Boolean);
  const images = await Promise.all(paths.map(loadImage));
  if (images.includes(null)) return null;
  const canvas = newCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  images.forEach((image, i) => {
    ctx.save();
    if (i > 0) ctx.globalCompositeOperation = "destination-in";
    placeLayer(ctx, layer, width / CANVAS_W);
    ctx.drawImage(image, 0, 0, width, (width / CANVAS_W) * CANVAS_H);
    ctx.restore();
    freeImage(image);
  });
  return canvas;
}

function getBitmap(layer, width, height) {
  if (bitmapSize !== `${width}x${height}`) {
    bitmaps.clear();
    bitmapSize = `${width}x${height}`;
  }
  const { src, mask, scale, transform, rows, offsetY } = layer;
  const key = JSON.stringify([src, mask, scale, transform, rows, offsetY]);
  const bitmap = bitmaps.get(key) ?? makeBitmap(layer, width, height);
  bitmaps.delete(key);
  bitmaps.set(key, bitmap); // now the newest
  Promise.resolve(bitmap).then((made) => {
    if (!made && bitmaps.get(key) === bitmap) bitmaps.delete(key); // try a failed image again next time
  });
  while (bitmaps.size > MAX_BITMAPS) bitmaps.delete(bitmaps.keys().next().value);
  return bitmap;
}

function draw(canvas, layers, layerBitmaps, width, height) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const tint = newCanvas(width, height);
  const t = tint.getContext("2d");
  layers.forEach((layer, i) => {
    let source = layerBitmaps[i];
    if ((layer.src || layer.mask) && !source) return;
    if (layer.color) {
      t.globalCompositeOperation = "copy";
      if (source) {
        t.drawImage(source, 0, 0);
        t.globalCompositeOperation = "source-in";
      }
      t.fillStyle = layer.color;
      t.fillRect(0, 0, width, height);
      source = tint;
    }
    ctx.globalAlpha = layer.opacity ?? 1;
    ctx.globalCompositeOperation = layer.blend ?? "source-over";
    ctx.drawImage(source, 0, 0);
  });
  tint.width = 0;
}

/** Draws the layers of buildLayers() on one canvas the size of the screen area it fills. */
export default function CanvasPreview({ layers, scale }) {
  const canvasRef = useRef(null);
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  const width = Math.round(CANVAS_W * scale * ratio);
  const height = Math.round(CANVAS_H * scale * ratio);
  const wanted = JSON.stringify(layers);

  useEffect(() => {
    if (!width || !height) return; // the available space isn't measured yet
    let current = true;
    const all = JSON.parse(wanted);
    const drawn = height > SMALL_IMAGE_H ? all : withSmallImages(all);
    // The previous picture stays up until every layer of the new one is ready.
    Promise.all(drawn.map((layer) => (layer.src || layer.mask ? getBitmap(layer, width, height) : null))).then((ready) => {
      if (current && canvasRef.current) draw(canvasRef.current, drawn, ready, width, height);
    });
    return () => {
      current = false;
    };
  }, [wanted, width, height]);

  return <canvas ref={canvasRef} className="canvas-preview" role="img" aria-label="Guitar preview" />;
}
