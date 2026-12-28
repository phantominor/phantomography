# CLAUDE.md

本檔為 phantomography 專案根目錄總覽文件，提供 Claude Code 在此 repo 工作時的架構與慣例說明。

## 專案是什麼

phantomography 是 [phantominor](https://github.com/phantominor/phantominor)（"Phantom's Haven"）的醫學筆記系統。原本規劃放在 phantominor 的 `pages/m`（M for Medicine），改成獨立專案：phantominor 首頁 A–Z 導覽的 `M` 按鈕直接外連到本站。

姊妹專案 [phantomajor](https://github.com/phantominor/phantomajor) 是同樣模式（從 phantominor 拆出、共用 Supabase），架構與慣例可以參考它。

**目前狀態**：設計藍圖見 `frontend/blueprints/notes-system_v4.md`（最新版）（資訊架構、內容語法、視覺規範、分期都以藍圖為準）；醫學周報另見 `frontend/blueprints/weekly_v6.md`（最新完整規格，產出、補齊、合併都在 Claude Duet 跑；檔案與期別規則在 v1）。第一期的版面與渲染流程已完成；諸病微精 33 頁匯入自同學的 TWMLE 筆記（經同意，每頁 frontmatter 的 `credit` 註明出處），其他分類尚未撰寫；樣式樣張在 `/style`。純靜態網站、無登入、無資料庫，所有新增都在本地與 Claude 協作完成。

## 開發指令

```bash
cd frontend
npm run dev      # 本機開發伺服器 (next dev)
npm run build    # 正式建置 (next build)
npm run start    # 啟動建置後的伺服器
npm run lint     # next lint
```

- 沒有測試指令/測試框架。
- `predev`/`prebuild` 會先跑 `scripts/build-search-index.mjs` 產生搜尋索引 `public/search/index.<內容雜湊>.json`，檔名寫進 `lib/searchIndexFile.json` 給 SearchBox 匯入（兩者都不進版控；索引檔在 `next.config.js` 設長期快取）；dev 中改了內容要重開 dev server 索引才會更新。`prebuild` 另外跑 `scripts/build-sitemap.mjs` 產生 `public/sitemap.xml` 與 `robots.txt`（同樣不進版控，`noindex`/`draft` 頁不列入）。
- 環境變數在 `frontend/.env.local`（不進版控）：`NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`——跟 phantominor 是**同一個 Supabase 專案**，數值直接沿用。
- 部署在 Vercel（預期網址 `https://phantomography.vercel.app`，phantominor 首頁 M 按鈕連的就是這個網址；若實際網域不同，記得回頭改 phantominor 的 `frontend/pages/index.js`）。之後若加入 Google OAuth 登入，要到 Supabase Dashboard → Authentication → URL Configuration → Redirect URLs 加上本站網域。
- SQL 遷移檔（`backend/supabase/**/*.sql`）**沒有自動執行機制**，是純粹的變更歷史記錄，要套用必須手動貼到 Supabase SQL Editor 執行。命名慣例：`backend/supabase/<子系統>/<子系統>_<序號>_<說明>.sql`。新表建議用 `m_` 前綴，延續 phantominor「M = Medicine」的字母對應，避免跟同一個 Supabase 專案裡其他站的表撞名。

## 整體架構

```
/
├── backend/supabase/     # 純 SQL 遷移歷史，無後端服務
├── frontend/              # 唯一的可執行專案：Next.js 15 (Pages Router) + React 19
│   ├── content/           # 所有筆記 Markdown；路徑去掉 .md 就是網址（index.md 對應資料夾本身）
│   ├── lib/content.js     # 掃描 content/、建立索引（標題、aliases、標題錨點）
│   ├── lib/markdown/      # unified 渲染流程：wiki-link、自訂區塊、標題編號、表格/圖片處理
│   ├── data/nav.js        # 上方分頁與左側導覽結構（尚未建立的頁面顯示灰字）
│   ├── components/layout/ # 全站版面（三欄、目錄、深色模式）
│   └── blueprints/        # 設計藍圖，版本化（<name>_v<N>.md）
├── MANUAL.md            # 使用者本人的操作手冊（指令、說法、操作步驟）；新增或改變使用者可用的操作時同步更新
├── TODO.md              # 待辦清單（完成就刪，記錄寫進 UPDATE.md）
├── .claude/skills/ingest/ # /ingest：inbox → 逐篇筆記 → 整合提案的完整流程
├── .claude/skills/relink/ # /relink：定期全站掃描、補上各頁之間的 wiki-link
├── .claude/skills/weekly/ # /weekly：產出一期醫學周報
├── inbox/                 # 使用者丟進來待整理的原始筆記，不進版控（只有 _template.md 進版控，不可刪）
├── temp/                  # 草稿，非程式碼；temp/proposals/ 是等使用者回覆的整合提案
└── trash/                 # 廢棄但保留備查的舊檔
```

- 路徑別名：`@/*` → `frontend/`。
- 樣式：純 CSS Modules，不用 Tailwind；tokens 在 `styles/variables/base.css`（黑白灰，比照 TWMLE，含深色模式；不再沿用 phantominor 的暖棕色）。筆記內文是 `dangerouslySetInnerHTML` 產生的，樣式集中在全域的 `styles/note.css`（`.note` 底下）。
- 建置時 console 會列出失效連結與找不到的來源，新增內容後要看一下。
- 流程圖：內文寫 ```mermaid 圖標題 區塊（圖標題會顯示在圖上方，也會進搜尋索引；`lib/markdown/rehypeElements.js` 轉成占位元素，`lib/mermaid.js` 在瀏覽器端繪製）。可用的共用節點樣式：`:::danger`（緊急）、`:::key`（結論）、`:::start`（起點）；判斷節點用六角形 `{{"…？"}}`，同一層盡量不超過 4 個節點。標籤裡的 `<`、`>` 要寫成 `#60;`、`#62;`。要在多頁出現的流程圖（例如單一疾病的處置流程）存成 `content/_charts/<id>.mmd`（第一行 `%% title: 圖標題`），內文用 `::chart{id="<id>"}` 嵌入；從症狀出發的檢查流程只放在病患主訴，其他頁用連結。
- 逆連結：建置時由 `lib/content.js` 的 `buildBacklinks` 掃描全站跨頁、指到段落的 wiki-link，被連到的標題旁自動出現來源清單，不用手動維護。
- 一詞多連（藍圖 v4 §4.5）：
  - 治療處置、檢查檢驗、臨床技能頁在 frontmatter 寫 `autolink: { 標題: [詞…] }`（`_page` 表示整頁），全站內文提到這些詞時建置自動連過去（`lib/markdown/remarkAutoLink.js`，每個 h2 只連第一次，虛線底線樣式）。
  - 點連結時，預覽面板依相關段落自動產生頁籤（`lib/pageProps.js` 的 `relatedTabs`）。
  - 寫新的專論頁要記得登記 autolink 詞（藥名含商品名與學名、檢查名）；藥名、檢查名不再手動加「詳見」，「詳見」只留給沒有明確詞彙的主題延伸。
- 藥名：台灣常用商品名稱呼的藥寫商品名、括號內寫學名，例如 Tazocin（Piperacillin-tazobactam）；不常用的只寫學名。
- 跨頁連結：不預先留指向尚未建立頁面的連結；完成一個分類、開始新分類之前、或逐篇筆記新增約 10 篇時，主動問使用者要不要跑 `/relink` 全站讀一次補連結（`.claude/skills/relink/SKILL.md`）。沒有直接提到詞彙的獨立討論也可以在段落末尾加一行「詳見 [[…]]」；太瑣碎、不整合進知識頁的內容留在逐篇筆記，從知識頁用「詳見」連出去。
- 總覽頁卡片：`::cards`（或 `::cards{of="<導覽區>"}`）依 `data/nav.js` 產生下一層卡片；描述取各頁 frontmatter 的 `description`，圖示取 `nav.js` 的 `icon`（對應 `lib/markdown/icons.js` 的 `CARD_ICONS`）。
- 逐篇筆記：`content/journal/<YYYY>/<YYYYMMDD>-<slug>.md`，列表（`::journal`，含標籤篩選）與左側導覽依 frontmatter `date` 自動產生（`lib/journal.js`），不用改 `nav.js`；標籤只用 `data/tags.js` 的兩份固定清單（科別取自 `nav.js` 頁名、性質是固定幾個），主題詞不當標籤，清單外的標籤建置時會警告；頁尾「已整合至」由建置時掃描全站 `:::source{from="<檔名>"}` 產生。Claude 依速記補寫的內容包 `:::supplement`。
- 醫學周報：`content/weekly/<YYYY>/<YYYY>-w<WW>.md`，期別與涵蓋期間一律用 `scripts/weekly-period.mjs` 算（台北時間）；h2 是固定分段（`lib/weekly.js` 的 `WEEKLY_KINDS`，沒內容的不寫），每則消息包 `:::news{subjects="…" evidence="…" source="…" date="…" url="…"}`，內容依序是導言、`:::background` 背景知識、h4 小標分段的說明文、出處；每期一則對話寫成 `:::dialogue`（每段「**角色**：台詞」，第一個角色靠左）；`evidence` 只用 `EVIDENCE_LEVELS`、`subjects` 只用科別清單。**不經使用者審核**：Claude 依 weekly_v6 直接寫成正式檔、build 檢查、直接改相關知識頁、commit，使用者讀完再提意見；未完事件記在 `temp/weekly-followups.md`，下期追。列表 `::weekly`、左側導覽自動產生。每則都要讀過原始來源才寫，流程見 `.claude/skills/weekly/SKILL.md`。
- 圖片：寫 `![說明](media/… "說明 | 作者，授權，來源 | 網址")`，段落裡只有一張圖會轉成 `<figure>`，第二、三段變成圖說下方的小字出處連結（`lib/markdown/rehypeElements.js`）。需要看外觀才記得住的知識點，Claude 主動找開放授權圖：
  - 用 `scripts/fetch-image.mjs` 找圖與下載（轉 WebP、長邊 1200 px，存 `public/media/<來源>/<slug>.webp`），各指令說明在檔案開頭。來源依序：
    - Wikimedia Commons（`search`/`get`）：第一優先，臨床照片、示意圖、切片、影像、心電圖都有。
    - Open-i（`openi`）：PubMed Central 論文的病例照片、影像、心電圖、病理；授權逐篇由 Europe PMC 查，多為 CC BY 或 CC BY-NC(-ND)；常是多格拼圖，ND 的不能只截其中一格。
    - Openverse（`openverse`）：彙整 Flickr、Wellcome Collection、博物館等開放圖庫。
    - DermNet（皮膚，CC BY-NC-ND 3.0，浮水印低解析圖，出處寫 DermNet 並附原頁連結）、LITFL ECG Library（心電圖，CC BY-NC-SA 4.0）：用 `url` 下載。
    - 不用：Radiopaedia（擋自動化存取；使用者自己存下來的圖可以用，出處照其 CC BY-NC-SA 3.0 格式寫）、EyeRounds（保留所有權利）；也不偽裝瀏覽器繞過任何網站的阻擋。
  - 授權：公眾領域、CC0 與各種 CC 都可用（本站確定永不商業化，NC 可用）；**ND（禁止改作）只能整張縮放轉檔，不能裁切**（腳本會擋）。
  - 放進頁面前一定先看過圖（內容正確、清楚、不過度血腥）；病人臉部等可辨識特徵盡量避開或裁掉。
  - 使用者手邊有好圖，或指定要圖的地方，再由使用者提供。
- `lib/supabase.js`：Supabase browser client 單例，目前沒有使用。

## 校閱批註

使用者校閱頁面時，直接在 .md 檔要改的那一行行尾寫 HTML 註解 `<!-- 改：… -->`（新增、刪除、修改、提問都可以），累積一批後說「處理批註」。

- Claude 用 `grep -rn "<!--" frontend/content` 找出全部批註，逐條照辦（提問就回答，必要時一併改內容），處理完把該批註刪掉；有疑問的先留著並在回覆中列出。
- `lib/markdown/remarkAnnotations.js` 在建置時把註解從輸出移除（網頁與 HTML 原始碼都看不到），並在 console 列出「未處理批註」與行號；搜尋索引也會略過（`scripts/build-search-index.mjs`）。
- 寫在行尾最安全；獨立一行時，條列中要縮排、不要插在表格列之間（會切斷表格）。

## 新增逐篇筆記（/ingest）

使用者平常在 phantomajor 的 `/m/inbox` 用表單記筆記（可附照片，暫存在 Supabase），也可以照 `inbox/_template.md` 直接放檔案進 `inbox/`，然後說 `/ingest`。完整步驟見 `.claude/skills/ingest/SKILL.md`。重點：

- 第一步跑 `npm run pull-inbox`（`scripts/pull-inbox.mjs`）：用 `.env.local` 的 `M_INGEST_SECRET` 呼叫 phantomajor 的密語函式，把收件匣寫成 inbox 檔（照片存同名資料夾），寫入成功才從 Supabase 刪除。設計見 phantomajor 的 `frontend/blueprints/m/m_v1.md`。
- 照片用 `scripts/process-photo.mjs` 裁切、轉 WebP（長邊 1600 px）存進 `public/media/journal/<YYYY>/`，依 `[圖 N]` 標記放進筆記；病人可辨識資訊裁掉或不用。

- 收件匣與範本的筆記不分區，速記、重點、查閱資料、心得由 Claude 分辨；整理成逐篇筆記（前三種內容條列、心得寫敘述文、補寫內容包 `:::supplement`）；心得先寫在提案檔，使用者確認後才放進筆記。標籤由 Claude 從 `data/tags.js` 的清單挑（科別 1–2 個、性質 0–2 個），要新增性質先問使用者。
- 要改哪些知識頁寫成提案檔 `temp/proposals/<檔名>.md`，等使用者回覆才改；套用後刪提案檔。
- 使用者確認逐篇筆記後，刪除 inbox 原檔。
- 去識別化只針對病人（姓名、病歷號、可辨識特徵與影像）；講者、地點、醫院可以公開。
- **每次對話開始時先看 `temp/proposals/`，有未回覆的提案就提醒使用者回答**（回覆結尾的「待辦提醒」也要放在最前面）。

## 開發規則

沿用 phantominor 的開發規則（見 phantominor 的 CLAUDE.md「開發規則」）：

1. 只做被要求的事、手術式修改、不順手重構。
2. **每次異動都要記錄進 `UPDATE.md`**：最上方（`<!-- UPDATE.md -->` 之後）依 `[YYYY/MM/DD]` + `- **標題**: 簡述` 格式倒序補一筆；第二層以下細項不用粗體，全文不用斜體。
3. 設計藍圖放 `frontend/blueprints/`，有實質進展就新增 `_v(N+1).md`，不覆寫舊版。
4. 日期邏輯一律用本地時間拼字串，不要用 `toISOString()` 取日期部分（UTC+8 時區地雷）。
5. **待辦清單在根目錄 `TODO.md`**：依主題分段，每項標 🔴 緊急且重要、🟡 重要但不緊急、⚪ 一般。每次對話回覆的最後面都要附上「待辦提醒」（回覆前先讀最新內容），格式固定（五個網站共用）：

   ```
   待辦提醒
   🔴 緊急且重要
   - 子系統｜事項（期限）
   🟡 重要但不緊急
   - 子系統｜事項
   ⚪ 一般：N 項
   ```

   🔴、🟡 逐條列「子系統｜事項（期限）」，沒有期限就不加括號，各最多 5 條，超過寫「另有 N 項」；⚪ 只寫「⚪ 一般：N 項」，不逐條列、不要整份貼出。`temp/proposals/` 有未回覆的提案時放在提醒的最前面。完成就從 `TODO.md` 刪掉，新的待辦放進對應段落並標上級別。
