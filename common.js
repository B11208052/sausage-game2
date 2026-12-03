/* 共用介面：舞台縮放、畫面切換、對話框、提示、劇情播放、頁首與導覽 */
(function () {
  'use strict';
  const U = ST.ui;
  const D = ST.data;
  U.screens = U.screens || {};
  U.scale = 1;
  U.modals = [];

  /* 舞台：桌面 1280×720 橫向；手機直向 430×900；等比縮放 */
  U.layout = function () {
    const st = ST.$('#stage');
    const vw = window.innerWidth, vh = window.innerHeight;
    const lay = vw < vh ? 'port' : 'land';
    if (st.dataset.layout !== lay) {
      st.dataset.layout = lay;
      ST.emit('layout', lay);
    }
    const W = lay === 'port' ? 430 : 1280;
    const H = lay === 'port' ? 900 : 720;
    const s = Math.min(vw / W, vh / H);
    U.scale = s;
    st.style.transform = `scale(${s})`;
    st.style.left = ((vw - W * s) / 2).toFixed(1) + 'px';
    st.style.top = ((vh - H * s) / 2).toFixed(1) + 'px';
  };
  U.isPort = () => ST.$('#stage').dataset.layout === 'port';

  /* 畫面切換（同時只有一個主畫面；切換時卸載舊畫面的事件與計時器） */
  U.go = function (name, params) {
    const stage = ST.$('#stage');
    if (U.current && U.current.unmount) {
      try {
        U.current.unmount();
      } catch (e) {
        console.error(e);
      }
    }
    U.closeAllModals();
    ST.$$('.story-layer, .comic-layer, .credits-layer', stage).forEach((n) => n.remove());
    ST.$$('.screen', stage).forEach((s) => s.remove());
    const def = U.screens[name];
    const el = document.createElement('div');
    el.className = 'screen screen-' + name;
    stage.appendChild(el);
    const inst = Object.create(def);
    inst.el = el;
    U.current = inst;
    U.currentName = name;
    try {
      inst.mount(el, params || {});
    } catch (e) {
      console.error(e);
    }
  };

  /* 對話框 */
  U.modal = function (opts) {
    const back = ST.h(`<div class="modal-back ${opts.cls || ''}" role="dialog" aria-modal="true"><div class="modal panel-wood">${opts.html}</div></div>`);
    ST.$('#stage').appendChild(back);
    const m = {
      el: back,
      box: back.firstElementChild,
      closed: false,
      closable: opts.closable !== false,
      close(v) {
        if (m.closed) return;
        m.closed = true;
        U.modals = U.modals.filter((x) => x !== m);
        back.classList.add('out');
        setTimeout(() => back.remove(), 160);
        if (opts.onClose) opts.onClose(v);
      },
    };
    if (m.closable) back.addEventListener('pointerdown', (e) => e.target === back && m.close());
    U.modals.push(m);
    setTimeout(() => {
      const f = back.querySelector('[autofocus]') || back.querySelector('.btn.primary') || back.querySelector('button');
      if (f) f.focus({ preventScroll: true });
    }, 40);
    return m;
  };
  U.topModal = () => U.modals[U.modals.length - 1] || null;
  U.closeAllModals = () => {
    U.modals.forEach((m) => {
      m.closed = true;
      m.el.remove();
    });
    U.modals = [];
  };
  U.confirm = (text, ok, cancel) =>
    new Promise((res) => {
      const m = U.modal({
        cls: 'small',
        html: `<p class="confirm-text">${ST.esc(text)}</p><div class="row-btns"><button class="btn secondary" data-v="0">${cancel || '取消'}</button><button class="btn primary" data-v="1">${ok || '確定'}</button></div>`,
        onClose: (v) => res(!!v),
      });
      m.box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-v]');
        if (b) m.close(b.dataset.v === '1');
      });
    });

  U.toast = function (text, ms) {
    const st = ST.$('#stage');
    let t = ST.$('.g-toast', st);
    if (!t) {
      t = ST.h('<div class="g-toast" role="status" aria-live="polite"></div>');
      st.appendChild(t);
    }
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(U._tt);
    U._tt = setTimeout(() => t.classList.remove('show'), ms || 2400);
  };

  /* 劇情對話：點一下補完文字／下一句；空白鍵、Enter 下一句；Esc 略過 */
  U.story = function (lines, onDone, opts) {
    opts = opts || {};
    const el = ST.h(`<div class="story-layer ${opts.cls || ''}">
      <div class="story-bg">${opts.bg || ''}</div>
      <button class="btn small skip" data-skip>略過 ▶▶</button>
      <div class="story-box panel-wood">
        <div class="story-face"></div>
        <div class="story-main"><div class="story-name"></div><div class="story-text"></div><div class="story-next">▼ 點一下繼續</div></div>
      </div></div>`);
    ST.$('#stage').appendChild(el);
    const faceEl = ST.$('.story-face', el), nameEl = ST.$('.story-name', el), textEl = ST.$('.story-text', el);
    let i = -1, typing = false, full = '', timer = null, done = false;
    const show = (k) => {
      const L = lines[k];
      faceEl.innerHTML = ST.art.face(L.who, L.expr || 'normal');
      nameEl.textContent = L.name || ST.art.names[L.who] || '';
      full = L.text;
      textEl.textContent = '';
      clearInterval(timer);
      if (ST.state.save.settings.reducedMotion) {
        textEl.textContent = full;
        typing = false;
        return;
      }
      let n = 0;
      typing = true;
      timer = setInterval(() => {
        n++;
        textEl.textContent = full.slice(0, n);
        if (n >= full.length) {
          clearInterval(timer);
          typing = false;
        }
      }, 30);
    };
    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      document.removeEventListener('keydown', onKey, true);
      el.remove();
      if (onDone) onDone();
    };
    const next = () => {
      if (done) return;
      if (typing) {
        clearInterval(timer);
        textEl.textContent = full;
        typing = false;
        return;
      }
      i++;
      if (i >= lines.length) return finish();
      ST.audio.sfx('tap');
      show(i);
    };
    function onKey(e) {
      if (U.topModal()) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        next();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish();
      }
    }
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[data-skip]')) return finish();
      next();
    });
    document.addEventListener('keydown', onKey, true);
    next();
    return { finish };
  };

  /* 市場經營故事：連環漫畫一格一格出現（約 30 秒，可略過） */
  U.comic = function (story, onDone) {
    const frames = story.frames;
    const el = ST.h(`<div class="comic-layer">
      <div class="comic-head"><span class="chip">市場經營故事</span><b>${ST.esc(story.title)}</b><button class="btn small skip" data-skip>略過 ▶▶</button></div>
      <div class="comic-grid n${frames.length}">${frames.map((f) => `
        <div class="comic-cell"><div class="cface">${ST.art.face(f.who, f.expr || (f.who === 'vendor' || f.who === 'agong' ? 'happy' : 'normal'))}</div>
        <div class="cbubble"><small>${ST.art.names[f.who]}</small>${ST.esc(f.text)}</div></div>`).join('')}</div>
      <div class="comic-foot"><span class="comic-hint">點一下看下一格</span><button class="btn primary" data-done hidden>收下心得</button></div>
    </div>`);
    ST.$('#stage').appendChild(el);
    const cells = ST.$$('.comic-cell', el);
    let k = 0, done = false, auto = null;
    const reveal = () => {
      if (k < cells.length) {
        cells[k].classList.add('on');
        ST.audio.sfx('flip');
        k++;
      }
      if (k >= cells.length) {
        ST.$('.comic-hint', el).hidden = true;
        ST.$('[data-done]', el).hidden = false;
        clearInterval(auto);
      }
    };
    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(auto);
      document.removeEventListener('keydown', onKey, true);
      el.remove();
      if (onDone) onDone();
    };
    function onKey(e) {
      if (U.topModal()) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        finish();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (k >= cells.length) finish();
        else reveal();
      }
    }
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[data-skip]') || e.target.closest('[data-done]')) return finish();
      reveal();
    });
    document.addEventListener('keydown', onKey, true);
    reveal();
    auto = setInterval(reveal, 5000);
  };

  /* 頁首資源列與底部導覽 */
  U.chrome = function (el, active) {
    const navs = [['map', '🗺️', '環島棋盤'], ['play', '🔥', '擺攤營業'], ['shop', '🛒', '攤位升級'], ['dex', '📖', '菜單圖鑑'], ['cards', '🃏', '夥伴卡冊']];
    el.innerHTML = `
      <header class="topbar">
        <div class="tb-face">${ST.art.face(Math.random() < 0.5 ? 'acheng' : 'ahua', 'happy')}</div>
        <div class="tb-chip money" title="錢包">💰 <b data-h="money"></b></div>
        <div class="tb-chip stars" title="星星">⭐ <b data-h="stars"></b></div>
        <div class="tb-chip county" title="目前位置">📍 <b data-h="county"></b></div>
        <button class="tb-btn" data-nav="settings" aria-label="設定">⚙️</button>
      </header>
      <main class="chrome-body"></main>
      <nav class="bottomnav">${navs.map(([k, i, t]) => `<button class="nav-btn${active === k ? ' on' : ''}" data-nav="${k}"><span>${i}</span>${t}</button>`).join('')}</nav>`;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-nav]');
      if (!b) return;
      ST.audio.sfx('tap');
      const k = b.dataset.nav;
      if (k === 'settings') U.openSettings();
      else if (k === 'map') U.go('map');
      else if (k === 'play') U.playNext();
      else if (k === 'shop') U.go('shop');
      else if (k === 'dex') U.go('collection', { tab: 'dex' });
      else if (k === 'cards') U.go('collection', { tab: 'cards' });
    });
    U.refreshHeader();
    return ST.$('.chrome-body', el);
  };
  U.refreshHeader = function () {
    const s = ST.state.save;
    const set = (k, v) => ST.$$(`[data-h="${k}"]`).forEach((n) => (n.textContent = v));
    set('money', ST.fmt(s.money));
    set('stars', ST.fmt(D.totalStars(s)));
    set('county', D.parsePos(s.cart).county.name);
  };
  U.playNext = function () {
    const t = D.nextTarget(ST.state.save);
    if (!t) {
      U.toast('目前的關卡都完成了！可以重玩已通關的關卡刷星星。');
      return;
    }
    U.openPrep(D.targetLevel(t));
  };
})();
