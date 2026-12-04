// 撤銷 Apple 登入：確認送給 Apple 的內容正確，沒設定金鑰時不會出錯。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPair, exportPKCS8, jwtVerify } from 'jose';
import { appleConfigured, clientSecret, exchangeCode, revoke } from '../src/apple.js';

const { publicKey, privateKey } = await generateKeyPair('ES256', { extractable: true });
const env = { APPLE_CLIENT_IDS: 'com.example.app', APPLE_TEAM_ID: 'TEAM123456', APPLE_KEY_ID: 'KEY1234567', APPLE_PRIVATE_KEY: await exportPKCS8(privateKey) };

function fake(status, body) {
  const calls = [];
  const f = async (url, init) => { calls.push({ url, body: new URLSearchParams(init.body.toString()) }); return new Response(JSON.stringify(body || {}), { status }); };
  f.calls = calls; return f;
}

test('client secret is an ES256 JWT Apple will accept', async () => {
  const { payload, protectedHeader } = await jwtVerify(await clientSecret(env), publicKey, { audience: 'https://appleid.apple.com' });
  assert.equal(protectedHeader.kid, 'KEY1234567');
  assert.equal(payload.iss, 'TEAM123456');
  assert.equal(payload.sub, 'com.example.app');
});
test('accepts a key pasted with escaped newlines', async () => {
  await clientSecret({ ...env, APPLE_PRIVATE_KEY: env.APPLE_PRIVATE_KEY.replace(/\n/g, '\\n') });
});
test('exchanges the authorization code for a refresh token', async () => {
  const f = fake(200, { refresh_token: 'r1' });
  assert.equal(await exchangeCode(env, 'code1', f), 'r1');
  assert.equal(f.calls[0].url, 'https://appleid.apple.com/auth/token');
  assert.equal(f.calls[0].body.get('grant_type'), 'authorization_code');
  assert.equal(f.calls[0].body.get('code'), 'code1');
  assert.equal(f.calls[0].body.get('client_id'), 'com.example.app');
});
test('a failed exchange does not throw', async () => {
  assert.equal(await exchangeCode(env, 'bad', fake(400, { error: 'invalid_grant' })), null);
  assert.equal(await exchangeCode(env, '', fake(200)), null);
});
test('revokes with the refresh token', async () => {
  const f = fake(200);
  assert.equal(await revoke(env, 'r1', f), true);
  assert.equal(f.calls[0].url, 'https://appleid.apple.com/auth/revoke');
  assert.equal(f.calls[0].body.get('token'), 'r1');
  assert.equal(f.calls[0].body.get('token_type_hint'), 'refresh_token');
  assert.equal(await revoke(env, 'r1', fake(400)), false);
});
test('does nothing when the key is not configured', async () => {
  const bare = { APPLE_CLIENT_IDS: 'com.example.app' }, f = fake(200, { refresh_token: 'r1' });
  assert.equal(appleConfigured(bare), false);
  assert.equal(await exchangeCode(bare, 'code1', f), null);
  assert.equal(await revoke(bare, 'r1', f), false);
  assert.equal(f.calls.length, 0);
});
