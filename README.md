# 慢半拍茶鋪

寫實 3D 手搖飲店模擬遊戲。早上看天氣進貨，白天照單做飲料，下班後看帳本、研發自己的菜單。倒的順序會影響分層和暈染，搖過就混勻。

**線上玩：https://eritung.github.io/slowbeat-tea-shop/**

## 檔案

| 檔案 | 內容 |
|---|---|
| `index.html` | 頁面和樣式 |
| `vessel.js` | 杯子、分層液體、冰塊、珍珠的畫面與物理 |
| `game.js` | 場景、點單、操作、聲音、開店經營 |
| `days.js` | 每天早上三選一的狀況卡、開店活動 |
| `folks.js` | 奧客和機器人阿快 |
| `bgm.js` | 背景音樂，即時合成 |
| `load-*.jpg` | 載入畫面，從遊戲場景拍的 |
| `cloud.js` | 進站數、遊玩紀錄、排行榜、雲端存檔、意見回饋 |
| `config.js` | Supabase 網址和公開金鑰 |
| `schema.sql` | 資料庫設定 |

沒有建置步驟，3D 用 [Three.js](https://threejs.org/) r160，從 CDN 載入。

## 在自己電腦上執行

```
python3 -m http.server 8000
```

打開 http://localhost:8000 。

## 接上 Supabase

1. 在 Supabase 開一個新專案。
2. 打開 SQL Editor，貼上 `schema.sql` 全部內容，執行。
3. 把專案的 Project URL 和 publishable（或 anon）金鑰填進 `config.js`。

`config.js` 只能放公開金鑰，**不要放 secret 或 service_role 金鑰**。資料表都有上鎖，玩家只能透過函式寫入，讀不到別人的存檔和意見。

留空時遊戲照常可玩，只是沒有雲端功能。

### 看資料

在 Supabase 的 Table Editor：

- `tea_daily_stats`：每天的進站數、人數、開店次數
- `tea_feedback`：玩家意見
- `tea_scores`：排行榜紀錄

排行榜的分數由玩家的瀏覽器送出，資料庫會擋掉不合理的數字，但無法完全防止作弊。
