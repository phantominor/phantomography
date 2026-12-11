// scripts/pull-nejm.mjs
// 把 NEJM Resident Briefing 從 phantomajor 行事曆的隨手記（Gmail 由 Apps Script 自動送進去）存成
// temp/nejm-briefing/<寄信日 YYYY-MM-DD>.md，給 /weekly 當題材（藍圖 blueprints/weekly_v5.md §2）。
// 只讀不刪：信件留在行事曆收件匣，由 phantomajor 的 /quest 照常略過刪除。
// 用法：npm run pull-nejm（/weekly 在本機做或「補齊周報」時先跑；/quest 刪信前也會跑）。
// 需要 ../phantomajor/frontend/.env.local 的 NEXT_PUBLIC_SUPABASE_URL、NEXT_PUBLIC_SUPABASE_ANON_KEY、PHANTOMAJOR_SYNC_SECRET
// （同一個 Supabase 專案；讀取走 x_quests_export，見 phantomajor backend/supabase/quest/quests_06_inbox_sync.sql）。

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.resolve(ROOT, '..', 'temp', 'nejm-briefing');
const MAJOR_ENV = path.resolve(ROOT, '..', '..', 'phantomajor', 'frontend', '.env.local');
const SENDER = 'resebulletin@n.nejm.org';

if (!fs.existsSync(MAJOR_ENV)) {
  console.error(`[pull-nejm] 找不到 ${MAJOR_ENV}：這個指令只能在有 phantomajor 的本機跑`);
  process.exit(1);
}
process.loadEnvFile(MAJOR_ENV);
const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey } = process.env;
const secret = process.env.PHANTOMAJOR_SYNC_SECRET || process.env.CONNECTIONS_SYNC_SECRET;
if (!url || !anonKey || !secret) {
  console.error('[pull-nejm] phantomajor 的 .env.local 缺少 NEXT_PUBLIC_SUPABASE_URL、NEXT_PUBLIC_SUPABASE_ANON_KEY 或 PHANTOMAJOR_SYNC_SECRET');
  process.exit(1);
}

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = new Date();

const res = await fetch(`${url}/rest/v1/rpc/x_quests_export`, {
  method: 'POST',
  headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
  // 只要收件匣；任務的日期範圍給最小
  body: JSON.stringify({ p_secret: secret, p_from: ymd(today), p_to: ymd(today) }),
});
const text = await res.text();
if (!res.ok) {
  console.error(`[pull-nejm] 讀取失敗：${text.slice(0, 300)}`);
  process.exit(1);
}
const { inbox = [] } = JSON.parse(text);

// 網址一律拿掉：NEJM 的追蹤連結帶個人登入碼（ssotoken），不能進版控
// 收件人的 email 也拿掉（頁尾有「This email was sent to …」）
const scrub = (s) => s
  .replace(/\(\s*https?:\/\/[^)]*\)/g, '')
  .replace(/https?:\/\/\S+/g, '')
  .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '')
  .replace(/&raquo;/g, '»')
  .split('\n').map((l) => l.replace(/[\s\u00a0\u200b-\u200d\ufeff]+$/g, '').replace(/^[\s\u00a0\u200b-\u200d\ufeff]+/g, '')).join('\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

// 信頭（含收件人姓名、廣告）只留「Resident Briefing」標題之後；徵才、訂閱廣告、頁尾都不留
const HEADER = /^Resident Briefing$/m;
const FOOTER = /(^Physician Jobs$|^SPECIAL OFFER$|^FOLLOW US$|This email was sent to|To ensure you always receive|Unsubscribe from this alert|860 Winter Street|Copyright \(c\))/im;
const DROP = /^(ADVERTISEMENT|SUBSCRIBE|View in browser|The New England Journal of Medicine)$/;

fs.mkdirSync(OUT, { recursive: true });
let saved = 0;
for (const item of inbox) {
  const body = String(item.body || '');
  if (!body.startsWith('【Gmail】') || !body.includes(SENDER)) continue;
  const lines = body.split('\n');
  const subject = lines[0].replace('【Gmail】', '').trim();
  const time = (lines.find((l) => l.startsWith('時間：')) || '').replace('時間：', '').trim(); // yyyy/MM/dd HH:mm（台北）
  const date = time.slice(0, 10).replace(/\//g, '-');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;

  const start = lines.findIndex((l) => l.trim() === '');
  let content = scrub(lines.slice(start + 1).join('\n'));
  const head = content.search(HEADER);
  if (head >= 0) content = content.slice(head).replace(HEADER, '').trim();
  const cut = content.search(FOOTER);
  if (cut > 0) content = content.slice(0, cut).trim();
  content = content.split('\n').filter((l) => !DROP.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const htmlOnly = /does not support HTML/i.test(content);

  const file = path.join(OUT, `${date}.md`);
  const out = [
    '---',
    `subject: ${JSON.stringify(subject)}`,
    `sent: ${JSON.stringify(time)}`,
    'used_in: ""',
    '---',
    '',
    htmlOnly || !content
      ? '（這封只收到主旨：Apps Script 還沒改成 HTML 轉文字，或是改版前進來的信。主旨的「/」分隔各篇文章標題。）'
      : content,
    '',
  ].join('\n');

  // 已經有完整內文的檔案（例如 backfillNejm 之後）就不要用只有主旨的版本覆蓋；used_in 保留
  if (fs.existsSync(file)) {
    const old = fs.readFileSync(file, 'utf8');
    if (out.includes('這封只收到主旨') && !old.includes('這封只收到主旨')) continue;
    const used = old.match(/^used_in: (.*)$/m);
    fs.writeFileSync(file, used ? out.replace('used_in: ""', `used_in: ${used[1]}`) : out);
  } else {
    fs.writeFileSync(file, out);
  }
  saved += 1;
  console.log(`[pull-nejm] ${date}  ${subject}${htmlOnly ? '（只有主旨）' : ''}`);
}
console.log(`[pull-nejm] 收件匣 ${inbox.length} 則，存下 NEJM Resident Briefing ${saved} 封 → temp/nejm-briefing/`);
