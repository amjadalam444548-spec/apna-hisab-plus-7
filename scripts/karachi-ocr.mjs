/**
 * Free table-grid OCR reader for official Commissioner Karachi Division
 * daily Vegetable and Fruit scanned JPG rate lists (commissionerkarachi.gos.pk/price-list).
 *
 * Uses pure JS/WASM packages (jpeg-js, pngjs, tesseract.js) so it runs identically
 * in local Node.js and inside GitHub Actions (ubuntu-latest) with zero API keys or cost.
 *
 * Column extracted: Bachat Bazaar (بچت بازار بھاؤ), Grade 1 (درجہ اول) where grades exist.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

let cachedOcrDeps = null;

/**
 * Load pure-JS OCR dependencies lazily from an isolated directory (OCR_DEPS_DIR,
 * e.g. /tmp/ck-ocr-deps in GitHub Actions) or fall back to local node_modules.
 * Throws a clear error if unavailable so fetch-rates.mjs skips OCR without failing.
 */
function loadOcrDeps() {
  if (cachedOcrDeps) return cachedOcrDeps;
  const resolvers = [];
  const extDir = process.env.OCR_DEPS_DIR;
  if (extDir) {
    const pkgPath = path.join(extDir, 'package.json');
    resolvers.push(
      createRequire(fs.existsSync(pkgPath) ? pkgPath : path.join(extDir, 'index.js'))
    );
  }
  resolvers.push(createRequire(import.meta.url));

  let lastErr = null;
  for (const req of resolvers) {
    try {
      const jpegMod = req('jpeg-js');
      const pngMod = req('pngjs');
      const tessMod = req('tesseract.js');
      cachedOcrDeps = {
        jpeg: jpegMod.default || jpegMod,
        PNG: pngMod.PNG,
        createWorker: tessMod.createWorker,
        PSM: tessMod.PSM,
      };
      return cachedOcrDeps;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(
    `OCR packages unavailable (tesseract.js, jpeg-js, pngjs): ${lastErr?.message || 'not installed'}`
  );
}

/**
 * Exact template row mapping (0-based data row index below header row)
 * for the Bureau of Supply & Prices / Market Committee sheets.
 *   side: 'right' (right half of sheet) or 'left' (left half of sheet)
 *   row:  0-based index among data rows
 */
export const CK_VEG_EXPECTED_ROWS = 25;
export const CK_VEG_ROW_MAP = {
  // Right half
  aloo: { side: 'right', row: 0 }, // آلو درجہ اول
  pyaz: { side: 'right', row: 4 }, // پیاز بڑی درجہ اول
  tamatar: { side: 'right', row: 6 }, // ٹماٹر درجہ اول
  'band-gobhi': { side: 'right', row: 8 }, // بند گوبھی درجہ اول
  'phool-gobhi': { side: 'right', row: 10 }, // پھول گوبھی درجہ اول
  lauki: { side: 'right', row: 12 }, // لوکی گول
  baingan: { side: 'right', row: 16 }, // بینگن گول
  bhindi: { side: 'right', row: 18 }, // بھنڈی سلطان آباد درجہ اول
  kheera: { side: 'right', row: 22 }, // کھیرا درجہ اول
  // Left half
  gajar: { side: 'left', row: 2 }, // گاجر
  lehsan: { side: 'left', row: 3 }, // لہسن ثابت دیسی درجہ اول
  adrak: { side: 'left', row: 6 }, // ادرک بغیر دھلی اول (چائنہ)
  'shimla-mirch': { side: 'left', row: 8 }, // شملہ مرچ درجہ اول
  'hari-mirch': { side: 'left', row: 10 }, // مرچ
  lemon: { side: 'left', row: 12 }, // لیمو درجہ اول
  palak: { side: 'left', row: 17 }, // پالک
  matar: { side: 'left', row: 20 }, // مٹر کلاسک
  mooli: { side: 'left', row: 23 }, // مولی (under circular stamp)
};

export const CK_FRUIT_EXPECTED_ROWS = 23;
export const CK_FRUIT_ROW_MAP = {
  // Right half
  kela: { side: 'right', row: 0 }, // کیلا درجہ اول فی درجن
  papita: { side: 'right', row: 2 }, // پپیتا درجہ اول
  seb: { side: 'right', row: 4 }, // سیب کلو درجہ اول
  kharbooza: { side: 'right', row: 10 }, // خربوزہ درجہ اول
  tarbooz: { side: 'right', row: 12 }, // تربوز گول
  malta: { side: 'right', row: 15 }, // موسمی درجہ اول فی درجن
  cheeku: { side: 'right', row: 17 }, // چیکو درجہ اول
  khajoor: { side: 'right', row: 19 }, // کھجور ایرانی مضافاتی اول
  // Left half
  aam: { side: 'left', row: 6 }, // آم دسہری (usually 0 when out of season)
  kinnow: { side: 'left', row: 8 }, // کینو درجہ اول فی درجن
  amrood: { side: 'left', row: 13 }, // امرود لاڑکانہ
  anaar: { side: 'left', row: 15 }, // انار قندھاری اول
  angoor: { side: 'left', row: 20 }, // انگور سندر خانی (under circular stamp)
  nashpati: { side: 'left', row: 22 }, // ناشپاتی (under circular stamp)
};

function groupPositions(positions, maxGap = 8) {
  const groups = [];
  for (const p of positions) {
    if (!groups.length || p - groups[groups.length - 1].end > maxGap) {
      groups.push({ start: p, end: p });
    } else {
      groups[groups.length - 1].end = p;
    }
  }
  return groups.map((g) => Math.round((g.start + g.end) / 2));
}

function getGray(data, w, x, y) {
  const i = (y * w + x) * 4;
  return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
}

/**
 * Dynamically locate the printed table grid lines (H-lines and 9 V-lines)
 * from dark-ink row/column projections.
 */
export function detectTableGrid(img) {
  const { width: w, height: h, data } = img;
  const xStart = Math.floor(w * 0.08);
  const xEnd = Math.floor(w * 0.92);

  // Horizontal lines (try dark cutoff 110 -> 140)
  let hLines = [];
  for (const cutoff of [110, 130, 145]) {
    const raw = [];
    for (let y = Math.floor(h * 0.14); y < Math.floor(h * 0.88); y++) {
      let dark = 0;
      for (let x = xStart; x < xEnd; x++) {
        if (getGray(data, w, x, y) < cutoff) dark++;
      }
      if (dark > w * 0.55) raw.push(y);
    }
    hLines = groupPositions(raw, 8);
    if (hLines.length >= 20) break;
  }

  if (hLines.length < 20) {
    throw new Error(`Could not detect enough horizontal table lines (found ${hLines.length})`);
  }

  const yTop = hLines[1];
  const yBot = hLines[hLines.length - 1];
  const span = yBot - yTop;

  // Sample Y rows strictly in the top/bottom inner padding of every data row
  // (where digits are absent and only true printed vertical borders are dark).
  const borderSampleYs = [];
  for (let i = 1; i < hLines.length - 1; i++) {
    const rTop = hLines[i];
    const rBot = hLines[i + 1];
    const rH = rBot - rTop;
    if (rH >= 16) {
      borderSampleYs.push(rTop + 3, rTop + 4, rBot - 4, rBot - 3);
    }
  }
  const sampleYs = borderSampleYs.length >= 20 ? borderSampleYs : Array.from({ length: span }, (_, k) => yTop + k);
  const sampleCount = sampleYs.length;

  let vLines = [];
  for (const { cutoff, ratio } of [
    { cutoff: 140, ratio: 0.65 },
    { cutoff: 160, ratio: 0.55 },
    { cutoff: 175, ratio: 0.45 },
  ]) {
    const raw = [];
    for (let x = 0; x < w; x++) {
      let dark = 0;
      for (const y of sampleYs) {
        if (getGray(data, w, x, y) < cutoff) dark++;
      }
      if (dark > sampleCount * ratio) raw.push(x);
    }
    const grouped = groupPositions(raw, 12);
    if (grouped.length === 9) {
      vLines = grouped;
      break;
    }
    if (grouped.length > 9) {
      // Pick the 9 strongest peaks separated by at least 40px
      const scored = grouped.map((cx) => {
        let dark = 0;
        for (const y of sampleYs) {
          if (getGray(data, w, cx, y) < cutoff) dark++;
        }
        return { cx, dark };
      });
      scored.sort((a, b) => b.dark - a.dark);
      const picked = [];
      for (const s of scored) {
        if (picked.every((p) => Math.abs(p - s.cx) >= 40)) {
          picked.push(s.cx);
          if (picked.length === 9) break;
        }
      }
      if (picked.length === 9) {
        vLines = picked.sort((a, b) => a - b);
        break;
      }
    }
    if (grouped.length > vLines.length) vLines = grouped;
  }

  // Fallback exact column proportions if one faint vertical line was missed on a scan
  if (vLines.length !== 9) {
    if (vLines.length >= 2) {
      const leftEdge = vLines[0];
      const rightEdge = vLines[vLines.length - 1];
      const tableW = rightEdge - leftEdge;
      const rel = [0, 0.1, 0.216, 0.317, 0.5, 0.6, 0.716, 0.817, 1];
      vLines = rel.map((r) => Math.round(leftEdge + r * tableW));
    } else {
      throw new Error(`Could not detect vertical table borders (found ${vLines.length})`);
    }
  }

  // Data row bands start after the header row (hLines[0]..hLines[1] is header)
  const rowBands = [];
  for (let i = 1; i < hLines.length - 1; i++) {
    rowBands.push({ y0: hLines[i], y1: hLines[i + 1] });
  }

  return { vLines, rowBands, hLines };
}

/**
 * Crop one numeric cell, strip faint background crest watermark via percentile
 * thresholding, upscale 3× with bilinear interpolation, and add clean white padding
 * for optimal single-line digit recognition in Tesseract.
 */
function renderCellPng(PNG, img, x0, y0, x1, y1, threshold = 140, scale = 3) {
  const { width: w, height: h, data } = img;
  // Shrink slightly inward to avoid printed black cell borders
  const padX = Math.max(2, Math.round((x1 - x0) * 0.06));
  const padY = Math.max(2, Math.round((y1 - y0) * 0.1));
  const cx0 = Math.max(0, x0 + padX);
  const cy0 = Math.max(0, y0 + padY);
  const cx1 = Math.min(w, x1 - padX);
  const cy1 = Math.min(h, y1 - padY);
  const cw = cx1 - cx0;
  const ch = cy1 - cy0;
  if (cw <= 4 || ch <= 4) return null;

  // Build grayscale buffer
  const src = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      src[y * cw + x] = getGray(data, w, cx0 + x, cy0 + y);
    }
  }

  const border = 14;
  const outW = cw * scale + border * 2;
  const outH = ch * scale + border * 2;
  const png = new PNG({ width: outW, height: outH });

  // Fill white background
  png.data.fill(255);

  for (let oy = 0; oy < ch * scale; oy++) {
    const sy = oy / scale;
    const sy0 = Math.floor(sy);
    const sy1 = Math.min(ch - 1, sy0 + 1);
    const fy = sy - sy0;
    for (let ox = 0; ox < cw * scale; ox++) {
      const sx = ox / scale;
      const sx0 = Math.floor(sx);
      const sx1 = Math.min(cw - 1, sx0 + 1);
      const fx = sx - sx0;

      const v00 = src[sy0 * cw + sx0];
      const v10 = src[sy0 * cw + sx1];
      const v01 = src[sy1 * cw + sx0];
      const v11 = src[sy1 * cw + sx1];
      const g =
        v00 * (1 - fx) * (1 - fy) +
        v10 * fx * (1 - fy) +
        v01 * (1 - fx) * fy +
        v11 * fx * fy;

      const val = g < threshold ? 0 : 255;
      const idx = ((oy + border) * outW + (ox + border)) * 4;
      png.data[idx] = val;
      png.data[idx + 1] = val;
      png.data[idx + 2] = val;
      png.data[idx + 3] = 255;
    }
  }

  return PNG.sync.write(png);
}

