'use strict';

// Posten Bring Norway domestic Brev & Norgespakke (Liten / Stor) tariff engine.
// All monetary amounts are in integer øre (100 øre = 1 NOK) to eliminate floating-point drift.
// Effective 2026-02-01, Posten moved domestic Brev (< 2 kg) from weight tiers to physical format tiers;
// 2025 legacy weight+thickness tiers are also retained for historical verification.

const LAW_META = Object.freeze({
  region: 'NO',
  taxYear: '2025-2026',
  effectiveFrom: '2026-02-01',
  reviewDue: '2027-01-01',
  authority: 'Posten Bring Norge',
  officialUrl: 'https://www.posten.no/priser'
});

const BREV_2026_TIERS = Object.freeze([
  Object.freeze({
    id: 'brev-lite',
    maxL: 25.0,
    maxW: 17.6,
    maxT: 0.5,
    maxWeightG: 2000,
    priceOre: 2800,
    counterOnly: false,
    formatCode: 'B5'
  }),
  Object.freeze({
    id: 'brev-stort',
    maxL: 35.3,
    maxW: 25.0,
    maxT: 2.0,
    maxWeightG: 2000,
    priceOre: 4600,
    counterOnly: false,
    formatCode: 'B4'
  }),
  Object.freeze({
    id: 'brev-ekstra',
    maxL: 35.3,
    maxW: 25.0,
    maxT: 7.0,
    maxWeightG: 2000,
    priceOre: 6900,
    counterOnly: true,
    formatCode: '35.3×25×7'
  }),
  Object.freeze({
    id: 'brev-pluss',
    maxL: 60.0,
    maxSumLWT: 90.0,
    maxWeightG: 2000,
    priceOre: 9900,
    counterOnly: true,
    formatCode: 'L+B+T≤90'
  })
]);

const BREV_2025_STANDARD_WEIGHTS = Object.freeze([
  [20, 3300],
  [50, 4300],
  [100, 5500],
  [350, 8000],
  [1000, 13500],
  [2000, 19000]
]);

const BREV_2025_THICK_WEIGHTS = Object.freeze([
  [350, 9500],
  [1000, 17500],
  [2000, 23000]
]);

const NORGESPAKKE_LITEN = Object.freeze({
  id: 'pakke-liten',
  maxL: 35.0,
  maxW: 25.0,
  maxT: 12.0,
  maxWeightG: 5000,
  baseOre: 7600,
  mailboxSurchargeOre: 900
});

const NORGESPAKKE_STOR = Object.freeze({
  id: 'pakke-stor',
  stdL: 120.0,
  stdW: 60.0,
  stdT: 60.0,
  oversizeMaxL: 240.0,
  oversizeMaxLengthPlusGirth: 360.0,
  maxWeightG: 35000,
  handlingSurchargeOre: 20500,
  codSurchargeOre: 11100,
  tiers: Object.freeze([
    Object.freeze({ id: 'stor-10', maxWeightG: 10000, onlineOre: 14000, counterOre: 18200 }),
    Object.freeze({ id: 'stor-25', maxWeightG: 25000, onlineOre: 25100, counterOre: 29300 }),
    Object.freeze({ id: 'stor-35', maxWeightG: 35000, onlineOre: 33500, counterOre: 37200 })
  ])
});

function parseIsoUtcDate(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isReviewOverdue(meta = LAW_META, now = new Date()) {
  const dueMs = parseIsoUtcDate(meta?.reviewDue);
  if (dueMs === null) return false;
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) return false;
  const todayMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayMs >= dueMs;
}

function roundTenth(val) {
  return Math.round(val * 10) / 10;
}

function clampDim(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(300, Math.max(0.1, roundTenth(n)));
}

function clampWeightG(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(100000, Math.max(1, Math.round(n)));
}

