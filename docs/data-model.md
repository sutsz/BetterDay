# 地瓜卡 資料模型

App 名稱：地瓜卡 – Habit Stamp Card（原名 BetterDay，程式裡的儲存欄位仍以 `bd:` 開頭）。

後端資料欄位的定義。可執行的資料庫結構在 [db/schema.sql](../db/schema.sql)（PostgreSQL）。

目前網站還沒有後端。前端把同樣欄位的資料存在瀏覽器的 localStorage，對照表在本文件最後。接上後端時，照這份結構同步即可。

## 總覽

```
users ─┬─ auth_identities      登入方式（Apple / Google / LINE / Email）
       ├─ body_measurements    身高、體重、體脂的歷次紀錄
       ├─ plans ─── diet_preferences   目標計畫與想改善的飲食習慣
       ├─ habits ─── week_habits ─── stamps   習慣、每週目標、每一次蓋章
       ├─ daily_weights        每天的晨重（一天一筆）
       ├─ weekly_weights       每週平均晨重（由每天的晨重自動算）
       ├─ shopping_items       採買清單
       └─ symptom_notes        食物與症狀紀錄
```

時間規則：一週從台北時間週一開始。所有「週」都用該週週一的日期（`week_start`）表示。

## users 使用者

| 欄位 | 型別 | 說明 |
|---|---|---|
| id | uuid | 主鍵 |
| display_name | text | 顯示名稱，選填 |
| timezone | text | 預設 `Asia/Taipei` |
| onboarded_at | timestamptz | 完成 onboarding 的時間。null 表示還沒完成，要導去 onboarding |
| created_at / updated_at | timestamptz | |

## auth_identities 登入方式

一個使用者可以綁多種登入方式。

| 欄位 | 型別 | 說明 |
|---|---|---|
| user_id | uuid | 對應 users |
| provider | enum | `apple` / `google` / `line` / `email` |
| provider_user_id | text | 第三方給的使用者 id。Email 登入時放 email |
| email | text | 選填 |

`(provider, provider_user_id)` 不可重複。

## body_measurements 身體數據

Onboarding 填的是第一筆，之後每次更新再加一列。

| 欄位 | 型別 | 必填 | 說明 |
|---|---|---|---|
| measured_on | date | 是 | 量測日期 |
| height_cm | numeric(4,1) | 否 | 身高，100–230 |
| weight_kg | numeric(4,1) | 是 | 體重，25–250 |
| body_fat_pct | numeric(3,1) | 否 | 體脂，3–60。App 目前不收集，保留給舊資料 |

## plans 目標計畫

一次 onboarding 產生一個計畫。同一位使用者同時只有一個 `active` 的計畫。

| 欄位 | 型別 | 必填 | 說明 |
|---|---|---|---|
| goal_type | enum | 是 | `gain` 增重 / `lose` 減重 / `keep` 維持。`muscle` 增肌已不提供，只保留給舊資料 |
| status | enum | 是 | `active` / `completed` / `abandoned` |
| start_week | date | 是 | 計畫第 1 週的週一 |
| weeks | smallint | 是 | 總週數，4–52 |
| pace | enum | 是 | `steady` 穩穩來 / `fast` 快一點 |
| height_cm | numeric | 是 | 建立計畫時的身高 |
| start_weight_kg | numeric | 是 | 起始體重 |
| target_weight_kg | numeric | 是 | 目標體重 |
| start_body_fat_pct | numeric | 否 | 起始體脂。App 目前不收集，固定為 null |
| target_body_fat_pct | numeric | 否 | 目標體脂。App 目前不收集，固定為 null |
| weekly_change_kg | numeric(4,2) | 是 | 每週變化量，增重為正、減重為負 |
| daily_deficit_kcal | smallint | 否 | 減重計畫：每天的熱量赤字 |
| protein_min_g / protein_max_g | smallint | 否 | 減重計畫：每天蛋白質的建議範圍 |
| water_ml | smallint | 否 | 減重計畫：每天喝水量 |
| bed_time / wake_time | time | 否 | 減重計畫：使用者設定的上床和起床時間 |

