-- 地瓜卡（Habit Stamp Card，原名 BetterDay）後端資料結構（PostgreSQL）
-- 說明文件：docs/data-model.md
-- 前端目前把同樣欄位的資料存在瀏覽器 localStorage，接上後端時照這份結構同步。

create extension if not exists "pgcrypto";

-- ---------- 列舉 ----------
create type auth_provider as enum ('apple', 'google', 'line', 'email');
create type goal_type     as enum ('gain', 'lose', 'muscle', 'keep');   -- muscle 已不提供，保留給舊資料
create type plan_pace     as enum ('steady', 'fast');
create type plan_status   as enum ('active', 'completed', 'abandoned');
create type habit_kind    as enum ('diet', 'strength', 'cardio', 'sleep', 'weigh', 'custom');
create type item_source   as enum ('goal', 'habit', 'diet_pref', 'custom');

-- ---------- 使用者與登入 ----------
create table users (
  id            uuid primary key default gen_random_uuid(),
  display_name  text,
  timezone      text        not null default 'Asia/Taipei',
  onboarded_at  timestamptz,                    -- 完成 onboarding 的時間；null 表示還沒完成
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 一個使用者可以綁多種登入方式
create table auth_identities (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid          not null references users(id) on delete cascade,
  provider          auth_provider not null,
  provider_user_id  text          not null,     -- 第三方給的使用者 id；email 登入時放 email
  email             text,
  created_at        timestamptz   not null default now(),
  unique (provider, provider_user_id)
);

-- ---------- 身體數據 ----------
-- onboarding 填的第一筆，加上之後每次更新，都是一列
create table body_measurements (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid          not null references users(id) on delete cascade,
  measured_on  date          not null,
  height_cm    numeric(4,1)  check (height_cm between 100 and 230),
  weight_kg    numeric(4,1)  not null check (weight_kg between 25 and 250),
  body_fat_pct numeric(3,1)  check (body_fat_pct between 3 and 60),   -- 選填
  created_at   timestamptz   not null default now()
);
create index on body_measurements (user_id, measured_on desc);

-- ---------- 目標計畫 ----------
-- 一次 onboarding 產生一個計畫；同一時間只有一個 active
create table plans (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid         not null references users(id) on delete cascade,
  goal_type           goal_type    not null,
  status              plan_status  not null default 'active',
  start_week          date         not null,   -- 計畫第 1 週的週一（台北時間）
  weeks               smallint     not null check (weeks between 4 and 52),
  pace                plan_pace    not null,   -- 使用者選的是穩穩來還是快一點
  height_cm           numeric(4,1) not null,
  start_weight_kg     numeric(4,1) not null,
  target_weight_kg    numeric(4,1) not null,
  start_body_fat_pct  numeric(3,1),            -- App 目前不收集
  target_body_fat_pct numeric(3,1),            -- App 目前不收集
  weekly_change_kg    numeric(4,2) not null,   -- (目標 - 起始) / 週數，增重為正、減重為負
  -- 減重計畫的建議數字（其他目標為 null）
  daily_deficit_kcal  smallint,                -- 每天的熱量赤字 = 每週減的公斤 × 7700 ÷ 7
  protein_min_g       smallint,                -- 每天蛋白質下限
  protein_max_g       smallint,                -- 每天蛋白質上限
  water_ml            smallint,                -- 每天喝水量
  bed_time            time,                    -- 使用者設定的上床時間
  wake_time           time,                    -- 使用者設定的起床時間
  created_at          timestamptz  not null default now(),
  -- 目標體重不必落在健康範圍，只要往健康的方向走（規則在 App，見 docs/data-model.md）。
  -- 這裡只擋方向明顯錯的：減重不能低於 BMI 18.5，增重不能高於 BMI 24（門檻待營養師確認）。
  constraint target_bmi_direction check (
    (goal_type <> 'lose' or target_weight_kg / ((height_cm / 100) ^ 2) >= 18.5) and
    (goal_type <> 'gain' or target_weight_kg / ((height_cm / 100) ^ 2) <= 24.05)
  )
);
create unique index one_active_plan on plans (user_id) where status = 'active';

-- 想改善的飲食習慣：預設選項存代碼，自由輸入存文字
create table diet_preferences (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  plan_id     uuid references plans(id) on delete set null,
  code        text,          -- fiber / allergy / protein / water / sugar / processed / regular；自由輸入時為 null
  free_text   text,          -- 「其他想改善的」
  created_at  timestamptz not null default now(),
  check (code is not null or free_text is not null)
);

-- ---------- 習慣 ----------
-- 習慣的定義。onboarding 產生三張，其中一張固定是量晨重（kind = 'weigh'，不能移除）。
-- 免費版一週最多三張習慣卡，由 App 控制；已經超過的舊資料保留。
create table habits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid       not null references users(id) on delete cascade,
  plan_id     uuid       references plans(id) on delete set null,   -- 由哪個計畫產生；自己加的為 null
  kind        habit_kind not null,
  title       text       not null check (char_length(title) <= 16),
  icon        text       not null,   -- 地瓜章代碼：bowl / lift / run / weigh / water / sleep / stretch / heart / plan / shield / star / meditate / tidy / walk / read / garden / tea / sweep
  when_text   text,                  -- 什麼時候打卡
  how_text    text,                  -- 做法說明
  archived_at timestamptz,
  created_at  timestamptz not null default now()
);

