/* 香腸富翁：共用工具與命名空間 */
(function () {
  'use strict';
  const ST = (window.ST = { data: {}, ui: {}, game: {}, art: {}, version: '1.0.0' });

  ST.$ = (s, r) => (r || document).querySelector(s);
  ST.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  ST.esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  ST.h = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  ST.fmt = (n) => Math.round(n).toLocaleString('zh-TW');
  ST.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  ST.rand = (a, b) => a + Math.random() * (b - a);
  ST.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  ST.weighted = (list) => {
    const total = list.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * total;
    for (const x of list) {
      r -= x.w;
      if (r <= 0) return x.v;
    }
    return list[list.length - 1].v;
  };
  ST.pad2 = (n) => String(n).padStart(2, '0');

  let params;
  try {
    params = new URLSearchParams(location.search);
  } catch (e) {
    params = { get: () => null };
  }
  ST.dev = params.get('dev') === '1';

  const bus = {};
  ST.on = (ev, fn) => (bus[ev] = bus[ev] || []).push(fn);
  ST.off = (ev, fn) => {
    if (bus[ev]) bus[ev] = bus[ev].filter((f) => f !== fn);
  };
  ST.emit = (ev, d) => (bus[ev] || []).slice().forEach((fn) => fn(d));
})();
