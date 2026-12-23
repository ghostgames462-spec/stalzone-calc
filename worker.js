const TIER_CONFIG = {
  master: {
    setsCount: 1.5,
    toyBase6: 5419,
    toyStep: 84,
    topBase6: 29523,
    topStep: 978,
    tinsel1Base6: 9539,
    tinsel1Step: 373,
    tinsel2Base6: 14308,
    tinsel2Step: 561,
    tinsel3Base6: 19078,
    tinsel3Step: 691.5,
    garland1Base6: 103.6,
    garland1Step: 7.9,
    garland2Base6: 116.6,
    garland2Step: 8.4
  },
  veteran: {
    setsCount: 2,
    toyBase6: 3700,
    toyStep: 32,
    topBase6: 19800,
    topStep: 775,
    tinsel1Base6: 6450,
    tinsel1Step: 138,
    tinsel2Base6: 9675,
    tinsel2Step: 207,
    tinsel3Base6: 12900,
    tinsel3Step: 277,
    garland1Base6: 75.0,
    garland1Step: 5.7,
    garland2Base6: 84.5,
    garland2Step: 6.1
  },
  stalker: {
    setsCount: 2,
    toyBase6: 2450,
    toyStep: 21,
    topBase6: 13100,
    topStep: 510,
    tinsel1Base6: 4250,
    tinsel1Step: 91,
    tinsel2Base6: 6375,
    tinsel2Step: 137,
    tinsel3Base6: 8500,
    tinsel3Step: 183,
    garland1Base6: 52.0,
    garland1Step: 4.0,
    garland2Base6: 58.5,
    garland2Step: 4.2
  },
  novice: {
    setsCount: 2,
    toyBase6: 1600,
    toyStep: 14,
    topBase6: 8400,
    topStep: 330,
    tinsel1Base6: 2750,
    tinsel1Step: 59,
    tinsel2Base6: 4125,
    tinsel2Step: 89,
    tinsel3Base6: 5500,
    tinsel3Step: 118,
    garland1Base6: 36.0,
    garland1Step: 2.8,
    garland2Base6: 40.5,
    garland2Step: 3.0
  }
};

const REQ_TABLE = new Int32Array(25);
for (let l = 0; l < 25; l++) {
  REQ_TABLE.set(Array.of(1 << l), l);
}

function fastStat(base6, step, lvl) {
  const val = base6 + step * (lvl - 6);
  return val > 0 ? val : 0;
}

function fastEval(lvls, cfg, flatBonus) {
  const C = fastStat(cfg.topBase6, cfg.topStep, lvls.at(0));
  const B =
    fastStat(cfg.tinsel1Base6, cfg.tinsel1Step, lvls.at(1)) +
    fastStat(cfg.tinsel2Base6, cfg.tinsel2Step, lvls.at(2)) +
    fastStat(cfg.tinsel3Base6, cfg.tinsel3Step, lvls.at(3));

  let A = 0;
  for (let i = 6; i < 14; i++) {
    A += fastStat(cfg.toyBase6, cfg.toyStep, lvls.at(i));
  }

  const X = fastStat(cfg.garland1Base6, cfg.garland1Step, lvls.at(4));
  const Y = fastStat(cfg.garland2Base6, cfg.garland2Step, lvls.at(5));

  return (A + B + C) * (X / 100 + Y / 100 + 1) + flatBonus;
}

function runBatchFast(hitChanceTotal, startLevelsArr, cfg, flatBonus, targetScore, runs) {
  const results = new Float64Array(runs);
  const MAX_GIFTS = 350000;
  const lvls = new Int32Array(14);
  const progress = new Int32Array(14);

  for (let r = 0; r < runs; r++) {
    lvls.set(startLevelsArr);
    for (let s = 0; s < 14; s++) {
      const curL = lvls.at(s);
      const maxReq = curL < 25 ? REQ_TABLE.at(curL) : Math.pow(2, curL);
      progress.set(Array.of(Math.floor(Math.random() * maxReq * 0.7)), s);
    }

    let opened = 0;
    let treeScore = fastEval(lvls, cfg, flatBonus);

    while (treeScore + opened < targetScore && opened < MAX_GIFTS) {
      opened++;
      if (hitChanceTotal > 0) {
        const rnd = Math.random();
        if (rnd < hitChanceTotal) {
          const slot = Math.floor((rnd / hitChanceTotal) * 14);
          const curLvl = lvls.at(slot);
          const curProg = progress.at(slot) + 1;
          const req = curLvl < 25 ? REQ_TABLE.at(curLvl) : Math.pow(2, curLvl);

          if (curProg >= req) {
            progress.set(Array.of(0), slot);
            lvls.set(Array.of(curLvl + 1), slot);
            treeScore = fastEval(lvls, cfg, flatBonus);
          } else {
            progress.set(Array.of(curProg), slot);
          }
        }
      }
    }
    results.set(Array.of(opened), r);
  }

  let sum = 0;
  for (let i = 0; i < runs; i++) sum += results.at(i);
  const mean = sum / runs;

  let sqDiffSum = 0;
  for (let i = 0; i < runs; i++) {
    const diff = results.at(i) - mean;
    sqDiffSum += diff * diff;
  }
  return { mean: mean, variance: sqDiffSum / runs };
}

