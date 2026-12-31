import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  computeMeaningfulDiff,
  EXPECTED_CITIES,
  EXPECTED_COMMODITY_UNITS,
  parseFetchLogStatus,
  validateApiRatesPayload,
  validateRatesJson,
} from './validate-rates.mjs';
import { createRateRecord, createUnavailableRateRecord } from './lib/rateSchema.mjs';
import { getTodayPktISO } from './lib/pktDate.mjs';
import { updateItemRecord } from './fetch-rates.mjs';

const execFileAsync = promisify(execFile);
const VALIDATE_SCRIPT = path.resolve(process.cwd(), 'scripts', 'validate-rates.mjs');

const REF_ISO = '2026-12-30T12:00:00.000Z';
const REF_MS = Date.parse(REF_ISO);
const REF_PKT = getTodayPktISO(REF_MS); // 2026-12-30

function makeValidEntry(overrides = {}) {
  return {
    rate: 100,
    previousRate: null,
    changeAmount: 0,
    unit: 'kg',
    date: REF_PKT,
    cadence: 'daily',
    outOfSeason: false,
    sourceUrl: 'https://www.pbs.gov.pk/wp-content/uploads/2026/Annex_30.12.2026.xlsx',
    sourceClassification: 'official',
    dataStatus: 'official',
    isOfficial: true,
    priceType: 'retail_survey',
    ...overrides,
  };
}

function makeValidRatesJson() {
  const cities = {};
  for (const city of EXPECTED_CITIES) {
    cities[city] = {
      sabzi: {
        aloo: makeValidEntry({ rate: 80, unit: 'kg', cadence: 'weekly' }),
        pyaz: makeValidEntry({ rate: 110, unit: 'kg', cadence: 'weekly' }),
      },
      phal: {
        seb: makeValidEntry({ rate: 250, unit: 'kg', cadence: 'weekly' }),
        kela: makeValidEntry({ rate: 180, unit: 'dozen', cadence: 'weekly' }),
        aam: makeValidEntry({
          rate: null,
          unit: 'kg',
          date: null,
          outOfSeason: true,
          sourceUrl: null,
          sourceClassification: 'unavailable',
          dataStatus: 'unavailable',
          isOfficial: false,
        }),
      },
      rashan: {
        atta: makeValidEntry({ rate: 1100, unit: EXPECTED_COMMODITY_UNITS.atta, cadence: 'weekly' }),
        'cooking-oil': makeValidEntry({ rate: 550, unit: 'litre', cadence: 'weekly' }),
        doodh: makeValidEntry({ rate: 210, unit: 'litre', cadence: 'weekly' }),
        anda: makeValidEntry({ rate: 320, unit: 'dozen', cadence: 'weekly' }),
      },
    };
  }

  return {
    schemaVersion: 1,
    updatedAt: REF_ISO,
    updatedDatePKT: REF_PKT,
    gasBijli: {
      petrol: makeValidEntry({
        rate: 255.63,
        unit: 'litre',
        sourceUrl: 'https://www.ogra.org.pk/download/19598?lang=en',
        notificationId: '19598',
        priceType: undefined,
      }),
      diesel: makeValidEntry({
        rate: 258.64,
        unit: 'litre',
        sourceUrl: 'https://www.ogra.org.pk/download/19598?lang=en',
        notificationId: '19598',
        priceType: undefined,
      }),
      'hi-octane': makeValidEntry({
        rate: 310,
        unit: 'litre',
        sourceUrl: 'https://psopk.com/en/fuels/fuel-prices',
        priceType: undefined,
      }),
      'mitti-ka-tel': makeValidEntry({
        rate: 190,
        unit: 'litre',
        sourceUrl: 'https://psopk.com/en/fuels/fuel-prices',
        priceType: undefined,
      }),
      'lpg-per-kg': makeValidEntry({
        rate: 250,
        unit: 'kg',
        cadence: 'monthly',
        sourceUrl: 'https://www.pbs.gov.pk/wp-content/uploads/2026/Annex_30.12.2026.xlsx',
        sourceClassification: 'derived',
        dataStatus: 'derived',
        isOfficial: false,
        isDerived: true,
        surveyPackSize: '11.67 kg cylinder',
        priceType: undefined,
      }),
      'lpg-cylinder': makeValidEntry({
        rate: 2950,
        unit: '11.8 kg',
        cadence: 'monthly',
        sourceUrl: 'https://www.pbs.gov.pk/wp-content/uploads/2026/Annex_30.12.2026.xlsx',
        sourceClassification: 'derived',
        dataStatus: 'derived',
        isOfficial: false,
        isDerived: true,
        surveyPackSize: '11.67 kg cylinder',
        packSize: '11.8 kg',
        priceType: undefined,
      }),
      cng: makeValidEntry({
        rate: 320,
        unit: 'kg',
        cadence: 'daily',
        sourceUrl: 'https://www.pbs.gov.pk/wp-content/uploads/2026/Annex_30.12.2026.xlsx',
        priceType: undefined,
      }),
      'bijli-unit': makeValidEntry({
        rate: 33.1,
        unit: 'unit',
        cadence: 'monthly',
        sourceUrl: 'https://fesco.com.pk/tariff',
        priceType: undefined,
      }),
      'sui-gas-unit': makeValidEntry({
        rate: 2566.5,
        unit: 'MMBTU',
        cadence: 'monthly',
        sourceUrl: 'https://www.pbs.gov.pk/wp-content/uploads/2026/Annex_30.12.2026.xlsx',
        priceType: undefined,
      }),
    },
    cities,
    hajj: {
      totalCostPkr: 1075000,
      year: 2025,
      date: '2025-01-01',
      isPreviousYear: true,
      sourceUrl: 'https://mora.gov.pk/',
      lastCheckedAt: REF_ISO,
    },
    umrah: {
      startingPackagePkr: 235000,
      durationDays: 14,
      date: REF_PKT,
    },
  };
}

