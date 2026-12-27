# Posten NO Size & Rate (`no-posten-size`) 交接文件

- **產品分類**：`(A)` 類硬法規／硬格式地區限定 App，`data-region="NO"`（Norway）
- **目前版本**：`v001 · Beta`（獨立 Git 本機 `main` 分支已就緒，**尚未建置遠端倉庫**）
- **發布狀態**：**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依 `R181` 單線解耦流程，本對話未執行 `gh repo create` 或 `git push`）
- **語系政策**：Beta 期採雙語 `[nb, en]`（不支援之首選語系自動回退 `en`），`#language` 與 `#share`（`R053` 純個人試算工具）收折於「？」頂端，`#moreApps` 只放「？」底部（`R110`）。轉正式版摘 `Beta` 前須補齊全 18 語系 UI 與 `PERSONA-QA`。

## 一、品質與驗收實績（2026-12-27）

- **獨立唯讀評審團 2.1 最終分數**：**`94 / 100`（PASS，零 P0 / 零 P1）**
  - 第 1 輪 88 分（修正手機標籤 `Thickness (cm)` 截斷、手機 `All Rates` 緊湊雙欄列與 `.fit-cell svg` 變形、桌機 `1280×800` `shRatio` 與 `@media print` 隱藏 `.review-banner[hidden]` 漏印）→ 第 2 輪複驗 **94 / 100** 全綠燈放行。
- **硬防線結果**：
  - `node tools/prepare-preview.mjs`：`Preview v001`，`offline.html` 與 `index.html` 同步。
  - `node --test tools/verify.mjs`：**21 / 21 通過**（含 `LAW_META`、`Date.UTC()` `reviewDue` 檢查、2026 格式制／2025 舊制、Norgespakke Liten/Stor 整數 øre 邊界、維度旋轉不變性、`[nb, en]` 回退、18 語 `directory-names.json`、SW／離線白名單）。
  - `node ..\webapp-kit\tools\stability-lint.mjs . --strict`：**0 error(s), 0 warn(s)**。
  - `node ..\webapp-kit\tools\stability-smoke.mjs no-posten-size`：**8 / 8 gates PASS**。
- **實機無頭截圖量測（隔離 Context，CDP 禁下載）**：
  - 桌機 `1280×800`：`headerHeight=44px`、`scrollHeight=800`、`shRatio=1.00`、無水平溢位。
  - 手機 `390×844`（計算頁）：`headerHeight=44px`、`shRatio=1.10`、無水平溢位。
  - 手機 `390×844`（費率頁）：`headerHeight=44px`、`shRatio=1.43`、無水平溢位。

## 二、法規常數 `LAW_META` 摘要

- `region`: `'NO'`
- `taxYear`: `'2025-2026'`
- `effectiveFrom`: `'2026-02-01'`（Posten 國內 2 kg 以下 Brev 改採純規格／厚度分級）
- `reviewDue`: `'2027-01-01'`（2027 年調價預定日；系統日 ≥ `reviewDue` 時自動顯示低調黃色警示條，仍維持開放試算）
- `authority`: `'Posten Bring Norge'`
- `officialUrl`: `'https://www.posten.no/priser'`

## 三、18 語系公開清單簡介草稿（`R040`，對應 `tools/directory-names.json`）

- `en`: Check Posten Bring Norway domestic Brev thickness tiers and Norgespakke Liten/Stor dimensions and 2025–2026 rates offline.
- `zh-TW`: 離線試算挪威 Posten 國內信件規格厚度分級與 Norgespakke Liten／Stor 包裹尺寸及 2025–2026 費率。
- `zh-CN`: 离线试算挪威 Posten 国内信件规格厚度分级与 Norgespakke Liten／Stor 包裹尺寸及 2025–2026 费率。
- `ja`: ノルウェー Posten 国内郵便のサイズ・厚さ区分と Norgespakke Liten／Stor の 2025–2026 年料金をオフライン試算。
- `ko`: 노르웨이 Posten 국내 우편 규격·두께 등급과 Norgespakke Liten/Stor 소포 크기 및 2025–2026 요금을 오프라인으로 계산합니다.
- `es`: Calcula sin conexión las tarifas nacionales 2025–2026, dimensiones y grosor de cartas Brev y paquetes Norgespakke de Posten Noruega.
- `pt`: Calcule offline dimensões, espessura e tarifas domésticas 2025–2026 de cartas Brev e encomendas Norgespakke da Posten Noruega.
- `fr`: Calculez hors ligne les dimensions, épaisseurs et tarifs nationaux 2025–2026 des lettres Brev et colis Norgespakke de Posten Norvège.
- `de`: Berechne offline Maße, Stärken und Inlandstarife 2025–2026 für Posten-Norwegen-Briefe (Brev) und Norgespakke Liten/Stor.
- `it`: Calcola offline dimensioni, spessore e tariffe nazionali 2025–2026 per lettere Brev e pacchi Norgespakke di Posten Norvegia.
- `ru`: Офлайн-расчёт габаритов, толщины и внутренних тарифов 2025–2026 для писем Brev и посылок Norgespakke Posten Норвегии.
- `tr`: Norveç Posten yurt içi mektup (Brev) kalınlık kademeleri ve Norgespakke Liten/Stor boyut ile 2025–2026 ücretlerini çevrimdışı hesaplayın.
- `ar`: احسب دون إنترنت مقاسات وسمك رسائل Brev وطرود Norgespakke المحلية وأسعار Posten النرويج لعام 2025–2026.
- `hi`: नॉर्वे Posten घरेलू पत्र (Brev) मोटाई श्रेणियों और Norgespakke Liten/Stor के आकार व 2025–2026 शुल्क की ऑफ़लाइन गणना करें।
- `bn`: নরওয়ে Posten অভ্যন্তরীণ চিঠি (Brev) পুরুত্ব স্তর ও Norgespakke Liten/Stor-এর মাপ এবং ২০২৫–২০২৬ মাশুল অফলাইনে হিসাব করুন।
- `id`: Hitung ukuran, ketebalan surat Brev, dan tarif domestik Norgespakke Posten Norwegia 2025–2026 secara luring.
- `vi`: Tính ngoại tuyến kích thước, độ dày thư Brev và cước nội địa Norgespakke của Posten Na Uy giai đoạn 2025–2026.
- `th`: คำนวณขนาด ความหนา และค่าส่งจดหมาย Brev กับพัสดุ Norgespakke ภายในประเทศนอร์เวย์ของ Posten ปี 2025–2026 แบบออฟไลน์

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T16:14:34.329Z
- **GitHub 儲存庫**：https://github.com/peterkuo/no-posten-size（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/no-posten-size/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs no-posten-size --sync --queue` 投遞至 `webApps` 待合批收錄。
