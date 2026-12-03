/* 菜單、步驟、客人、升級、道具（數值依 網頁操作說明書 第 4.6 節） */
(function () {
  'use strict';
  const D = ST.data;

  D.steps = {
    sausage: { icon: '🌭', name: '烤香腸' },
    ricesausage: { icon: '🍡', name: '烤糯米腸' },
    garlic: { icon: '🧄', name: '蒜片' },
    sauce: { icon: '🥫', name: '醬料' },
    rice: { icon: '🍚', name: '白飯' },
    slice: { icon: '🔪', name: '切片' },
    local: { icon: '⭐', name: '在地配料' },
    pack: { icon: '📦', name: '真空包' },
    giftbox: { icon: '🎁', name: '禮盒' },
    dog: { icon: '🌯', name: '大腸包小腸' },
  };

  D.recipes = {
    grilled: { id: 'grilled', name: '烤噴水香腸', icon: '🌭', price: 50, cost: 15, toppingCost: 0, steps: ['sausage'], desc: '烤到噴汁就能上菜。' },
    garlic: { id: 'garlic', name: '香腸配蒜片', icon: '🧄', price: 60, cost: 18, toppingCost: 3, steps: ['sausage', 'garlic'], desc: '烤好後點一下蒜片，再上菜。' },
    platter: { id: 'platter', name: '香腸切盤', icon: '🍽️', price: 120, cost: 35, toppingCost: 2, steps: ['sausage', 'slice', 'sauce'], combo: true, desc: '烤好放上砧板切片，再加醬料。' },
    pack: { id: 'pack', name: '生香腸真空包', icon: '📦', price: 400, cost: 200, toppingCost: 0, steps: ['pack'], noGrill: true, desc: '點包裝台，自動秤一斤、真空封口。' },
    dog: { id: 'dog', name: '大腸包小腸', icon: '🌯', price: 80, cost: 25, toppingCost: 0, steps: ['dog'], combo: true,
      display: ['sausage', 'ricesausage', 'dog'], desc: '香腸和糯米腸都烤好，分別放進組合台。' },
    bento: { id: 'bento', name: '香腸便當', icon: '🍱', price: 100, cost: 35, toppingCost: 10, steps: ['sausage', 'slice', 'rice'], combo: true, desc: '烤好切片，再加白飯。' },
    giftbox: { id: 'giftbox', name: '團購禮盒', icon: '🎁', price: 1200, cost: 650, toppingCost: 0, steps: ['giftbox'], noGrill: true,
      display: ['pack', 'pack', 'pack', 'giftbox'], desc: '包好 3 包真空包，放進禮盒台裝盒。' },
    local: { id: 'local', name: '在地限定菜', icon: '⭐', price: 80, cost: 25, toppingCost: 10, steps: ['sausage', 'local'], desc: '烤好加上在地配料。' },
  };
  D.recipeOrder = ['grilled', 'garlic', 'platter', 'pack', 'dog', 'bento', 'giftbox', 'local'];
  D.serviceTime = { grilled: 3.0, garlic: 3.4, platter: 4.2, pack: 3.0, dog: 4.4, bento: 4.4, giftbox: 9.0, local: 3.4 };
  D.unlockText = {
    grilled: '一開始', garlic: '北投市場第 2 關', platter: '臺北第 2 間市場', pack: '臺北第 4 間市場',
    dog: '抵達新北市', bento: '抵達桃園市', giftbox: '抵達新竹縣', local: '每間市場第 9 關',
  };
  D.stepCost = { sausage: 15, ricesausage: 10, garlic: 3, sauce: 2, rice: 10, local: 10, slice: 0, pack: 200, giftbox: 650, dog: 25 };

  D.recipeUnlocked = function (id, ci, mi, li) {
    if (ci > 19) return true;
    switch (id) {
      case 'grilled': return true;
      case 'garlic': return ci > 1 || mi > 1 || li >= 2;
      case 'platter': return ci > 1 || mi >= 2;
      case 'pack': return ci > 1 || mi >= 4;
      case 'dog': return ci >= 2;
      case 'bento': return ci >= 3;
      case 'giftbox': return ci >= 4;
      case 'local': return li >= 9;
    }
    return false;
  };
  D.recipeName = (id, county) => (id === 'local' && county ? county.local.name : D.recipes[id].name);
  D.recipeIcon = (id, county) => (id === 'local' && county ? county.local.icon : D.recipes[id].icon);
  D.stepIcon = (step, county) => (step === 'local' && county ? county.local.icon : D.steps[step].icon);
  D.stepName = (step, county) => (step === 'local' && county ? county.local.topping : D.steps[step].name);

  /* 客人（耐心秒數依 網頁操作說明書 第 4.5 節） */
  D.customerTypes = {
    auntie: { id: 'auntie', name: '自煮族阿姨', patience: 30, prefer: ['pack', 'grilled', 'garlic', 'local'], w: 3 },
    worker: { id: 'worker', name: '上班族', patience: 20, prefer: ['bento', 'platter', 'dog', 'garlic'], w: 3 },
    kid: { id: 'kid', name: '小朋友', patience: 15, prefer: ['grilled'], w: 2, strict: true },
    regular: { id: 'regular', name: '老熟客', patience: 45, prefer: null, w: 1.5 },
    group: { id: 'group', name: '團購主', patience: 60, prefer: ['giftbox'], w: 0.5, strict: true },
    scout: { id: 'scout', name: '美食探路人', patience: 25, prefer: null, w: 0.5 },
  };

  /* 升級 */
  D.upgrades = [
    { id: 'grillSlots', name: '烤台格數', icon: '🔥', prices: [2000, 8000], eff: (lv) => `烤台 ${2 + lv} 格` },
    { id: 'fire', name: '烤台火力', icon: '♨️', prices: [1000, 3000, 6000, 12000, 20000],
      eff: (lv) => (lv ? `烤速 −${Math.round((1 - Math.pow(0.92, lv)) * 100)}%、噴汁時間 +${(lv * 0.1).toFixed(1)} 秒` : '基本火力') },
    { id: 'warmer', name: '保溫盤', icon: '🍳', prices: [3000, 8000], eff: (lv) => (lv ? `${lv} 格，凍結 20 秒` : '尚未擁有') },
    { id: 'knife', name: '切片刀', icon: '🔪', prices: [1500, 5000, 12000], eff: (lv) => `切片 ${[0.8, 0.6, 0.45, 0.3][lv]} 秒` },
    { id: 'sealer', name: '封口機', icon: '📦', prices: [1500, 5000, 12000], eff: (lv) => `包裝 ${[2.0, 1.6, 1.3, 1.0][lv].toFixed(1)} 秒` },
    { id: 'sign', name: '招牌', icon: '🪧', prices: [1000, 3000, 7000, 15000], eff: (lv) => `客人耐心 +${lv * 5}%` },
    { id: 'chair', name: '座椅', icon: '🪑', prices: [1000, 3000, 7000, 15000], eff: (lv) => `客人耐心 +${lv * 5}%` },
    { id: 'fan', name: '風扇', icon: '🌀', prices: [2000, 6000, 14000], eff: (lv) => `紅色耐心 +${lv} 秒` },
    { id: 'quality', name: '香腸品質', icon: '🏅', prices: [5000, 12000, 25000, 45000, 80000], eff: (lv) => `售價 +${lv * 5}%、成本 +${lv * 3}%` },
  ];
  D.knifeTime = [0.8, 0.6, 0.45, 0.3];
  D.sealTime = [2.0, 1.6, 1.3, 1.0];

  /* 道具 */
  D.items = {
    fire: { id: 'fire', name: '爐火全開', icon: '🔥', price: 300, desc: '10 秒內烤速 ×2' },
    hourglass: { id: 'hourglass', name: '時間沙漏', icon: '⏳', price: 500, desc: '本關時間 +15 秒' },
    tasting: { id: 'tasting', name: '試吃小盤', icon: '🍢', price: 400, desc: '所有排隊客人耐心回滿' },
    horn: { id: 'horn', name: '招牌喇叭', icon: '📣', price: 300, desc: '下一波客人立即進場' },
  };
  D.itemOrder = ['fire', 'hourglass', 'tasting', 'horn'];
  D.ITEM_MAX = 9;
})();
