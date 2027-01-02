import fs from 'fs';
import path from 'path';
import { PNG } from 'pngjs';

function generatePng(width, height, drawFn) {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (width * y + x) << 2;
      const color = drawFn(x, y, width, height);
      png.data[idx] = color.r;     // red
      png.data[idx + 1] = color.g; // green
      png.data[idx + 2] = color.b; // blue
      png.data[idx + 3] = color.a; // alpha
    }
  }
  return PNG.sync.write(png);
}

// Brand color: #0B7A43 (R: 11, G: 122, B: 67)
// Background: #FFF8F0 or #0B7A43
function drawAppIcon(x, y, w, h, isMaskable = false) {
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * (isMaskable ? 0.35 : 0.42);
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Background
  const bgR = 11, bgG = 122, bgB = 67; // #0B7A43
  const whiteR = 255, whiteG = 255, whiteB = 255;
  const goldR = 249, goldG = 115, goldB = 22; // #F97316

  // Outer circle / shield representation
  if (dist <= radius) {
    // Inside shield circle - draw white house silhouette
    const hx = dx;
    const hy = dy;
    // Simple house shape: roof triangle + body rectangle
    const roofTop = -radius * 0.45;
    const roofBase = -radius * 0.1;
    const bodyBottom = radius * 0.45;
    const bodyWidth = radius * 0.5;

    if (hy >= roofTop && hy <= bodyBottom) {
      if (hy < roofBase) {
        // Roof triangle
        const progress = (hy - roofTop) / (roofBase - roofTop);
        const currentWidth = bodyWidth * progress;
        if (Math.abs(hx) <= currentWidth) {
          return { r: whiteR, g: whiteG, b: whiteB, a: 255 };
        }
      } else {
        // House body
        if (Math.abs(hx) <= bodyWidth) {
          // Door cutout
          if (Math.abs(hx) <= bodyWidth * 0.25 && hy > bodyBottom - (bodyBottom - roofBase) * 0.5) {
            return { r: bgR, g: bgG, b: bgB, a: 255 };
          }
          return { r: whiteR, g: whiteG, b: whiteB, a: 255 };
        }
      }
    }
    return { r: bgR, g: bgG, b: bgB, a: 255 };
  }

  // Outer background for maskable vs standard
  if (isMaskable) {
    return { r: 11, g: 122, b: 67, a: 255 }; // solid green fill for maskable safe zone
  }
  return { r: 255, g: 248, b: 240, a: 0 }; // transparent outside
}

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// 1. pwa-192x192.png
fs.writeFileSync(
  path.join(publicDir, 'pwa-192x192.png'),
  generatePng(192, 192, (x, y, w, h) => drawAppIcon(x, y, w, h, false))
);

// 2. pwa-512x512.png
fs.writeFileSync(
  path.join(publicDir, 'pwa-512x512.png'),
  generatePng(512, 512, (x, y, w, h) => drawAppIcon(x, y, w, h, false))
);

// 3. pwa-maskable-512x512.png
fs.writeFileSync(
  path.join(publicDir, 'pwa-maskable-512x512.png'),
  generatePng(512, 512, (x, y, w, h) => drawAppIcon(x, y, w, h, true))
);

// 4. apple-touch-icon.png (180x180)
fs.writeFileSync(
  path.join(publicDir, 'apple-touch-icon.png'),
  generatePng(180, 180, (x, y, w, h) => drawAppIcon(x, y, w, h, true))
);

console.log('PWA PNG icons generated successfully.');