function parseDigits(rawText) {
  if (!rawText) return null;
  const cleaned = rawText.replace(/[^0-9]/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0 || n > 5000) return null;
  return n;
}

/**
 * Safety check requested by user:
 * Reject if zero, blank, negative, > 2× last verified rate, or < 0.5× last verified rate.
 */
export function passesKarachiOcrSafetyCheck(candidate, prevRate) {
  if (typeof candidate !== 'number' || !Number.isFinite(candidate) || candidate <= 0) {
    return { ok: false, reason: 'zero or blank' };
  }
  if (typeof prevRate === 'number' && Number.isFinite(prevRate) && prevRate > 0) {
    if (candidate > prevRate * 2) {
      return { ok: false, reason: `more than double previous (${candidate} vs ${prevRate})` };
    }
    if (candidate < prevRate * 0.5) {
      return { ok: false, reason: `less than half previous (${candidate} vs ${prevRate})` };
    }
  }
  return { ok: true, reason: null };
}

/**
 * Read a single cell using Tesseract with a clean primary threshold and, if ambiguous
 * or blank, a darker threshold fallback (helpful when faint watermarks or stamps overlap).
 */
async function readCellNumber(worker, PNG, img, x0, y0, x1, y1) {
  const thresholds = [135, 100, 165];
  let best = null;
  for (const th of thresholds) {
    const pngBuf = renderCellPng(PNG, img, x0, y0, x1, y1, th, 3);
    if (!pngBuf) continue;
    const { data } = await worker.recognize(pngBuf);
    const val = parseDigits(data?.text);
    const conf = typeof data?.confidence === 'number' ? data.confidence : 0;
    if (val !== null) {
      if (!best || conf > best.conf) {
        best = { value: val, conf, raw: (data?.text || '').trim(), threshold: th };
      }
      if (conf >= 82) break;
    }
  }
  return best;
}