test('1. accepts valid Batch 2 rates.json payload', () => {
  const res = validateRatesJson(makeValidRatesJson(), { referenceNow: REF_MS });
  assert.equal(res.valid, true, res.errors.join('\n'));
  assert.equal(res.errors.length, 0);
  assert.equal(res.stats.gasValid, 9);
});

test('2. rejects missing sections and empty root payload', () => {
  assert.equal(validateRatesJson(null).valid, false);
  const res = validateRatesJson({ schemaVersion: 1, updatedAt: REF_ISO, updatedDatePKT: REF_PKT });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('gasBijli')));
  assert.ok(res.errors.some((e) => e.includes('cities')));
});

test('3. rejects invalid, non-finite, impossible prices and unavailable represented as 0', () => {
  const d = makeValidRatesJson();
  d.gasBijli.petrol.rate = 0; // unavailable as zero
  d.gasBijli.diesel.rate = 99999; // impossible price
  d.gasBijli.cng.rate = Number.NaN;
  d.cities.Karachi.sabzi.aloo.rate = 'abc';
  const res = validateRatesJson(d, { referenceNow: REF_MS });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('petrol') && e.includes('never 0')));
  assert.ok(res.errors.some((e) => e.includes('diesel') && e.includes('bounds')));
  assert.ok(res.errors.some((e) => e.includes('cng') && e.includes('finite')));
  assert.ok(res.errors.some((e) => e.includes('aloo') && e.includes('non-numeric')));
});

test('4. rejects negative prices', () => {
  const d = makeValidRatesJson();
  d.gasBijli.petrol.rate = -250;
  d.cities.Lahore.phal.seb.rate = -10;
  const res = validateRatesJson(d, { referenceNow: REF_MS });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('negative') && e.includes('petrol')));
  assert.ok(res.errors.some((e) => e.includes('negative') && e.includes('seb')));
});

test('5. rejects invalid dates, impossible calendar days, future dates, and PKT mismatch', () => {
  const d = makeValidRatesJson();
  d.updatedAt = '2026-12-30T21:00:00.000Z'; // 2026-12-31 in PKT!
  d.updatedDatePKT = '2026-12-30'; // mismatch with PKT
  d.gasBijli.petrol.date = '2026-02-30'; // impossible calendar date
  d.gasBijli.diesel.date = '2027-01-15'; // future date
  const res = validateRatesJson(d, { referenceNow: REF_MS });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('updatedDatePKT')));
  assert.ok(res.errors.some((e) => e.includes('petrol') && e.includes('date')));
  assert.ok(res.errors.some((e) => e.includes('diesel') && e.includes('future')));
});