function runSimulationCore(hitChanceTotal, startLevels, tierKey, flatBonus, targetScore, runsPerBatch, batchesCount) {
  const cfg = Reflect.get(TIER_CONFIG, tierKey);
  const batches = batchesCount || 1;
  let sumMeans = 0;
  let sumVariances = 0;

  for (let b = 0; b < batches; b++) {
    const batchRes = runBatchFast(hitChanceTotal, startLevels, cfg, flatBonus, targetScore, runsPerBatch);
    sumMeans += batchRes.mean;
    sumVariances += batchRes.variance;
  }

  const finalMean = sumMeans / batches;
  const finalVariance = sumVariances / batches;
  const avg = Math.round(finalMean);

  return {
    avg: avg,
    mean: finalMean,
    variance: Math.round(finalVariance),
    stdDev: Math.round(Math.sqrt(finalVariance)),
    capped: avg >= 350000
  };
}

function findOptimalShareFast(pHugeTier, pLargeTier, priceHuge, priceLarge, startLevels, tierKey, flatBonus, targetScore) {
  if (priceHuge <= 0 && priceLarge <= 0) return 50;
  const cfg = Reflect.get(TIER_CONFIG, tierKey);
  let coarseBest = 100;
  let minCost = Infinity;

  // Этап 1: грубый поиск с шагом 5% (21 точка)
  for (let share = 0; share <= 100; share += 5) {
    const pHuge = share / 100;
    const probTier = pHugeTier * pHuge + pLargeTier * (1 - pHuge);
    const res = runSimulationCore(probTier / cfg.setsCount, startLevels, tierKey, flatBonus, targetScore, 35, 1);
    const cost = res.mean * (priceHuge * pHuge + priceLarge * (1 - pHuge));
    if (cost < minCost) {
      minCost = cost;
      coarseBest = share;
    }
  }

  // Этап 2: точный поиск с шагом 1% вокруг найденного минимума (±4%)
  let exactBest = coarseBest;
  const from = Math.max(0, coarseBest - 4);
  const to = Math.min(100, coarseBest + 4);
  for (let share = from; share <= to; share += 1) {
    const pHuge = share / 100;
    const probTier = pHugeTier * pHuge + pLargeTier * (1 - pHuge);
    const res = runSimulationCore(probTier / cfg.setsCount, startLevels, tierKey, flatBonus, targetScore, 60, 1);
    const cost = res.mean * (priceHuge * pHuge + priceLarge * (1 - pHuge));
    if (cost < minCost) {
      minCost = cost;
      exactBest = share;
    }
  }
  return exactBest;
}

self.onmessage = function (e) {
  const data = e.data;
  const cfg = Reflect.get(TIER_CONFIG, data.tierKey);

  let share = data.comboHugeShare;
  if (!data.isComboManual) {
    share = findOptimalShareFast(
      data.pHugeTier,
      data.pLargeTier,
      data.priceHuge,
      data.priceLarge,
      data.startLevels,
      data.tierKey,
      data.flatBonus,
      data.targetScore
    );
  }

  const pHuge = share / 100;
  const comboProb = data.pHugeTier * pHuge + data.pLargeTier * (1 - pHuge);
  const comboRes = runSimulationCore(
    comboProb / cfg.setsCount,
    data.startLevels,
    data.tierKey,
    data.flatBonus,
    data.targetScore,
    data.simBatchSize,
    data.simBatches
  );
  comboRes.avgTotal = comboRes.avg;
  comboRes.avgHuge = Math.round(comboRes.mean * pHuge);
  comboRes.avgLarge = Math.max(0, comboRes.avgTotal - comboRes.avgHuge);

  const othersRes = data.otherGifts.map(function (g) {
    const st = runSimulationCore(
      g.probTier / cfg.setsCount,
      data.startLevels,
      data.tierKey,
      data.flatBonus,
      data.targetScore,
      data.simBatchSize,
      data.simBatches
    );
    st.onlySnowflakes = g.probTier <= 0;
    return st;
  });

  self.postMessage({
    requestId: data.requestId,
    comboHugeShare: share,
    comboRes: comboRes,
    othersRes: othersRes
  });
};
