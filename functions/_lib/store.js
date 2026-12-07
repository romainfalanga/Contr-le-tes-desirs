// Comptes, sessions et données des personnes, stockés dans Cloudflare KV.

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array(s.match(/.{2}/g).map(h => parseInt(h, 16)));
const ITER = 100000;
export const COOKIE = 'ctd_s';
const SESSION_TTL = 60 * 60 * 24 * 30;

export function randomHex(n = 32) {
  const a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a);
}
export async function sha256(s) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); }

async function pbkdf2(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(saltHex), iterations: ITER }, key, 256);
  return hex(bits);
}
function egal(a, b) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export const emailKey = email => String(email || '').trim().toLowerCase();
export const emailValide = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e);

export async function limiter(env, cle, max, fenetre) {
  const k = 'rl:' + cle;
  const n = Number(await env.KV.get(k)) || 0;
  if (n >= max) return false;
  await env.KV.put(k, String(n + 1), { expirationTtl: fenetre });
  return true;
}

export async function createUser(env, email, password) {
  const k = 'user:' + email;
  if (await env.KV.get(k)) return null;
  const salt = randomHex(16);
  const user = { id: randomHex(12), email, salt, hash: await pbkdf2(password, salt), cree: Date.now() };
  await env.KV.put(k, JSON.stringify(user));
  await env.KV.put('data:' + user.id, JSON.stringify(vide()));
  return user;
}

export async function checkUser(env, email, password) {
  const user = await env.KV.get('user:' + email, 'json');
  // On calcule toujours un hachage, pour ne pas révéler par la durée si le compte existe.
  const hash = await pbkdf2(password, user ? user.salt : '00000000000000000000000000000000');
  return user && egal(hash, user.hash) ? user : null;
}

export async function openSession(env, user) {
  const token = randomHex(32);
  await env.KV.put('sess:' + await sha256(token), JSON.stringify({ uid: user.id, email: user.email }), { expirationTtl: SESSION_TTL });
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL}`;
}

function tokenOf(request) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp('(?:^|; )' + COOKIE + '=([a-f0-9]{64})'));
  return m ? m[1] : null;
}
export async function sessionOf(env, request) {
  const t = tokenOf(request);
  return t ? await env.KV.get('sess:' + await sha256(t), 'json') : null;
}
export async function closeSession(env, request) {
  const t = tokenOf(request);
  if (t) await env.KV.delete('sess:' + await sha256(t));
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export const vide = () => ({ desires: [], aversions: [], paths: [], customs: {}, intelligences: {}, portrait: null, quota: { jour: '', sonnet: 0, opus: 0 } });

export async function loadData(env, uid) {
  return { ...vide(), ...(await env.KV.get('data:' + uid, 'json') || {}) };
}
export async function saveData(env, uid, data) {
  await env.KV.put('data:' + uid, JSON.stringify(data));
}
export async function deleteAccount(env, sess) {
  await env.KV.delete('data:' + sess.uid);
  await env.KV.delete('user:' + sess.email);
}
