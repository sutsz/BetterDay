// 驗證 Google / Apple 給的 ID token：簽章、發行者、對象（我們的 App）、有效期限。
import { createRemoteJWKSet, jwtVerify } from 'jose';

export const PROVIDERS = {
  google: { issuer: ['https://accounts.google.com', 'accounts.google.com'], jwks: 'https://www.googleapis.com/oauth2/v3/certs', env: 'GOOGLE_CLIENT_IDS' },
  apple:  { issuer: ['https://appleid.apple.com'], jwks: 'https://appleid.apple.com/auth/keys', env: 'APPLE_CLIENT_IDS' },
};

const remote = {};
function remoteKeys(provider) {
  return remote[provider] || (remote[provider] = createRemoteJWKSet(new URL(PROVIDERS[provider].jwks)));
}

export function audiences(env, provider) {
  return String(env[PROVIDERS[provider].env] || '').split(',').map((s) => s.trim()).filter(Boolean);
}

// keys 只有測試會傳進來；正式環境一律向 Google / Apple 拿公鑰。
export async function verifyIdToken(provider, idToken, env, keys) {
  const p = PROVIDERS[provider];
  if (!p) throw new Error('unknown provider');
  const aud = audiences(env, provider);
  if (!aud.length) throw new Error('provider not configured');
  const { payload } = await jwtVerify(idToken, keys || remoteKeys(provider), { issuer: p.issuer, audience: aud });
  if (!payload.sub) throw new Error('token has no subject');
  return { sub: payload.sub, email: typeof payload.email === 'string' ? payload.email : null, name: typeof payload.name === 'string' ? payload.name : null };
}