test('6. rejects missing/invalid sourceUrl and private mirror marked official', () => {
  const d = makeValidRatesJson();
  d.cities.Karachi.sabzi.pyaz.sourceUrl = '';
  d.gasBijli.petrol.sourceUrl = 'https://investify.pk/petrol';
  d.gasBijli.petrol.sourceName = 'Investify Mirror';
  d.gasBijli.petrol.sourceClassification = 'official';
  d.gasBijli.petrol.isOfficial = true;
  const res = validateRatesJson(d, { referenceNow: REF_MS });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('pyaz') && e.includes('sourceUrl')));
  assert.ok(res.errors.some((e) => e.includes('petrol') && e.includes('private mirror')));
});

test('7. validates units, pack sizes, Sui Gas MMBTU, LPG distinction, and petrol/diesel notifications', () => {
  const d = makeValidRatesJson();
  d.gasBijli['sui-gas-unit'].unit = 'unit'; // must be MMBTU
  d.cities.Karachi.rashan.atta.unit = 'kg'; // must be 10 kg
  d.cities.Karachi.phal.kela.unit = 'kg'; // must be dozen
  d.gasBijli.diesel.notificationId = '99999'; // mismatch with petrol 19598
  d.gasBijli.diesel.sourceUrl = 'https://www.ogra.org.pk/download/99999?lang=en';
  d.gasBijli['lpg-cylinder'].sourceClassification = 'official'; // PBS LPG cannot be official OGRA
  d.gasBijli['lpg-cylinder'].isOfficial = true;
  d.gasBijli['lpg-cylinder'].notificationId = '12345';
  const res = validateRatesJson(d, { referenceNow: REF_MS });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('sui-gas-unit') && e.includes('MMBTU')));
  assert.ok(res.errors.some((e) => e.includes('atta') && e.includes('10 kg')));
  assert.ok(res.errors.some((e) => e.includes('kela') && e.includes('dozen')));
  assert.ok(res.errors.some((e) => e.includes('notification mismatch')));
  assert.ok(res.errors.some((e) => e.includes('lpg-cylinder') && e.includes('derived')));
  assert.ok(res.errors.some((e) => e.includes('lpg-cylinder') && e.includes('notificationId')));
});

test('8. rejects wholesale/retail mixing against source host', () => {
  const d = makeValidRatesJson();
  d.cities.Lahore.sabzi.aloo.sourceUrl = 'http://www.amis.pk/ViewPrices.aspx';
  d.cities.Lahore.sabzi.aloo.priceType = 'retail_survey';
  d.cities.Karachi.sabzi.aloo.sourceUrl = 'https://www.pbs.gov.pk/Annex.xlsx';
  d.cities.Karachi.sabzi.aloo.priceType = 'wholesale_mandi';
  const res = validateRatesJson(d, { referenceNow: REF_MS });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('AMIS') && e.includes('retail')));
  assert.ok(res.errors.some((e) => e.includes('PBS') && e.includes('wholesale')));
});

