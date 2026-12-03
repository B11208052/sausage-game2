/* 音效與背景音樂：全部以 Web Audio 即時合成，不需要外部音檔。
 * 瀏覽器規定須在使用者第一次點擊後才能播放聲音。 */
(function () {
  'use strict';
  const A = (ST.audio = { ctx: null, vol: { bgm: 0.5, sfx: 0.8 }, cur: null, timer: null, want: null });

  A.unlock = function () {
    if (A.ctx) {
      if (A.ctx.state === 'suspended' && !document.hidden) A.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      A.ctx = new AC();
      A.master = A.ctx.createGain();
      A.master.connect(A.ctx.destination);
      A.sfxG = A.ctx.createGain();
      A.sfxG.connect(A.master);
      A.bgmG = A.ctx.createGain();
      A.bgmG.connect(A.master);
      A.apply();
      if (A.want) A.bgm(A.want, true);
    } catch (e) {
      A.ctx = null; // 音訊無法使用時靜默失敗，不影響遊戲
    }
  };
  A.setVolume = function (bgm, sfx) {
    A.vol.bgm = bgm;
    A.vol.sfx = sfx;
    A.apply();
  };
  A.apply = function () {
    if (!A.ctx) return;
    A.sfxG.gain.value = A.vol.sfx * 0.6;
    A.bgmG.gain.value = A.vol.bgm * 0.16;
  };
  A.suspend = () => A.ctx && A.ctx.suspend().catch(() => {});
  A.resume = () => A.ctx && A.ctx.resume().catch(() => {});

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function tone(f, start, dur, type, vol, dest, f2) {
    const c = A.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, start);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    g.connect(dest || A.sfxG);
    o.start(start);
    o.stop(start + dur + 0.03);
  }
  let noiseBuf = null;
  function noise(start, dur, vol, freq) {
    const c = A.ctx;
    if (!noiseBuf) {
      const len = Math.floor(c.sampleRate * 1.0);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource();
    s.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq || 1500;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    s.connect(f);
    f.connect(g);
    g.connect(A.sfxG);
    s.start(start);
    s.stop(start + dur + 0.02);
  }

  A.sfx = function (name) {
    if (!A.ctx || A.vol.sfx <= 0 || A.ctx.state !== 'running') return;
    const t = A.ctx.currentTime + 0.005;
    switch (name) {
      case 'tap': tone(660, t, 0.06, 'triangle', 0.18); break;
      case 'place': noise(t, 0.28, 0.22, 2600); tone(220, t, 0.08, 'sine', 0.12); break;
      case 'ding': tone(1318.5, t, 0.18, 'triangle', 0.32); tone(1975.5, t + 0.07, 0.3, 'triangle', 0.26); break;
      case 'ready': tone(1046, t, 0.12, 'triangle', 0.2); break;
      case 'pick': tone(523, t, 0.07, 'square', 0.1); tone(784, t + 0.05, 0.08, 'square', 0.08); break;
      case 'serve': tone(784, t, 0.08, 'triangle', 0.22); tone(1046, t + 0.07, 0.12, 'triangle', 0.22); break;
      case 'coin': tone(988, t, 0.07, 'square', 0.1); tone(1319, t + 0.06, 0.18, 'square', 0.1); break;
      case 'burn': noise(t, 0.5, 0.3, 600); tone(180, t, 0.4, 'sawtooth', 0.07, null, 90); break;
      case 'angry': tone(300, t, 0.2, 'sawtooth', 0.12, null, 170); break;
      case 'wrong': tone(240, t, 0.1, 'square', 0.1); tone(196, t + 0.1, 0.14, 'square', 0.1); break;
      case 'flip': noise(t, 0.14, 0.2, 4200); break;
      case 'stamp': tone(120, t, 0.16, 'sine', 0.4, null, 60); noise(t, 0.08, 0.25, 800); break;
      case 'trash': noise(t, 0.22, 0.22, 900); break;
      case 'count': tone(880, t, 0.1, 'square', 0.12); break;
      case 'start': [523, 659, 784, 1046].forEach((f, k) => tone(f, t + k * 0.09, 0.15, 'triangle', 0.22)); break;
      case 'win': [523, 659, 784, 1046, 1318].forEach((f, k) => tone(f, t + k * 0.09, 0.22, 'triangle', 0.22)); break;
      case 'lose': [392, 330, 262].forEach((f, k) => tone(f, t + k * 0.15, 0.25, 'triangle', 0.2)); break;
      case 'combo': tone(880, t, 0.06, 'square', 0.08); tone(1175, t + 0.05, 0.08, 'square', 0.08); break;
      case 'item': [660, 880, 1320].forEach((f, k) => tone(f, t + k * 0.06, 0.12, 'sine', 0.22)); break;
    }
  };

  const _ = null;
  const SONGS = {
    title: { bpm: 116, wave: 'triangle',
      mel: [72, _, 76, _, 79, _, 76, _, 74, _, 72, _, 74, 76, _, _, 72, _, 76, _, 79, _, 81, _, 79, _, 76, _, 74, _, 72, _],
      bass: [48, _, 55, _, 48, _, 55, _, 50, _, 57, _, 43, _, 50, _] },
    map: { bpm: 100, wave: 'triangle',
      mel: [67, _, _, 69, 72, _, _, _, 74, _, 72, _, 69, _, _, _, 67, _, _, 69, 72, _, 74, _, 76, _, 74, _, 72, _, _, _],
      bass: [48, _, _, _, 53, _, _, _, 55, _, _, _, 48, _, _, _] },
    market: { bpm: 150, wave: 'triangle',
      mel: [72, 74, 76, _, 79, _, 76, 74, 72, _, 74, _, 76, _, _, _, 79, 81, 79, 76, 74, _, 72, _, 74, 76, 74, 72, 69, _, 72, _],
      bass: [48, _, 55, _, 57, _, 55, _, 53, _, 60, _, 55, _, 50, _] },
    night: { bpm: 150, wave: 'square',
      mel: [69, _, 72, _, 74, 76, _, 74, 72, _, 69, _, 67, _, 69, _, 76, _, 79, 76, 74, _, 72, _, 74, _, 72, 69, 67, _, 69, _],
      bass: [45, _, 52, _, 45, _, 52, _, 43, _, 50, _, 40, _, 47, _] },
    ending: { bpm: 88, wave: 'triangle',
      mel: [72, _, _, _, 76, _, 74, _, 72, _, _, _, 69, _, _, _, 67, _, _, _, 72, _, 76, _, 79, _, _, _, 76, _, _, _],
      bass: [48, _, _, _, 45, _, _, _, 41, _, _, _, 43, _, _, _] },
  };

  A.bgm = function (name, force) {
    A.want = name;
    if (!A.ctx) return;
    if (A.cur === name && !force) return;
    A.stopBgm();
    A.cur = name;
    const song = SONGS[name];
    if (!song) return;
    const stepDur = 60 / song.bpm / 2;
    let step = 0;
    let next = A.ctx.currentTime + 0.1;
    A.timer = setInterval(() => {
      if (!A.ctx || A.ctx.state !== 'running') {
        if (A.ctx) next = A.ctx.currentTime + 0.1;
        return;
      }
      while (next < A.ctx.currentTime + 0.25) {
        const m = song.mel[step % song.mel.length];
        if (m != null) tone(midi(m), next, stepDur * 0.9, song.wave, 0.5, A.bgmG);
        const b = song.bass[step % song.bass.length];
        if (b != null) tone(midi(b), next, stepDur * 1.8, 'sine', 0.7, A.bgmG);
        next += stepDur;
        step++;
      }
    }, 60);
  };
  A.stopBgm = function () {
    if (A.timer) clearInterval(A.timer);
    A.timer = null;
    A.cur = null;
  };
})();
