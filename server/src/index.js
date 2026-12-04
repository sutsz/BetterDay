// 地瓜卡後端（Cloudflare Workers + D1）
//   POST   /auth/google | /auth/apple   { idToken, name?, authorizationCode? } → { token, user, data }
//   GET    /me/data                      → { data, updatedAt }
//   PUT    /me/data   { data }           → { ok, updatedAt }
//   DELETE /me                           → 刪除帳號和所有資料，並向 Apple 撤銷登入授權
import { SignJWT, jwtVerify } from 'jose';
import { verifyIdToken, PROVIDERS } from './verify.js';
import { exchangeCode, revoke } from './apple.js';

const SESSION_DAYS = 90;
const MAX_DATA_BYTES = 512 * 1024;

function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
  const h = { 'Vary': 'Origin' };
  if (allowed.includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
    h['Access-Control-Allow-Methods'] = 'GET, PUT, POST, DELETE, OPTIONS';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}
function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}
function secret(env) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) throw new Error('SESSION_SECRET is not set');
  return new TextEncoder().encode(env.SESSION_SECRET);
}
async function newSession(env, userId) {
  return new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(userId).setIssuedAt().setExpirationTime(SESSION_DAYS + 'd').sign(secret(env));
}
async function sessionUser(req, env) {
  const m = /^Bearer (.+)$/.exec(req.headers.get('Authorization') || '');
  if (!m) return null;
  try {
    const { payload } = await jwtVerify(m[1], secret(env), { algorithms: ['HS256'] });
    const row = await env.DB.prepare('select id from users where id = ?').bind(payload.sub).first();
    return row ? row.id : null;          // 帳號刪掉後，舊的登入狀態就失效
  } catch (e) { return null; }
}

async function signIn(provider, req, env) {
  let body;
  try { body = await req.json(); } catch (e) { return [{ error: 'bad_request' }, 400]; }
  if (!body || typeof body.idToken !== 'string') return [{ error: 'bad_request' }, 400];
  let who;
  try { who = await verifyIdToken(provider, body.idToken, env); }
  catch (e) { return [{ error: e.message === 'provider not configured' ? 'not_configured' : 'invalid_token' }, e.message === 'provider not configured' ? 503 : 401]; }

  // Apple 只在第一次登入時給名字，而且不在 token 裡，所以收 App 傳來的名字（只用來顯示）。
  const givenName = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
  let ident = await env.DB.prepare('select user_id from auth_identities where provider = ? and provider_user_id = ?').bind(provider, who.sub).first();
  let userId = ident && ident.user_id;
  if (!userId) {
    userId = crypto.randomUUID();
    await env.DB.batch([
      env.DB.prepare('insert into users (id, display_name, email) values (?, ?, ?)').bind(userId, who.name || givenName || null, who.email),
      env.DB.prepare('insert into auth_identities (provider, provider_user_id, user_id, email) values (?, ?, ?, ?)').bind(provider, who.sub, userId, who.email),
    ]);
  }
  // Apple：把授權碼換成 refresh token 存起來，刪除帳號時才能向 Apple 撤銷授權。
  if (provider === 'apple') {
    const refresh = await exchangeCode(env, body.authorizationCode);
    if (refresh) await env.DB.prepare('update auth_identities set refresh_token = ? where provider = ? and provider_user_id = ?').bind(refresh, provider, who.sub).run();
  }
  const user = await env.DB.prepare('select id, display_name, email from users where id = ?').bind(userId).first();
  const snap = await env.DB.prepare('select data, updated_at from snapshots where user_id = ?').bind(userId).first();
  return [{
    token: await newSession(env, userId),
    user: { id: user.id, provider, name: user.display_name || '', email: user.email || '' },
    data: snap ? JSON.parse(snap.data) : null,
    updatedAt: snap ? snap.updated_at : null,
  }, 200];
}

export default {
  async fetch(req, env) {
    const headers = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const send = (body, status) => json(body, status, headers);
    const path = new URL(req.url).pathname.replace(/\/+$/, '') || '/';
    try {
      if (path === '/') return send({ ok: true, service: 'digua-card-api' });

      const auth = /^\/auth\/([a-z]+)$/.exec(path);
      if (auth && req.method === 'POST') {
        if (!PROVIDERS[auth[1]]) return send({ error: 'not_found' }, 404);
        const [body, status] = await signIn(auth[1], req, env);
        return send(body, status);
      }

      if (path === '/me/data' || path === '/me') {
        const userId = await sessionUser(req, env);
        if (!userId) return send({ error: 'unauthorized' }, 401);

        if (path === '/me/data' && req.method === 'GET') {
          const snap = await env.DB.prepare('select data, updated_at from snapshots where user_id = ?').bind(userId).first();
          return send({ data: snap ? JSON.parse(snap.data) : null, updatedAt: snap ? snap.updated_at : null });
        }
        if (path === '/me/data' && req.method === 'PUT') {
          const text = await req.text();
          if (text.length > MAX_DATA_BYTES) return send({ error: 'too_large' }, 413);
          let body;
          try { body = JSON.parse(text); } catch (e) { return send({ error: 'bad_request' }, 400); }
          if (!body || typeof body.data !== 'object' || body.data === null || Array.isArray(body.data)) return send({ error: 'bad_request' }, 400);
          // 只收 App 自己的資料欄位
          const clean = {};
          for (const k of Object.keys(body.data)) if (k.startsWith('bd:') && !k.startsWith('bd:cloud:')) clean[k] = body.data[k];
          const now = new Date().toISOString();
          await env.DB.prepare('insert into snapshots (user_id, data, updated_at) values (?, ?, ?) on conflict(user_id) do update set data = excluded.data, updated_at = excluded.updated_at')
            .bind(userId, JSON.stringify(clean), now).run();
          return send({ ok: true, updatedAt: now });
        }
        if (path === '/me' && req.method === 'DELETE') {
          // 先向 Apple 撤銷授權。撤銷失敗不擋刪除：使用者要求刪資料，資料一定要刪掉。
          const apple = await env.DB.prepare("select refresh_token from auth_identities where user_id = ? and provider = 'apple' and refresh_token is not null").bind(userId).all();
          for (const row of apple.results || []) await revoke(env, row.refresh_token);
          await env.DB.batch([
            env.DB.prepare('delete from snapshots where user_id = ?').bind(userId),
            env.DB.prepare('delete from auth_identities where user_id = ?').bind(userId),
            env.DB.prepare('delete from users where id = ?').bind(userId),
          ]);
          return send({ ok: true });
        }
      }
      return send({ error: 'not_found' }, 404);
    } catch (e) {
      console.error(e);
      return send({ error: 'server_error' }, 500);
    }
  },
};