function normalizeInput(raw = {}) {
  const d1 = clampDim(raw.lengthCm, 32.0);
  const d2 = clampDim(raw.widthCm, 23.0);
  const d3 = clampDim(raw.heightCm, 0.4);
  const sorted = [d1, d2, d3].sort((a, b) => b - a);
  const L = sorted[0];
  const W = sorted[1];
  const T = sorted[2];
  const sumLWT = roundTenth(L + W + T);
  const lengthPlusGirth = roundTenth(L + 2 * (W + T));
  const weightG = clampWeightG(raw.weightG, 80);
  const tariff = raw.tariff === '2025' ? '2025' : '2026';
  const channel = raw.channel === 'counter' ? 'counter' : 'online';
  const mailboxPickup = Boolean(raw.mailboxPickup);
  const rollOrUnpacked = Boolean(raw.rollOrUnpacked);
  const cod = Boolean(raw.cod);

  return {
    rawDims: { lengthCm: d1, widthCm: d2, heightCm: d3 },
    dims: { L, W, T, sumLWT, lengthPlusGirth },
    weightG,
    tariff,
    channel,
    mailboxPickup,
    rollOrUnpacked,
    cod
  };
}

function fitsBox(dims, maxL, maxW, maxT) {
  return dims.L <= maxL && dims.W <= maxW && dims.T <= maxT;
}

function lookup2025BrevOre(weightG, isThick) {
  const table = isThick ? BREV_2025_THICK_WEIGHTS : BREV_2025_STANDARD_WEIGHTS;
  for (const [limitG, ore] of table) {
    if (weightG <= limitG) return { limitG, ore };
  }
  return null;
}

function evaluateBrev2026(cfg) {
  const { dims, weightG } = cfg;
  const overWeight = weightG > 2000;
  return BREV_2026_TIERS.map(tier => {
    const fitsSize = tier.maxSumLWT
      ? (dims.L <= tier.maxL && dims.sumLWT <= tier.maxSumLWT)
      : fitsBox(dims, tier.maxL, tier.maxW, tier.maxT);
    const eligible = !overWeight && fitsSize;
    let reasonKey = 'fitOk';
    if (overWeight && !fitsSize) reasonKey = 'overWeightAndSize';
    else if (overWeight) reasonKey = 'overWeight2kg';
    else if (!fitsSize) reasonKey = 'overDimensions';

    const marginT = tier.maxT !== undefined ? roundTenth(tier.maxT - dims.T) : roundTenth(tier.maxSumLWT - dims.sumLWT);
    return {
      id: tier.id,
      group: 'brev',
      eligible,
      reasonKey,
      baseOre: tier.priceOre,
      surchargeOre: 0,
      totalOre: tier.priceOre,
      tracked: false,
      counterOnly: tier.counterOnly,
      onlineOnly: false,
      maxWeightG: tier.maxWeightG,
      formatCode: tier.formatCode,
      marginCm: marginT
    };
  });
}

