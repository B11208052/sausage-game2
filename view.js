/* 營業畫面：DOM 建立、每幀繪製、點擊／拖曳／鍵盤輸入、暫停 */
(function () {
  'use strict';
  const D = ST.data;
  const U = ST.ui;

  const KEYMAP = {
    1: ['grill', 0], 2: ['grill', 1], 3: ['grill', 2], 4: ['grill', 3], 5: ['warmer', 0], 6: ['warmer', 1],
    q: ['fridge'], t: ['rice'], w: ['top', 'garlic'], e: ['top', 'sauce'], r: ['top', 'rice'], f: ['top', 'local'],
    a: ['board'], s: ['combo'], d: ['pack'], g: ['box'], z: ['cust', 0], x: ['cust', 1], c: ['cust', 2], v: ['cust', 3],
    delete: ['trash'], backspace: ['trash'], b: ['partner'], ' ': ['itemkey'],
  };
  const STATE_LABEL = { raw: '', cooked: '熟了', perfect: '噴汁啦！', over: '快焦了', burnt: '焦了！' };
  const MOOD = { green: 'normal', yellow: 'nervous', red: 'angry' };

  U.screens.stall = {
    mount(el, p) {
      this.params = p;
      this.el = el;
      const s = (this.save = ST.state.save);
      const L = (this.level = p.level);
      const tutorial = L.county.order === 1 && L.mi === 1 && L.li === 1 && !s.tutorialsDone.includes('1-1');
      this.sess = new ST.game.Session(L, s, { partner: p.partner, items: p.items, spots: U.isPort() ? 3 : 4, tutorial });
      this.build();
      this.sess.on((t, d) => this.onEvent(t, d));
      this.loop = new ST.game.Loop((dt) => this.tick(dt));
      this.paused = false;
      this.ended = false;
      this.lastPress = {};
      this.face = { who: 'acheng', expr: 'normal', until: 0 };
      this._hv = -1;
      this._pd = (e) => this.onPointerDown(e);
      this._pu = (e) => this.onPointerUp(e);
      this._kd = (e) => this.onKey(e);
      this._hidden = () => this.pause('切換視窗時已自動暫停');
      this._resize = () => this.checkRotate();
      el.addEventListener('pointerdown', this._pd);
      window.addEventListener('pointerup', this._pu);
      document.addEventListener('keydown', this._kd, true);
      window.addEventListener('blur', this._hidden);
      ST.on('hidden', this._hidden);
      window.addEventListener('resize', this._resize);
      ST.audio.bgm(L.night ? 'night' : 'market');
      this.renderFace(true);
      this.render();
      this.loop.start();
      this.checkRotate();
    },
    unmount() {
      this.loop.stop();
      this.el.removeEventListener('pointerdown', this._pd);
      window.removeEventListener('pointerup', this._pu);
      document.removeEventListener('keydown', this._kd, true);
      window.removeEventListener('blur', this._hidden);
      ST.off('hidden', this._hidden);
      window.removeEventListener('resize', this._resize);
      clearTimeout(this._msgT);
      clearTimeout(this._tipT);
      clearTimeout(this._evT);
    },

    /* ---------- 建立畫面 ---------- */
    build() {
      const L = this.level;
      const sess = this.sess;
      const county = L.county;
      const pool = L.pool;
      const has = (id) => pool.includes(id);
      const kbd = (k) => `<kbd>${k}</kbd>`;
      const title = L.night ? `🏮 ${county.night}` : `${L.market.name}・第 ${L.li} 關`;

      const spots = sess.spots.map((_, i) =>
        `<button class="cspot empty" data-act="cust" data-i="${i}" aria-label="第 ${i + 1} 位客人">
          <div class="c-bubble"></div><div class="c-face"></div><div class="c-pat"><i></i></div><div class="c-tag"></div>${kbd('ZXCV'[i])}
        </button>`).join('');

      const grill = sess.grill.map((_, i) =>
        `<button class="gslot empty" data-act="grill" data-i="${i}" aria-label="烤台第 ${i + 1} 格">
          <span class="gring"></span><span class="sz"></span><span class="glbl"></span>${kbd(i + 1)}
        </button>`).join('');

      const warmer = sess.warmer.length
        ? `<div class="st-warmer"><div class="wm-title">保溫盤</div>${sess.warmer.map((_, i) =>
          `<button class="wslot" data-act="warmer" data-i="${i}" aria-label="保溫盤第 ${i + 1} 格"><span class="sz"></span><span class="wtime"></span>${kbd(5 + i)}</button>`).join('')}</div>`
        : '';

      const stn = (act, icon, label, key, extra, k) =>
        `<button class="stn st-${act}${k ? ' t-' + k : ''}" data-act="${act}"${k ? ` data-k="${k}"` : ''} aria-label="${label}（${key}）">
          <span class="stn-ico">${icon}</span><span class="stn-lbl">${label}</span>${extra || ''}${kbd(key)}</button>`;
      const prog = (r) => `<span class="stn-state" data-r="${r}State"></span><span class="stn-prog"><i data-r="${r}Prog"></i></span>`;

      let stations = '';
      if (has('garlic')) stations += stn('top', '🧄', '蒜片', 'W', '', 'garlic');
      if (has('platter')) stations += stn('top', '🥫', '醬料', 'E', '', 'sauce');
      if (has('bento')) stations += stn('top', '🍚', '白飯', 'R', '', 'rice');
      if (has('local')) stations += stn('top', county.local.icon, county.local.topping, 'F', '', 'local');
      if (has('platter') || has('bento')) stations += stn('board', '🔪', '砧板', 'A', prog('board'));
      if (has('dog')) stations += stn('combo', '🌯', '組合台', 'S', prog('combo'));
      if (has('pack') || has('giftbox')) stations += stn('pack', '📦', '包裝台', 'D', prog('pack'));
      if (has('giftbox')) stations += stn('box', '🎁', '禮盒台', 'G', prog('box'));
      stations += stn('trash', '🗑️', '垃圾桶', 'Del');

      const p = sess.partner;
      let partnerHtml = '';
      if (p) {
        partnerHtml = p.type === 'active'
          ? `<button class="pbtn" data-act="partner" aria-label="${p.name}技能（B）">${ST.art.partnerBadge(p, 40)}<span class="pb-txt"><b>${p.name}</b><small data-r="puses"></small></span>${kbd('B')}</button>`
          : `<div class="pbtn passive">${ST.art.partnerBadge(p, 40)}<span class="pb-txt"><b>${p.name}</b><small>被動：${ST.esc(p.desc)}</small></span></div>`;
      }
      const items = (this.params.items || []).map((id, n) => {
        const it = D.items[id];
        return `<button class="itm" data-act="item" data-k="${id}" aria-label="${it.name}">${it.icon}<span>${it.name}</span>${n === 0 ? kbd('空白') : ''}</button>`;
      }).join('');

      this.el.innerHTML = `
      <div class="stall${L.night ? ' night' : ''}">
        <div class="st-bg"><div class="st-awning"></div></div>
        <header class="st-hud">
          <div class="hud-title">${ST.esc(title)}</div>
          <div class="hud-timer" data-r="timerBox"><span>⏱</span><b data-r="time">0</b><small data-r="wave"></small></div>
          <div class="hud-goal"><div class="hg-text" data-r="goalText"></div><div class="hg-bar"><i data-r="goalBar"></i><em class="m1"></em><em class="m2"></em></div></div>
          <div class="hud-money" data-r="moneyBox"><span>💰</span><b data-r="money">0</b></div>
          <div class="hud-combo" data-r="comboBox"><small>Combo</small><b data-r="combo">0</b></div>
          <button class="hud-pause" data-act="pause" aria-label="暫停（Esc）">⏸</button>
        </header>
        <section class="st-queue">${spots}<div class="q-pending" data-r="pending"></div></section>
        <aside class="st-side">
          <div class="side-face" data-r="face"></div>
          <div class="side-name" data-r="faceName">阿呈</div>
          ${partnerHtml}
          <div class="side-items">${items}</div>
          <div class="side-fx" data-r="fxlist"></div>
        </aside>
        <section class="st-grillrow">
          <div class="st-fridge">
            ${stn('fridge', '🧊', '冷藏櫃', 'Q')}
            ${has('dog') ? stn('rice', '🍡', '糯米腸', 'T') : ''}
          </div>
          <div class="st-grill">${grill}</div>
          ${warmer}
        </section>
        <div class="st-hand"><span class="hand-lbl">手上</span><span class="hand-item" data-r="hand">空</span></div>
        <section class="st-stations">${stations}</section>
        <div class="st-fx" data-r="fx"></div>
        <div class="st-msg" data-r="msg" role="status" aria-live="polite"></div>
        <div class="st-event" data-r="event"></div>
        <div class="st-count" data-r="count"></div>
        <div class="st-tip" data-r="tip"></div>
      </div>`;

      this.root = this.el.querySelector('.stall');
      this.r = {};
      this.el.querySelectorAll('[data-r]').forEach((n) => (this.r[n.dataset.r] = n));
      this.gEls = Array.from(this.el.querySelectorAll('.gslot')).map((b) => ({ b, ring: b.querySelector('.gring'), sz: b.querySelector('.sz'), lbl: b.querySelector('.glbl'), st: '' }));
      this.wEls = Array.from(this.el.querySelectorAll('.wslot')).map((b) => ({ b, sz: b.querySelector('.sz'), t: b.querySelector('.wtime'), st: '' }));
      this.cEls = Array.from(this.el.querySelectorAll('.cspot')).map((b) => ({
        b, bubble: b.querySelector('.c-bubble'), face: b.querySelector('.c-face'), pat: b.querySelector('.c-pat i'), tag: b.querySelector('.c-tag'), cid: 0, mood: '', col: '',
      }));
      this.stEls = {};
      ['board', 'combo', 'pack', 'box'].forEach((k) => (this.stEls[k] = this.el.querySelector('.st-' + k)));
      if (this.sess.tutorial) this.showTutorial(0);
    },

    /* ---------- 每幀 ---------- */
    tick(dt) {
      this.sess.update(dt);
      if (!this.ended) this.render();
      if (this.face.until && performance.now() > this.face.until) {
        this.face.until = 0;
        this.face.expr = 'normal';
        this.renderFace();
      }
    },

    render() {
      const s = this.sess, r = this.r, L = this.level;
      // 計時
      const tl = s.phase === 'rest' ? s.restLeft : s.phase === 'countdown' ? s.waveTime : s.timeLeft;
      const tt = Math.ceil(tl);
      if (tt !== this._tt) {
        this._tt = tt;
        r.time.textContent = tt;
        r.timerBox.classList.toggle('warn', s.phase === 'play' && tl <= 10);
      }
      const wv = L.night ? (s.phase === 'rest' ? ` 休息中｜下一波 ${s.wave + 1}/3` : ` 第 ${s.wave}/3 波`) : '';
      if (wv !== this._wv) r.wave.textContent = this._wv = wv;
      // 淨賺與目標
      const net = Math.round(s.revenue - s.foodCost - s.waste);
      if (net !== this._net) {
        this._net = net;
        r.money.textContent = ST.fmt(net);
        r.moneyBox.classList.toggle('neg', net < 0);
      }
      const g = L.goal;
      let text, ratio;
      if (g.type === 'serve') { text = `服務 ${s.served} / ${g.value} 位`; ratio = s.served / g.value / 1.6; }
      else if (g.type === 'perfect') { text = `完美 ${s.perfectServes} / ${g.value} 次`; ratio = s.perfectServes / g.value / 1.6; }
      else if (g.type === 'nomiss') { text = `零失誤｜服務 ${s.served}｜生氣 ${s.angry}`; ratio = net / L.ref / 1.6; }
      else {
        text = `淨賺 ${ST.fmt(net)} / ${ST.fmt(L.ref)}`;
        if (g.type === 'nowaste') text += `｜焦 ${s.burnt}/${g.value}`;
        if (g.type === 'boss') text += `｜生氣 ${s.angry}/${g.value}`;
        ratio = net / L.ref / 1.6;
      }
      if (text !== this._gt) r.goalText.textContent = this._gt = text;
      const w = ST.clamp(ratio, 0, 1);
      if (Math.abs(w - (this._gw || 0)) > 0.002) {
        this._gw = w;
        r.goalBar.style.width = (w * 100).toFixed(1) + '%';
      }
      // Combo
      if (s.combo !== this._combo) {
        this._combo = s.combo;
        r.combo.textContent = s.combo;
        r.comboBox.classList.toggle('on', s.combo > 0);
      }
      // 烤台
      const T = s.times;
      for (let i = 0; i < this.gEls.length; i++) {
        const e = this.gEls[i];
        const it = s.grill[i];
        if (!it) {
          if (e.st !== 'empty') {
            e.st = 'empty';
            e.b.className = 'gslot empty';
            e.sz.className = 'sz';
            e.lbl.textContent = '';
            e.ring.style.setProperty('--p', 0);
          }
          continue;
        }
        const st = s.stateOf(it.t);
        const key = it.kind + st;
        if (e.st !== key) {
          e.st = key;
          const hl = e.b.classList.contains('tut-hl');
          e.b.className = `gslot ${st}${hl ? ' tut-hl' : ''}`;
          e.sz.className = `sz ${it.kind} ${st}`;
          e.lbl.textContent = STATE_LABEL[st];
        }
        e.ring.style.setProperty('--p', Math.min(1, it.t / T.burn).toFixed(3));
      }
      // 保溫盤
      for (let i = 0; i < this.wEls.length; i++) {
        const e = this.wEls[i];
        const w2 = s.warmer[i];
        const key = w2 ? `${w2.item.kind}${w2.item.perfect ? 'p' : 'n'}` : 'empty';
        if (e.st !== key) {
          e.st = key;
          e.b.classList.toggle('empty', !w2);
          e.sz.className = w2 ? `sz ${w2.item.kind} ${w2.item.perfect ? 'perfect' : 'cooked'}` : 'sz';
        }
        const tx = w2 ? (w2.left > 0 ? `${Math.ceil(w2.left)}s` : '一般') : '';
        if (e.t.textContent !== tx) e.t.textContent = tx;
      }
      // 工作台
      this.renderStation('board', s.board.state, s.board.state === 'work' ? 1 - s.board.left / s.board.total : 0,
        { idle: '', work: '切片中', done: '✓ 好了' }[s.board.state]);
      if (this.stEls.combo) {
        const c = s.comboSt;
        this.renderStation('combo', c.done ? 'done' : 'idle', 0, c.done ? '✓ 好了' : `${c.s ? '🌭✓' : '🌭'} ${c.r ? '🍡✓' : '🍡'}`);
      }
      this.renderStation('pack', s.packSt.state, s.packSt.state === 'work' ? 1 - s.packSt.left / s.packSt.total : 0,
        { idle: '點一下開始', work: '封口中', done: '✓ 好了' }[s.packSt.state]);
      this.renderStation('box', s.boxSt.state, s.boxSt.state === 'work' ? 1 - s.boxSt.left / s.boxSt.total : 0,
        s.boxSt.state === 'done' ? '✓ 好了' : s.boxSt.state === 'work' ? '裝盒中' : `📦 ${s.boxSt.count}/3`);
      // 客人
      const hvChanged = s.heldVer !== this._hv;
      for (let i = 0; i < this.cEls.length; i++) {
        const e = this.cEls[i];
        const c = s.spots[i];
        if (!c) {
          if (e.cid) {
            e.cid = 0;
            e.b.className = 'cspot empty';
            e.face.innerHTML = '';
            e.bubble.innerHTML = '';
            e.tag.textContent = '';
          }
          continue;
        }
        if (e.cid !== c.id) {
          e.cid = c.id;
          e.mood = '';
          e.col = '';
          e.b.className = 'cspot enter' + (c.rival ? ' rival' : '') + (c.type === 'group' ? ' group' : '');
          e.tag.textContent = (c.rival ? '🔥 ' : '') + D.customerTypes[c.type].name;
          this.renderBubble(e, c);
        } else if (hvChanged) this.renderBubble(e, c);
        const col = s.patienceColor(c);
        if (col !== e.col) {
          e.col = col;
          e.b.classList.remove('green', 'yellow', 'red');
          e.b.classList.add(col);
        }
        const mood = MOOD[col];
        if (mood !== e.mood) {
          e.mood = mood;
          e.face.innerHTML = ST.art.face(c.type, mood);
        }
        e.pat.style.transform = `scaleX(${ST.clamp(c.left / c.max, 0, 1).toFixed(3)})`;
      }
      const pend = s.pending > 0 ? `還有 ${s.pending} 位在排隊` : '';
      if (pend !== this._pend) r.pending.textContent = this._pend = pend;
      if (hvChanged) {
        this._hv = s.heldVer;
        this.renderHand();
      }
      // 效果與按鈕狀態
      const fxNames = { fire: '🔥 爐火全開', noBurn: '💧 不會烤焦', whale: '🐋 全部完美', freeze: '🦁 耐心不降', train: '🚂 客人加速' };
      let fxs = '';
      for (const k in s.fx) if (s.fx[k] > 0) fxs += `<span>${fxNames[k]} ${Math.ceil(s.fx[k])}s</span>`;
      if (s.event && s.event.id === 'rain') fxs += `<span>🌧️ 下雨 ${Math.ceil(s.event.left)}s</span>`;
      if (fxs !== this._fxs) r.fxlist.innerHTML = this._fxs = fxs;
      if (r.puses) {
        const pu = `剩 ${s.partnerUses} 次`;
        if (pu !== this._puTxt) {
          r.puses.textContent = this._puTxt = pu;
          this.el.querySelector('.pbtn').classList.toggle('used', s.partnerUses <= 0);
        }
      }
      // 開場倒數
      if (s.phase === 'countdown') {
        const n = Math.ceil(s.countdown);
        if (n !== this._cd) {
          this._cd = n;
          this.banner(String(n), 'num');
          ST.audio.sfx('count');
        }
      }
    },

    renderStation(k, state, p, text) {
      const el = this.stEls[k];
      if (!el) return;
      const key = state + '|' + text;
      if (el._k !== key) {
        el._k = key;
        el.classList.toggle('working', state === 'work');
        el.classList.toggle('ready', state === 'done');
        this.r[k + 'State'].textContent = text;
      }
      this.r[k + 'Prog'].style.transform = `scaleX(${state === 'work' ? p.toFixed(3) : state === 'done' ? 1 : 0})`;
    },

    stepsDisplay(rec) {
      return rec.display || rec.steps;
    },
    renderBubble(e, c) {
      const s = this.sess;
      const rec = D.recipes[c.recipe];
      const h = s.held;
      let done = 0, match = false;
      if (h && h.kind !== 'burnt') {
        const st = rec.steps;
        if (h.steps.join('|') === st.join('|')) match = true;
        else if (!rec.display && h.steps.length <= st.length && h.steps.every((x, k) => x === st[k])) done = h.steps.length;
      }
      const disp = this.stepsDisplay(rec);
      const icons = disp.map((st, k) => `<i class="${match || k < done ? 'ok' : ''}">${D.stepIcon(st, s.county)}</i>`).join('<b>›</b>');
      e.bubble.innerHTML = `<div class="cb-name">${D.recipeIcon(c.recipe, s.county)} ${ST.esc(s.recipeName(c.recipe))}</div><div class="cb-steps">${icons}</div>`;
      e.b.classList.toggle('match', match);
    },
    renderHand() {
      const h = this.sess.held;
      const el = this.r.hand;
      if (!h) {
        el.innerHTML = '空';
        el.parentElement.className = 'st-hand';
        return;
      }
      el.parentElement.className = 'st-hand full' + (h.kind === 'burnt' ? ' burnt' : '');
      if (h.kind === 'burnt') {
        el.innerHTML = '🖤 烤焦的香腸（丟進垃圾桶）';
        return;
      }
      const s = this.sess;
      const icons = h.steps.map((st) => D.stepIcon(st, s.county)).join(' + ');
      const rid = s.level.pool.find((id) => D.recipes[id].steps.join('|') === h.steps.join('|'));
      el.innerHTML = `${icons}${rid ? `　<b>${ST.esc(s.recipeName(rid))}</b>` : ''}${h.perfect ? '　<em>✨完美</em>' : ''}`;
    },

    /* ---------- 表情頭像（純演出） ---------- */
    setFace(who, expr, sec) {
      this.face.who = who;
      this.face.expr = expr;
      this.face.until = performance.now() + sec * 1000;
      this.renderFace();
    },
    renderFace(force) {
      const key = this.face.who + this.face.expr;
      if (!force && key === this._face) return;
      this._face = key;
      this.r.face.innerHTML = ST.art.face(this.face.who, this.face.expr);
      this.r.faceName.textContent = ST.art.names[this.face.who];
    },

    /* ---------- 事件回饋 ---------- */
    onEvent(type, d) {
      const A = ST.audio;
      switch (type) {
        case 'msg': this.showMsg(d.text, d.kind); if (d.kind === 'warn') A.sfx('wrong'); break;
        case 'place': A.sfx('place'); break;
        case 'perfect': A.sfx('ding'); this.setFace('acheng', 'laugh', 1.0); this.floatAt(this.gEls[d.i] && this.gEls[d.i].b, '噴汁啦！', 'perfect'); break;
        case 'burnt': A.sfx('burn'); this.setFace('acheng', 'cry', 1.4); this.showMsg('烤焦了！拿起來丟進垃圾桶', 'warn'); break;
        case 'autoclear': A.sfx('trash'); this.showMsg('青松哥幫你清掉烤焦的香腸', 'info'); break;
        case 'pick': A.sfx('pick'); break;
        case 'topping': case 'slice': case 'packStart': A.sfx('tap'); break;
        case 'ready': A.sfx('ready'); break;
        case 'trash':
          A.sfx('trash');
          if (d.cost > 0) this.floatAt(this.el.querySelector('.st-trash'), `-${d.cost}`, 'minus');
          break;
        case 'served': {
          A.sfx('serve');
          setTimeout(() => A.sfx('coin'), 90);
          const spot = this.cEls[d.i] && this.cEls[d.i].b;
          this.floatAt(spot, `+${d.income}`, 'plus');
          if (d.perfect) this.floatAt(spot, '完美出餐！', 'perfect late');
          this.coinFly(spot);
          this.setFace('ahua', d.combo >= 5 ? 'proud' : 'happy', 1.2);
          if (d.combo >= 2) {
            A.sfx('combo');
            this.r.comboBox.classList.remove('pop');
            void this.r.comboBox.offsetWidth;
            this.r.comboBox.classList.add('pop');
          }
          break;
        }
        case 'wrong': this.setFace('ahua', 'nervous', 1.0); this.shake(this.cEls[d.i] && this.cEls[d.i].b); break;
        case 'angry': A.sfx('angry'); this.floatAt(this.cEls[d.i] && this.cEls[d.i].b, '😠 生氣離開', 'minus'); this.setFace('ahua', 'cry', 1.3); break;
        case 'lighthouse': this.showMsg('小燈塔：客人回頭再等 10 秒！', 'info'); break;
        case 'event': A.sfx('flip'); this.showEvent(d); break;
        case 'eventEnd': this.r.event.className = 'st-event'; break;
        case 'item': A.sfx('item'); this.useItemDone(d.id); break;
        case 'partner': A.sfx('item'); this.showMsg(`${this.sess.partner.name}：${this.sess.partner.desc}`, 'good'); break;
        case 'wave': A.sfx('start'); this.banner(`第 ${d.wave} 波來了！`, 'wide'); break;
        case 'rest': this.banner('休息一下！', 'wide'); break;
        case 'go': A.sfx('start'); this.banner('開賣！', 'wide'); this.startTips(); break;
        case 'tutorial': this.showTutorial(d.step); break;
        case 'shake': this.shake(this.findAct(d.act, d.i, d.k)); break;
        case 'end': this.onEnd(d); break;
      }
    },

    showMsg(text, kind) {
      const m = this.r.msg;
      m.textContent = text;
      m.className = 'st-msg show ' + (kind || '');
      clearTimeout(this._msgT);
      this._msgT = setTimeout(() => (m.className = 'st-msg'), 1600);
    },
    banner(text, cls) {
      const c = this.r.count;
      c.textContent = text;
      c.className = 'st-count';
      void c.offsetWidth;
      c.className = 'st-count show ' + (cls || '');
    },
    showEvent(e) {
      const ev = this.r.event;
      ev.innerHTML = `<div class="ev-card"><small>事件卡</small><b>${ST.esc(e.title)}</b><span>${ST.esc(e.desc)}</span></div>`;
      ev.className = 'st-event show';
      clearTimeout(this._evT);
      this._evT = setTimeout(() => {
        if (this.sess.event) ev.className = 'st-event show mini';
      }, 1500);
    },
    shake(el) {
      if (!el) return;
      el.classList.remove('shake');
      void el.offsetWidth;
      el.classList.add('shake');
    },
    findAct(act, i, k) {
      let sel = `[data-act="${act}"]`;
      if (i != null) sel += `[data-i="${i}"]`;
      if (k) sel += `[data-k="${k}"]`;
      return this.el.querySelector(sel);
    },
    localPos(target) {
      const rr = this.r.fx.getBoundingClientRect();
      const tr = target.getBoundingClientRect();
      const sc = U.scale || 1;
      return { x: (tr.left + tr.width / 2 - rr.left) / sc, y: (tr.top + tr.height / 3 - rr.top) / sc };
    },
    floatAt(target, text, cls) {
      if (!target) return;
      const p = this.localPos(target);
      const f = document.createElement('div');
      f.className = 'float ' + (cls || '');
      f.textContent = text;
      f.style.left = p.x + 'px';
      f.style.top = p.y + 'px';
      this.r.fx.appendChild(f);
      setTimeout(() => f.remove(), 1300);
    },
    coinFly(target) {
      if (!target || this.save.settings.reducedMotion) return;
      const a = this.localPos(target);
      const b = this.localPos(this.r.moneyBox);
      const c = document.createElement('div');
      c.className = 'coin-fly';
      c.textContent = '💰';
      c.style.left = a.x + 'px';
      c.style.top = a.y + 'px';
      this.r.fx.appendChild(c);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          c.style.transform = `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(.6)`;
          c.style.opacity = '0.3';
        })
      );
      setTimeout(() => {
        c.remove();
        this.r.moneyBox.classList.remove('bump');
        void this.r.moneyBox.offsetWidth;
        this.r.moneyBox.classList.add('bump');
      }, 650);
    },

    /* ---------- 新手引導與提示 ---------- */
    showTutorial(step) {
      const tip = this.r.tip;
      const texts = D.tutorial[1];
      this.root.querySelectorAll('.tut-hl').forEach((n) => n.classList.remove('tut-hl'));
      const target = step === 0 ? this.findAct('fridge') : step === 1 ? this.findAct('grill', 0) : step === 2 ? this.findAct('cust', 0) : null;
      if (target) target.classList.add('tut-hl');
      this.root.classList.toggle('tut-on', step < 3);
      tip.innerHTML = `<div class="tip-face">${ST.art.face('ahua', step === 3 ? 'laugh' : 'happy')}</div><div class="tip-text"><b>阿華</b>${texts[step]}</div>`;
      tip.className = 'st-tip show tut';
      if (step === 3) {
        if (!this.save.tutorialsDone.includes('1-1')) this.save.tutorialsDone.push('1-1');
        ST.state.persist();
        clearTimeout(this._tipT);
        this._tipT = setTimeout(() => (tip.className = 'st-tip'), 3200);
      }
    },
    startTips() {
      const L = this.level;
      const s = this.save;
      const tips = [];
      if (L.county.order === 1 && L.mi === 1 && (L.li === 2 || L.li === 3)) {
        const key = '1-' + L.li;
        if (!s.tutorialsDone.includes(key)) {
          tips.push(D.tutorial[key]);
          s.tutorialsDone.push(key);
          ST.state.persist();
        }
      }
      (this.params.newDishes || []).forEach((id) => {
        if (id === 'grilled' || (id === 'garlic' && L.county.order === 1 && L.mi === 1 && L.li === 2)) return;
        tips.push(`新菜色「${D.recipeName(id, L.county)}」：${D.recipes[id].desc}`);
      });
      if (!tips.length) return;
      const tip = this.r.tip;
      tip.innerHTML = `<div class="tip-face">${ST.art.face('ahua', 'happy')}</div><div class="tip-text"><b>阿華</b>${tips.map(ST.esc).join('<br>')}</div><button class="tip-x" data-tipclose aria-label="關閉提示">✕</button>`;
      tip.className = 'st-tip show';
      clearTimeout(this._tipT);
      this._tipT = setTimeout(() => (tip.className = 'st-tip'), 6500);
    },

    /* ---------- 輸入 ---------- */
    onPointerDown(e) {
      if (e.button != null && e.button > 0) return;
      if (e.target.closest('[data-tipclose]')) {
        this.r.tip.className = 'st-tip';
        return;
      }
      const b = e.target.closest('[data-act]');
      if (!b || !this.el.contains(b)) return;
      e.preventDefault();
      this.drag = { from: b, x: e.clientX, y: e.clientY };
      this.press(b);
    },
    onPointerUp(e) {
      const d = this.drag;
      this.drag = null;
      if (!d || this.paused) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) return;
      const t = document.elementFromPoint(e.clientX, e.clientY);
      const b = t && t.closest('[data-act]');
      if (b && b !== d.from && this.el.contains(b)) this.press(b, true); // 拖曳放開＝再點一次目標
    },
    press(b, fromDrag) {
      const act = b.dataset.act;
      const i = b.dataset.i != null ? +b.dataset.i : null;
      const k = b.dataset.k || null;
      const key = act + (i != null ? i : '') + (k || '');
      const now = performance.now();
      if (!fromDrag && act !== 'fridge' && act !== 'rice' && now - (this.lastPress[key] || 0) < 150) return;
      this.lastPress[key] = now;
      b.classList.remove('pressed');
      void b.offsetWidth;
      b.classList.add('pressed');
      this.dispatch(act, i, k);
    },
    dispatch(act, i, k) {
      if (act === 'pause') return this.pause();
      if (this.paused || this.ended) return;
      const s = this.sess;
      if (s.phase === 'countdown' || s.phase === 'end') return;
      if (s.tutorial && s.tutorial.step < 3) {
        const allow = ['fridge', 'grill', 'cust'][s.tutorial.step];
        if (act !== allow) return this.showMsg('先照阿華說的做喔！', 'info');
      }
      switch (act) {
        case 'fridge': s.fridge('sausage'); break;
        case 'rice': s.fridge('ricesausage'); break;
        case 'grill': s.grillClick(i); break;
        case 'warmer': s.warmerClick(i); break;
        case 'top': s.topping(k); break;
        case 'board': s.boardClick(); break;
        case 'combo': s.comboClick(); break;
        case 'pack': s.packClick(); break;
        case 'box': s.boxClick(); break;
        case 'trash': s.trash(); break;
        case 'cust': s.customerClick(i); break;
        case 'item': s.useItem(k); break;
        case 'partner': s.usePartner(); break;
      }
    },
    useItemDone(id) {
      const b = this.findAct('item', null, id);
      if (b) b.classList.add('used');
      this.showMsg(`${D.items[id].name}：${D.items[id].desc}`, 'good');
    },
    onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const top = U.topModal();
      const key = e.key.toLowerCase();
      if (key === 'escape' || key === 'p') {
        if (top && top !== this.pauseModal) return; // 交給其他視窗處理
        e.preventDefault();
        e.stopPropagation();
        if (this.paused && this.pauseModal && !this.resuming) {
          this.pauseModal.close();
          this.resume();
        } else if (!this.paused) {
          if (key === 'escape' && this.sess.held && !this.sess.frozen) this.putBack();
          else this.pause();
        }
        return;
      }
      if (top || this.paused) return;
      const m = KEYMAP[key];
      if (!m) return;
      e.preventDefault();
      let [act, arg] = m;
      if (act === 'itemkey') {
        const first = this.el.querySelector('.itm:not(.used)');
        if (first) this.press(first);
        return;
      }
      const b = typeof arg === 'number' ? this.findAct(act, arg) : this.findAct(act, null, arg);
      if (b) this.press(b);
    },
    // Esc：把手上東西放回原位（烤物放回空烤台）
    putBack() {
      const s = this.sess;
      if (s.isGrillable(s.held)) {
        const i = s.grill.indexOf(null);
        if (i >= 0) return s.grillClick(i);
      }
      this.pause();
    },

    /* ---------- 暫停 ---------- */
    pause(reason) {
      if (this.ended || (this.paused && !this.resuming)) return;
      this.resuming = false;
      this.paused = true;
      this.loop.stop();
      this.root.classList.add('paused');
      const m = U.modal({
        cls: 'pause-modal', closable: false,
        html: `<h2>暫停中</h2>${reason ? `<p class="muted">${ST.esc(reason)}</p>` : ''}
          <div class="col-btns">
            <button class="btn primary" data-p="resume">繼續</button>
            <button class="btn secondary" data-p="restart">重新開始</button>
            <button class="btn secondary" data-p="settings">設定</button>
            <button class="btn secondary" data-p="leave">離開這一關</button>
          </div>`,
      });
      this.pauseModal = m;
      m.box.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-p]');
        if (!b) return;
        ST.audio.sfx('tap');
        const p = b.dataset.p;
        if (p === 'resume') {
          m.close();
          this.resume();
        } else if (p === 'restart') {
          if (await U.confirm('重新開始這一關？目前的進度不會保留。', '重新開始')) U.go('stall', this.params);
        } else if (p === 'settings') U.openSettings();
        else if (p === 'leave') {
          if (await U.confirm('離開這一關？目前的進度不會保留。', '離開')) U.go('map');
        }
      });
    },
    resume() {
      if (this.isPhoneLandscape()) {
        this.paused = false;
        this.pause('請把手機轉回直向再繼續');
        return;
      }
      this.resuming = true;
      let n = 3;
      const step = () => {
        if (!this.resuming) return;
        if (n === 0) {
          this.resuming = false;
          this.paused = false;
          this.root.classList.remove('paused');
          this.r.count.className = 'st-count';
          this.loop.start();
          return;
        }
        this.banner(String(n), 'num');
        ST.audio.sfx('count');
        n--;
        setTimeout(step, 650);
      };
      step();
    },
    isPhoneLandscape() {
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      return coarse && window.innerWidth > window.innerHeight && window.innerHeight < 560;
    },
    checkRotate() {
      if (this.isPhoneLandscape()) this.pause('請把手機轉回直向再繼續');
    },

    /* ---------- 結束 ---------- */
    onEnd(res) {
      this.ended = true;
      this.loop.stop();
      this.render();
      this.banner('收攤！', 'wide');
      ST.audio.sfx(res.met ? 'win' : 'lose');
      setTimeout(() => {
        const info = ST.state.applyResult(res);
        U.go('result', { res, info, params: this.params });
      }, 1100);
    },
  };
})();
