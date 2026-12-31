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

export const MIN_OCR_CONFIDENCE = 75;
export const MIN_CROSS_CHECKED_CONFIDENCE = 55;
export const CK_DEFAULT_PORTAL_URL = 'https://commissionerkarachi.gos.pk/price-list';

/**
 * Conservative PKR plausibility bounds (per kg or per dozen for kela/malta/kinnow)
 * used to catch malformed OCR digits even when no previous verified rate exists.
 */
export const CK_ITEM_BOUNDS = {
  aloo: { min: 15, max: 300 },
  pyaz: { min: 20, max: 500 },
  tamatar: { min: 15, max: 600 },
  adrak: { min: 80, max: 1500 },
  lehsan: { min: 80, max: 1500 },
  'hari-mirch': { min: 25, max: 800 },
  'phool-gobhi': { min: 20, max: 500 },
  'band-gobhi': { min: 15, max: 400 },
  palak: { min: 15, max: 300 },
  baingan: { min: 20, max: 450 },
  kheera: { min: 20, max: 500 },
  gajar: { min: 15, max: 400 },
  matar: { min: 40, max: 800 },
  bhindi: { min: 30, max: 800 },
  'shimla-mirch': { min: 30, max: 800 },
  mooli: { min: 15, max: 300 },
  lauki: { min: 20, max: 450 },
  lemon: { min: 40, max: 1200 },
  seb: { min: 60, max: 1200 },
  kela: { min: 30, max: 500 },
  amrood: { min: 40, max: 600 },
  anaar: { min: 100, max: 2000 },
  angoor: { min: 80, max: 1500 },
  papita: { min: 40, max: 700 },
  cheeku: { min: 40, max: 700 },
  kharbooza: { min: 30, max: 600 },
  tarbooz: { min: 20, max: 500 },
  aam: { min: 60, max: 1200 },
  malta: { min: 40, max: 700 },
  kinnow: { min: 40, max: 800 },
  nashpati: { min: 80, max: 1500 },
  khajoor: { min: 150, max: 3000 },
};

/**
 * Safety check:
 * Reject if zero, blank, negative, malformed, outside item plausibility bounds,
 * > 2× last verified rate, or < 0.5× last verified rate.
 */