-- 每一週追蹤哪些習慣、目標幾次。週開始後就固定，過去紀錄才不會被之後的調整改到。
create table week_habits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid     not null references users(id) on delete cascade,
  habit_id    uuid     not null references habits(id) on delete cascade,
  week_start  date     not null,                       -- 該週週一（台北時間）
  weekly_goal smallint not null check (weekly_goal between 1 and 14),
  sort_order  smallint not null default 0,
  unique (habit_id, week_start)
);
create index on week_habits (user_id, week_start);

-- 每蓋一次章就是一列。達標後可以繼續蓋，超過 weekly_goal 的算加碼。
-- 撤回 = 把最新一列標上 undone_at（每次蓋章後只能撤回一次，由 App 控制）。
create table stamps (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid        not null references users(id) on delete cascade,
  week_habit_id uuid        not null references week_habits(id) on delete cascade,
  stamped_at    timestamptz not null default now(),
  undone_at     timestamptz
);
create index on stamps (week_habit_id) where undone_at is null;

-- 每天的晨重：在量晨重卡輸入，一天（台北時間）一筆，同一天再輸入就覆蓋。輸入當天第一筆時 App 會同時蓋一個章。
create table daily_weights (
  user_id     uuid         not null references users(id) on delete cascade,
  measured_on date         not null,
  weight_kg   numeric(4,1) not null check (weight_kg between 25 and 250),
  updated_at  timestamptz  not null default now(),
  primary key (user_id, measured_on)
);

-- 每週平均晨重，用來畫體重走勢。由該週的 daily_weights 自動算；改版前手動填的保留。
create table weekly_weights (
  user_id       uuid         not null references users(id) on delete cascade,
  week_start    date         not null,
  avg_weight_kg numeric(4,1) not null check (avg_weight_kg between 25 and 250),
  updated_at    timestamptz  not null default now(),
  primary key (user_id, week_start)
);

-- ---------- 採買清單 ----------
create table shopping_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid        not null references users(id) on delete cascade,
  name        text        not null,
  group_name  text        not null,            -- 顯示分組，例如「每天加餐」
  source      item_source not null,            -- 建議來自主要目標、飲食習慣，或使用者自己加的（habit 保留給舊資料）
  source_ref  text,                            -- 來源說明，例如「增重目標」
  in_stock    boolean     not null default false,   -- 打勾 = 家裡有
  deleted_at  timestamptz,                     -- 使用者刪掉的建議，保留紀錄以免重新產生時又出現
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------- 食物與症狀紀錄 ----------
create table symptom_notes (
  user_id     uuid        not null references users(id) on delete cascade,
  week_start  date        not null,
  body        text        not null default '',
  updated_at  timestamptz not null default now(),
  primary key (user_id, week_start)
);
