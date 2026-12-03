# 香腸富翁

從北投市場出發、逆時針環島擺攤賣噴水香腸的限時料理經營網頁遊戲（一人遊玩單機版）。

## 怎麼開始玩

- **最簡單**：直接雙擊 `index.html`，用電腦或手機的 Chrome、Edge、Safari、Firefox 開啟。不需安裝、不需網路。
- 進度會自動存在瀏覽器裡（`localStorage`）。換瀏覽器或換電腦前，請到「設定 → 匯出存檔」下載 JSON，到另一台再「匯入存檔」。
- 無痕模式可能無法自動存檔，畫面會提醒你先匯出。

## 開發者工具（測試用）

網址後面加上 `?dev=1`（例如 `index.html?dev=1`），棋盤左下角會出現 DEV 按鈕，可加錢、直接通關目前市場或縣市、開啟番外篇。正式發布時不要附上這個參數。

## 檔案

| 路徑 | 內容 |
| --- | --- |
| `index.html` | 唯一頁面入口 |
| `css/` | `base.css` 色彩與基本設定、`components.css` 共用元件、`screens.css` 各畫面、`stall.css` 營業畫面 |
| `js/data/` | 路線與市場（`route.js`）、菜單與價格（`recipes.js`）、夥伴（`partners.js`）、關卡產生器（`levels.js`）、劇情（`stories.js`） |
| `js/game/` | 主迴圈（`loop.js`）、營業邏輯（`session.js`）、營業畫面（`view.js`） |
| `js/ui/` | 共用介面（`common.js`）、各畫面（`screens.js`） |
| `js/art.js`、`js/audio.js` | SVG 角色與 Web Audio 音效，不需外部素材 |
| `js/state.js`、`js/main.js` | 存檔與啟動 |

規格文件：[遊玩說明書](../遊玩說明書.md)、[UIUX](../UIUX.md)、[網頁操作說明書](../網頁操作說明書.md)、[工作說明書](../task.md)。
