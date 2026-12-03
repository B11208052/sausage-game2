/* 各畫面：標題、環島棋盤、市場選關、出攤準備、收攤結算、升級商店、圖鑑卡冊、設定、大結局 */
(function () {
  'use strict';
  const D = ST.data, U = ST.ui, A = ST.art;
  const S = () => ST.state.save;
  const starsHtml = (n, max) => {
    let s = '';
    for (let i = 0; i < (max || 3); i++) s += `<i class="${i < n ? 'on' : ''}">★</i>`;
    return `<span class="stars">${s}</span>`;
  };
  U.starsHtml = starsHtml;

  /* ================= 標題 ================= */
  U.screens.title = {
    mount(el) {
      const has = S().openingSeen;
      el.innerHTML = `
      <div class="title-wrap">
        <div class="title-bg"><div class="sun"></div><div class="bunting"></div><div class="lanterns"><i></i><i></i><i></i><i></i></div></div>
        <div class="title-logo">
          <div class="logo-sub">北投市場・葉記香腸</div>
          <h1 class="logo">香腸富翁</h1>
          <p class="logo-tag">從北投市場出發，逆時針環島擺攤！</p>
        </div>
        <div class="title-stall">
          <div class="ts-awning"></div>
          <div class="ts-sign">北投市場　葉記香腸</div>
          <div class="ts-chars">
            <div class="ts-char c1">${A.face('acheng', 'happy')}<span>阿呈</span></div>
            <div class="ts-char c2">${A.face('ahua', 'laugh')}<span>阿華</span></div>
          </div>
          <div class="ts-counter">
            <div class="ts-grill"><i></i><i></i><i></i></div>
            <div class="ts-smoke"><b></b><b></b><b></b></div>
            <div class="ts-price">噴水香腸　一斤 400 元</div>
          </div>
        </div>
        <div class="title-btns">
          <button class="btn primary big" data-a="new">開始環島</button>
          ${has ? '<button class="btn secondary big" data-a="cont">繼續遊戲</button>' : ''}
          <button class="btn secondary" data-a="set">設定</button>
        </div>
        <div class="title-foot">一人遊玩單機網頁遊戲・百年傳承老味道、品質保證</div>
      </div>`;
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-a]');
        if (!b) return;
        ST.audio.sfx('tap');
        const a = b.dataset.a;
        if (a === 'new') {
          if (S().openingSeen && !(await U.confirm('開始新的環島會覆蓋目前進度，確定嗎？', '覆蓋並開始'))) return;
          ST.state.reset();
          U.startOpening();
        } else if (a === 'cont') U.go('map');
        else U.openSettings();
      });
      ST.audio.bgm('title');
    },
  };
  U.startOpening = function () {
    U.story(D.storyOpening, () => {
      S().openingSeen = true;
      ST.state.persist();
      U.go('map', { news: 'taipei' });
    }, { bg: '<div class="story-scene beitou"></div>' });
  };

  /* ================= 環島棋盤 ================= */
  function smoothPath(pts) {
    const n = pts.length;
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d + 'Z';
  }
  const pos = (c) => D.proj(c.lon, c.lat);

  U.screens.map = {
    mount(el, p) {
      const body = U.chrome(el, 'map');
      const s = S();
      const cartPos = D.parsePos(s.cart);
      this.sel = p.county || (p.move ? D.parsePos(p.move.from).county.id : cartPos.county.id);
      if (!D.countyUnlocked(s, D.countyById[this.sel])) this.sel = 'taipei';
      this.vb = { x: 0, y: 0, w: 600, h: 800 };
      body.innerHTML = `
        <div class="map-wrap">
          <div class="map-box">
            <svg class="tw-map" viewBox="0 0 600 800" role="img" aria-label="環島棋盤">${this.svgContent()}</svg>
            <div class="map-tools">
              <button class="mt-btn" data-z="in" aria-label="放大">＋</button>
              <button class="mt-btn" data-z="out" aria-label="縮小">－</button>
              <button class="mt-btn" data-z="reset" aria-label="還原">⟲</button>
            </div>
            <div class="map-legend"><span class="lg cur">目前</span><span class="lg clr">已通關</span><span class="lg lock">未解鎖</span></div>
          </div>
          <div class="map-panel panel-wood"></div>
        </div>`;
      this.svg = ST.$('.tw-map', el);
      this.panel = ST.$('.map-panel', el);
      this.drawPanel();
      this.bindMap();
      this.placeCartSvg(cartPos.county);
      el.querySelector('.map-tools').addEventListener('click', (e) => {
        const b = e.target.closest('[data-z]');
        if (!b) return;
        if (b.dataset.z === 'reset') this.vb = { x: 0, y: 0, w: 600, h: 800 };
        else this.zoom(b.dataset.z === 'in' ? 0.75 : 1.33, this.vb.x + this.vb.w / 2, this.vb.y + this.vb.h / 2);
        this.applyVb();
      });
      ST.audio.bgm('map');
      if (p.move) this.animateMove(p.move);
      else if (p.news) this.showNews(D.countyById[p.news]);
      if (ST.dev) this.devPanel();
    },
    unmount() {
      clearTimeout(this._mvT);
      clearTimeout(this._mvT2);
    },

    svgContent() {
      const s = S();
      const tgt = D.nextTarget(s);
      const outline = smoothPath(D.taiwanOutline.map(([lo, la]) => D.proj(lo, la)));
      const main = D.mainCounties.map(pos);
      const route = main.map((p2, i) => `${i ? 'L' : 'M'}${p2[0].toFixed(1)},${p2[1].toFixed(1)}`).join(' ');
      const home = `M${main[18][0]},${main[18][1]} L${main[0][0]},${main[0][1]}`;
      const nodes = D.counties.map((c) => {
        const [x, y] = pos(c);
        const unlocked = D.countyUnlocked(s, c);
        const cleared = D.countyCleared(s, c);
        const current = tgt && tgt.county === c;
        const cls = cleared ? 'clr' : current ? 'cur' : unlocked ? 'open' : 'lock';
        const pt = D.partners[c.partner];
        const owned = s.partners.includes(c.partner);
        if (c.isSide && !s.sideUnlocked) {
          return `<g class="cnode lock side" data-c="${c.id}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><circle r="15"/><text y="5">🔒</text><text class="cname" y="30">${c.short}</text></g>`;
        }
        return `<g class="cnode ${cls}${this.sel === c.id ? ' sel' : ''}" data-c="${c.id}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})" tabindex="0" role="button" aria-label="${c.name}">
          <circle r="17"/><text y="5">${c.short}</text>
          <text class="pemoji ${owned ? 'own' : ''}" x="19" y="-12">${pt.icon}</text>
          ${cleared ? '<text class="cstamp" x="-17" y="-12">✔</text>' : ''}
        </g>`;
      }).join('');
      return `
        <defs><pattern id="waves" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 10 Q10 4 20 10 T40 10" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/></pattern></defs>
        <rect x="-600" y="-800" width="1800" height="2400" fill="#5FA8D3"/><rect x="-600" y="-800" width="1800" height="2400" fill="url(#waves)"/>
        <path d="${outline}" fill="#A6D28F" stroke="#5E8F4E" stroke-width="4"/>
        <path d="${outline}" fill="none" stroke="#C9E7B4" stroke-width="2" transform="translate(-3,-3)" opacity=".6"/>
        <path d="M455 140 C430 250 400 380 360 520 C340 600 320 660 300 720" stroke="#7FB06A" stroke-width="22" fill="none" stroke-linecap="round" opacity=".55"/>
        <rect x="8" y="40" width="110" height="105" rx="10" fill="#ffffff" fill-opacity=".18" stroke="#fff" stroke-dasharray="6 5"/>
        <text x="63" y="58" class="inset-lbl">連江（馬祖）</text>
        <rect x="8" y="170" width="110" height="105" rx="10" fill="#ffffff" fill-opacity=".18" stroke="#fff" stroke-dasharray="6 5"/>
        <text x="63" y="188" class="inset-lbl">金門</text>
        <ellipse cx="${D.proj(119.58, 23.57)[0]}" cy="${D.proj(119.58, 23.57)[1]}" rx="22" ry="14" fill="#A6D28F" stroke="#5E8F4E" stroke-width="2"/>
        <ellipse cx="60" cy="${D.proj(119.5, 24.42)[1]}" rx="24" ry="11" fill="#A6D28F" stroke="#5E8F4E" stroke-width="2"/>
        <ellipse cx="60" cy="${D.proj(119.5, 25.04)[1]}" rx="14" ry="9" fill="#A6D28F" stroke="#5E8F4E" stroke-width="2"/>
        <path d="${route}" class="route"/>
        <path d="${home}" class="route home"/>
        <g class="nodes">${nodes}</g>
        <g class="map-cart"><g transform="translate(-24,-62) scale(.4)">${A.cartInner()}</g></g>`;
    },
    placeCartSvg(c, animate) {
      const g = ST.$('.map-cart', this.svg);
      const [x, y] = pos(c);
      g.style.transition = animate ? 'transform 1.5s ease-in-out' : 'none';
      g.style.transform = `translate(${x}px, ${y}px)`;
    },
    applyVb() {
      const v = this.vb;
      v.w = ST.clamp(v.w, 160, 600);
      v.h = v.w * (800 / 600);
      v.x = ST.clamp(v.x, -60, 660 - v.w);
      v.y = ST.clamp(v.y, -60, 860 - v.h);
      this.svg.setAttribute('viewBox', `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`);
    },
    zoom(f, cx, cy) {
      const v = this.vb;
      const nw = ST.clamp(v.w * f, 160, 600);
      const k = nw / v.w;
      v.x = cx - (cx - v.x) * k;
      v.y = cy - (cy - v.y) * k;
      v.w = nw;
    },
    bindMap() {
      const svg = this.svg;
      const ptrs = new Map();
      let start = null, moved = false, pinch = 0;
      const toSvg = (cx, cy) => {
        const r = svg.getBoundingClientRect();
        return [this.vb.x + ((cx - r.left) / r.width) * this.vb.w, this.vb.y + ((cy - r.top) / r.height) * this.vb.h];
      };
      svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const [x, y] = toSvg(e.clientX, e.clientY);
        this.zoom(e.deltaY > 0 ? 1.15 : 0.87, x, y);
        this.applyVb();
      }, { passive: false });
      svg.addEventListener('pointerdown', (e) => {
        ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
        if (ptrs.size === 1) {
          start = { x: e.clientX, y: e.clientY, vx: this.vb.x, vy: this.vb.y, node: e.target.closest('.cnode') };
          moved = false;
        } else if (ptrs.size === 2) {
          const [a, b] = Array.from(ptrs.values());
          pinch = Math.hypot(a.x - b.x, a.y - b.y);
          moved = true;
        }
      });
      svg.addEventListener('pointermove', (e) => {
        if (!ptrs.has(e.pointerId)) return;
        ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const r = svg.getBoundingClientRect();
        if (ptrs.size === 2) {
          const [a, b] = Array.from(ptrs.values());
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinch > 0) {
            const [cx, cy] = toSvg((a.x + b.x) / 2, (a.y + b.y) / 2);
            this.zoom(pinch / dist, cx, cy);
            this.applyVb();
          }
          pinch = dist;
          return;
        }
        if (!start) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.hypot(dx, dy) > 6) moved = true;
        if (moved) {
          this.vb.x = start.vx - (dx / r.width) * this.vb.w;
          this.vb.y = start.vy - (dy / r.height) * this.vb.h;
          this.applyVb();
        }
      });
      const end = (e) => {
        ptrs.delete(e.pointerId);
        if (ptrs.size < 2) pinch = 0;
        if (ptrs.size === 0 && start) {
          if (!moved && start.node) this.selectCounty(start.node.dataset.c);
          start = null;
        }
      };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);
      svg.addEventListener('keydown', (e) => {
        const n = e.target.closest && e.target.closest('.cnode');
        if (n && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          this.selectCounty(n.dataset.c);
        }
      });
    },
    selectCounty(id) {
      const s = S();
      const c = D.countyById[id];
      if (!D.countyUnlocked(s, c)) {
        if (c.isSide) U.toast('番外篇：離島之旅會在主線通關後解鎖');
        else {
          const pc = D.prevCounty(c);
          U.toast(`先完成${pc.name}的${pc.night}，才能前往${c.name}`);
        }
        return;
      }
      ST.audio.sfx('tap');
      this.sel = id;
      ST.$$('.cnode', this.svg).forEach((n) => n.classList.toggle('sel', n.dataset.c === id));
      this.drawPanel();
    },

    drawPanel() {
      const s = S();
      const c = D.countyById[this.sel];
      const tgt = D.nextTarget(s);
      const pt = D.partners[c.partner];
      const owned = s.partners.includes(c.partner);
      const cart = D.parsePos(s.cart);
      const opts = D.counties.filter((x) => D.countyUnlocked(s, x))
        .map((x) => `<option value="${x.id}"${x.id === c.id ? ' selected' : ''}>${x.isSide ? '番外・' : `第 ${x.order} 站・`}${x.name}</option>`).join('');
      const cells = c.markets.map((m, i) => {
        const mi = i + 1;
        const un = D.marketUnlocked(s, c, mi);
        const cl = D.marketCleared(s, m);
        const cur = tgt && !tgt.night && tgt.county === c && tgt.mi === mi;
        const st = cl ? 'clr' : cur ? 'cur' : un ? 'open' : 'lock';
        return `<button class="mcell ${st}" data-m="${mi}" style="--r:${mi <= 5 ? 1 : 2};--c:${mi <= 5 ? mi : 11 - mi}">
          <span class="mc-no">${mi}</span><span class="mc-name">${ST.esc(m.name)}</span>
          <span class="mc-stars">★ ${D.marketStars(s, m)}/30</span>${cl ? '<span class="stamp">葉記</span>' : ''}${un ? '' : '<span class="mc-lock">🔒</span>'}</button>`;
      }).join('');
      const nun = D.nightUnlocked(s, c);
      const ncl = D.countyCleared(s, c);
      const ncur = tgt && tgt.night && tgt.county === c;
      const nightCell = `<button class="mcell night ${ncl ? 'clr' : ncur ? 'cur' : nun ? 'open' : 'lock'}" data-m="night">
        <span class="mc-no">🏮</span><span class="mc-name">${ST.esc(c.night)}</span>
        <span class="mc-stars">${ncl ? starsHtml(s.stars[D.nightId(c.id)] || 0) : nun ? '夜市特殊關' : '10 間市場全通關後解鎖'}</span>${ncl ? '<span class="stamp">葉記</span>' : ''}</button>`;
      let goLabel = '擺攤！';
      if (tgt) goLabel = tgt.night ? `擺攤！${tgt.county.night}` : `擺攤！${tgt.county.markets[tgt.mi - 1].name} 第 ${tgt.li} 關`;
      this.panel.innerHTML = `
        <div class="mp-head">
          <div><h2>${c.name}</h2><span class="chip">${c.isSide ? '番外篇' : `第 ${c.order} 站`}</span></div>
          <label class="mp-select-wrap"><span class="sr">縣市清單</span><select class="mp-select" aria-label="縣市清單">${opts}</select></label>
        </div>
        <div class="mp-info">
          <span>🏮 ${ST.esc(c.night)}</span>
          <span>${c.local.icon} 在地菜：${ST.esc(c.local.name)}</span>
          <span class="mp-partner ${owned ? 'own' : ''}">${A.partnerBadge(pt, 26)} ${pt.name}${owned ? '' : '（夜市通關後加入）'}</span>
        </div>
        <div class="mp-board">${cells}${nightCell}<div class="mp-cart">${A.cart()}</div></div>
        <div class="mp-actions">${tgt ? `<button class="btn primary" data-go>${ST.esc(goLabel)}</button>` : '<span class="muted">目前的關卡都完成了，可以重玩刷星星！</span>'}</div>`;
      this.panel.querySelector('.mp-select').addEventListener('change', (e) => this.selectCounty(e.target.value));
      this.panel.addEventListener('click', this._pc || (this._pc = (e) => this.onPanelClick(e)));
      if (cart.county === c) this.placeCartPanel(cart.idx, false);
      else ST.$('.mp-cart', this.panel).style.display = 'none';
    },
    placeCartPanel(idx, animate) {
      const cartEl = ST.$('.mp-cart', this.panel);
      const cell = ST.$(`.mcell[data-m="${idx === 11 ? 'night' : idx}"]`, this.panel);
      if (!cartEl || !cell) return;
      cartEl.style.display = '';
      cartEl.style.transition = animate ? 'left 1.5s ease-in-out, top 1.5s ease-in-out' : 'none';
      cartEl.style.left = cell.offsetLeft + cell.offsetWidth / 2 - 24 + 'px';
      cartEl.style.top = cell.offsetTop - 30 + 'px';
    },
    onPanelClick(e) {
      if (e.target.closest('[data-go]')) {
        ST.audio.sfx('tap');
        return U.playNext();
      }
      const cell = e.target.closest('.mcell');
      if (!cell) return;
      const s = S();
      const c = D.countyById[this.sel];
      if (cell.dataset.m === 'night') {
        if (!D.nightUnlocked(s, c)) return U.toast(`${c.night}：先完成 10 間市場才會解鎖`);
        ST.audio.sfx('tap');
        return U.openPrep(D.makeNight(c));
      }
      const mi = +cell.dataset.m;
      if (!D.marketUnlocked(s, c, mi)) return U.toast(`先完成「${c.markets[mi - 2].name}」第 10 關`);
      ST.audio.sfx('tap');
      U.openMarket(c, mi);
    },
    // 推車出發：同縣市在格子間移動；跨縣市在棋盤上移動後顯示市場快報
    animateMove(move) {
      const from = D.parsePos(move.from), to = D.parsePos(move.to);
      const reduced = S().settings.reducedMotion;
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(this._mvT);
        clearTimeout(this._mvT2);
        document.removeEventListener('pointerdown', skip, true);
        if (from.county !== to.county) {
          this.placeCartSvg(to.county, false);
          this.sel = to.county.id;
          ST.$$('.cnode', this.svg).forEach((n) => n.classList.toggle('sel', n.dataset.c === to.county.id));
          this.drawPanel();
          this.showNews(to.county);
        } else this.placeCartPanel(to.idx, false);
      };
      const skip = () => finish(); // 點一下加速
      if (reduced) return finish();
      document.addEventListener('pointerdown', skip, true);
      if (from.county === to.county) {
        this.placeCartPanel(from.idx, false);
        requestAnimationFrame(() => requestAnimationFrame(() => this.placeCartPanel(to.idx, true)));
        this._mvT = setTimeout(finish, 1600);
      } else {
        this.placeCartSvg(from.county, false);
        requestAnimationFrame(() => requestAnimationFrame(() => this.placeCartSvg(to.county, true)));
        this._mvT2 = setTimeout(finish, 1700);
      }
      ST.audio.sfx('start');
    },
    showNews(c) {
      if (!c) return;
      const s = S();
      const n = D.news(c);
      const el = ST.h(`<div class="news-pop"><div class="news-paper"><div class="np-head">市場快報</div><b>${ST.esc(n.title)}</b><p>${ST.esc(n.body)}</p></div></div>`);
      ST.$('#stage').appendChild(el);
      ST.audio.sfx('flip');
      const close = () => el.remove();
      el.addEventListener('pointerdown', close);
      setTimeout(close, 3600);
      if (!s.newsSeen.includes(c.id)) {
        s.newsSeen.push(c.id);
        ST.state.persist();
      }
    },
    devPanel() {
      const b = ST.h('<button class="dev-btn">DEV</button>');
      this.el.appendChild(b);
      b.addEventListener('click', () => {
        const m = U.modal({ html: `<h2>開發者工具（僅測試版）</h2><div class="col-btns">
          <button class="btn secondary" data-d="money">＋10,000 元</button>
          <button class="btn secondary" data-d="market">通關目前市場</button>
          <button class="btn secondary" data-d="county">通關目前縣市（含夜市）</button>
          <button class="btn secondary" data-d="main">主線全部通關到基隆夜市前</button>
          <button class="btn secondary" data-d="side">開啟番外篇</button></div>` });
        m.box.addEventListener('click', (e) => {
          const d = e.target.closest('[data-d]');
          if (!d) return;
          const s = S();
          const t = D.nextTarget(s);
          const clearMarket = (c, mi) => { for (let li = 1; li <= 10; li++) s.stars[D.levelId(c.markets[mi - 1].id, li)] = 3; };
          const clearCounty = (c) => {
            for (let mi = 1; mi <= 10; mi++) clearMarket(c, mi);
            s.stars[D.nightId(c.id)] = 3;
            if (!s.partners.includes(c.partner)) s.partners.push(c.partner);
          };
          if (d.dataset.d === 'money') s.money += 10000;
          if (d.dataset.d === 'market' && t && !t.night) { clearMarket(t.county, t.mi); s.cart = t.mi < 10 ? t.county.markets[t.mi].id : D.nightId(t.county.id); }
          if (d.dataset.d === 'county' && t) { clearCounty(t.county); const nc = D.nextCounty(t.county); if (nc) s.cart = nc.markets[0].id; }
          if (d.dataset.d === 'main') {
            D.mainCounties.forEach((c) => clearCounty(c));
            delete s.stars[D.nightId('keelung')];
            s.partners = s.partners.filter((x) => x !== 'lighthouse');
            s.cart = D.nightId('keelung');
          }
          if (d.dataset.d === 'side') s.sideUnlocked = true;
          ST.state.persist();
          m.close();
          U.go('map');
        });
      });
    },
  };

  /* ================= 市場選關 ================= */
  U.openMarket = function (c, mi) {
    const s = S();
    const m = c.markets[mi - 1];
    let sel = D.firstUnclearedLevel(s, c, mi);
    const render = () => {
      const nodes = [];
      for (let li = 1; li <= 10; li++) {
        const un = D.levelUnlocked(s, c, mi, li);
        const st = s.stars[D.levelId(m.id, li)] || 0;
        nodes.push(`<button class="lv-node ${un ? '' : 'lock'} ${st ? 'clr' : ''} ${li === sel ? 'sel' : ''} ${li === 10 ? 'boss' : ''}" data-li="${li}" style="--r:${li <= 5 ? 1 : 2};--c:${li <= 5 ? li : 11 - li}">
          ${li === 10 ? '<span class="crown">👑</span>' : ''}<b>${li}</b>${un ? starsHtml(st) : '<span>🔒</span>'}</button>`);
      }
      const L = D.makeLevel(c, mi, sel);
      return `
        <div class="mk-head">${A.face(mi === 1 && c.id === 'taipei' ? 'agong' : 'vendor', 'happy')}
          <div><small>${c.name}・第 ${mi} 間市場</small><h2>${ST.esc(m.name)}</h2><span class="muted">經營故事主題：${mi === 1 && c.id === 'taipei' ? '我們家為什麼從北投市場起家' : D.topicTitle(mi)}</span></div></div>
        <div class="lv-path">${nodes.join('')}</div>
        <div class="lv-info"><b>第 ${sel} 關${sel === 10 ? '・市場關主' : ''}</b>：${ST.esc(D.goalText(L))}<br><span class="muted">最佳淨賺 ${ST.fmt(s.best[L.id] || 0)} 元</span></div>
        <div class="row-btns"><button class="btn secondary" data-x>回棋盤</button><button class="btn primary" data-start>擺攤！</button></div>`;
    };
    const md = U.modal({ cls: 'market-modal', html: render() });
    md.box.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]')) return md.close();
      if (e.target.closest('[data-start]')) {
        ST.audio.sfx('tap');
        md.close();
        return U.openPrep(D.makeLevel(c, mi, sel));
      }
      const n = e.target.closest('.lv-node');
      if (!n) return;
      const li = +n.dataset.li;
      if (!D.levelUnlocked(s, c, mi, li)) return U.toast(`先通過第 ${li - 1} 關`);
      ST.audio.sfx('tap');
      if (li === sel) {
        md.close();
        return U.openPrep(D.makeLevel(c, mi, sel));
      }
      sel = li;
      md.box.innerHTML = render();
    });
  };

  /* ================= 出攤準備 ================= */
  U.openPrep = function (L) {
    const s = S();
    const c = L.county;
    const allowed = L.night ? D.nightUnlocked(s, c) : D.levelUnlocked(s, c, L.mi, L.li);
    if (!allowed) return U.toast('這一關還沒解鎖');
    const owned = D.partnerOrder.filter((id) => s.partners.includes(id));
    let partner = s.lastPartner && owned.includes(s.lastPartner) ? s.lastPartner : null;
    const chosen = [];
    const newDishes = L.pool.filter((id) => !s.seenDishes.includes(id === 'local' ? 'local:' + c.id : id));
    const fail = s.failStreak[L.id] || 0;
    const render = () => {
      const dishes = L.pool.map((id) => `<span class="dish-chip">${D.recipeIcon(id, c)} ${ST.esc(D.recipeName(id, c))} <small>${D.recipes[id].price} 元</small>${newDishes.includes(id) ? '<em>NEW</em>' : ''}</span>`).join('');
      const partners = owned.length
        ? `<button class="pk ${partner ? '' : 'on'}" data-pt="">不帶</button>` + owned.map((id) => {
          const p = D.partners[id];
          return `<button class="pk ${partner === id ? 'on' : ''}" data-pt="${id}" title="${ST.esc(p.desc)}">${A.partnerBadge(p, 30)}<span>${p.name}</span></button>`;
        }).join('')
        : '<span class="muted">還沒有夥伴。夜市特殊關通關後，在地夥伴就會加入！</span>';
      const ptInfo = partner ? `<div class="pt-info">${D.partners[partner].type === 'active' ? '主動技能' : '被動技能'}：${ST.esc(D.partners[partner].desc)}</div>` : '';
      const items = D.itemOrder.map((id) => {
        const it = D.items[id];
        const n = s.items[id] || 0;
        return `<button class="ik ${chosen.includes(id) ? 'on' : ''} ${n ? '' : 'off'}" data-it="${id}" ${n ? '' : 'aria-disabled="true"'}>
          <span class="ik-ico">${it.icon}</span><b>${it.name}</b><small>${it.desc}</small><span class="ik-n">剩 ${n} 張</span></button>`;
      }).join('');
      const title = L.night ? `🏮 ${c.night}・夜市特殊關` : `${L.market.name}・第 ${L.li} 關`;
      return `
        <div class="prep-head"><span class="chip">出攤準備</span><h2>${ST.esc(title)}</h2></div>
        <div class="prep-grid">
          <div class="prep-sec"><h3>本關目標</h3><p class="goal">${ST.esc(D.goalText(L))}</p>
            <p class="muted">時間：${L.night ? '3 波 × 60 秒' : `${L.time} 秒`}${s.settings.easy ? '（輕鬆模式 +30%）' : ''}</p>
            <ul class="rules">${D.levelRules(L).map((r) => `<li>${ST.esc(r)}</li>`).join('')}</ul>
            ${fail >= 3 ? '<p class="hint">💡 這關卡住了嗎？試試帶夥伴或道具，或到「攤位升級」買新設備！</p>' : ''}</div>
          <div class="prep-sec"><h3>預計出現的菜色</h3><div class="dishes">${dishes}</div></div>
          <div class="prep-sec"><h3>帶一位夥伴</h3><div class="pk-row">${partners}</div>${ptInfo}</div>
          <div class="prep-sec"><h3>帶道具（最多 2 張，用了才扣）</h3><div class="ik-row">${items}</div></div>
        </div>
        <div class="row-btns"><button class="btn secondary" data-x>返回</button><button class="btn primary big" data-start>擺攤！</button></div>`;
    };
    const md = U.modal({ cls: 'prep-modal', html: render() });
    md.box.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]')) return md.close();
      if (e.target.closest('[data-start]')) {
        ST.audio.sfx('start');
        newDishes.forEach((id) => s.seenDishes.push(id === 'local' ? 'local:' + c.id : id));
        s.lastPartner = partner;
        ST.state.persist();
        md.close();
        U.go('stall', { level: L, partner, items: chosen.slice(), newDishes });
        return;
      }
      const pk = e.target.closest('[data-pt]');
      if (pk) {
        ST.audio.sfx('tap');
        partner = pk.dataset.pt || null;
        md.box.innerHTML = render();
        return;
      }
      const ik = e.target.closest('[data-it]');
      if (ik) {
        const id = ik.dataset.it;
        if (!(s.items[id] > 0)) return U.toast('這個道具沒有了，可以到攤位升級商店購買');
        const k = chosen.indexOf(id);
        if (k >= 0) chosen.splice(k, 1);
        else if (chosen.length >= 2) return U.toast('最多帶 2 張道具');
        else chosen.push(id);
        ST.audio.sfx('tap');
        md.box.innerHTML = render();
      }
    });
  };

  /* ================= 收攤結算 ================= */
  U.screens.result = {
    mount(el, p) {
      const { res, info } = p;
      const L = res.level;
      const c = L.county;
      const s = S();
      this.p = p;
      const title = L.night ? `${c.night}` : `${L.market.name}・第 ${L.li} 關`;
      const rw = Object.keys(info.rewards).map((k) => `<span class="rw">${D.items[k].icon} ${D.items[k].name} ×${info.rewards[k]}</span>`).join('');
      const rows = [
        ['營收', `${ST.fmt(res.revenue)} 元`],
        ['食材成本', `−${ST.fmt(res.foodCost)} 元`],
        ['淨賺', `<b class="net ${res.net < 0 ? 'neg' : ''}" data-net="${res.net}">0</b> 元`, 'big'],
        ['服務客人', `${res.served} 位`],
        ['完美出餐', `${res.perfect} 次`],
        ['烤焦', `${res.burnt} 條`],
        ['最高 Combo', `${res.maxCombo}`],
        ['生氣離開', `${res.angry} 位`],
      ];
      el.innerHTML = `
        <div class="result-wrap ${res.met ? 'win' : 'lose'}">
          <div class="res-scene">
            <div class="res-face">${A.face('ahua', res.met ? (res.stars === 3 ? 'laugh' : 'happy') : 'cry')}</div>
            <div class="res-jar"><div class="jar-coins"></div><span>錢筒</span></div>
          </div>
          <div class="res-card paper">
            <small class="chip">${ST.esc(c.name)}</small>
            <h2>${res.met ? '收攤算錢！' : '這次沒過關…'}</h2>
            <div class="res-sub">${ST.esc(title)}｜目標：${ST.esc(D.goalText(L))}</div>
            <div class="res-rows">${rows.map(([a, b, cls], i) => `<div class="rr ${cls || ''}" style="--d:${i * 0.18}s"><span>${a}</span><span>${b}</span></div>`).join('')}</div>
            <div class="res-stars">${starsHtml(res.stars)}</div>
            ${res.met ? '' : `<div class="res-reason">${ST.esc(res.reason)}</div>`}
            ${rw ? `<div class="res-rewards"><span>獲得道具：</span>${rw}</div>` : ''}
            <div class="row-btns res-btns">${this.buttons(res, info)}</div>
          </div>
        </div>`;
      this.countUp(ST.$('.net', el), res.net);
      if (!s.settings.reducedMotion && res.net > 0) this.dropCoins(Math.min(14, 3 + Math.floor(res.net / 150)));
      el.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('button')) el.classList.add('skip-anim');
      });
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-r]');
        if (b) {
          ST.audio.sfx('tap');
          this.action(b.dataset.r);
        }
      });
      ST.audio.bgm('map');
      if (res.stars > 0) setTimeout(() => ST.audio.sfx('stamp'), 1500);
    },
    buttons(res, info) {
      const L = res.level;
      if (!res.met) return `<button class="btn secondary" data-r="map">回棋盤</button><button class="btn primary" data-r="retry">再挑戰</button>`;
      if (info.marketCleared) return `<button class="btn secondary" data-r="retry">再挑戰</button><button class="btn primary" data-r="story">看經營故事</button>`;
      if (info.nightCleared) return `<button class="btn primary" data-r="partner">迎接新夥伴</button>`;
      if (!L.night && L.li < 10) return `<button class="btn secondary" data-r="map">回棋盤</button><button class="btn secondary" data-r="retry">再挑戰</button><button class="btn primary" data-r="next">下一關</button>`;
      return `<button class="btn secondary" data-r="retry">再挑戰</button><button class="btn primary" data-r="map">回棋盤</button>`;
    },
    action(a) {
      const { res, info, params } = this.p;
      const L = res.level;
      const c = L.county;
      const s = S();
      if (a === 'map') return U.go('map');
      if (a === 'retry') return U.go('stall', params);
      if (a === 'next') return U.openPrep(D.makeLevel(c, L.mi, L.li + 1));
      if (a === 'story') {
        if (!s.storiesSeen.includes(L.market.id)) {
          s.storiesSeen.push(L.market.id);
          ST.state.persist();
        }
        U.comic(D.marketStory(c, L.mi), () => {
          const btns = ST.$('.res-btns', this.el);
          btns.innerHTML = `<button class="btn primary big" data-r="go">推車出發 🛒</button>`;
        });
        return;
      }
      if (a === 'go') return U.go('map', { move: { from: L.market.id, to: s.cart } });
      if (a === 'partner') {
        return U.partnerReveal(D.partners[c.partner], () => {
          if (c.id === 'keelung' && !s.endingSeen) return U.go('ending');
          const nc = D.nextCounty(c);
          if (nc) U.go('map', { move: { from: D.nightId(c.id), to: nc.markets[0].id } });
          else U.go('map', { county: c.id });
        });
      }
    },
    countUp(el, target) {
      if (!el) return;
      if (S().settings.reducedMotion) {
        el.textContent = ST.fmt(target);
        return;
      }
      const t0 = performance.now() + 400;
      const step = (now) => {
        if (!el.isConnected) return;
        const k = ST.clamp((now - t0) / 900, 0, 1);
        el.textContent = ST.fmt(target * k);
        if (k < 1 && !this.el.classList.contains('skip-anim')) requestAnimationFrame(step);
        else el.textContent = ST.fmt(target);
      };
      requestAnimationFrame(step);
    },
    dropCoins(n) {
      const jar = ST.$('.jar-coins', this.el);
      for (let i = 0; i < n; i++) {
        const c = document.createElement('i');
        c.textContent = '🪙';
        c.style.left = 10 + Math.random() * 70 + '%';
        c.style.animationDelay = 0.3 + i * 0.12 + 's';
        jar.appendChild(c);
      }
    },
  };

  /* ================= 新夥伴登場 ================= */
  U.partnerReveal = function (p, onDone) {
    ST.audio.sfx('win');
    const c = D.countyById[p.county];
    const m = U.modal({
      cls: 'partner-modal', closable: false,
      html: `<div class="pr-card" style="--pc:${p.color}">
        <div class="pr-flip"><div class="pr-back">葉記</div><div class="pr-front">
          <div class="pr-ico">${p.icon}</div><h2>${p.name}</h2><small>${c.name}的在地夥伴</small>
          <p class="pr-line">「${ST.esc(p.line)}」</p>
          <p class="pr-skill"><b>${p.type === 'active' ? '主動技能' : '被動技能'}</b>${ST.esc(p.desc)}</p>
        </div></div></div>
        <div class="row-btns"><button class="btn primary" data-ok>收進卡冊</button></div>`,
    });
    m.box.querySelector('[data-ok]').addEventListener('click', () => {
      ST.audio.sfx('stamp');
      m.close();
      onDone && onDone();
    });
  };

  /* ================= 攤位升級商店 ================= */
  U.screens.shop = {
    mount(el) {
      this.body = U.chrome(el, 'shop');
      this.render();
      this.body.addEventListener('click', (e) => this.onClick(e));
      ST.audio.bgm('map');
    },
    render() {
      const s = S();
      const up = s.upgrades;
      const cards = D.upgrades.map((u) => {
        const lv = up[u.id];
        const max = lv >= u.prices.length;
        const price = max ? 0 : u.prices[lv];
        const lack = price - s.money;
        return `<div class="shop-card paper">
          <div class="sc-ico">${u.icon}</div><b>${u.name}</b><span class="sc-lv">Lv ${lv} / ${u.prices.length}</span>
          <small>目前：${u.eff(lv)}</small>${max ? '<small class="sc-next">已滿級</small>' : `<small class="sc-next">下一級：${u.eff(lv + 1)}</small>`}
          ${max ? '<button class="btn secondary small" disabled>已滿級</button>'
            : `<button class="btn ${lack > 0 ? 'secondary' : 'primary'} small" data-up="${u.id}" ${lack > 0 ? 'aria-disabled="true"' : ''}>${lack > 0 ? `還差 ${ST.fmt(lack)} 元` : `${ST.fmt(price)} 元升級`}</button>`}
        </div>`;
      }).join('');
      const items = D.itemOrder.map((id) => {
        const it = D.items[id];
        const n = s.items[id] || 0;
        const full = n >= D.ITEM_MAX;
        const lack = it.price - s.money;
        return `<div class="shop-card paper item">
          <div class="sc-ico">${it.icon}</div><b>${it.name}</b><small>${it.desc}</small><span class="sc-lv">持有 ${n} / ${D.ITEM_MAX}</span>
          <button class="btn ${full || lack > 0 ? 'secondary' : 'primary'} small" data-buy="${id}" ${full || lack > 0 ? 'aria-disabled="true"' : ''}>${full ? '已滿' : lack > 0 ? `還差 ${ST.fmt(lack)} 元` : `${it.price} 元購買`}</button>
        </div>`;
      }).join('');
      this.body.innerHTML = `
        <div class="page">
          <div class="shop-preview panel-wood">
            <div class="sp-title">🛒 市場五金行<small>升級後下一關立刻生效</small></div>
            <div class="sp-stall ${up.sign ? 'sign-on' : ''}">
              <div class="sp-sign lv${up.sign}">葉記香腸</div>
              <div class="sp-row">
                ${'<span class="sp-grill">🔥</span>'.repeat(2 + up.grillSlots)}
                ${'<span class="sp-warm">🍳</span>'.repeat(up.warmer)}
                ${up.fan ? '<span>🌀</span>'.repeat(up.fan) : ''}${up.chair ? '<span>🪑</span>'.repeat(Math.min(up.chair, 3)) : ''}
              </div>
              <div class="sp-q">香腸品質 ${'★'.repeat(up.quality)}${'☆'.repeat(5 - up.quality)}</div>
            </div>
          </div>
          <h3 class="sec-title">攤位升級</h3><div class="shop-grid">${cards}</div>
          <h3 class="sec-title">道具（也能在過關時獲得）</h3><div class="shop-grid">${items}</div>
        </div>`;
      U.refreshHeader();
    },
    async onClick(e) {
      const s = S();
      const ub = e.target.closest('[data-up]');
      const bb = e.target.closest('[data-buy]');
      if (ub) {
        const u = D.upgrades.find((x) => x.id === ub.dataset.up);
        const lv = s.upgrades[u.id];
        const price = u.prices[lv];
        if (s.money < price) return U.toast(`還差 ${ST.fmt(price - s.money)} 元，多擺幾攤再來！`);
        if (!(await U.confirm(`花 ${ST.fmt(price)} 元把「${u.name}」升到 Lv ${lv + 1}？\n效果：${u.eff(lv + 1)}`, '升級'))) return;
        s.money -= price;
        s.upgrades[u.id] = lv + 1;
        ST.state.persist();
        ST.audio.sfx('coin');
        U.toast(`升級完成！${u.name}：${u.eff(lv + 1)}`);
        this.render();
      } else if (bb) {
        const it = D.items[bb.dataset.buy];
        if ((s.items[it.id] || 0) >= D.ITEM_MAX) return U.toast('這個道具已經帶滿了');
        if (s.money < it.price) return U.toast(`還差 ${ST.fmt(it.price - s.money)} 元`);
        s.money -= it.price;
        s.items[it.id] = (s.items[it.id] || 0) + 1;
        ST.state.persist();
        ST.audio.sfx('coin');
        U.toast(`買了一張「${it.name}」`);
        this.render();
      }
    },
  };

  /* ================= 菜單圖鑑、夥伴卡冊、經營故事 ================= */
  U.screens.collection = {
    mount(el, p) {
      this.tab = p.tab || 'dex';
      this.body = U.chrome(el, this.tab === 'dex' ? 'dex' : 'cards');
      this.render();
      this.body.addEventListener('click', (e) => this.onClick(e));
      ST.audio.bgm('map');
    },
    render() {
      const s = S();
      const tabs = [['dex', '📖 菜單圖鑑'], ['cards', '🃏 夥伴卡冊'], ['stories', '🎞️ 經營故事']]
        .map(([k, t]) => `<button class="tab ${this.tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('');
      let content = '';
      if (this.tab === 'dex') {
        const base = D.recipeOrder.filter((id) => id !== 'local').map((id) => {
          const r = D.recipes[id];
          const seen = s.seenDishes.includes(id);
          return `<div class="dex-card paper ${seen ? '' : 'locked'}"><div class="dx-ico">${seen ? r.icon : '❔'}</div><b>${seen ? r.name : '？？？'}</b>
            <small>${seen ? `${r.price} 元｜${r.desc}` : `解鎖：${D.unlockText[id]}`}</small>
            ${seen ? `<div class="dx-steps">${(r.display || r.steps).map((x) => D.steps[x].icon).join(' › ')}</div>` : ''}</div>`;
        }).join('');
        const locals = D.counties.map((c) => {
          const seen = s.seenDishes.includes('local:' + c.id);
          return `<div class="dex-card paper small ${seen ? '' : 'locked'}"><div class="dx-ico">${seen ? c.local.icon : '❔'}</div><b>${seen ? c.local.name : '？？？'}</b>
            <small>${c.name}${seen ? `｜配料：${c.local.topping}｜80 元` : '｜在當地市場第 9 關登場'}</small></div>`;
        }).join('');
        content = `<h3 class="sec-title">基本菜色</h3><div class="dex-grid">${base}</div><h3 class="sec-title">在地限定菜（22 道）</h3><div class="dex-grid small">${locals}</div>`;
      } else if (this.tab === 'cards') {
        content = `<div class="card-grid">${D.partnerOrder.map((id) => {
          const p = D.partners[id];
          const c = D.countyById[p.county];
          const own = s.partners.includes(id);
          return `<button class="pcard ${own ? 'own' : 'locked'}" data-card="${id}" style="--pc:${p.color}">
            <div class="pc-in"><div class="pc-front"><div class="pc-ico">${own ? p.icon : '？'}</div><b>${own ? p.name : '？？？'}</b><small>${c.name}${c.isSide ? '（番外）' : ''}</small></div>
            <div class="pc-back"><b>${own ? p.name : '尚未加入'}</b><small>${own ? `${p.type === 'active' ? '主動' : '被動'}：${ST.esc(p.desc)}` : `通過${ST.esc(c.night)}後加入`}</small></div></div></button>`;
        }).join('')}</div><p class="muted center">點卡片翻面看技能｜已收集 ${s.partners.length} / 22</p>`;
      } else {
        const list = D.counties.map((c) => {
          const seen = c.markets.filter((m) => s.storiesSeen.includes(m.id));
          if (!seen.length) return '';
          return `<div class="story-group"><h4>${c.name}</h4><div class="story-list">${seen.map((m) => `<button class="btn secondary small" data-story="${c.id}|${m.index}">${ST.esc(m.name)}・${m.id === 'taipei-m01' ? '起家' : D.topicTitle(m.index)}</button>`).join('')}</div></div>`;
        }).join('');
        content = list || '<p class="muted center">破完一間市場的第 10 關，就能在這裡重看那間市場的經營故事。</p>';
      }
      this.body.innerHTML = `<div class="page"><div class="tabs">${tabs}</div>${content}</div>`;
    },
    onClick(e) {
      const t = e.target.closest('[data-tab]');
      if (t) {
        ST.audio.sfx('tap');
        this.tab = t.dataset.tab;
        ST.$$('.nav-btn', this.el).forEach((n) => n.classList.toggle('on', n.dataset.nav === (this.tab === 'dex' ? 'dex' : 'cards')));
        return this.render();
      }
      const card = e.target.closest('[data-card]');
      if (card) {
        ST.audio.sfx('flip');
        return card.classList.toggle('flipped');
      }
      const st = e.target.closest('[data-story]');
      if (st) {
        const [cid, mi] = st.dataset.story.split('|');
        U.comic(D.marketStory(D.countyById[cid], +mi));
      }
    },
  };

  /* ================= 設定 ================= */
  U.openSettings = function () {
    const s = S();
    const st = s.settings;
    const html = `
      <h2>設定</h2>
      <div class="set-list">
        <label class="set-row"><span>音樂音量</span><input type="range" min="0" max="1" step="0.1" value="${st.bgm}" data-s="bgm"></label>
        <label class="set-row"><span>音效音量</span><input type="range" min="0" max="1" step="0.1" value="${st.sfx}" data-s="sfx"></label>
        <label class="set-row"><span>減少動畫</span><input type="checkbox" ${st.reducedMotion ? 'checked' : ''} data-s="reducedMotion"></label>
        <label class="set-row"><span>大字體</span><input type="checkbox" ${st.bigText ? 'checked' : ''} data-s="bigText"></label>
        <label class="set-row"><span>輕鬆模式<small>時間與客人耐心 +30%</small></span><input type="checkbox" ${st.easy ? 'checked' : ''} data-s="easy"></label>
      </div>
      <div class="set-btns">
        <button class="btn secondary small" data-a="export">匯出存檔</button>
        <button class="btn secondary small" data-a="import">匯入存檔</button>
        <button class="btn secondary small" data-a="tutorial">重看教學</button>
        <button class="btn secondary small danger" data-a="reset">重置進度</button>
      </div>
      ${ST.state.storageOK ? '' : '<p class="hint">⚠️ 這個瀏覽器無法自動存檔（可能是無痕模式），離開前請先「匯出存檔」。</p>'}
      <p class="muted small-txt">鍵盤：1～4 烤台、Q 冷藏櫃、W/E/R/F 配料、A 砧板、S 組合台、D 包裝台、G 禮盒台、Z/X/C/V 客人、Delete 垃圾桶、B 夥伴技能、空白鍵道具、Esc 暫停</p>
      <div class="row-btns"><button class="btn primary" data-a="close">完成</button></div>`;
    const m = U.modal({ cls: 'settings-modal', html });
    m.box.addEventListener('input', (e) => {
      const k = e.target.dataset.s;
      if (!k) return;
      st[k] = e.target.type === 'checkbox' ? e.target.checked : parseFloat(e.target.value);
      ST.applySettings();
      ST.state.persist();
    });
    m.box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      ST.audio.sfx('tap');
      const a = b.dataset.a;
      if (a === 'close') m.close();
      else if (a === 'export') U.exportSave();
      else if (a === 'import') U.importSave();
      else if (a === 'tutorial') {
        s.tutorialsDone = [];
        ST.state.persist();
        U.toast('下次進入北投市場第 1～3 關時會重看教學');
      } else if (a === 'reset') {
        if (!(await U.confirm('確定要重置全部進度嗎？星星、金錢、夥伴都會清除。', '我確定'))) return;
        if (!(await U.confirm('真的要清除嗎？這個動作無法復原。', '清除全部'))) return;
        ST.state.reset();
        ST.applySettings();
        U.go('title');
      }
    });
  };
  U.exportSave = function () {
    const text = ST.state.exportText();
    try {
      const blob = new Blob([text], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '香腸富翁存檔.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 500);
    } catch (e) { /* 部分瀏覽器不支援下載，改用複製文字 */ }
    const m = U.modal({
      cls: 'io-modal',
      html: `<h2>匯出存檔</h2><p class="muted">已嘗試下載「香腸富翁存檔.json」。也可以複製下面的文字保存。</p>
        <textarea class="io-text" readonly>${ST.esc(text)}</textarea>
        <div class="row-btns"><button class="btn secondary" data-c>複製文字</button><button class="btn primary" data-x>完成</button></div>`,
    });
    m.box.addEventListener('click', async (e) => {
      if (e.target.closest('[data-x]')) return m.close();
      if (e.target.closest('[data-c]')) {
        const ta = ST.$('.io-text', m.box);
        ta.select();
        try {
          await navigator.clipboard.writeText(ta.value);
          U.toast('已複製存檔文字');
        } catch (err) {
          document.execCommand && document.execCommand('copy');
          U.toast('已選取文字，請手動複製');
        }
      }
    });
  };
  U.importSave = function () {
    const m = U.modal({
      cls: 'io-modal',
      html: `<h2>匯入存檔</h2><p class="muted">選擇 JSON 檔，或貼上存檔文字。匯入會取代目前的進度。</p>
        <input type="file" accept=".json,application/json" class="io-file">
        <textarea class="io-text" placeholder="貼上存檔文字…"></textarea>
        <div class="row-btns"><button class="btn secondary" data-x>取消</button><button class="btn primary" data-ok>匯入</button></div>`,
    });
    const ta = ST.$('.io-text', m.box);
    ST.$('.io-file', m.box).addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => (ta.value = r.result);
      r.readAsText(f);
    });
    m.box.addEventListener('click', async (e) => {
      if (e.target.closest('[data-x]')) return m.close();
      if (!e.target.closest('[data-ok]')) return;
      const text = ta.value.trim();
      if (!text) return U.toast('請先選擇檔案或貼上文字');
      try {
        JSON.parse(text);
      } catch (err) {
        return U.toast('格式不正確，請確認是《香腸富翁》的存檔');
      }
      if (!(await U.confirm('匯入後會取代目前的進度，確定嗎？', '匯入'))) return;
      try {
        ST.state.importText(text);
        ST.applySettings();
        U.closeAllModals();
        U.toast('匯入成功！');
        U.go('map');
      } catch (err) {
        U.toast('格式不正確，請確認是《香腸富翁》的存檔');
      }
    });
  };

  /* ================= 大結局 ================= */
  U.screens.ending = {
    mount(el) {
      const s = S();
      el.innerHTML = `<div class="ending-wrap"><div class="ending-scene">
        <div class="ts-sign">北投市場　葉記香腸</div>
        <div class="parade">${D.mainCounties.map((c, i) => `<span style="--i:${i}">${D.partners[c.partner].icon}</span>`).join('')}</div>
        <div class="ending-chars">${A.face('agong', 'laugh')}${A.face('acheng', 'laugh')}${A.face('ahua', 'laugh')}</div>
      </div></div>`;
      ST.audio.bgm('ending');
      U.story(D.storyEnding, () => this.credits(), { cls: 'ending-story' });
      s.endingSeen = true;
      ST.state.persist();
    },
    credits() {
      const s = S();
      const cards = s.partners.map((id) => D.partners[id]).map((p) => `<span class="cr-card" style="--pc:${p.color}">${p.icon}<small>${p.name}</small></span>`).join('');
      const el = ST.h(`<div class="credits-layer"><div class="cr-cards">${cards}</div>
        <div class="cr-roll">${D.credits.map((c) => (c.h ? `<h2>${ST.esc(c.h)}</h2>` : `<div class="cr-item"><small>${ST.esc(c.r)}</small><b>${ST.esc(c.n).replace(/\n/g, '<br>')}</b></div>`)).join('')}
          <div class="cr-photo">${A.face('agong', 'laugh')}${A.face('acheng', 'proud')}${A.face('ahua', 'laugh')}<p>北投市場　葉記香腸</p></div></div>
        <button class="btn small skip" data-skip>略過 ▶▶</button></div>`);
      ST.$('#stage').appendChild(el);
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        el.remove();
        s.sideUnlocked = true;
        s.cart = 'taipei-m01'; // 已經回到北投
        ST.state.persist();
        U.go('map', { county: 'taipei' });
        setTimeout(() => U.toast('番外篇：離島之旅 已解鎖！', 4000), 300);
      };
      el.querySelector('[data-skip]').addEventListener('click', finish);
      el.querySelector('.cr-roll').addEventListener('animationend', () => setTimeout(finish, 1200));
    },
  };
})();
