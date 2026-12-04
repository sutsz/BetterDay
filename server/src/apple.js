// 撤銷「使用 Apple 登入」的授權。Apple 要求刪除帳號時一併撤銷。
//   登入時：用 App 給的授權碼向 Apple 換 refresh token，存起來。
//   刪除帳號時：拿 refresh token 向 Apple 撤銷。
// 需要三個設定：APPLE_TEAM_ID、APPLE_KEY_ID（寫在 wrangler.toml），APPLE_PRIVATE_KEY（.p8 的內容，用 wrangler secret put）。
import { SignJWT, importPKCS8 } from 'jose';

const APPLE = 'https://appleid.apple.com';

export function appleConfigured(env) {
  return !!(env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY);
}
function clientId(env) {
  return String(env.APPLE_CLIENT_IDS || '').split(',')[0].trim();
}

// Apple 的 client secret：用 .p8 金鑰簽的短效 JWT。
export async function clientSecret(env) {
  const key = await importPKCS8(String(env.APPLE_PRIVATE_KEY).replace(/\\n/g, '\n'), 'ES256');
  return new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: env.APPLE_KEY_ID })
    .setIssuer(env.APPLE_TEAM_ID).setSubject(clientId(env)).setAudience(APPLE)
    .setIssuedAt().setExpirationTime('5m').sign(key);
}

async function post(path, env, fields, fetcher) {
  const body = new URLSearchParams({ client_id: clientId(env), client_secret: await clientSecret(env), ...fields });
  return (fetcher || fetch)(APPLE + path, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
}

// 授權碼只能用一次、五分鐘內有效。換不到就回 null，不擋登入。
export async function exchangeCode(env, code, fetcher) {
  if (!appleConfigured(env) || typeof code !== 'string' || !code) return null;
  try {
    const r = await post('/auth/token', env, { grant_type: 'authorization_code', code }, fetcher);
    if (!r.ok) { console.error('apple token exchange failed', r.status, await r.text()); return null; }
    const j = await r.json();
    return typeof j.refresh_token === 'string' ? j.refresh_token : null;
  } catch (e) { console.error('apple token exchange error', e); return null; }
}

export async function revoke(env, refreshToken, fetcher) {
  if (!appleConfigured(env) || !refreshToken) return false;
  try {
    const r = await post('/auth/revoke', env, { token: refreshToken, token_type_hint: 'refresh_token' }, fetcher);
    if (!r.ok) console.error('apple revoke failed', r.status, await r.text());
    return r.ok;
  } catch (e) { console.error('apple revoke error', e); return false; }
}
