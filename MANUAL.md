# 操作手冊

我可以直接用的指令與操作。新增操作時 Claude 會同步更新。

## 筆記整理：/ingest

- 記筆記（三選一）：
    - phantomajor 的 `/m/inbox` 表單，可附照片。
    - 複製 `inbox/_template.md`，照範本填寫，範本本身不要改。
    - 直接把筆記貼在對話裡。
- 流程：
    - 說 `/ingest` → Claude 整理成逐篇筆記 → 我看過，說沒問題
    - Claude 寫提案檔（`temp/proposals/`）→ 我留下要的、刪掉不要的、在項目下方寫意見 → 說「套用提案」

## 校閱：批註

- 流程：
    - 在 .md 要改的那一行行尾寫 `<!-- 改：… -->` → 累積一批 → 說「處理批註」
- 不要把批註寫在表格的兩列之間，會把表格切斷。
- 只改一處：在 VS Code 選取那段文字 → 直接說要怎麼改。
- 一頁看完 → 跟 Claude 說 → 標成已校閱。

## 補連結：/relink

- 說 `/relink` → Claude 全站補上各頁之間的連結。
- 時機到了 Claude 會主動問我要不要跑。

## 醫學周報

全部在 Claude Duet 的 phantomography 頻道跑，不用開本機。

- 自動產出：每週一早上 06:47（台北）頻道排程產出上一週的周報 → GitHub 出現 `weekly/<期別>` 的 PR → 頻道貼一則回報（PR 連結、各分段則數、頭條、讀不到的來源）。
- NEJM 住院醫師精選：排程直接用 Gmail 讀 NEJM Resident Briefing 的信，寫進當期，不用另外存檔。
- 論壇熱議：Duet 讀不到 PTT，想收哪篇就把文章連結或內容貼到頻道，說「收進周報」。
- 讓周報上線：在頻道說「合併周報」→ Claude 把所有還沒合併的周報 PR 由舊到新合併、解衝突、build 檢查，確認網站上看得到每一期再回報。
    - 也可以自己在 GitHub 的 Pull requests → 點進 `weekly/<期別>` → Merge pull request → Confirm merge。
- 合併前想補：在頻道說「補齊周報」→ Claude 重查 PR 說明裡讀不到的來源、補沒寫到的 NEJM 住院醫師精選和漏掉的大眾健康新聞。
- 手動做一期：在頻道說「做周報」或 `/weekly`。
- 對周報有意見：直接在頻道說，或用批註。
- 週一沒看到 PR：在頻道問一聲，Claude 會查排程的執行紀錄、需要的話直接補做。

## 上線與預覽

- 讓網站更新：
    - Claude 改完並 commit → 我跑 `git push` → Vercel 自動部署
- 本機預覽：在 `frontend` 資料夾跑 `npm run dev`。

## 記錄檔

- `TODO.md`：待辦清單。
- `UPDATE.md`：異動記錄。
- `temp/proposals/`：等我回覆的提案。
