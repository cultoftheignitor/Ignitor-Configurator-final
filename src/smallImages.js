import upToDate from "virtual:small-images";

const available = new Set(upToDate);

/** The half-size copy of an image path, or the path itself when there is no current copy (SVGs never have one). */
function smallImage(path) {
  const name = path?.replace("/images/", "");
  return available.has(name) ? `/images-small/${name.replace(/\.png$/, ".webp")}` : path;
}

/** The same layers, drawn from the small images. */
export function withSmallImages(layers) {
  return layers.map((layer) => ({ ...layer, src: smallImage(layer.src), mask: smallImage(layer.mask) }));
}
