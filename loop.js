/* 主迴圈：requestAnimationFrame + delta time，delta 上限 100 ms（60／120 Hz 速度一致） */
(function () {
  'use strict';
  class Loop {
    constructor(update) {
      this.update = update;
      this.running = false;
      this._f = this._f.bind(this);
    }
    start() {
      if (this.running) return;
      this.running = true;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this._f);
    }
    stop() {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }
    _f(now) {
      if (!this.running) return;
      let dt = (now - this.last) / 1000;
      this.last = now;
      if (dt > 0.1) dt = 0.1;
      if (dt < 0) dt = 0;
      try {
        this.update(dt);
      } catch (e) {
        console.error(e);
      }
      if (this.running) this.raf = requestAnimationFrame(this._f);
    }
  }
  ST.game.Loop = Loop;
})();