export function passesKarachiOcrSafetyCheck(candidate, prevRate, slug = null) {
  if (typeof candidate !== 'number' || !Number.isFinite(candidate) || candidate <= 0) {
    return { ok: false, reason: 'zero, blank, or malformed' };
  }
  const bounds = slug ? CK_ITEM_BOUNDS[slug] : null;
  if (bounds && (candidate < bounds.min || candidate > bounds.max)) {
    return {
      ok: false,
      reason: `implausible value ${candidate} outside expected range [${bounds.min}, ${bounds.max}]`,
    };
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
 * Pure confidence & wholesale/retail consistency validator for one OCR cell reading.
 * Never silently accepts low-confidence OCR values when Mandi cross-check is missing or disagrees.
 */
export function evaluateKarachiOcrCandidate({
  candidate,
  confidence,
  prevRate = null,
  mandiValue = null,
  mandiConfidence = 0,
  slug = null,
  minConfidence = MIN_OCR_CONFIDENCE,
  minCrossCheckedConfidence = MIN_CROSS_CHECKED_CONFIDENCE,
}) {
  const conf = typeof confidence === 'number' && Number.isFinite(confidence) ? confidence : 0;
  const safety = passesKarachiOcrSafetyCheck(candidate, prevRate, slug);
  if (!safety.ok) {
    return { ok: false, crossChecked: false, reason: safety.reason };
  }

  const hasValidMandi =
    typeof mandiValue === 'number' &&
    Number.isFinite(mandiValue) &&
    mandiValue > 0 &&
    mandiConfidence >= minCrossCheckedConfidence;

  if (conf < minCrossCheckedConfidence) {
    return {
      ok: false,
      crossChecked: false,
      reason: `OCR confidence too low (${Math.round(conf)}% < ${minCrossCheckedConfidence}%)`,
    };
  }

  // Wholesale/retail inversion check whenever a valid Mandi wholesale figure is present
  if (hasValidMandi) {
    if (candidate < mandiValue * 0.9 || candidate > mandiValue * 1.6) {
      return {
        ok: false,
        crossChecked: true,
        reason: `Bachat Bazaar (${candidate}) inconsistent with Mandi wholesale (${mandiValue})`,
      };
    }
  }

  // Medium confidence (55–74%) requires independent corroboration from Mandi wholesale cell
  if (conf < minConfidence) {
    if (!hasValidMandi) {
      return {
        ok: false,
        crossChecked: false,
        reason: `low OCR confidence (${Math.round(conf)}% < ${minConfidence}%) without readable Mandi cross-check`,
      };
    }
    const expectedBazaar = Math.floor(mandiValue * 1.15);
    if (Math.abs(candidate - expectedBazaar) > 2) {
      return {
        ok: false,
        crossChecked: true,
        reason: `low OCR confidence (${Math.round(conf)}%) and mismatch with Mandi (${mandiValue} -> ~${expectedBazaar})`,
      };
    }
    return { ok: true, crossChecked: true, reason: null };
  }

  return { ok: true, crossChecked: hasValidMandi, reason: null };
}

/**
 * Read a single cell using Tesseract with a clean primary threshold and, if ambiguous
 * or blank, darker/lighter threshold fallbacks (helpful when faint watermarks or stamps overlap).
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
 * OCR the Bachat Bazaar (retail) and Mandi (wholesale) columns for every mapped item
 * in a Commissioner Karachi Vegetable or Fruit JPG buffer.
 *
 * @param {Buffer} jpegBuffer
 * @param {'veg'|'fruit'} kind
 * @param {Record<string, number|null>} prevRatesBySlug
 * @param {{ sourceUrl?: string|null, publicationDate?: string|null, minConfidence?: number }} meta
 */
export async function ocrKarachiSheet(jpegBuffer, kind, prevRatesBySlug = {}, meta = {}) {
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

  const sourceUrl = meta?.sourceUrl || null;
  const publicationDate =
    typeof meta?.publicationDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(meta.publicationDate)
      ? meta.publicationDate
      : null;
  const minConfidence =
    typeof meta?.minConfidence === 'number' ? meta.minConfidence : MIN_OCR_CONFIDENCE;

  const worker = await createWorker('eng', 1, {
    logger: () => {},
  });

  const accepted = {};
  const rejected = [];
  const unavailable = {};
  let confidenceSum = 0;

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_LINE,
      tessedit_char_whitelist: '0123456789',
    });

    for (const [slug, pos] of Object.entries(rowMap)) {
      const band = rowBands[pos.row];
      //   left half:  [vLines[0]..vLines[1]=Market, vLines[1]..vLines[2]=Bachat Bazaar, vLines[2]..vLines[3]=Mandi]
      //   right half: [vLines[4]..vLines[5]=Market, vLines[5]..vLines[6]=Bachat Bazaar, vLines[6]..vLines[7]=Mandi]
      const x0 = pos.side === 'left' ? vLines[1] : vLines[5];
      const x1 = pos.side === 'left' ? vLines[2] : vLines[6];
      const mx0 = pos.side === 'left' ? vLines[2] : vLines[6];
      const mx1 = pos.side === 'left' ? vLines[3] : vLines[7];

      const prevRate = prevRatesBySlug[slug] ?? null;
      const hit = await readCellNumber(worker, PNG, img, x0, band.y0, x1, band.y1);
      const candidate = hit ? hit.value : null;
      const conf = hit ? hit.conf : 0;

      // Always read neighboring Mandi wholesale cell when confidence isn't ultra-high (or for wholesale tracking)
      const mandiHit = await readCellNumber(worker, PNG, img, mx0, band.y0, mx1, band.y1);
      const mandiValue =
        mandiHit && mandiHit.value > 0 && mandiHit.conf >= MIN_CROSS_CHECKED_CONFIDENCE
          ? mandiHit.value
          : null;

      const verdict = evaluateKarachiOcrCandidate({
        candidate,
        confidence: conf,
        prevRate,
        mandiValue: mandiHit?.value ?? null,
        mandiConfidence: mandiHit?.conf ?? 0,
        slug,
        minConfidence,
      });

      if (verdict.ok && candidate !== null) {
        const roundedConf = Math.round(conf);
        confidenceSum += roundedConf;
        accepted[slug] = {
          price: candidate,
          retailPrice: candidate,
          wholesalePrice: mandiValue,
          priceType: 'bachat_bazaar_retail',
          wholesalePriceType: mandiValue !== null ? 'mandi_wholesale' : null,
          confidence: roundedConf,
          mandiConfidence: mandiHit ? Math.round(mandiHit.conf) : null,
          crossChecked: verdict.crossChecked,
          raw: hit.raw,
          sourceName: 'Commissioner Karachi Division (Official Price List OCR)',
          sourceUrl,
          publicationDate,
          dataStatus: 'official',
          isOfficial: true,
        };
      } else {
        const reason = verdict.reason || 'unreadable';
        rejected.push({
          slug,
          raw: hit?.raw ?? null,
          value: candidate,
          confidence: Math.round(conf),
          wholesaleValue: mandiValue,
          reason,
        });
        unavailable[slug] = {
          price: null,
          value: null,
          retailPrice: null,
          wholesalePrice: mandiValue,
          dataStatus: 'unavailable',
          isAvailable: false,
          isOfficial: false,
          sourceName: 'Commissioner Karachi Division (Official Price List OCR)',
          sourceUrl,
          publicationDate,
          unavailableReason: reason,
        };
      }
    }
  } finally {
    await worker.terminate();
  }

  const totalMapped = Object.keys(rowMap).length;
  const acceptedCount = Object.keys(accepted).length;

  return {
    accepted,
    rejected,
    unavailable,
    rowCount: rowBands.length,
    gridDetected: true,
    sourceUrl,
    publicationDate,
    stats: {
      totalMapped,
      acceptedCount,
      rejectedCount: rejected.length,
      unavailableCount: Object.keys(unavailable).length,
      avgConfidence: acceptedCount > 0 ? Math.round(confidenceSum / acceptedCount) : null,
      minConfidenceThreshold: minConfidence,
      minCrossCheckedConfidence: MIN_CROSS_CHECKED_CONFIDENCE,
    },
  };
}