test('9. validates API gold/currency separation and blocks private mirrors claiming official', () => {
  const validPayload = {
    gold24kPerTola: createRateRecord({
      price: 285000,
      unit: 'tola',
      currency: 'PKR',
      sourceName: 'Investify (APGJSA-attributed Mirror)',
      sourceUrl: 'https://investify.pk/gold',
      sourceClassification: 'private_mirror',
      rateCategory: 'gold_local_apgjsa_mirror',
      effectiveDate: REF_PKT,
      retrievedAt: REF_MS,
    }),
    goldWorldSpotUsdPerOz: createRateRecord({
      price: 2650,
      unit: 'oz',
      currency: 'USD',
      sourceName: 'Fawazahmed0 XAU Spot',
      sourceUrl: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xau.json',
      sourceClassification: 'international_spot',
      rateCategory: 'gold_international_spot_xau',
      effectiveDate: REF_PKT,
      retrievedAt: REF_MS,
    }),
    usdPkr: createRateRecord({
      price: 278.5,
      unit: 'USD',
      currency: 'PKR',
      sourceName: 'Investify (SBP Interbank Mirror)',
      sourceUrl: 'https://investify.pk/fx',
      sourceClassification: 'private_mirror',
      rateCategory: 'usd_pkr_interbank_mirror',
      effectiveDate: REF_PKT,
      retrievedAt: REF_MS,
    }),
    usdPkrOpenMarketBuy: createRateRecord({
      price: 279.0,
      unit: 'USD',
      currency: 'PKR',
      sourceName: 'Open Market Buy Mirror',
      sourceClassification: 'private_aggregator',
      rateCategory: 'usd_pkr_open_market_buy',
      effectiveDate: REF_PKT,
      retrievedAt: REF_MS,
    }),
    usdPkrOpenMarketSell: createRateRecord({
      price: 281.0,
      unit: 'USD',
      currency: 'PKR',
      sourceName: 'Open Market Sell Mirror',
      sourceClassification: 'private_aggregator',
      rateCategory: 'usd_pkr_open_market_sell',
      effectiveDate: REF_PKT,
      retrievedAt: REF_MS,
    }),
    diesel: createUnavailableRateRecord({
      unit: 'litre',
      rateCategory: 'diesel',
      sourceName: 'OGRA',
      reason: 'Empty PDF',
    }),
  };
  assert.equal(validateApiRatesPayload(validPayload, { referenceNow: REF_MS }).valid, true);

  // Mix XAU into local gold + open-market into interbank + invert buy/sell + mark mirror official
  const badPayload = {
    gold24kPerTola: {
      ...validPayload.gold24kPerTola,
      sourceClassification: 'international_spot',
      rateCategory: 'gold_international_spot_xau',
    },
    usdPkr: {
      ...validPayload.usdPkr,
      sourceName: 'Open Market Forex',
      sourceClassification: 'official',
      isOfficial: true,
    },
    usdPkrOpenMarketBuy: { ...validPayload.usdPkrOpenMarketBuy, price: 282, value: 282 },
    usdPkrOpenMarketSell: { ...validPayload.usdPkrOpenMarketSell, price: 280, value: 280 },
  };
  const badRes = validateApiRatesPayload(badPayload, { referenceNow: REF_MS });
  assert.equal(badRes.valid, false);
  assert.ok(badRes.errors.some((e) => e.includes('gold24kPerTola')));
  assert.ok(badRes.errors.some((e) => e.includes('open-market')));
  assert.ok(badRes.errors.some((e) => e.includes('private mirror')));
  assert.ok(badRes.errors.some((e) => e.includes('lower than open-market buy')));
});

test('10. parses partial source failure vs total source failure logs', () => {
  const partialLog = [
    '=== OFFICIAL SOURCE STATUS ===',
    '  OGRA: OK (petrol, diesel)',
    '  PSO_Fuels: OK (hi-octane: Rs 310)',
    '  PBS_SPI: FAILED (HTTP 503)',
    '  AMIS_Punjab: OK (date 2026-12-30)',
    '  Commissioner_Karachi: OK (Bazaar Grade-1, veg OCR FAILED (empty PDF))',
    '  DISCO_FESCO_Bijli: OK (Rs 33.1/kWh)',
    '  KP_Zarat_Peshawar: STALE (date 2026-12-20 > 3 days; skipped)',
    '  MoRA_Hajj: OK (unchanged)',
    '=== COVERAGE SUMMARY (2026-12-30) ===',
  ].join('\n');
  const p = parseFetchLogStatus(partialLog);
  assert.equal(p.status, 'partial');
  assert.equal(p.failedCore, 1);
  assert.equal(p.staleCore, 1);
  assert.equal(p.ocrIssues.length, 1);

  const totalLog = [
    '=== OFFICIAL SOURCE STATUS ===',
    '  OGRA: FAILED (timeout)',
    '  PSO_Fuels: FAILED (timeout)',
    '  PBS_SPI: FAILED (timeout)',
    '  AMIS_Punjab: FAILED (timeout)',
    '  Commissioner_Karachi: FAILED (timeout)',
    '  DISCO_FESCO_Bijli: FAILED (timeout)',
    '  KP_Zarat_Peshawar: FAILED (timeout)',
    '=== COVERAGE SUMMARY (2026-12-30) ===',
  ].join('\n');
  const t = parseFetchLogStatus(totalLog);
  assert.equal(t.status, 'total_failure');
  assert.equal(t.okCore, 0);
  assert.equal(t.failedCore, 7);
});

