// Draws three photos into a template and returns the finished JPEG.
import { template as defaultTemplate } from './strip-template.js';

const loadImage = (src) => new Promise((ok, fail) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => fail(new Error(`Could not load ${src}`));
  img.src = src;
});

// Fill the slot and crop the overflow, so photos are never stretched.
function drawCover(ctx, photo, { x, y, w, h }) {
  const scale = Math.max(w / photo.width, h / photo.height);
  const sw = w / scale, sh = h / scale;
  ctx.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, x, y, w, h);
}

// The device's own date at this moment, always written MM/DD/YYYY.
export const today = () => {
  const d = new Date(), two = (n) => String(n).padStart(2, '0');
  return `${two(d.getMonth() + 1)}/${two(d.getDate())}/${d.getFullYear()}`;
};

export async function makeStrip(photos, t = defaultTemplate) {
  const canvas = document.createElement('canvas');
  canvas.width = t.width;
  canvas.height = t.height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = t.paper;
  ctx.fillRect(0, 0, t.width, t.height);
  if (t.background) ctx.drawImage(await loadImage(t.background), 0, 0, t.width, t.height);

  t.slots.forEach((slot, i) => drawCover(ctx, photos[i], slot));
  if (t.overlay) ctx.drawImage(await loadImage(t.overlay), 0, 0, t.width, t.height);

  if (t.date) {
    // Wait briefly for the font; a slow connection falls back to a system one.
    await Promise.race([
      document.fonts.load(t.date.font).catch(() => {}),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
    ctx.fillStyle = t.date.color;
    ctx.font = `${t.date.font}, sans-serif`;
    ctx.fillText(today(), t.date.x, t.date.y);
  }

  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('Could not save the strip'))), 'image/jpeg', 0.93));
}
