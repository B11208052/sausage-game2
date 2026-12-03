/* 營業中的遊戲邏輯（不碰畫面）：烤台、工作台、客人、計分、道具、夥伴技能、事件 */
(function () {
  'use strict';
  const D = ST.data;

  class Session {
    constructor(level, save, opts) {
      this.level = level;
      this.county = level.county;
      this.up = save.upgrades;
      this.partner = opts.partner ? D.partners[opts.partner] : null;
      this.pid = this.partner ? this.partner.id : null;
      this.easy = !!save.settings.easy;
      this.handlers = [];
      this.items = {};
      (opts.items || []).forEach((id) => (this.items[id] = 1)); // 每種帶來的道具本關可用 1 次
      this.usedItems = {};
      this.partnerUses = this.partner && this.partner.type === 'active' ? this.partner.uses : 0;

      this.phase = 'countdown';
      this.countdown = 3;
      this.wave = 1;
      this.waves = level.waves;
      this.waveTime = level.time * (this.easy ? 1.3 : 1);
      this.timeLeft = this.waveTime;
      this.restLeft = 0;
      this.elapsed = 0;
      this.gameTime = 0;

      this.grill = new Array(2 + this.up.grillSlots).fill(null);
      this.warmer = new Array(this.up.warmer).fill(null);
      this.board = { state: 'idle', item: null, left: 0, total: 1 };
      this.comboSt = { s: null, r: null, done: null };
      this.packSt = { state: 'idle', left: 0, total: 1 };
      this.boxSt = { count: 0, state: 'idle', left: 0, total: 1 };
      this.held = null;
      this.heldVer = 0;

      this.spots = new Array(opts.spots || 4).fill(null);
      this.pending = 0;
      this.spawnT = 0;
      this.custSeq = 0;

      this.revenue = 0;
      this.foodCost = 0;
      this.waste = 0;
      this.served = 0;
      this.perfectServes = 0;
      this.burnt = 0;
      this.angry = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.lastServe = -99;

      this.fx = { fire: 0, noBurn: 0, whale: 0, freeze: 0, train: 0 };
      this.event = null;
      this.forceRegular = 0;
      this.forceGroup = false;
      this.lighthouseUsed = false;
      this.rivalPending = level.night;
      this.scout = !!save.scoutBonus;
      this.scoutEarned = false;

      const allowEvents = !(level.county.order === 1 && level.mi === 1 && level.li <= 3);
      const total = this.waveTime * this.waves;
      this.eventAt = allowEvents && Math.random() < 0.45 ? total * ST.rand(0.3, 0.6) : -1;

      this.tutorial = opts.tutorial ? { step: 0 } : null;
      this.times = this.cookTimes();
    }

    on(fn) { this.handlers.push(fn); }
    emit(type, data) { for (const h of this.handlers) h(type, data || {}); }
    msg(text, kind) { this.emit('msg', { text, kind: kind || 'warn' }); }
    has(pid) { return this.pid === pid; }
    get comboWindow() { return this.has('hualienwang') ? 7 : 5; }
    get frozen() { return !!(this.tutorial && this.tutorial.step < 3); }
    canAct() { return this.phase === 'play' || this.phase === 'rest'; }
    costMul() { return (1 + 0.03 * this.up.quality) * (this.has('huasheng') ? 0.9 : 1); }
    recipeName(id) { return D.recipeName(id, this.county); }

    cookTimes() {
      const f = Math.pow(0.92, this.up.fire);
      const g = this.has('xiaocao') ? 1.3 : 1;
      const raw = 4.0 * f;
      const perfS = 5.0 * f;
      const perfE = perfS + Math.max(0.8, 1.2 + 0.1 * this.up.fire) * g;
      const burn = perfE + 2.8 * f * g;
      return { raw, perfS, perfE, burn };
    }
    stateOf(t) {
      const T = this.times;
      if (t < T.raw) return 'raw';
      if (t < T.perfS) return 'cooked';
      if (t < T.perfE) return 'perfect';
      if (t < T.burn) return 'over';
      return 'burnt';
    }
    patienceColor(c) {
      const red = Math.max(0.25 * c.max, 3) + this.up.fan; // 離開前至少 3 秒進入紅色
      if (c.left <= red) return 'red';
      if (c.left / c.max <= 0.5) return 'yellow';
      return 'green';
    }

    /* ---------- 每幀更新 ---------- */
    update(dt) {
      if (this.phase === 'end') return;
      if (this.phase === 'countdown') {
        this.countdown -= dt;
        if (this.countdown <= 0) {
          this.phase = 'play';
          this.pending = 1;
          this.fillSpots();
          this.emit('go');
        }
        return;
      }
      this.gameTime += dt;
      for (const k in this.fx) if (this.fx[k] > 0) this.fx[k] = Math.max(0, this.fx[k] - dt);
      this.updateGrill(dt);
      this.updateStations(dt);
      if (this.frozen) return; // 新手引導期間：計時、出客、耐心都暫停

      if (this.phase === 'rest') {
        this.restLeft -= dt;
        if (this.restLeft <= 0) {
          this.wave++;
          this.phase = 'play';
          this.timeLeft = this.waveTime;
          this.rivalPending = true;
          this.spawnT = 0;
          this.pending += 1;
          this.fillSpots();
          this.emit('wave', { wave: this.wave });
        }
        return;
      }

      this.elapsed += dt;
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        if (this.level.night && this.wave < this.waves) {
          this.phase = 'rest';
          this.restLeft = this.has('bluetear') ? 10 : 5;
          this.emit('rest', { wave: this.wave });
        } else this.finish();
        return;
      }

      if (this.event) {
        this.event.left -= dt;
        if (this.event.left <= 0) {
          this.event = null;
          this.emit('eventEnd');
        }
      } else if (this.eventAt > 0 && this.elapsed >= this.eventAt) {
        this.eventAt = -1;
        this.triggerEvent();
      }

      const rate = (this.fx.train > 0 ? 2 : 1) * (this.event && this.event.id === 'rain' ? 0.7 : 1);
      const interval = this.level.interval / (this.scout ? 1.1 : 1);
      this.spawnT += dt * rate;
      while (this.spawnT >= interval) {
        this.spawnT -= interval;
        if (this.timeLeft > 4) this.pending++;
      }
      this.fillSpots();

      if (this.fx.freeze <= 0) {
        for (let i = 0; i < this.spots.length; i++) {
          const c = this.spots[i];
          if (!c) continue;
          c.left -= dt * (c.rival ? 1.6 : 1);
          if (c.left <= 0) {
            if (this.has('lighthouse') && !this.lighthouseUsed) {
              this.lighthouseUsed = true;
              c.left = 10;
              this.emit('lighthouse', { i });
            } else this.leave(i);
          }
        }
      }
      if (this.combo > 0 && this.gameTime - this.lastServe > this.comboWindow) this.breakCombo();
    }

    updateGrill(dt) {
      const rate = this.fx.fire > 0 ? 2 : 1;
      const T = this.times;
      for (let i = 0; i < this.grill.length; i++) {
        const it = this.grill[i];
        if (!it) continue;
        const before = this.stateOf(it.t);
        it.t += dt * rate;
        if (this.fx.noBurn > 0 && it.t >= T.burn - 0.05) it.t = T.burn - 0.05;
        if (this.tutorial && this.tutorial.step < 2 && it.t >= T.perfE - 0.02) it.t = T.perfE - 0.02;
        const after = this.stateOf(it.t);
        if (after !== before) {
          if (after === 'perfect') this.emit('perfect', { i });
          else if (after === 'burnt') {
            this.burnt++;
            if (this.has('qingsong')) {
              this.grill[i] = null;
              this.emit('autoclear', { i });
            } else {
              this.waste += D.stepCost[it.kind] * this.costMul();
              this.emit('burnt', { i });
            }
          }
        }
      }
      for (const w of this.warmer) {
        if (w && w.left > 0) {
          w.left -= dt;
          if (w.left <= 0) {
            w.left = 0;
            w.item.perfect = false; // 保溫 20 秒後變一般熟度
          }
        }
      }
    }

    updateStations(dt) {
      const b = this.board;
      if (b.state === 'work' && (b.left -= dt) <= 0) {
        b.state = 'done';
        this.emit('ready', { st: 'board' });
      }
      const p = this.packSt;
      if (p.state === 'work' && (p.left -= dt) <= 0) {
        p.state = 'done';
        this.emit('ready', { st: 'pack' });
      }
      const x = this.boxSt;
      if (x.state === 'work' && (x.left -= dt) <= 0) {
        x.state = 'done';
        this.emit('ready', { st: 'box' });
      }
    }

    /* ---------- 客人 ---------- */
    fillSpots() {
      if (this.tutorial && this.tutorial.step < 3 && this.spots.some(Boolean)) return;
      for (let i = 0; i < this.spots.length && this.pending > 0; i++) {
        if (!this.spots[i]) {
          this.spots[i] = this.makeCustomer();
          this.pending--;
          this.emit('enter', { i });
        }
      }
    }
    makeCustomer() {
      const T = D.customerTypes;
      const pool = this.level.pool;
      let type;
      if (this.forceGroup && pool.includes('giftbox')) {
        type = 'group';
        this.forceGroup = false;
      } else if (this.forceRegular > 0) {
        type = 'regular';
        this.forceRegular--;
      } else {
        const list = [];
        for (const k in T) {
          let w = T[k].w;
          if (k === 'group' && !pool.includes('giftbox')) w = 0;
          if (k === 'regular' && this.has('tonghua')) w *= 1.2;
          if (w > 0) list.push({ w, v: k });
        }
        type = ST.weighted(list);
      }
      const t = T[type];
      const nonGift = pool.filter((r) => r !== 'giftbox');
      let recipe;
      if (type === 'group') recipe = 'giftbox';
      else {
        const pref = (t.prefer || []).filter((r) => nonGift.includes(r));
        if (t.strict) recipe = pref.length ? ST.pick(pref) : ST.pick(nonGift);
        else recipe = pref.length && Math.random() < 0.6 ? ST.pick(pref) : ST.pick(nonGift);
        if (pool.includes('local') && type !== 'kid' && Math.random() < 0.3) recipe = 'local';
        if (this.level.night && recipe === 'grilled' && Math.random() < 0.5) {
          if (pool.includes('local')) recipe = 'local';
          else if (pool.includes('garlic')) recipe = 'garlic';
        }
      }
      let max = t.patience * this.level.patienceMul * (this.easy ? 1.3 : 1) * (1 + 0.05 * (this.up.sign + this.up.chair));
      if (this.has('chaya')) max *= 1.1;
      if (type === 'group' && this.has('tuna')) max += 15;
      const c = { id: ++this.custSeq, type, recipe, max, left: max, rival: false };
      if (this.rivalPending) {
        c.rival = true;
        this.rivalPending = false;
      }
      return c;
    }
    leave(i) {
      const c = this.spots[i];
      this.spots[i] = null;
      this.angry++;
      this.breakCombo();
      this.emit('angry', { i, type: c.type });
    }
    breakCombo() {
      if (this.combo <= 0) return;
      if (this.has('chenshixuan')) {
        this.combo = Math.floor(this.combo / 2);
        this.lastServe = this.gameTime;
      } else this.combo = 0;
      this.emit('comboBreak');
    }

    /* ---------- 玩家操作 ---------- */
    setHeld(h) {
      this.held = h;
      this.heldVer++;
    }
    isGrillable(h) {
      return !!h && (h.kind === 'sausage' || h.kind === 'ricesausage') && h.steps.length === 1;
    }
    validPrefix(steps) {
      return this.level.pool.some((id) => {
        const s = D.recipes[id].steps;
        return steps.length <= s.length && steps.every((x, k) => s[k] === x);
      });
    }
    tut(ev) {
      const t = this.tutorial;
      if (!t || t.step >= 3) return;
      if ((t.step === 0 && ev === 'fridge') || (t.step === 1 && ev === 'pick') || (t.step === 2 && ev === 'serve')) {
        t.step++;
        this.emit('tutorial', { step: t.step });
      }
    }

    fridge(kind) {
      const i = this.grill.indexOf(null);
      if (i < 0) {
        this.msg('烤台滿了！先把烤好的拿起來');
        this.emit('shake', { act: kind === 'sausage' ? 'fridge' : 'rice' });
        return;
      }
      this.grill[i] = { kind, t: 0 };
      this.emit('place', { i });
      if (kind === 'sausage') this.tut('fridge');
    }

    grillClick(i) {
      const it = this.grill[i];
      const h = this.held;
      if (!it) {
        if (this.isGrillable(h)) {
          this.grill[i] = { kind: h.kind, t: h.t };
          this.setHeld(null);
          this.emit('place', { i });
        } else if (!h) this.msg('先點冷藏櫃放香腸', 'info');
        else this.msg('手上已經有東西了');
        return;
      }
      const st = this.stateOf(it.t);
      if (st === 'raw') {
        this.msg('還沒熟啦！再等一下');
        this.emit('shake', { act: 'grill', i });
        return;
      }
      if (h && (st === 'burnt' || !this.isGrillable(h))) {
        this.msg('手上已經有東西了');
        return;
      }
      const picked = st === 'burnt'
        ? { kind: 'burnt', base: it.kind, steps: [], perfect: false }
        : { kind: it.kind, steps: [it.kind], perfect: st === 'perfect', t: it.t };
      this.grill[i] = h ? { kind: h.kind, t: h.t } : null; // 手上是烤物時直接交換
      this.setHeld(picked);
      this.emit('pick', { perfect: picked.perfect, burnt: st === 'burnt' });
      if (picked.kind === 'sausage') this.tut('pick');
    }

    warmerClick(i) {
      const w = this.warmer[i];
      const h = this.held;
      if (!w) {
        if (this.isGrillable(h)) {
          this.warmer[i] = { item: h, left: 20 };
          this.setHeld(null);
          this.emit('place', { i });
        } else if (!h) this.msg('保溫盤可以暫放剛烤好的香腸', 'info');
        else this.msg('只有剛烤好的香腸能放保溫盤');
        return;
      }
      if (h) {
        this.msg('手上已經有東西了');
        return;
      }
      this.warmer[i] = null;
      this.setHeld(w.item);
      this.emit('pick', { perfect: w.item.perfect });
    }

    topping(kind) {
      const h = this.held;
      if (!h) {
        this.msg(`先拿起菜，再加${D.stepName(kind, this.county)}`, 'info');
        return;
      }
      if (h.kind === 'burnt') {
        this.msg('烤焦的不能用啦！丟進垃圾桶');
        return;
      }
      const ns = h.steps.concat(kind);
      if (!this.validPrefix(ns)) {
        this.msg('這樣搭配做不出菜單上的菜喔');
        this.emit('shake', { act: 'top', k: kind });
        return;
      }
      h.steps = ns;
      h.kind = 'dish';
      this.heldVer++;
      this.emit('topping', { kind });
    }

    boardClick() {
      const b = this.board;
      const h = this.held;
      if (b.state === 'work') return this.msg('切片中…', 'info');
      if (b.state === 'done') {
        if (h) return this.msg('手上已經有東西了');
        const it = b.item;
        b.state = 'idle';
        b.item = null;
        this.setHeld(it);
        this.emit('pick', {});
        return;
      }
      if (!h) return this.msg('把烤好的香腸放上砧板切片', 'info');
      if (h.kind === 'burnt') return this.msg('烤焦的不能用啦！丟進垃圾桶');
      const ns = h.steps.concat('slice');
      if (!this.validPrefix(ns)) return this.msg('這道菜不用切片喔');
      h.steps = ns;
      h.kind = 'dish';
      b.item = h;
      b.state = 'work';
      b.total = b.left = D.knifeTime[this.up.knife];
      this.setHeld(null);
      this.emit('slice');
    }

    comboClick() {
      const c = this.comboSt;
      const h = this.held;
      if (c.done) {
        if (h) return this.msg('手上已經有東西了');
        const it = c.done;
        c.done = null;
        this.setHeld(it);
        this.emit('pick', {});
        return;
      }
      if (!h) return this.msg('放入烤好的香腸和糯米腸', 'info');
      if (h.kind === 'sausage' && h.steps.length === 1) {
        if (c.s) return this.msg('香腸已經放了');
        c.s = h;
      } else if (h.kind === 'ricesausage') {
        if (c.r) return this.msg('糯米腸已經放了');
        c.r = h;
      } else return this.msg('組合台只能放烤好的香腸和糯米腸');
      this.setHeld(null);
      this.emit('place', {});
      if (c.s && c.r) {
        c.done = { kind: 'dish', steps: ['dog'], perfect: c.s.perfect && c.r.perfect };
        c.s = c.r = null;
        this.emit('ready', { st: 'combo' });
      }
    }

    packClick() {
      const p = this.packSt;
      if (p.state === 'work') return this.msg('包裝中…', 'info');
      if (p.state === 'done') {
        if (this.held) return this.msg('手上已經有東西了');
        p.state = 'idle';
        this.setHeld({ kind: 'dish', steps: ['pack'], perfect: false });
        this.emit('pick', {});
        return;
      }
      p.state = 'work';
      p.total = p.left = D.sealTime[this.up.sealer];
      this.emit('packStart');
    }

    boxClick() {
      const b = this.boxSt;
      const h = this.held;
      if (b.state === 'work') return this.msg('裝盒中…', 'info');
      if (b.state === 'done') {
        if (h) return this.msg('手上已經有東西了');
        b.state = 'idle';
        b.count = 0;
        this.setHeld({ kind: 'dish', steps: ['giftbox'], perfect: false });
        this.emit('pick', {});
        return;
      }
      if (!h || h.steps.join() !== 'pack') return this.msg('禮盒台要放 3 包真空包', 'info');
      b.count++;
      this.setHeld(null);
      this.emit('place', {});
      if (b.count >= 3) {
        b.state = 'work';
        b.total = b.left = 1.0;
      }
    }

    trash() {
      const h = this.held;
      if (!h) return this.msg('手上沒有東西', 'info');
      let cost = 0;
      if (h.kind !== 'burnt') {
        if (h.steps[0] === 'dog') cost = D.stepCost.dog;
        else for (const s of h.steps) cost += D.stepCost[s] || 0;
        cost *= this.costMul();
      } // 烤焦的食材錢已在烤焦當下扣除
      this.waste += cost;
      this.setHeld(null);
      this.emit('trash', { cost: Math.round(cost) });
    }

    customerClick(i) {
      const c = this.spots[i];
      if (!c) return;
      const h = this.held;
      if (!h) return this.msg(`這位要「${this.recipeName(c.recipe)}」`, 'info');
      if (h.kind === 'burnt') return this.msg('烤焦的不能賣啦！丟進垃圾桶');
      const r = D.recipes[c.recipe];
      if (h.steps.join('|') !== r.steps.join('|')) {
        this.msg(`這位要的是「${this.recipeName(c.recipe)}」啦！`);
        this.emit('wrong', { i });
        return;
      }
      this.serve(i, c, h, r);
    }

    serve(i, c, h, r) {
      let price = r.price * (1 + 0.05 * this.up.quality);
      if (this.has('rouyuan') && r.combo) price *= 1.1;
      if (this.has('jirou') && r.id === 'bento') price *= 1.15;
      if (this.has('tuna') && r.id === 'giftbox') price *= 1.15;
      const chained = this.served > 0 && this.gameTime - this.lastServe <= this.comboWindow;
      this.combo = chained ? this.combo + 1 : 0;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.lastServe = this.gameTime;
      const col = this.patienceColor(c);
      const pc = col === 'green' ? 1 : col === 'yellow' ? 0.6 : 0.3;
      const perfect = !r.noGrill && (h.perfect || this.fx.whale > 0);
      const pf = perfect ? (this.has('laihuang') ? 2.5 : 2) : 1;
      const cc = 1 + 0.1 * Math.min(this.combo, 10);
      let tip = Math.round(price * 0.2 * pc * pf * cc);
      if (c.type === 'regular' && perfect) tip = Math.round(tip * 1.5);
      let income = Math.round(price) + tip;
      this.served++;
      if (this.has('shuangxin') && this.served % 10 === 0) income *= 2;
      if (this.level.night && this.has('bluetear')) income = Math.round(income * 1.1);
      const cost = (r.cost - (this.has('leicha') ? r.toppingCost : 0)) * this.costMul();
      this.revenue += income;
      this.foodCost += cost;
      if (perfect) this.perfectServes++;
      if (c.type === 'scout' && col === 'green') this.scoutEarned = true;
      this.spots[i] = null;
      this.setHeld(null);
      this.emit('served', { i, income, tip, perfect, combo: this.combo, type: c.type });
      this.tut('serve');
      this.fillSpots();
    }

    /* ---------- 道具、夥伴、事件 ---------- */
    useItem(id) {
      if (!this.canAct() || this.frozen) return false;
      if (!(this.items[id] > 0)) {
        this.msg('這個道具本關已經用過了', 'info');
        return false;
      }
      switch (id) {
        case 'fire': this.fx.fire = 10; break;
        case 'hourglass':
          if (this.phase === 'rest') return this.msg('休息時間不能用沙漏', 'info'), false;
          this.timeLeft += 15;
          break;
        case 'tasting': for (const c of this.spots) if (c) c.left = c.max; break;
        case 'horn': this.pending++; this.spawnT = 0; this.fillSpots(); break;
      }
      this.items[id]--;
      this.usedItems[id] = (this.usedItems[id] || 0) + 1;
      this.emit('item', { id });
      return true;
    }

    usePartner() {
      const p = this.partner;
      if (!p || p.type !== 'active') return false;
      if (this.partnerUses <= 0) return this.msg('本關技能已經用完了', 'info'), false;
      if (!this.canAct() || this.frozen) return false;
      switch (p.id) {
        case 'xiaoshuidi': this.fx.noBurn = 10; break;
        case 'wangfei': for (const c of this.spots) if (c) c.left = Math.min(c.max, c.left + 0.3 * c.max); break;
        case 'lumama': {
          const h = this.held;
          if (!h || h.kind === 'burnt') return this.msg('盧媽媽：手上要先拿著菜喔！', 'info'), false;
          let target = null;
          for (const c of this.spots) {
            if (!c) continue;
            const s = D.recipes[c.recipe].steps;
            if (h.steps.length <= s.length && h.steps.every((x, k) => s[k] === x) && h.steps.length < s.length) {
              target = c;
              break;
            }
          }
          if (!target) return this.msg('盧媽媽：找不到等這道菜的客人', 'info'), false;
          h.steps = D.recipes[target.recipe].steps.slice();
          h.kind = 'dish';
          this.heldVer++;
          break;
        }
        case 'train': this.fx.train = 15; break;
        case 'whale': this.fx.whale = 10; break;
        case 'balloon':
          if (this.phase === 'rest') return this.msg('休息時間不能用這個技能', 'info'), false;
          this.timeLeft += 10;
          break;
        case 'windlion': this.fx.freeze = 10; break;
      }
      this.partnerUses--;
      this.emit('partner', { id: p.id });
      return true;
    }

    triggerEvent() {
      const pool = this.level.pool;
      const evs = [
        { id: 'group', title: '團購大單來了！', desc: pool.includes('giftbox') ? '一位團購主正在路上' : '一群客人同時上門', dur: 4 },
        { id: 'rain', title: '下雨了，客人變少', desc: '15 秒內客人來得比較慢', dur: 15 },
        { id: 'regulars', title: '熟客揪團來捧場', desc: '接下來 3 位都是老熟客', dur: 4 },
        { id: 'radio', title: '市場廣播幫忙宣傳', desc: '排隊客人耐心 +20%', dur: 4 },
      ];
      const e = ST.pick(evs);
      if (e.id === 'group') {
        if (pool.includes('giftbox')) this.forceGroup = true;
        this.pending += pool.includes('giftbox') ? 1 : 2;
        this.fillSpots();
      } else if (e.id === 'regulars') this.forceRegular = 3;
      else if (e.id === 'radio') for (const c of this.spots) if (c) c.left = Math.min(c.max, c.left + 0.2 * c.max);
      this.event = { id: e.id, title: e.title, desc: e.desc, left: e.dur, dur: e.dur };
      this.emit('event', this.event);
    }

    /* ---------- 結算 ---------- */
    finish() {
      this.phase = 'end';
      const L = this.level;
      const net = Math.round(this.revenue - this.foodCost - this.waste);
      const g = L.goal;
      let met = false, reason = '';
      switch (g.type) {
        case 'money':
          met = net >= g.value;
          if (!met) reason = `淨賺還差 ${ST.fmt(g.value - net)} 元`;
          break;
        case 'serve':
          met = this.served >= g.value;
          if (!met) reason = `還差 ${g.value - this.served} 位客人`;
          break;
        case 'nomiss':
          met = this.angry === 0 && this.served >= 3;
          if (!met) reason = this.angry ? `有 ${this.angry} 位客人生氣離開` : '至少要服務 3 位客人';
          break;
        case 'perfect':
          met = this.perfectServes >= g.value;
          if (!met) reason = `完美出餐還差 ${g.value - this.perfectServes} 次`;
          break;
        case 'nowaste':
          met = net >= L.ref && this.burnt <= g.value;
          if (!met) reason = this.burnt > g.value ? `烤焦了 ${this.burnt} 條（上限 ${g.value} 條）` : `淨賺還差 ${ST.fmt(L.ref - net)} 元`;
          break;
        default:
          met = net >= L.ref && this.angry <= g.value;
          if (!met) reason = this.angry > g.value ? `生氣離開 ${this.angry} 位（上限 ${g.value} 位）` : `淨賺還差 ${ST.fmt(L.ref - net)} 元`;
      }
      const stars = met ? (net >= L.ref * 1.6 ? 3 : net >= L.ref * 1.3 ? 2 : 1) : 0;
      this.emit('end', {
        level: L, revenue: Math.round(this.revenue), foodCost: Math.round(this.foodCost + this.waste), net,
        served: this.served, perfect: this.perfectServes, burnt: this.burnt, maxCombo: this.maxCombo, angry: this.angry,
        met, stars, reason, usedItems: Object.assign({}, this.usedItems), scoutEarned: this.scoutEarned, usedScout: this.scout,
      });
    }
  }
  ST.game.Session = Session;
})();
