# Posten NO Size & Rate (`no-posten-size`) 專案知識庫

## 一、🎯 願景、憲法與真人原話（神聖不可動）

- **最高原則（真人原話，2026-12-27）**：「真人比評審團更貴。減少真人的介入」——出廠前須在 AI 內部完成「硬防線全綠 ⇄ 獨立唯讀評審團 2.1 雙端截圖閉環（≥ 90 分且零 P0/P1）」。
- **定位**：`(A)` 類挪威地區限定離線工具（`data-region="NO"`），解決挪威 Posten Bring 國內寄件最常見痛點——信件厚度／尺寸門檻判斷，以及何時改用追蹤包裹 *Norgespakke™ liten* 反而比無追蹤 *Ekstra stort pluss* 更省錢。
- **語系與隱私憲法**：Beta 期僅提供 `[nb, en]` 雙語，不支援語系回退 `en`；零外部 CDN、零上傳、設定僅存本機 `localStorage`。

## 二、💡 給人看的技術真相與決策依據

- **2026 年 2 月 1 日 Posten Brev 重大改制**：Posten 將 2 kg 以下國內信件（Brev）由「重量級距」全面改為「實體規格／厚度分級」（Lite 0.5 cm 28 kr、Stort 2 cm 46 kr、Ekstra stort 7 cm 69 kr、Ekstra stort pluss 99 kr）。為兼顧使用者查舊帳或對照舊郵票，將 **2026 規格制設為預設**，並把 **2025 舊制（20g–2 kg × 2cm/7cm）收折於「通道、附加項與費率期間」`<details>` 內**。
- **「Norgespakke liten 反而比信件便宜」陷阱**：`30×22×10 cm`、重量 `≤ 2 kg` 若寄 *Ekstra stort pluss* 無追蹤要 99 kr（且須臨櫃），改寄 *Norgespakke™ liten*（≤ 35×25×12 cm、≤ 5 kg）線上只要 76 kr 且含追蹤與最高 2,500 kr 理賠。`calc.js` 主動計算並於 Hero 區提示此差價（`litenBeatsBrevPluss`）。
- **尺寸自動排序**：使用者輸入長寬高順序常不固定，`normalizeInput` 一律將三維由大到小排序（`L ≥ W ≥ T`），確保盒體旋轉可放入時不被誤判超尺碼。

## 三、⭐ 核心決策與踩坑解法

- **整數 øre 運算**：所有費率與附加費（`+9 kr` 自家信箱取件、`+205 kr` 捲筒/超尺碼處理費、`+111 kr` 貨到付款）一律以整數 øre（`100 øre = 1 NOK`）計算，消除浮點尾差。
- **R161 `@media screen` 限縮 `[hidden]` 與列印防護**：僅將 `[hidden] { display: none !important; }` 放 `@media screen` 會讓 `.review-banner { display: flex }` 在 `@media print` 覆寫瀏覽器原生 `[hidden]`；必須在 `@media print` 明列 `.review-banner[hidden], #heroTrackedAlt[hidden], #heroTip[hidden], #printMetaLine:empty { display: none !important }`。
- **手機表格雙欄列轉置**：`390px` 寬度下四欄表格易折成 4–5 行並壓扁 `.fit-cell svg`；在 `@media (max-width: 600px)` 隱藏 `thead` 改以 CSS Grid 兩欄卡片列呈現並設 `.fit-cell svg { flex: 0 0 auto }`，使 `shRatio` 壓至 `1.43`。

## 四、📥 近期收件區

- `v001 · Beta`（2026-12-27）：完成初版建置與評審團 2.1（94/100）複驗放行；待 GH 發布員建立遠端倉、啟用 Pages 與投遞公開清單。摘 Beta 轉正式版時須補齊 18 語 UI 並執行 `PERSONA-QA`。
