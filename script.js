const SIM_BATCHES = 5;       // Количество последовательных серий (итераций)
const SIM_BATCH_SIZE = 400;  // Количество симуляций в одной серии

const TIER_CONFIG = {
  master: {
    name: 'Мастерский',
    badgeClass: 'badge-master',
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
    name: 'Ветеранский',
    badgeClass: 'badge-veteran',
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
    name: 'Сталкерский',
    badgeClass: 'badge-stalker',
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
    name: 'Новичковский',
    badgeClass: 'badge-novice',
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

const GIFTS = Array.of(
  { id: 'huge', name: 'Огромный подарок', desc: 'Мастерские украшения (пул 21 шт.) + 1 снежинка', probs: { master: 1.0, veteran: 0, stalker: 0, novice: 0 } },
  { id: 'large', name: 'Большой подарок', desc: 'Мастерские и ветеранские (пул 35 шт.) + 1 снежинка', probs: { master: 21 / 35, veteran: 14 / 35, stalker: 0, novice: 0 } },
  { id: 'normal', name: 'Обычный подарок', desc: 'Ветеранские и сталкерские (пул 28 шт.) + 1 снежинка', probs: { master: 0, veteran: 0.5, stalker: 0.5, novice: 0 } },
  { id: 'small', name: 'Маленький подарок', desc: 'Сталкерские и новичковские (пул 28 шт.) + 1 снежинка', probs: { master: 0, veteran: 0, stalker: 0.5, novice: 0.5 } },
  { id: 'modest', name: 'Скромный подарок', desc: 'Новичковские украшения (пул 14 шт.) + 1 снежинка', probs: { master: 0, veteran: 0, stalker: 0, novice: 1.0 } }
);

const SLOT_DEFS = Array.of(
  { idx: 0, group: 'top', label: 'Верхушка', def: 8 },
  { idx: 1, group: 'tinsel', label: 'Мишура (прост.)', def: 7 },
  { idx: 2, group: 'tinsel', label: 'Мишура (обычн.)', def: 7 },
  { idx: 3, group: 'tinsel', label: 'Мишура (редк.)', def: 8 },
  { idx: 4, group: 'garland', label: 'Гирлянда (прост.)', def: 7 },
  { idx: 5, group: 'garland', label: 'Гирлянда (хорош.)', def: 8 },
  { idx: 6, group: 'toy', label: 'Игрушка #1', def: 8 },
  { idx: 7, group: 'toy', label: 'Игрушка #2', def: 8 },
  { idx: 8, group: 'toy', label: 'Игрушка #3', def: 7 },
  { idx: 9, group: 'toy', label: 'Игрушка #4', def: 7 },
  { idx: 10, group: 'toy', label: 'Игрушка #5', def: 7 },
  { idx: 11, group: 'toy', label: 'Игрушка #6', def: 8 },
  { idx: 12, group: 'toy', label: 'Игрушка #7', def: 7 },
  { idx: 13, group: 'toy', label: 'Игрушка #8', def: 8 }
);

let currentMode = 'detailed';
let comboHugeShare = 100;
let isComboManual = false;

function renderIndividualSlots() {
  const root = document.getElementById('individualSlotsContainer');
  if (!root) return;
  root.innerHTML = '';

  const groups = Array.of(
    { key: 'top', title: 'Верхушка (1 слот)', previewId: 'topScorePreview' },
    { key: 'tinsel', title: 'Мишура (3 слота)', previewId: 'tinselScorePreview' },
    { key: 'garland', title: 'Гирлянды (2 слота)', previewId: 'garlandPreview' },
    { key: 'toy', title: 'Ёлочные игрушки (8 слотов)', previewId: 'toysScorePreview' }
  );

  groups.forEach(function (grp) {
    const wrap = document.createElement('div');
    const header = document.createElement('div');
    header.className = 'slot-group-title';

    const leftSpan = document.createElement('span');
    leftSpan.textContent = grp.title;
    const rightSpan = document.createElement('span');
    rightSpan.id = grp.previewId;
    rightSpan.textContent = '0';

    header.appendChild(leftSpan);
    header.appendChild(rightSpan);
    wrap.appendChild(header);

    const row = document.createElement('div');
    row.className = 'slot-items-row';

    SLOT_DEFS.forEach(function (slot) {
      if (slot.group !== grp.key) return;
      const box = document.createElement('div');
      box.className = 'mini-slot';

      const lbl = document.createElement('label');
      lbl.textContent = slot.label;

      const inp = document.createElement('input');
      inp.type = 'number';
      inp.id = 'slot_lvl_' + slot.idx;
      inp.value = slot.def;
      inp.min = 0;
      inp.max = 20;
      inp.oninput = function () { updateLivePreview(); };

      box.appendChild(lbl);
      box.appendChild(inp);
      row.appendChild(box);
    });

    wrap.appendChild(row);
    root.appendChild(wrap);
  });
}

function applyBulkLevel() {
  const val = Math.max(0, Number(document.getElementById('bulkLevelInput').value) || 0);
  for (let i = 0; i < 14; i++) {
    const el = document.getElementById('slot_lvl_' + i);
    if (el) el.value = val;
  }
  updateLivePreview();
}

function switchMode(mode) {
  currentMode = mode;
  document.getElementById('tabDetailed').classList.toggle('active', mode === 'detailed');
  document.getElementById('tabQuick').classList.toggle('active', mode === 'quick');
  document.getElementById('modeDetailed').style.display = mode === 'detailed' ? 'block' : 'none';
  document.getElementById('modeQuick').style.display = mode === 'quick' ? 'block' : 'none';
  updateLivePreview();
}

function onLeagueChange() {
  document.getElementById('targetScore').value = document.getElementById('leagueSelect').value;
  isComboManual = false;
  runCalculation();
}

function getSelectedTier() {
  const sel = document.getElementById('setSelect');
  return sel.options.item(sel.selectedIndex).dataset.tier;
}

function onSetChange() {
  const tierKey = getSelectedTier();
  const cfg = Reflect.get(TIER_CONFIG, tierKey);
  const badge = document.getElementById('rarityBadge');
  badge.className = 'badge ' + cfg.badgeClass;
  badge.textContent = cfg.name + ' сет';
  isComboManual = false;
  updateLivePreview();
  runCalculation();
}

function getFlatBonus() {
  const sEl = document.getElementById('snowmanBonus');
  const eEl = document.getElementById('eventsBonus');
  const s = sEl ? (Number(sEl.value) || 0) : 0;
  const e = eEl ? (Number(eEl.value) || 0) : 0;
  return s + e;
}

function linearStatAtLevel(base6, step, level) {
  return Math.max(0, base6 + step * (level - 6));
}

function evaluateTreeScore(levels, tierKey, flatBonus) {
  const cfg = Reflect.get(TIER_CONFIG, tierKey);
  const C = linearStatAtLevel(cfg.topBase6, cfg.topStep, levels.at(0));
  const B =
    linearStatAtLevel(cfg.tinsel1Base6, cfg.tinsel1Step, levels.at(1)) +
    linearStatAtLevel(cfg.tinsel2Base6, cfg.tinsel2Step, levels.at(2)) +
    linearStatAtLevel(cfg.tinsel3Base6, cfg.tinsel3Step, levels.at(3));

  let A = 0;
  for (let i = 6; i < 14; i++) {
    A += linearStatAtLevel(cfg.toyBase6, cfg.toyStep, levels.at(i));
  }

  const X = linearStatAtLevel(cfg.garland1Base6, cfg.garland1Step, levels.at(4));
  const Y = linearStatAtLevel(cfg.garland2Base6, cfg.garland2Step, levels.at(5));

  return Math.round((A + B + C) * (X / 100 + Y / 100 + 1) + flatBonus);
}

function buildInitialLevels() {
  const tierKey = getSelectedTier();
  const flatBonus = getFlatBonus();

  if (currentMode === 'detailed') {
    const levels = new Array(14).fill(0);
    for (let i = 0; i < 14; i++) {
      const el = document.getElementById('slot_lvl_' + i);
      levels.splice(i, 1, el ? (Number(el.value) || 0) : 0);
    }
    return levels;
  } else {
    const target = Number(document.getElementById('quickCurrentScore').value) || 0;
    const levels = new Array(14).fill(0);
    for (let step = 0; step < 14 * 18; step++) {
      if (evaluateTreeScore(levels, tierKey, flatBonus) >= target) break;
      const idx = step % 14;
      levels.splice(idx, 1, levels.at(idx) + 1);
    }
    return levels;
  }
}

function updateLivePreview() {
  const tierKey = getSelectedTier();
  const cfg = Reflect.get(TIER_CONFIG, tierKey);
  const flatBonus = getFlatBonus();
  const levels = buildInitialLevels();

  const topVal = Math.round(linearStatAtLevel(cfg.topBase6, cfg.topStep, levels.at(0)));
  const tinVal = Math.round(
    linearStatAtLevel(cfg.tinsel1Base6, cfg.tinsel1Step, levels.at(1)) +
    linearStatAtLevel(cfg.tinsel2Base6, cfg.tinsel2Step, levels.at(2)) +
    linearStatAtLevel(cfg.tinsel3Base6, cfg.tinsel3Step, levels.at(3))
  );
  let toyVal = 0;
  for (let i = 6; i < 14; i++) {
    toyVal += linearStatAtLevel(cfg.toyBase6, cfg.toyStep, levels.at(i));
  }
  const garVal =
    linearStatAtLevel(cfg.garland1Base6, cfg.garland1Step, levels.at(4)) +
    linearStatAtLevel(cfg.garland2Base6, cfg.garland2Step, levels.at(5));

  const topEl = document.getElementById('topScorePreview');
  const tinEl = document.getElementById('tinselScorePreview');
  const toyEl = document.getElementById('toysScorePreview');
  const garEl = document.getElementById('garlandPreview');

  if (topEl) topEl.textContent = topVal.toLocaleString('ru-RU') + ' очк.';
  if (tinEl) tinEl.textContent = tinVal.toLocaleString('ru-RU') + ' очк.';
  if (toyEl) toyEl.textContent = Math.round(toyVal).toLocaleString('ru-RU') + ' очк.';
  if (garEl) garEl.textContent = '+' + garVal.toFixed(1) + '%';

  const currentScore =
    currentMode === 'quick'
      ? Number(document.getElementById('quickCurrentScore').value) || 0
      : evaluateTreeScore(levels, tierKey, flatBonus);

  const targetScore = Number(document.getElementById('targetScore').value) || 0;
  document.getElementById('resCurrentScore').textContent = currentScore.toLocaleString('ru-RU');
  document.getElementById('resDiffScore').textContent = Math.max(0, targetScore - currentScore).toLocaleString('ru-RU');
}

function runSingleBatch(hitChanceTotal, startLevels, tierKey, flatBonus, targetScore, runs) {
  const results = new Array(runs);
  const MAX_GIFTS = 350000;
  const reqTable = new Array(21);
  for (let l = 0; l <= 20; l++) reqTable.splice(l, 1, Math.pow(2, l));

  for (let r = 0; r < runs; r++) {
    const lvls = startLevels.slice();
    const progress = new Array(14).fill(0);
    for (let s = 0; s < 14; s++) {
      const curL = lvls.at(s);
      const maxReq = curL <= 20 ? reqTable.at(curL) : Math.pow(2, curL);
      progress.splice(s, 1, Math.floor(Math.random() * maxReq * 0.7));
    }

    let opened = 0;
    let treeScore = evaluateTreeScore(lvls, tierKey, flatBonus);

    while (treeScore + opened < targetScore && opened < MAX_GIFTS) {
      opened++;
      if (hitChanceTotal > 0) {
        const rnd = Math.random();
        if (rnd < hitChanceTotal) {
          const slot = Math.floor((rnd / hitChanceTotal) * 14);
          const curLvl = lvls.at(slot);
          const curProg = progress.at(slot) + 1;
          const req = curLvl <= 20 ? reqTable.at(curLvl) : Math.pow(2, curLvl);

          if (curProg >= req) {
            progress.splice(slot, 1, 0);
            lvls.splice(slot, 1, curLvl + 1);
            treeScore = evaluateTreeScore(lvls, tierKey, flatBonus);
          } else {
            progress.splice(slot, 1, curProg);
          }
        }
      }
    }
    results.splice(r, 1, opened);
  }

  let sum = 0;
  for (let i = 0; i < runs; i++) sum += results.at(i);
  const mean = sum / runs;

  let sqDiffSum = 0;
  for (let i = 0; i < runs; i++) {
    const diff = results.at(i) - mean;
    sqDiffSum += diff * diff;
  }
  const variance = sqDiffSum / runs;

  return { mean: mean, variance: variance };
}

function runSimulationCore(hitChanceTotal, startLevels, tierKey, flatBonus, targetScore, runsPerBatch, batchesCount) {
  const MAX_GIFTS = 350000;
  const batches = batchesCount || 1;
  let sumMeans = 0;
  let sumVariances = 0;

  for (let b = 0; b < batches; b++) {
    const batchRes = runSingleBatch(hitChanceTotal, startLevels, tierKey, flatBonus, targetScore, runsPerBatch);
    sumMeans += batchRes.mean;
    sumVariances += batchRes.variance;
  }

  const finalMean = sumMeans / batches;
  const finalVariance = sumVariances / batches;
  const finalStdDev = Math.sqrt(finalVariance);
  const avg = Math.round(finalMean);

  return {
    avg: avg,
    mean: finalMean,
    variance: Math.round(finalVariance),
    stdDev: Math.round(finalStdDev),
    capped: avg >= MAX_GIFTS
  };
}

function simulateGift(gift, startLevels, tierKey, flatBonus, targetScore, runs, batches) {
  const probTier = Reflect.get(gift.probs, tierKey) || 0;
  const cfg = Reflect.get(TIER_CONFIG, tierKey);
  const hitChanceTotal = probTier / cfg.setsCount;
  const stats = runSimulationCore(hitChanceTotal, startLevels, tierKey, flatBonus, targetScore, runs, batches);
  stats.onlySnowflakes = probTier <= 0;
  return stats;
}

function simulateComboGift(hugeSharePercent, startLevels, tierKey, flatBonus, targetScore, runs, batches) {
  const hugeGift = GIFTS.at(0);
  const largeGift = GIFTS.at(1);
  const pHuge = hugeSharePercent / 100;
  const pLarge = 1 - pHuge;
  const probTier = (Reflect.get(hugeGift.probs, tierKey) || 0) * pHuge +
                   (Reflect.get(largeGift.probs, tierKey) || 0) * pLarge;
  const cfg = Reflect.get(TIER_CONFIG, tierKey);
  const hitChanceTotal = probTier / cfg.setsCount;

  const stats = runSimulationCore(hitChanceTotal, startLevels, tierKey, flatBonus, targetScore, runs, batches);
  stats.avgTotal = stats.avg;
  stats.avgHuge = Math.round(stats.mean * pHuge);
  stats.avgLarge = Math.max(0, stats.avgTotal - stats.avgHuge);
  return stats;
}

function getGiftPrice(giftId) {
  const el = document.getElementById('price_' + giftId);
  return el ? (Number(el.value) || 0) : 0;
}

function findOptimalComboShare(startLevels, tierKey, flatBonus, targetScore) {
  const priceHuge = getGiftPrice('huge');
  const priceLarge = getGiftPrice('large');
  if (priceHuge <= 0 && priceLarge <= 0) return 50;

  let bestShare = 100;
  let minCost = Infinity;

  for (let share = 0; share <= 100; share += 1) {
    const res = simulateComboGift(share, startLevels, tierKey, flatBonus, targetScore, 40, 1);
    const unitPrice = priceHuge * (share / 100) + priceLarge * (1 - share / 100);
    const totalCost = res.mean * unitPrice;
    if (totalCost < minCost) {
      minCost = totalCost;
      bestShare = share;
    }
  }
  return bestShare;
}

function createGiftRow(nameText, descText, mainText, costText, subText, extraClass) {
  const div = document.createElement('div');
  div.className = 'gift-item' + (extraClass ? ' ' + extraClass : '');

  const left = document.createElement('div');
  const nameEl = document.createElement('div');
  nameEl.className = 'gift-name';
  nameEl.textContent = nameText;
  const descEl = document.createElement('div');
  descEl.className = 'gift-desc';
  descEl.textContent = descText;
  left.appendChild(nameEl);
  left.appendChild(descEl);

  const right = document.createElement('div');
  right.className = 'gift-count';
  const mainEl = document.createElement('div');
  mainEl.className = 'main-num';
  mainEl.textContent = mainText;
  right.appendChild(mainEl);

  if (costText) {
    const costEl = document.createElement('div');
    costEl.className = 'cost-num';
    costEl.textContent = costText;
    right.appendChild(costEl);
  }

  const subEl = document.createElement('div');
  subEl.className = 'range-num';
  subEl.textContent = subText;
  right.appendChild(subEl);

  div.appendChild(left);
  div.appendChild(right);
  return div;
}

function recalcWithAutoCombo() {
  isComboManual = false;
  runCalculation();
}

function runCalculation() {
  updateLivePreview();

  const simBadge = document.getElementById('simCountBadge');
  if (simBadge) {
    const totalSims = SIM_BATCHES * SIM_BATCH_SIZE;
    simBadge.textContent = SIM_BATCHES + ' × ' + SIM_BATCH_SIZE + ' (' + totalSims.toLocaleString('ru-RU') + ' симуляций)';
  }

  const tierKey = getSelectedTier();
  const flatBonus = getFlatBonus();
  const targetScore = Number(document.getElementById('targetScore').value) || 0;
  const startLevels = buildInitialLevels();
  const startScore =
    currentMode === 'quick'
      ? Number(document.getElementById('quickCurrentScore').value) || 0
      : evaluateTreeScore(startLevels, tierKey, flatBonus);

  const container = document.getElementById('giftResults');
  const bestCostEl = document.getElementById('resBestCost');
  container.innerHTML = '';

  if (startScore >= targetScore) {
    if (bestCostEl) bestCostEl.textContent = '0 ₽';
    container.appendChild(
      createGiftRow('Цель уже достигнута!', 'Ваш текущий счёт (' + startScore.toLocaleString('ru-RU') + ') выше порога лиги.', 'M[N] = 0 шт.', 'M[₽] = 0 ₽', 'D[N] = 0 (σ = ±0 шт.)', 'best')
    );
    return;
  }

  if (!isComboManual) {
    comboHugeShare = findOptimalComboShare(startLevels, tierKey, flatBonus, targetScore);
  }

  const comboRes = simulateComboGift(comboHugeShare, startLevels, tierKey, flatBonus, targetScore, SIM_BATCH_SIZE, SIM_BATCHES);
  const priceHuge = getGiftPrice('huge');
  const priceLarge = getGiftPrice('large');
  const comboUnitPrice = priceHuge * (comboHugeShare / 100) + priceLarge * (1 - comboHugeShare / 100);
  const comboTotalCost = comboRes.mean * comboUnitPrice;

  let minTotalCost = comboUnitPrice > 0 ? comboTotalCost : Infinity;

  const otherGifts = GIFTS.slice(2);
  const computedOthers = otherGifts.map(function (gift) {
    const res = simulateGift(gift, startLevels, tierKey, flatBonus, targetScore, SIM_BATCH_SIZE, SIM_BATCHES);
    const unitPrice = getGiftPrice(gift.id);
    const totalCost = res.mean * unitPrice;
    if (unitPrice > 0 && totalCost < minTotalCost) {
      minTotalCost = totalCost;
    }
    return { gift: gift, res: res, unitPrice: unitPrice, totalCost: totalCost };
  });

  if (bestCostEl) {
    bestCostEl.textContent = minTotalCost < Infinity ? Math.round(minTotalCost).toLocaleString('ru-RU') + ' ₽' : 'Укажите цены';
  }

  const comboMainText = 'M[N] = ' + comboRes.avgTotal.toLocaleString('ru-RU') + ' шт. (' + comboRes.avgLarge.toLocaleString('ru-RU') + ' Бол. + ' + comboRes.avgHuge.toLocaleString('ru-RU') + ' Огр.)';
  const comboCostText = comboUnitPrice <= 0 ? '' : 'M[₽] = ' + Math.round(comboTotalCost).toLocaleString('ru-RU') + ' ₽';
  const comboSubText = 'D[N] = ' + comboRes.variance.toLocaleString('ru-RU') + ' (σ = ±' + comboRes.stdDev.toLocaleString('ru-RU') + ' шт.)';
  const comboTitle = isComboManual ? 'Комбинированный набор (ручная пропорция)' : 'Оптимальный набор (Большие + Огромные) ★';

  const comboCard = createGiftRow(
    comboTitle,
    'Поиск лучшей пропорции по интервалу [0%, 100%] с шагом 1%',
    comboMainText,
    comboCostText,
    comboSubText,
    'best'
  );

  const comboControls = document.createElement('div');
  comboControls.className = 'combo-box';

  const comboHeader = document.createElement('div');
  comboHeader.className = 'combo-header';
  const leftLbl = document.createElement('span');
  leftLbl.textContent = 'Большие: ' + (100 - comboHugeShare) + '%';
  const rightLbl = document.createElement('span');
  rightLbl.textContent = 'Огромные: ' + comboHugeShare + '%';
  comboHeader.appendChild(leftLbl);
  comboHeader.appendChild(rightLbl);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'combo-slider';
  slider.min = 0;
  slider.max = 100;
  slider.step = 1;
  slider.value = comboHugeShare;
  slider.oninput = function () {
    isComboManual = true;
    comboHugeShare = Number(slider.value);
    runCalculation();
  };

  comboControls.appendChild(comboHeader);
  comboControls.appendChild(slider);

  if (isComboManual) {
    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = 'btn-small';
    autoBtn.style.marginTop = '4px';
    autoBtn.textContent = 'Вернуть автоматический оптимум (шаг 1%)';
    autoBtn.onclick = function () {
      isComboManual = false;
      runCalculation();
    };
    comboControls.appendChild(autoBtn);
  }

  comboCard.firstChild.appendChild(comboControls);
  container.appendChild(comboCard);

  computedOthers.forEach(function (item) {
    const gift = item.gift;
    const res = item.res;
    const mainText = (res.capped ? 'более ' : 'M[N] = ') + res.avg.toLocaleString('ru-RU') + ' шт.';
    const costText = item.unitPrice <= 0 ? '' : (res.capped ? 'более ' : 'M[₽] = ') + Math.round(item.totalCost).toLocaleString('ru-RU') + ' ₽';
    const subText = res.capped ? 'Лимит симуляции' : 'D[N] = ' + res.variance.toLocaleString('ru-RU') + ' (σ = ±' + res.stdDev.toLocaleString('ru-RU') + ' шт.)';
    const descText = res.onlySnowflakes ? gift.desc + ' (только за счёт снежинок)' : gift.desc;
    const rowClass = res.onlySnowflakes ? 'disabled' : '';

    container.appendChild(createGiftRow(gift.name, descText, mainText, costText, subText, rowClass));
  });
}

renderIndividualSlots();
runCalculation();