/**
 * OCR the Bachat Bazaar column (and optionally check against Mandi/Market columns)
 * for every mapped item in a Commissioner Karachi Vegetable or Fruit JPG buffer.
 *
 * @param {Buffer} jpegBuffer
 * @param {'veg'|'fruit'} kind
 * @param {Record<string, number|null>} prevRatesBySlug
 * @returns {Promise<{
 *   accepted: Record<string, { price: number, confidence: number, raw: string }>,
 *   rejected: Array<{ slug: string, raw: string|null, value: number|null, reason: string }>,
 *   rowCount: number,
 *   gridDetected: boolean
 * }>}
 */
export async function ocrKarachiSheet(jpegBuffer, kind, prevRatesBySlug = {}) {
  const { jpeg, PNG, createWorker, PSM } = loadOcrDeps();
  const img = jpeg.decode(jpegBuffer, { useTArray: true });
  const { vLines, rowBands } = detectTableGrid(img);

  const expectedRows = kind === 'veg' ? CK_VEG_EXPECTED_ROWS : CK_FRUIT_EXPECTED_ROWS;
  const rowMap = kind === 'veg' ? CK_VEG_ROW_MAP : CK_FRUIT_ROW_MAP;

  if (rowBands.length !== expectedRows) {
    throw new Error(
      `Commissioner Karachi ${kind} table row count changed (${rowBands.length} vs expected ${expectedRows}); refusing to guess mapping`
    );
  }

  const worker = await createWorker('eng', 1, {
    logger: () => {},
  });

  const accepted = {};
  const rejected = [];

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_LINE,
      tessedit_char_whitelist: '0123456789',
    });

    for (const [slug, pos] of Object.entries(rowMap)) {
      const band = rowBands[pos.row];
      // Bachat Bazaar is the middle numeric column in both halves:
      //   left half:  [vLines[0]..vLines[1]=Market, vLines[1]..vLines[2]=Bachat Bazaar, vLines[2]..vLines[3]=Mandi]
      //   right half: [vLines[4]..vLines[5]=Market, vLines[5]..vLines[6]=Bachat Bazaar, vLines[6]..vLines[7]=Mandi]
      const x0 = pos.side === 'left' ? vLines[1] : vLines[5];
      const x1 = pos.side === 'left' ? vLines[2] : vLines[6];

      const prevRate = prevRatesBySlug[slug] ?? null;
      const hit = await readCellNumber(worker, PNG, img, x0, band.y0, x1, band.y1);
      const candidate = hit ? hit.value : null;
      const safety = passesKarachiOcrSafetyCheck(candidate, prevRate);

      if (safety.ok && candidate !== null) {
        // Cross-check suspiciously low confidence against neighboring Mandi cell (Bazaar ≈ floor(Mandi * 1.15))
        if (hit.conf < 70) {
          const mx0 = pos.side === 'left' ? vLines[2] : vLines[6];
          const mx1 = pos.side === 'left' ? vLines[3] : vLines[7];
          const mandiHit = await readCellNumber(worker, PNG, img, mx0, band.y0, mx1, band.y1);
          if (mandiHit && mandiHit.value > 0) {
            const expectedBazaar = Math.floor(mandiHit.value * 1.15);
            if (Math.abs(candidate - expectedBazaar) > 2) {
              rejected.push({
                slug,
                raw: hit.raw,
                value: candidate,
                reason: `low OCR confidence (${Math.round(hit.conf)}%) and mismatch with Mandi (${mandiHit.value} -> ~${expectedBazaar})`,
              });
              continue;
            }
          }
        }
        accepted[slug] = { price: candidate, confidence: Math.round(hit.conf), raw: hit.raw };
      } else {
        rejected.push({
          slug,
          raw: hit?.raw ?? null,
          value: candidate,
          reason: safety.reason || 'unreadable',
        });
      }
    }
  } finally {
    await worker.terminate();
  }

  return {
    accepted,
    rejected,
    rowCount: rowBands.length,
    gridDetected: true,
  };
}
