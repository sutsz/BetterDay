// 用自己產生的金鑰簽假的 token，確認驗證會擋掉不該過的。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPair, exportJWK, SignJWT, createLocalJWKSet } from 'jose';
import { verifyIdToken } from '../src/verify.js';

const env = { GOOGLE_CLIENT_IDS: 'ios-client, web-client', APPLE_CLIENT_IDS: 'com.example.app' };
const { publicKey, privateKey } = await generateKeyPair('RS256');
const keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' }] });
const other = await generateKeyPair('RS256');

function token({ iss = 'https://accounts.google.com', aud = 'ios-client', sub = 'u1', exp = '5m', key = privateKey, extra = { email: 'a@example.com', name: 'A' } } = {}) {
  const t = new SignJWT(extra).setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp);
  if (sub) t.setSubject(sub);
  return t.sign(key);
}

test('accepts a valid Google token', async () => {
  assert.deepEqual(await verifyIdToken('google', await token(), env, keys), { sub: 'u1', email: 'a@example.com', name: 'A' });
});
test('accepts the second configured audience', async () => {
  assert.equal((await verifyIdToken('google', await token({ aud: 'web-client' }), env, keys)).sub, 'u1');
});
test('accepts a valid Apple token', async () => {
  const t = await token({ iss: 'https://appleid.apple.com', aud: 'com.example.app', extra: {} });
  assert.deepEqual(await verifyIdToken('apple', t, env, keys), { sub: 'u1', email: null, name: null });
});
test('rejects a token meant for another app', async () => {
  await assert.rejects(verifyIdToken('google', await token({ aud: 'someone-else' }), env, keys));
});
test('rejects a token from the wrong issuer', async () => {
  await assert.rejects(verifyIdToken('google', await token({ iss: 'https://evil.example' }), env, keys));
  await assert.rejects(verifyIdToken('apple', await token({ aud: 'com.example.app' }), env, keys));
});
test('rejects an expired token', async () => {
  await assert.rejects(verifyIdToken('google', await token({ exp: Math.floor(Date.now() / 1000) - 60 }), env, keys));
});
test('rejects a token signed with another key', async () => {
  await assert.rejects(verifyIdToken('google', await token({ key: other.privateKey }), env, keys));
});
test('rejects a token with no subject', async () => {
  await assert.rejects(verifyIdToken('google', await token({ sub: null }), env, keys));
});
test('rejects when the provider has no client id configured', async () => {
  await assert.rejects(verifyIdToken('google', await token(), { GOOGLE_CLIENT_IDS: '' }, keys), /not configured/);
});
test('rejects garbage', async () => {
  await assert.rejects(verifyIdToken('google', 'not-a-token', env, keys));
});
