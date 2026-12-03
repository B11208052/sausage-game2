/* 關卡參數產生器與進度判定（依 網頁操作說明書 第 5.2 節） */
(function () {
  'use strict';
  const D = ST.data;

  D.levelId = (marketId, li) => `${marketId}-${li}`;
  D.nightId = (cid) => `${cid}-night`;
  D.diff = (ci, mi, li) => Math.min(ci, 19) * 0.15 + mi * 0.05 + li * 0.08;

  function tierPool(li, night) {
    const p = ['grilled', 'garlic'];
    if (night || li >= 3) p.push('platter', 'pack');
    if (night || li >= 5) p.push('dog', 'bento');
    if (night || li >= 7) p.push('giftbox');
    if (night || li >= 9) p.push('local');
    return p;
  }
  D.poolFor = (ci, mi, li, night) =>
    tierPool(li, night).filter((id) => D.recipeUnlocked(id, ci, night ? 10 : mi, night ? 10 : li));

  // 估算可服務客數與平均毛利，作為參考金額
  function estimate(pool, time, interval) {
    const expected = Math.floor(time / interval);
    let wsum = 0, stime = 0, margin = 0;
    for (const id of pool) {
      const w = id === 'giftbox' ? 0.1 : 1;
      const r = D.recipes[id];
      wsum += w;
      stime += w * D.serviceTime[id];
      margin += w * (r.price - r.cost);
    }
    stime /= wsum;
    margin /= wsum;
    const capacity = Math.floor(time / stime);
    return { servable: Math.max(3, Math.min(expected, capacity)), margin };
  }
  const round10 = (v) => Math.max(100, Math.round(v / 10) * 10);
  // 參考金額＝可服務客數 × 平均毛利 × 0.75（以模擬玩家試玩校準：穩定 1 星、熟練 3 星）
  const REF_RATE = 0.75;
  const GOALS = { 1: 'money', 2: 'money', 3: 'money', 4: 'serve', 5: 'money', 6: 'nomiss', 7: 'perfect', 8: 'nowaste', 9: 'money', 10: 'boss' };

  D.makeLevel = function (county, mi, li) {
    const ci = county.order;
    const d = D.diff(ci, mi, li);
    let interval = Math.max(2.0, 6.0 - d);
    if (li === 6) interval *= 1.15;
    if (li === 10) interval *= 0.85;
    const patienceMul = Math.max(0.6, 1 - d * 0.05);
    const pool = D.poolFor(ci, mi, li, false);
    const time = 90;
    const est = estimate(pool, time, interval);
    const ref = round10(est.servable * est.margin * REF_RATE);
    let goal;
    switch (GOALS[li]) {
      case 'money': goal = { type: 'money', value: ref }; break;
      case 'serve': goal = { type: 'serve', value: Math.max(4, Math.round(est.servable * 0.6)) }; break;
      case 'nomiss': goal = { type: 'nomiss', value: 0 }; break;
      case 'perfect': goal = { type: 'perfect', value: Math.max(3, Math.round(est.servable * 0.25)) }; break;
      case 'nowaste': goal = { type: 'nowaste', value: 2 }; break;
      default: goal = { type: 'boss', value: 3 };
    }
    const market = county.markets[mi - 1];
    return { id: D.levelId(market.id, li), county, market, mi, li, night: false, d, time, interval, patienceMul, pool, ref, goal, waves: 1 };
  };

  D.makeNight = function (county) {
    const ci = county.order;
    const d = D.diff(ci, 10, 10);
    const interval = Math.max(2.0, 6.0 - d) * 0.85;
    const patienceMul = Math.max(0.6, 1 - d * 0.05);
    const pool = D.poolFor(ci, 10, 10, true);
    const est = estimate(pool, 180, interval);
    const ref = round10(est.servable * est.margin * REF_RATE);
    return {
      id: D.nightId(county.id), county, market: null, mi: 11, li: 0, night: true, d,
      time: 60, interval, patienceMul, pool, ref, goal: { type: 'money', value: ref }, waves: 3,
    };
  };

  D.goalText = function (L) {
    const g = L.goal;
    switch (g.type) {
      case 'money': return `淨賺 ${ST.fmt(g.value)} 元`;
      case 'serve': return `服務 ${g.value} 位客人`;
      case 'nomiss': return '零失誤：至少服務 3 位，且不讓客人生氣離開';
      case 'perfect': return `完美出餐 ${g.value} 次`;
      case 'nowaste': return `淨賺 ${ST.fmt(L.ref)} 元，且烤焦不超過 ${g.value} 條`;
      default: return `市場關主：淨賺 ${ST.fmt(L.ref)} 元，生氣離開不超過 ${g.value} 位`;
    }
  };

  D.levelRules = function (L) {
    const r = [];
    if (L.night) {
      r.push('分 3 波人潮，每波 60 秒，波與波之間休息一下');
      r.push('隔壁攤搶客：每波有一位客人耐心掉得比較快（🔥）');
      r.push('加點小吃：部分訂單會多一道配料');
    } else {
      if (L.li === 6) r.push('客人來得稍慢，但一位都不能生氣離開');
      if (L.li === 7) r.push('在「噴汁啦！」的時候拿起香腸，才算完美出餐');
      if (L.li === 8) r.push('烤焦會被扣食材錢，也算進烤焦數');
      if (L.li === 10) r.push('市場關主：客人來得更快、訂單更多');
      if (L.li >= 9) r.push(`在地限定菜「${L.county.local.name}」登場`);
    }
    r.push(`2 星：淨賺 ${ST.fmt(L.ref * 1.3)} 元｜3 星：淨賺 ${ST.fmt(L.ref * 1.6)} 元`);
    return r;
  };

  /* ---------- 進度 ---------- */
  D.isCleared = (save, id) => (save.stars[id] || 0) >= 1;
  D.countyUnlocked = (save, c) => {
    if (c.isSide) return !!save.sideUnlocked;
    if (c.order === 1) return true;
    return D.isCleared(save, D.nightId(D.mainCounties[c.order - 2].id));
  };
  D.marketUnlocked = (save, c, mi) =>
    D.countyUnlocked(save, c) && (mi === 1 || D.isCleared(save, D.levelId(c.markets[mi - 2].id, 10)));
  D.levelUnlocked = (save, c, mi, li) =>
    D.marketUnlocked(save, c, mi) && (li === 1 || D.isCleared(save, D.levelId(c.markets[mi - 1].id, li - 1)));
  D.nightUnlocked = (save, c) => D.marketUnlocked(save, c, 10) && D.isCleared(save, D.levelId(c.markets[9].id, 10));
  D.marketCleared = (save, m) => D.isCleared(save, D.levelId(m.id, 10));
  D.marketStars = (save, m) => {
    let s = 0;
    for (let li = 1; li <= 10; li++) s += save.stars[D.levelId(m.id, li)] || 0;
    return s;
  };
  D.countyCleared = (save, c) => D.isCleared(save, D.nightId(c.id));
  D.totalStars = (save) => Object.values(save.stars).reduce((a, b) => a + b, 0);

  D.nextTarget = function (save) {
    const scan = (list) => {
      for (const c of list) {
        if (!D.countyUnlocked(save, c)) continue;
        for (let mi = 1; mi <= 10; mi++) {
          for (let li = 1; li <= 10; li++) {
            if (!D.isCleared(save, D.levelId(c.markets[mi - 1].id, li))) return { county: c, mi, li };
          }
        }
        if (!D.isCleared(save, D.nightId(c.id))) return { county: c, night: true };
      }
      return null;
    };
    return scan(D.mainCounties) || (save.sideUnlocked ? scan(D.sideCounties) : null);
  };
  D.targetLevel = (t) => (t.night ? D.makeNight(t.county) : D.makeLevel(t.county, t.mi, t.li));
  D.firstUnclearedLevel = (save, c, mi) => {
    for (let li = 1; li <= 10; li++) if (!D.isCleared(save, D.levelId(c.markets[mi - 1].id, li))) return li;
    return 10;
  };
})();