test('11. detects timestamp-only updates vs meaningful updates vs wiped valid rates', () => {
  const prev = makeValidRatesJson();
  const tsOnly = structuredClone(prev);
  tsOnly.updatedAt = '2026-12-30T16:00:00.000Z';
  const d1 = computeMeaningfulDiff(prev, tsOnly);
  assert.equal(d1.hasMeaningfulChanges, false);
  assert.equal(d1.timestampOnly, true);

  const changed = structuredClone(prev);
  changed.gasBijli.petrol.rate = 259.0;
  const d2 = computeMeaningfulDiff(prev, changed);
  assert.equal(d2.hasMeaningfulChanges, true);
  assert.equal(d2.wipedValidCount, 0);

  const wiped = structuredClone(prev);
  wiped.gasBijli.diesel.rate = null;
  const d3 = computeMeaningfulDiff(prev, wiped);
  assert.equal(d3.wipedValidCount, 1);
  assert.deepEqual(d3.wipedValidKeys, ['gasBijli.diesel']);
});

test('12. CLI protects existing valid production file on invalid/empty/timestamp-only/total-failure runs and promotes meaningful valid updates', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ahp-val-test-'));
  try {
    const prodPath = path.join(tmpDir, 'rates.prod.json');
    const prevPath = path.join(tmpDir, 'rates.prev.json');
    const candPath = path.join(tmpDir, 'rates.cand.json');
    const logPath = path.join(tmpDir, 'fetch.log');
    const summaryPath = path.join(tmpDir, 'summary.md');

    const prev = makeValidRatesJson();
    const prevText = `${JSON.stringify(prev, null, 2)}\n`;
    await fs.writeFile(prodPath, prevText);
    await fs.writeFile(prevPath, prevText);

    // 12a. Timestamp-only -> exit 0, do NOT promote
    const tsOnly = structuredClone(prev);
    tsOnly.updatedAt = '2026-12-30T17:00:00.000Z';
    await fs.writeFile(candPath, JSON.stringify(tsOnly));
    await execFileAsync('node', [
      VALIDATE_SCRIPT,
      '--candidate', candPath,
      '--previous', prevPath,
      '--promote-to', prodPath,
      '--summary-out', summaryPath,
    ]);
    assert.equal(await fs.readFile(prodPath, 'utf8'), prevText);
    assert.ok((await fs.readFile(summaryPath, 'utf8')).includes('Timestamp-only'));

    // 12b. Empty/invalid candidate -> exit 1, preserve prodPath
    await fs.writeFile(candPath, '');
    await assert.rejects(
      execFileAsync('node', [
        VALIDATE_SCRIPT,
        '--candidate', candPath,
        '--previous', prevPath,
        '--promote-to', prodPath,
      ])
    );
    assert.equal(await fs.readFile(prodPath, 'utf8'), prevText);

    // 12c. Wiped valid rate -> exit 1, preserve prodPath
    const wiped = structuredClone(prev);
    wiped.gasBijli.petrol.rate = null;
    await fs.writeFile(candPath, JSON.stringify(wiped));
    await assert.rejects(
      execFileAsync('node', [
        VALIDATE_SCRIPT,
        '--candidate', candPath,
        '--previous', prevPath,
        '--promote-to', prodPath,
      ])
    );
    assert.equal(await fs.readFile(prodPath, 'utf8'), prevText);

    // 12d. Total source failure log -> exit 1, preserve prodPath
    const meaningful = structuredClone(prev);
    meaningful.gasBijli.petrol.rate = 259.5;
    await fs.writeFile(candPath, JSON.stringify(meaningful));
    await fs.writeFile(
      logPath,
      [
        '=== OFFICIAL SOURCE STATUS ===',
        '  OGRA: FAILED (500)',
        '  PSO_Fuels: FAILED (500)',
        '  PBS_SPI: FAILED (500)',
        '  AMIS_Punjab: FAILED (500)',
        '  Commissioner_Karachi: FAILED (500)',
        '  DISCO_FESCO_Bijli: FAILED (500)',
        '  KP_Zarat_Peshawar: FAILED (500)',
      ].join('\n')
    );
    await assert.rejects(
      execFileAsync('node', [
        VALIDATE_SCRIPT,
        '--candidate', candPath,
        '--previous', prevPath,
        '--fetch-log', logPath,
        '--promote-to', prodPath,
      ])
    );
    assert.equal(await fs.readFile(prodPath, 'utf8'), prevText);

    // 12e. Meaningful valid update with OK log -> exit 0, atomically promoted
    await fs.writeFile(
      logPath,
      [
        '=== OFFICIAL SOURCE STATUS ===',
        '  OGRA: OK (petrol, diesel)',
        '  PSO_Fuels: OK (hi-octane)',
        '  PBS_SPI: OK (Annex)',
        '  AMIS_Punjab: OK (date 2026-12-30)',
        '  Commissioner_Karachi: OK (portal veg: 2026-12-30)',
        '  DISCO_FESCO_Bijli: OK (Rs 33.1/kWh)',
        '  KP_Zarat_Peshawar: OK (date 2026-12-30, 12 items)',
      ].join('\n')
    );
    await execFileAsync('node', [
      VALIDATE_SCRIPT,
      '--candidate', candPath,
      '--previous', prevPath,
      '--fetch-log', logPath,
      '--promote-to', prodPath,
      '--summary-out', summaryPath,
    ]);
    const promoted = JSON.parse(await fs.readFile(prodPath, 'utf8'));
    assert.equal(promoted.gasBijli.petrol.rate, 259.5);
    assert.ok((await fs.readFile(summaryPath, 'utf8')).includes('SUCCESS'));
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('13. Phase 3: updateItemRecord prevents cross-source, cross-unit, cross-cadence, and cross-priceType deltas while computing matching-basis deltas cleanly', () => {
  const ckUrl = 'https://commissionerkarachi.gos.pk/storage/price-lists/test.jpg';
  const pbsUrl = 'https://www.pbs.gov.pk/wp-content/uploads/2026/Annex_24.12.2026.xlsx';

  // Same source, same unit, same cadence, same priceType across advancing dates -> real delta
  const prevSame = {
    rate: 80,
    previousRate: null,
    changeAmount: 0,
    unit: 'kg',
    date: '2026-12-29',
    cadence: 'daily',
    sourceUrl: ckUrl,
    priceType: 'bachat_bazaar_retail',
  };
  const nextSame = updateItemRecord(prevSame, 86, '2026-12-30', ckUrl, 'sabzi', 'daily', false, {
    priceType: 'bachat_bazaar_retail',
  });
  assert.equal(nextSame.previousRate, 80);
  assert.equal(nextSame.changeAmount, 6);

  // Cross-source (PBS SPI -> Commissioner Karachi): must NOT compute -41.57 style delta
  const prevPbs = {
    rate: 75.57,
    previousRate: 74,
    changeAmount: 1.57,
    unit: 'kg',
    date: '2026-12-24',
    cadence: 'weekly',
    sourceUrl: pbsUrl,
    priceType: 'retail_survey',
  };
  const nextCk = updateItemRecord(prevPbs, 55, '2026-12-30', ckUrl, 'sabzi', 'daily', false, {
    priceType: 'bachat_bazaar_retail',
  });
  assert.equal(nextCk.rate, 55);
  assert.equal(nextCk.previousRate, null);
  assert.equal(nextCk.changeAmount, 0);

  // Same host but different priceType (wholesale_mandi vs bachat_bazaar_retail) -> reset delta
  const nextMixedType = updateItemRecord(prevSame, 72, '2026-12-30', ckUrl, 'sabzi', 'daily', false, {
    priceType: 'wholesale_mandi',
  });
  assert.equal(nextMixedType.previousRate, null);
  assert.equal(nextMixedType.changeAmount, 0);

  // Same host but different cadence (weekly vs daily) -> reset delta
  const nextMixedCadence = updateItemRecord(prevSame, 75, '2026-12-30', ckUrl, 'sabzi', 'weekly', false, {
    priceType: 'bachat_bazaar_retail',
  });
  assert.equal(nextMixedCadence.previousRate, null);
  assert.equal(nextMixedCadence.changeAmount, 0);

  // Validation rejects cross-source comparison carrying prevEntry rate as previousRate
  const prevJson = makeValidRatesJson();
  prevJson.cities.Karachi.sabzi.aloo = makeValidEntry({
    rate: 75.57,
    unit: 'kg',
    cadence: 'weekly',
    sourceUrl: pbsUrl,
    priceType: 'retail_survey',
  });
  const badCross = makeValidRatesJson();
  badCross.cities.Karachi.sabzi.aloo = makeValidEntry({
    rate: 55,
    previousRate: 75.57,
    changeAmount: -20.57,
    unit: 'kg',
    cadence: 'daily',
    sourceUrl: ckUrl,
    priceType: 'bachat_bazaar_retail',
  });
  const crossRes = validateRatesJson(badCross, { previousData: prevJson, referenceNow: REF_MS });
  assert.equal(crossRes.valid, false);
  assert.ok(crossRes.errors.some((e) => e.includes('cross-source/cross-cadence comparison rejected')));
});