function evaluateBrev2025(cfg) {
  const { dims, weightG } = cfg;
  const overWeight = weightG > 2000;
  const fitsStdBox = fitsBox(dims, 35.3, 25.0, 2.0);
  const fitsEkstraBox = fitsBox(dims, 35.3, 25.0, 7.0);
  const fitsPlussBox = dims.L <= 60.0 && dims.sumLWT <= 90.0;

  const stdLookup = lookup2025BrevOre(weightG, false);
  const thickLookup = lookup2025BrevOre(weightG, true);

  return [
    {
      id: 'brev-lite',
      group: 'brev',
      eligible: !overWeight && fitsBox(dims, 25.0, 17.6, 0.5),
      reasonKey: overWeight ? 'overWeight2kg' : (fitsBox(dims, 25.0, 17.6, 0.5) ? 'fitOk' : 'overDimensions'),
      baseOre: stdLookup ? stdLookup.ore : 19000,
      surchargeOre: 0,
      totalOre: stdLookup ? stdLookup.ore : 19000,
      tracked: false,
      counterOnly: false,
      onlineOnly: false,
      maxWeightG: 2000,
      formatCode: stdLookup ? `≤${stdLookup.limitG}g` : '>2kg',
      marginCm: roundTenth(0.5 - dims.T)
    },
    {
      id: 'brev-stort',
      group: 'brev',
      eligible: !overWeight && fitsStdBox,
      reasonKey: overWeight ? 'overWeight2kg' : (fitsStdBox ? 'fitOk' : 'overDimensions'),
      baseOre: stdLookup ? stdLookup.ore : 19000,
      surchargeOre: 0,
      totalOre: stdLookup ? stdLookup.ore : 19000,
      tracked: false,
      counterOnly: false,
      onlineOnly: false,
      maxWeightG: 2000,
      formatCode: stdLookup ? `≤${stdLookup.limitG}g` : '>2kg',
      marginCm: roundTenth(2.0 - dims.T)
    },
    {
      id: 'brev-ekstra',
      group: 'brev',
      eligible: !overWeight && fitsEkstraBox,
      reasonKey: overWeight ? 'overWeight2kg' : (fitsEkstraBox ? 'fitOk' : 'overDimensions'),
      baseOre: thickLookup ? thickLookup.ore : 23000,
      surchargeOre: 0,
      totalOre: thickLookup ? thickLookup.ore : 23000,
      tracked: false,
      counterOnly: true,
      onlineOnly: false,
      maxWeightG: 2000,
      formatCode: thickLookup ? `≤${thickLookup.limitG}g` : '>2kg',
      marginCm: roundTenth(7.0 - dims.T)
    },
    {
      id: 'brev-pluss',
      group: 'brev',
      eligible: !overWeight && fitsPlussBox,
      reasonKey: overWeight ? 'overWeight2kg' : (fitsPlussBox ? 'fitOk' : 'overDimensions'),
      baseOre: thickLookup ? thickLookup.ore : 23000,
      surchargeOre: 0,
      totalOre: thickLookup ? thickLookup.ore : 23000,
      tracked: false,
      counterOnly: true,
      onlineOnly: false,
      maxWeightG: 2000,
      formatCode: thickLookup ? `≤${thickLookup.limitG}g` : '>2kg',
      marginCm: roundTenth(90.0 - dims.sumLWT)
    }
  ];
}

function evaluateNorgespakkeLiten(cfg) {
  const { dims, weightG, mailboxPickup } = cfg;
  const fitsSize = fitsBox(dims, NORGESPAKKE_LITEN.maxL, NORGESPAKKE_LITEN.maxW, NORGESPAKKE_LITEN.maxT);
  const fitsWeight = weightG <= NORGESPAKKE_LITEN.maxWeightG;
  const eligible = fitsSize && fitsWeight;
  let reasonKey = 'fitOk';
  if (!fitsWeight && !fitsSize) reasonKey = 'overWeightAndSize';
  else if (!fitsWeight) reasonKey = 'overWeight5kg';
  else if (!fitsSize) reasonKey = 'overDimensions';

  const surchargeOre = mailboxPickup ? NORGESPAKKE_LITEN.mailboxSurchargeOre : 0;
  return {
    id: NORGESPAKKE_LITEN.id,
    group: 'pakke',
    eligible,
    reasonKey,
    baseOre: NORGESPAKKE_LITEN.baseOre,
    surchargeOre,
    totalOre: NORGESPAKKE_LITEN.baseOre + surchargeOre,
    tracked: true,
    counterOnly: false,
    onlineOnly: true,
    maxWeightG: NORGESPAKKE_LITEN.maxWeightG,
    formatCode: '35×25×12',
    marginCm: roundTenth(NORGESPAKKE_LITEN.maxT - dims.T)
  };
}