### 驗證規則

這些門檻是示意數字，上線前需要營養師確認。

- **目標體重要往健康的方向走**，不必一次落在健康範圍（BMI 18.5–24）。BMI = 體重 ÷ 身高（公尺）的平方。檢查在 App 裡做，資料庫只檢查數值範圍。
  - 減重：目標要比現在低，而且 BMI 不低於 18.5。例如 170 cm、100 kg 減到 90 kg，BMI 還是過重，但可以設定，畫面會說明這是階段目標。
  - 增重：目標要比現在高，而且 BMI 不高於 24。
  - 維持：不填目標體重，目標就是現在的體重。現在的 BMI 不在健康範圍時只提示，不擋。
  - 一次計畫最長 52 週。照「穩穩來」的速度 52 週內到不了的目標會擋下，並建議先設階段目標。
  - 現在的 BMI 低於 18.5 或在 27 以上時，提示也和醫師聊聊，不擋。
- **週數由系統算出兩個選項**，使用者二選一：
  - 增重：每週 0.25 kg（穩穩來）和每週 0.5 kg（快一點）。
  - 減重：每週體重的 0.5%（穩穩來，最多 0.5 kg）和 1%（快一點，最多 1 kg）。
  - 週數 = 體重差距 ÷ 速度，無條件進位，最少 4 週，兩個選項至少差 2 週。
  - 差距小於 0.3 kg（維持）時，固定給 8 週和 12 週。
- 第 N 週的目標體重 = 起始體重 + 每週變化量 × N。

### 減重建議的算法

選「減重、減脂」時，onboarding 在選完週數後多一頁建議（熱量赤字、多吃什麼、少吃什麼、作息），完成後，這些指引會寫進各張習慣卡的做法（`how_text`），在「本週」每張卡的「查看做法」裡看。「計畫」分頁只顯示數字：熱量赤字、蛋白質、水。數字是一般營養衛教原則的估算，上線前需要營養師確認。

- 每天的熱量赤字 = 每週要減的公斤 × 7700 kcal ÷ 7，四捨五入到 10。
- 蛋白質 = 每公斤體重 1.2–1.6 g。體重超過 BMI 24 時，用 BMI 24 的體重來算。
- 水 = 每公斤體重 30 ml，限制在 1500–3000 ml。
- 睡眠：上床到起床少於 7 小時會提醒，但不擋。
- 頁面固定顯示「先問醫師或營養師的情況」：BMI 30 以上、慢性病、服藥中、懷孕或哺乳、未滿 18 歲。

## diet_preferences 想改善的飲食習慣

| 欄位 | 型別 | 說明 |
|---|---|---|
| plan_id | uuid | 對應哪個計畫 |
| code | text | 預設選項的代碼，見下表。自由輸入時為 null |
| free_text | text | 「其他想改善的」自由輸入 |

| 代碼 | 意思 |
|---|---|
| fiber | 多吃膳食纖維 |
| allergy | 少吃過敏食物 |
| protein | 多吃蛋白質 |
| water | 多喝水 |
| sugar | 少喝含糖飲料 |
| processed | 少吃加工食品 |
| regular | 三餐定時 |

## habits 習慣

習慣的定義。Onboarding 依主要目標產生三張，其中一張固定是「量晨重」。

免費版一週最多三張習慣卡（`CARD_MAX`，量晨重算在內）。滿三張時不能新增，要先移除一張；onboarding 裡則是「換一張」。已經超過三張的舊資料不會被刪，只是不能再新增。未來付費版不限張數，App 裡目前還沒有付費功能，畫面上也不提。

