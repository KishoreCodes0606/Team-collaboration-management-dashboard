// Client-side avatar pipeline for the Spark plan: Firebase Storage needs Blaze,
// so profile photos are stored as small base64 data URLs on the member doc.
// Every avatar is STRICTLY 1:1 (square): the picker opens a crop modal where the
// user pans/zooms the image inside a square window, and the encode step crops
// that exact square and downscales it to ~256px so the data URL stays ~15-40 KB.

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Could not decode the image.'));
    img.onload = () => resolve(img);
    img.src = src;
  });

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });

// Longest edge allowed for the crop modal's source image. Anything larger is
// downscaled BEFORE the modal renders, so a 12 MP phone photo doesn't sit in
// memory (and in the modal's <img>) at full resolution on low-end devices —
// 2000px is far beyond what a 256px avatar needs, so quality is unaffected.
const MAX_PREVIEW_EDGE = 2000;

// Read a picked file and hand back the data URL for the crop modal. Images
// whose longest edge exceeds MAX_PREVIEW_EDGE are downscaled to a canvas and
// re-encoded as JPEG (photos — alpha loss is irrelevant); smaller images pass
// through untouched with their original type and quality.
export const fileToPreviewDataUrl = async (file, { maxEdge = MAX_PREVIEW_EDGE } = {}) => {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }
  const dataUrl = await readAsDataUrl(file);
  const img = await loadImage(dataUrl);
  const largest = Math.max(img.naturalWidth, img.naturalHeight);
  if (largest <= maxEdge) return dataUrl;

  const scale = maxEdge / largest;
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.9);
};

// Encode a square crop region of an image to a small 1:1 avatar data URL.
//   img       — HTMLImageElement (use loadImageFromDataUrl or the modal's image)
//   crop      — { x, y, size } in SOURCE-image pixels; size == width == height
//   maxSize   — longest edge after downscale (default 256)
//   quality   — JPEG quality 0-1
export const cropSquareToAvatarDataUrl = async (
  img,
  { x = 0, y = 0, size = 0, maxSize = 256, quality = 0.82 } = {}
) => {
  if (!img) throw new Error('No image to crop.');
  const source = Math.max(0, Math.min(size || Math.min(img.width, img.height), img.width, img.height));
  // Clamp the crop rect into the image bounds (strict 1:1 — never a non-square).
  const sx = Math.max(0, Math.min(x, img.width - source));
  const sy = Math.max(0, Math.min(y, img.height - source));

  const edge = Math.min(source, maxSize);
  const canvas = document.createElement('canvas');
  canvas.width = edge;
  canvas.height = edge;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, source, source, 0, 0, edge, edge);
  return canvas.toDataURL('image/jpeg', quality);
};

// Convenience: load a data URL into an HTMLImageElement.
export const loadImageFromDataUrl = async (dataUrl) => {
  const img = await loadImage(dataUrl);
  return img;
};

