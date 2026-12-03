/* 啟動：讀檔、套用設定、版面縮放、音訊解鎖、全域按鍵 */
(function () {
  'use strict';
  const U = ST.ui;

  ST.applySettings = function () {
    const st = ST.state.save.settings;
    const stage = ST.$('#stage');
    stage.classList.toggle('big-text', !!st.bigText);
    stage.classList.toggle('reduced', !!st.reducedMotion);
    ST.audio.setVolume(st.bgm, st.sfx);
  };

  function boot() {
    ST.state.load();
    ST.applySettings();
    U.layout();
    window.addEventListener('resize', U.layout);
    window.addEventListener('orientationchange', () => setTimeout(U.layout, 200));

    // 瀏覽器規定：第一次互動後才能播放聲音
    const unlock = () => ST.audio.unlock();
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('keydown', unlock, true);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        ST.emit('hidden');
        ST.audio.suspend();
      } else ST.audio.resume();
    });
    document.addEventListener('contextmenu', (e) => {
      if (!e.target.closest('textarea, input')) e.preventDefault();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const m = U.topModal();
      if (m && m.closable) {
        e.preventDefault();
        m.close();
      }
    });
    ST.on('storageFail', () => U.toast('⚠️ 無法自動存檔（可能是無痕模式），請到設定「匯出存檔」保存進度', 5000));

    U.go('title');

    if (ST.state.corrupt) {
      setTimeout(async () => {
        if (ST.state.hasBackup() && (await U.confirm('存檔讀取失敗，要從備份還原嗎？', '從備份還原', '重新開始'))) {
          if (ST.state.restoreBackup()) {
            U.toast('已從備份還原');
            U.go('title');
            return;
          }
          U.toast('備份也無法讀取，已重新開始');
        }
        ST.state.reset();
        U.go('title');
      }, 300);
    } else if (!ST.state.storageOK) {
      setTimeout(() => U.toast('⚠️ 這個瀏覽器無法自動存檔，離開前請到設定「匯出存檔」', 5000), 600);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