| 欄位 | 型別 | 說明 |
|---|---|---|
| plan_id | uuid | 由哪個計畫產生。使用者自己加的為 null |
| kind | enum | `diet` 飲食 / `strength` 無氧 / `cardio` 有氧 / `sleep` 作息 / `weigh` 量體重 / `custom` 自訂 |
| title | text | 名稱，最多 16 字 |
| icon | text | 地瓜章代碼：`bowl` `lift` `run` `weigh` `water` `sleep` `stretch` `heart` `plan` `shield` `star` `meditate` `tidy` `walk` `read` `garden` `tea` `sweep` |
| when_text | text | 什麼時候打卡 |
| how_text | text | 做法說明 |
| archived_at | timestamptz | 封存時間 |

### 地瓜章解鎖

新增習慣時能選的地瓜章要慢慢抽，規則在 App 裡算。

- 一開始能選的：計畫給的習慣卡用到的地瓜章，加上「其他」（`star`）；不足 4 個時隨機補到 4 個。
- 每集滿一張卡（某個習慣某一週的章數達到 `weekly_goal`），從還沒有的章裡隨機抽一個，跳出卡片顯示抽到哪一個。
- 抽到的照順序存在 `bd:drawn`（代碼陣列），抽到就不收回。該抽幾次 = 起始補的數量 + 集滿的張數，所以撤回再蓋不會重抽。
- 抽到的卡片有兩個按鈕：「去地瓜圖鑑看看」和「先收下」。最近一次抽到的代碼存在 `bd:drawnNew`，圖鑑裡標「新」，到下一次抽到新的為止。

### 地瓜圖鑑、陪伴地瓜、換地瓜章

抽到的地瓜有兩個用途。

- **陪伴地瓜**：首頁右上的大地瓜。點它打開「地瓜圖鑑」（`#dex`），圖鑑分三欄列出全部地瓜，沒抽到的是灰色剪影。點一個抽到的，它就變成陪伴地瓜，馬上生效。代碼存在 `bd:buddy`，沒選過是 `star`。`star` 當習慣卡的章時叫「其他」，在圖鑑和陪伴地瓜叫「原味地瓜」。
- **換到習慣卡**：在「規劃下週」點習慣左邊的地瓜圖，從抽到的章裡選一個，下週生效，這週的卡和過去的紀錄不變。量晨重不能換。同一個章可以用在多張卡上。
- 換過章的習慣會多一個 `icon0`，記下原本計畫給的章。算「一開始能選的」數量時看 `icon0`，所以換章不會讓抽章次數變多或變少。
- 滿三張卡時不能新增習慣，但換章和圖鑑都照常能用。

### 各目標產生的三張卡

| 目標 | 記錄（固定） | 飲食 | 運動 | 預設不加，可以換進來的卡 |
|---|---|---|---|---|
| 增重 | 量晨重，每週 3 次 | 多吃一份加餐，7 次 | 上半身重訓，2 次 | 輕鬆快走 20 分鐘，2 次 |
| 減重減脂 | 量晨重，3 次 | 澱粉減半、菜加倍，7 次 | 快走或慢跑 30 分鐘，3 次 | 全身重訓，2 次；不吃零食和含糖飲料，5 次；準時睡覺和起床，5 次 |
| 維持健康 | 量晨重，3 次 | 三餐定時定量，7 次 | 快走 30 分鐘，3 次 | 全身重訓，2 次 |

次數和留哪一種運動都是示意，需要營養師確認。

### 量晨重卡

- `kind` 是 `weigh`（最早的預設卡沒有 `kind`，用 `id` 是 `weigh` 判斷）。每個計畫都有，onboarding 和「規劃下週」都不能移除，只能調每週次數。
- 沒有蓋章按鈕。在卡片上輸入今天的體重就蓋一個章；同一天再輸入是修改數字，不會多蓋。只能記今天，不能補記前幾天。
- 撤回：今天的體重和今天的章一起拿掉。
- 這張卡的「什麼時候打卡」和「做法」文字在顯示時一律用 App 裡的固定文字，不看存起來的內容。
- 改版前就在用的人：從改版後的下一週起自動多這張卡（哪一週存在 `bd:weighFrom`），當週不動。當週沒有這張卡的人，先在「計畫」分頁輸入當天體重，不蓋章。
- 晚上 8 點的提醒和地瓜章解鎖都照一般的章計算。

