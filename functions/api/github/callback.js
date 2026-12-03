const SESSION_COOKIE = 'nu_tab_github_session';
const STATE_COOKIE = 'nu_tab_github_oauth_state';
const encoder = new TextEncoder();

function readCookies(request) {
  const result = {};
  (request.headers.get('Cookie') || '').split(';').forEach(part => {
    const index = part.indexOf('=');
    if (index < 1) return;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    try { result[key] = decodeURIComponent(value); } catch (_) { result[key] = value; }
  });
  return result;
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function encryptionKey(secret) {
  if (!secret || secret.length < 32) throw new Error('GitHub session encryption is not configured.');
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(secret));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt']);
}

async function sealSession(session, secret) {
  const key = await encryptionKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(JSON.stringify(session))
  ));
  return bytesToBase64Url(iv) + '.' + bytesToBase64Url(ciphertext);
}

function cookieHeader(name, value, maxAge) {
  return name + '=' + value + '; Path=/; Max-Age=' + maxAge + '; Secure; HttpOnly; SameSite=Lax';
}

function redirectResponse(request, destination, cookies = []) {
  const target = new URL(destination, request.url);
  const headers = new Headers({ Location: target.toString(), 'Cache-Control': 'no-store' });
  cookies.forEach(cookie => headers.append('Set-Cookie', cookie));
  return new Response(null, { status: 302, headers });
}

function constantTimeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
  let mismatch = 0;
  for (let i = 0; i < left.length; i++) mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return mismatch === 0;
}

function tokenSession(token) {
  const now = Date.now();
  return {
    access_token: token.access_token,
    refresh_token: token.refresh_token || null,
    expires_at: token.expires_in ? now + Number(token.expires_in) * 1000 : null,
    refresh_expires_at: token.refresh_token_expires_in ? now + Number(token.refresh_token_expires_in) * 1000 : null,
    scope: token.scope || ''
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  // Normalize values copied into Cloudflare secrets to avoid invalid OAuth credentials.
  const githubClientId = String(env.GITHUB_CLIENT_ID || '').trim();
  const githubClientSecret = String(env.GITHUB_CLIENT_SECRET || '').trim();
  const githubSessionSecret = String(env.GITHUB_SESSION_SECRET || '').trim();
  const url = new URL(request.url);
  const cookies = readCookies(request);
  const query = url.searchParams;
  const state = query.get('state') || '';
  const savedState = cookies[STATE_COOKIE] || '';
  const clearState = STATE_COOKIE + '=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax';

  if (query.has('error')) {
    return redirectResponse(request, '/?github_error=denied#repositories', [clearState]);
  }
  if (!query.get('code') || !constantTimeEqual(state, savedState)) {
    return redirectResponse(request, '/?github_error=state#repositories', [clearState]);
  }
  if (!githubClientId || !githubClientSecret || !githubSessionSecret) {
    return redirectResponse(request, '/?github_error=setup#repositories', [clearState]);
  }

  try {
    const redirectUri = env.GITHUB_CALLBACK_URL || new URL('/api/github/callback', request.url).toString();
    const body = new URLSearchParams({
      client_id: githubClientId,
      client_secret: githubClientSecret,
      code: query.get('code'),
      redirect_uri: redirectUri
    });
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    const token = await response.json();
    if (!response.ok || !token.access_token) {
      return redirectResponse(request, '/?github_error=token#repositories', [clearState]);
    }

    // Revalidate the account after every OAuth sign-in before storing its token.
    const profileResponse = await fetch('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + token.access_token,
        'X-GitHub-Api-Version': '2026-03-10',
        'User-Agent': 'Nu-Tab-Repository-Workspace'
      }
    });
    if (!profileResponse.ok) {
      return redirectResponse(request, '/?github_error=profile#repositories', [clearState]);
    }

    const session = tokenSession(token);
    const sealed = await sealSession(session, githubSessionSecret);
    const now = Date.now();
    const expiry = session.refresh_expires_at || session.expires_at || (now + 30 * 24 * 60 * 60 * 1000);
    const maxAge = Math.max(60, Math.min(15552000, Math.floor((expiry - now) / 1000)));
    const sessionCookie = cookieHeader(SESSION_COOKIE, sealed, maxAge);
    return redirectResponse(request, '/?github=connected#repositories', [clearState, sessionCookie]);
  } catch (_) {
    return redirectResponse(request, '/?github_error=callback#repositories', [clearState]);
  }
}
