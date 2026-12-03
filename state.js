/* 存檔（localStorage key：sausageTycoon.save.v1，保留 .bak 備份）與結算寫入 */
(function () {
  'use strict';
  const D = ST.data;
  const KEY = 'sausageTycoon.save.v1';
  const BAK = KEY + '.bak';
  const S = (ST.state = { save: null, storageOK: true, corrupt: false });

  S.defaults = () => ({
    version: 1,
    money: 0,
    stars: {},
    best: {},
    cart: 'taipei-m01',
    upgrades: { grillSlots: 0, fire: 0, warmer: 0, knife: 0, sealer: 0, sign: 0, chair: 0, fan: 0, quality: 0 },
    items: { fire: 1, hourglass: 1, tasting: 1, horn: 1 },
    partners: [],
    lastPartner: null,
    tutorialsDone: [],
    seenDishes: [],
    newsSeen: [],
    storiesSeen: [],
    failStreak: {},
    scoutBonus: false,
    sideUnlocked: false,
    endingSeen: false,
    openingSeen: false,
    settings: { bgm: 0.5, sfx: 0.8, reducedMotion: false, bigText: false, easy: false },
    updatedAt: null,
  });

  function merge(base, src) {
    for (const k in src) {
      const v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], v);
      else base[k] = v;
    }
    return base;
  }
  // 讀檔時檢查 version；舊版本自動補上新欄位
  S.migrate = (obj) => {
    if (!obj || typeof obj !== 'object' || typeof obj.version !== 'number' || typeof obj.stars !== 'object') throw new Error('存檔格式不正確');
    const s = merge(S.defaults(), obj);
    s.version = 1;
    return s;
  };

  S.load = function () {
    let raw = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      S.storageOK = false;
    }
    if (raw) {
      try {
        S.save = S.migrate(JSON.parse(raw));
        return;
      } catch (e) {
        S.corrupt = true;
      }
    }
    S.save = S.defaults();
  };
  S.hasBackup = () => {
    try {
      return !!localStorage.getItem(BAK);
    } catch (e) {
      return false;
    }
  };
  S.restoreBackup = function () {
    try {
      S.save = S.migrate(JSON.parse(localStorage.getItem(BAK)));
      S.corrupt = false;
      S.persist();
      return true;
    } catch (e) {
      return false;
    }
  };
  S.persist = function () {
    const s = S.save;
    s.updatedAt = new Date().toISOString();
    const json = JSON.stringify(s);
    try {
      const old = localStorage.getItem(KEY);
      if (old && !S.corrupt) localStorage.setItem(BAK, old);
      localStorage.setItem(KEY, json);
      S.corrupt = false;
      if (!S.storageOK) S.storageOK = true;
    } catch (e) {
      if (S.storageOK) {
        S.storageOK = false;
        ST.emit('storageFail');
      }
    }
  };
  S.reset = function () {
    const keep = S.save ? S.save.settings : null;
    S.save = S.defaults();
    if (keep) S.save.settings = keep;
    S.persist();
  };
  S.exportText = () => JSON.stringify(S.save, null, 2);
  S.importText = function (text) {
    const obj = JSON.parse(text);
    S.save = S.migrate(obj);
    S.persist();
  };

  /* 關卡結算寫入存檔，回傳獎勵與流程資訊 */
  S.applyResult = function (res) {
    const s = S.save;
    const L = res.level;
    const id = L.id;
    const prev = s.stars[id] || 0;
    if (res.stars > prev) s.stars[id] = res.stars;
    s.best[id] = Math.max(s.best[id] || 0, res.net);
    s.money = Math.max(0, s.money + res.net);
    for (const k in res.usedItems) s.items[k] = Math.max(0, (s.items[k] || 0) - res.usedItems[k]);
    if (res.usedScout) s.scoutBonus = false;
    if (res.scoutEarned) s.scoutBonus = true;

    const rewards = {};
    const give = (k, n) => {
      const cur = s.items[k] || 0;
      const add = Math.min(n || 1, D.ITEM_MAX - cur);
      if (add > 0) {
        s.items[k] = cur + add;
        rewards[k] = (rewards[k] || 0) + add;
      }
    };
    const randItem = () => ST.pick(D.itemOrder);
    if (res.stars === 3 && prev < 3) give(randItem());
    const firstClear = res.stars >= 1 && prev === 0;
    let marketCleared = false, nightCleared = false, newPartner = null;
    if (firstClear && !L.night && L.li === 10) {
      marketCleared = true;
      give(randItem());
      give(randItem());
      s.cart = L.mi < 10 ? L.county.markets[L.mi].id : D.nightId(L.county.id);
    }
    if (firstClear && L.night) {
      nightCleared = true;
      D.itemOrder.forEach((k) => give(k));
      if (!s.partners.includes(L.county.partner)) {
        s.partners.push(L.county.partner);
        newPartner = L.county.partner;
      }
      const nc = D.nextCounty(L.county);
      if (nc) s.cart = nc.markets[0].id;
    }
    if (res.stars === 0) s.failStreak[id] = (s.failStreak[id] || 0) + 1;
    else delete s.failStreak[id];
    S.persist();
    return { rewards, firstClear, marketCleared, nightCleared, newPartner, prevStars: prev };
  };
})();