## week_habits 每週習慣

每一週追蹤哪些習慣、目標幾次。一週開始後就固定，之後調整下週的習慣不會改到過去的紀錄。

| 欄位 | 型別 | 說明 |
|---|---|---|
| habit_id | uuid | 對應 habits |
| week_start | date | 該週週一 |
| weekly_goal | smallint | 每週目標次數，App 裡是 1–7（一天只能蓋一個章）。資料庫允許到 14，保留給舊資料，App 讀到超過 7 的當成 7 |
| sort_order | smallint | 顯示順序 |

「規劃下週習慣」就是新增或修改下一週的 week_habits。

## stamps 蓋章

每蓋一次章就是一列。

| 欄位 | 型別 | 說明 |
|---|---|---|
| week_habit_id | uuid | 蓋在哪一週的哪個習慣 |
| stamped_at | timestamptz | 蓋章時間 |
| undone_at | timestamptz | 撤回時間。有值表示這個章不算 |

- 某習慣某週的章數 = `undone_at` 為 null 的列數。
- 每個習慣一天（台北時間）只能蓋一個章，由 App 控制。撤回當天的章之後可以再蓋。
- 章數 ≥ `weekly_goal` 就是達成。達成後隔天還可以繼續蓋，多的算加碼。
- 撤回：每次蓋章後只能撤回一次，由 App 控制。

## daily_weights 每天的晨重

在量晨重卡輸入的體重。一天（台北時間）一筆，同一天再輸入就覆蓋。

| 欄位 | 型別 | 說明 |
|---|---|---|
| measured_on | date | 哪一天 |
| weight_kg | numeric(4,1) | 體重，25–250 |

## weekly_weights 每週平均晨重

一週一列，用來和目標線對照。由該週的 daily_weights 自動算平均（四捨五入到小數一位），每次輸入、修改或撤回都重算；該週沒有任何一筆時整列刪掉。改版前手動填的週平均原樣保留，直到那一週有每天的紀錄為止。「計畫」分頁只顯示，不能直接輸入平均。

| 欄位 | 型別 | 說明 |
|---|---|---|
| week_start | date | 該週週一 |
| avg_weight_kg | numeric(4,1) | 該週平均晨重 |

## shopping_items 採買清單

| 欄位 | 型別 | 說明 |
|---|---|---|
| name | text | 食材名稱，同一位使用者不可重複 |
| group_name | text | 顯示分組，例如「每天加餐」 |
| source | enum | `goal` 來自主要目標 / `diet_pref` 來自飲食習慣 / `custom` 自己加的（`habit` 只保留給舊資料） |
| source_ref | text | 來源說明，例如「增重目標」 |
| in_stock | boolean | 打勾表示家裡有 |
| deleted_at | timestamptz | 使用者刪掉的時間。保留紀錄，重新產生建議時不會又出現 |

Onboarding 完成後，依主要目標和飲食習慣產生建議清單，不跟習慣卡綁定：移除某張習慣卡不會影響採買建議。採買狀態跨週保留。

## symptom_notes 食物與症狀紀錄

一週一列的自由文字。

| 欄位 | 型別 | 說明 |
|---|---|---|
| week_start | date | 該週週一 |
| body | text | 內容 |
| updated_at | timestamptz | 最後更新時間 |

## 每日提醒（只有 App）

用手機本機的排程通知，不經過後端。