function evaluateNorgespakkeStor(cfg) {
  const { dims, weightG, channel, rollOrUnpacked, cod } = cfg;
  const fitsStd = fitsBox(dims, NORGESPAKKE_STOR.stdL, NORGESPAKKE_STOR.stdW, NORGESPAKKE_STOR.stdT);
  const fitsOversize = dims.L <= NORGESPAKKE_STOR.oversizeMaxL && dims.lengthPlusGirth <= NORGESPAKKE_STOR.oversizeMaxLengthPlusGirth;
  const fitsWeight = weightG <= NORGESPAKKE_STOR.maxWeightG;
  const eligible = fitsWeight && fitsOversize;

  let reasonKey = 'fitOk';
  if (!fitsWeight && !fitsOversize) reasonKey = 'overWeightAndSize';
  else if (!fitsWeight) reasonKey = 'overWeight35kg';
  else if (!fitsOversize) reasonKey = 'overMaxGirth';

  const tier = NORGESPAKKE_STOR.tiers.find(t => weightG <= t.maxWeightG) || NORGESPAKKE_STOR.tiers[2];
  const baseOre = channel === 'counter' ? tier.counterOre : tier.onlineOre;
  const needsHandling = (!fitsStd && fitsOversize) || rollOrUnpacked;
  const handlingOre = needsHandling ? NORGESPAKKE_STOR.handlingSurchargeOre : 0;
  const codOre = cod ? NORGESPAKKE_STOR.codSurchargeOre : 0;
  const surchargeOre = handlingOre + codOre;

  return {
    id: NORGESPAKKE_STOR.id,
    group: 'pakke',
    eligible,
    reasonKey,
    tierId: tier.id,
    baseOre,
    surchargeOre,
    handlingOre,
    codOre,
    needsHandling,
    totalOre: baseOre + surchargeOre,
    tracked: true,
    counterOnly: false,
    onlineOnly: false,
    maxWeightG: NORGESPAKKE_STOR.maxWeightG,
    formatCode: tier.maxWeightG === 10000 ? '0–10 kg' : tier.maxWeightG === 25000 ? '10–25 kg' : '25–35 kg',
    marginCm: roundTenth(NORGESPAKKE_STOR.stdL - dims.L)
  };
}

function evaluateShipment(raw = {}, now = new Date()) {
  const cfg = normalizeInput(raw);
  const brevOptions = cfg.tariff === '2025' ? evaluateBrev2025(cfg) : evaluateBrev2026(cfg);
  const litenOption = evaluateNorgespakkeLiten(cfg);
  const storOption = evaluateNorgespakkeStor(cfg);
  const options = [...brevOptions, litenOption, storOption];

  const eligibleOptions = options.filter(o => o.eligible);
  const recommended = eligibleOptions.reduce((best, cur) => (!best || cur.totalOre < best.totalOre ? cur : best), null);
  const trackedEligible = eligibleOptions.filter(o => o.tracked);
  const cheapestTracked = trackedEligible.reduce((best, cur) => (!best || cur.totalOre < best.totalOre ? cur : best), null);

  for (const opt of options) {
    opt.isBestValue = Boolean(recommended && opt.id === recommended.id);
    opt.isCheapestTracked = Boolean(cheapestTracked && opt.id === cheapestTracked.id);
  }

  let tipType = null;
  if (recommended && !recommended.tracked && litenOption.eligible) {
    const diffOre = litenOption.totalOre - recommended.totalOre;
    if (diffOre <= 0) {
      tipType = 'litenCheaperTracked';
    } else if (diffOre <= 1000) {
      tipType = 'litenSmallUpgrade';
    }
  } else if (recommended && recommended.id === 'pakke-liten' && brevOptions[3].eligible) {
    tipType = 'litenBeatsBrevPluss';
  }

  // Classify thickness zone for visual slot gauge (0.5 / 2 / 7 / 12 / 60 / >60 cm)
  const T = cfg.dims.T;
  let thicknessZone = 'over60';
  if (T <= 0.5) thicknessZone = '0.5';
  else if (T <= 2.0) thicknessZone = '2';
  else if (T <= 7.0) thicknessZone = '7';
  else if (T <= 12.0) thicknessZone = '12';
  else if (T <= 60.0) thicknessZone = '60';

  return {
    config: cfg,
    options,
    recommended,
    cheapestTracked,
    tipType,
    thicknessZone,
    reviewOverdue: isReviewOverdue(LAW_META, now)
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    BREV_2026_TIERS,
    BREV_2025_STANDARD_WEIGHTS,
    BREV_2025_THICK_WEIGHTS,
    NORGESPAKKE_LITEN,
    NORGESPAKKE_STOR,
    isReviewOverdue,
    normalizeInput,
    evaluateShipment
  };
}
