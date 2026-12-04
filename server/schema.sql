-- 地瓜卡後端（Cloudflare D1，SQLite）
-- 第一階段：每個帳號存一份資料快照（和前端 localStorage 的 bd:* 一樣的內容）。
-- 完整的關聯式結構在 ../db/schema.sql，之後要做統計或跨裝置合併時再搬。

create table if not exists users (
  id            text primary key,
  display_name  text,
  email         text,
  created_at    text not null default (datetime('now'))
);

-- 一個使用者可以綁多種登入方式
create table if not exists auth_identities (
  provider          text not null check (provider in ('apple', 'google')),
  provider_user_id  text not null,          -- Google / Apple 給的使用者 id（token 裡的 sub）
  user_id           text not null references users(id) on delete cascade,
  email             text,
  refresh_token     text,                   -- 只有 Apple：刪除帳號時用來向 Apple 撤銷授權
  created_at        text not null default (datetime('now')),
  primary key (provider, provider_user_id)
);

create table if not exists snapshots (
  user_id     text primary key references users(id) on delete cascade,
  data        text not null,                -- JSON：{ "bd:plan": {...}, "bd:week:2026-11-30": {...}, ... }
  updated_at  text not null default (datetime('now'))
);