- 規則：當天還沒蓋任何章，晚上 8 點提醒一次。打開過 App 但沒蓋章，一樣會提醒。
- 做法：每次打開 App、蓋章或撤回，取消所有排好的提醒再重排 7 天。今天蓋過章或已過 8 點，從明天排起；否則從今天排起。連續 7 天沒開就不再提醒。
- 今天蓋了幾個章存在 `device:stampDay`（`{ day, n }`），只用來判斷今晚要不要提醒。
- 開關在「計畫」分頁；第一次完成設定時會詢問通知權限。設定存在 `device:remind`（`on` / `off`），跟著裝置，不跟著帳號。

## 晨重的檢查

在量晨重卡輸入時，和今天以前最近一次的體重比（沒有每天的紀錄就用以前的週平均，再沒有就用起始體重）。差距超過 10% 或 5 kg（取大的），或不在 25–250 kg，就不儲存、不蓋章，並顯示提示。門檻是示意數字。

## 前端 localStorage 對照

接上後端前，前端用這些 key 存資料。

| localStorage key | 內容 | 對應資料表 |
|---|---|---|
| `bd:profile` | `{ onboardedAt, authProvider, user: { id, provider, name, email }, skipped }` | users、auth_identities |
| `bd:cloud:<userId>` | 測試用假登入的「雲端」備份：該帳號所有 `bd:*` 資料的快照 | 接上後端後移除 |
| `bd:plan` | `{ goalType, startWeek, weeks, pace, heightCm, startWeightKg, targetWeightKg, startBodyFatPct, targetBodyFatPct, weeklyChangeKg, dietPrefs[], dietNote, dailyDeficitKcal, proteinMinG, proteinMaxG, waterMl, bedTime, wakeTime }` | plans、body_measurements、diet_preferences |
| `bd:habits:<week_start>` | `[{ id, kind, title, goal, icon, when, how }]` | habits、week_habits |
| `bd:week:<week_start>` | `{ counts: { habitId: n }, undo: { habitId: bool }, last: { habitId: 'YYYY-MM-DD' } }`，`last` 是最後一次蓋章的日期，用來擋一天蓋兩個 | stamps（前端只存次數，不存每一次的時間） |
| `bd:wd:<week_start>` | `{ 'YYYY-MM-DD': 公斤 }`，該週每天的晨重 | daily_weights |
| `bd:wt:<week_start>` | 數字。由 `bd:wd` 自動算的平均；改版前是手動填的 | weekly_weights |
| `bd:weighFrom` | 週一日期。從這一週起，沿用上一週習慣時會自動補上量晨重卡 | 後端不需要 |
| `bd:drawn` | `[icon]` 抽到的地瓜章代碼，照抽到的順序 | 後端還沒有對應的表 |
| `bd:drawnNew` | 最近一次抽到的地瓜章代碼，圖鑑裡標「新」 | 後端不需要 |
| `bd:buddy` | 陪伴地瓜的代碼，首頁右上顯示 | 後端還沒有對應的欄位 |
| `bd:shop` | `{ items: [{ name, group, source, sourceRef }], checked: { name: true }, removed: [name] }` | shopping_items |
| `bd:note:<week_start>` | 字串 | symptom_notes |

### 接後端時要注意

- 前端的蓋章只存次數。搬到後端時，每一次要補成一列 stamps，時間只能用搬移當下的時間。
- `index.html` 的 `CONFIG.api` 留空時，登入是測試用的假登入：不連第三方，每種登入方式固定一個測試帳號，登出時把資料存到 `bd:cloud:<userId>`，再登入時還原。
- `CONFIG.api` 有填、而且是包成 App 時，Apple 和 Google 走真的登入，資料整份存到後端（`server/`，Cloudflare Workers + D1）。登入狀態存在 `device:session`。設定步驟在 [sign-in-setup.md](sign-in-setup.md)。
- 後端第一階段只存整份快照（`snapshots` 表），還沒有拆成上面的關聯式資料表。
- 沒登入時資料只在這台裝置。登入後要決定怎麼合併本機資料和雲端資料。
