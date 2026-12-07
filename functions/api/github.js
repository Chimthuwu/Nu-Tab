const SESSION_COOKIE = 'nu_tab_github_session';
const API_VERSION = '2026-03-10';
const encoder = new TextEncoder();

function jsonResponse(payload, status = 200, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      ...headers
    }
  });
}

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

function cookieHeader(name, value, maxAge) {
  return name + '=' + value + '; Path=/; Max-Age=' + maxAge + '; Secure; HttpOnly; SameSite=Lax';
}

function clearCookieHeader(name) {
  return name + '=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax';
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized + '='.repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function encryptionKey(secret) {
  if (!secret || secret.length < 32) throw new Error('GitHub session encryption is not configured.');
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(secret));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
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

async function unsealSession(value, secret) {
  const parts = String(value || '').split('.');
  if (parts.length !== 2) return null;
  try {
    const key = await encryptionKey(secret);
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64UrlToBytes(parts[0]) },
      key,
      base64UrlToBytes(parts[1])
    );
    const session = JSON.parse(new TextDecoder().decode(plaintext));
    return session && typeof session.access_token === 'string' ? session : null;
  } catch (_) {
    return null;
  }
}

async function sessionCookie(session, env) {
  const value = await sealSession(session, String(env.GITHUB_SESSION_SECRET || '').trim());
  const now = Date.now();
  const expiry = session.refresh_expires_at || session.expires_at || (now + 30 * 24 * 60 * 60 * 1000);
  const maxAge = Math.max(60, Math.min(15552000, Math.floor((expiry - now) / 1000)));
  return cookieHeader(SESSION_COOKIE, value, maxAge);
}

async function getSession(request, env) {
  const githubClientId = String(env.GITHUB_CLIENT_ID || '').trim();
  const githubClientSecret = String(env.GITHUB_CLIENT_SECRET || '').trim();
  const githubSessionSecret = String(env.GITHUB_SESSION_SECRET || '').trim();
  const cookie = readCookies(request)[SESSION_COOKIE];
  if (!cookie) return { session: null };
  let session = await unsealSession(cookie, githubSessionSecret);
  if (!session) return { session: null, clear: true };

  if (session.expires_at && session.expires_at <= Date.now() + 90000) {
    if (!session.refresh_token || !githubClientId || !githubClientSecret) {
      return { session: null, clear: true };
    }
    try {
      const body = new URLSearchParams({
        client_id: githubClientId,
        client_secret: githubClientSecret,
        grant_type: 'refresh_token',
        refresh_token: session.refresh_token
      });
      const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body
      });
      const token = await response.json();
      if (!response.ok || !token.access_token) return { session: null, clear: true };
      session = {
        access_token: token.access_token,
        refresh_token: token.refresh_token || session.refresh_token,
        expires_at: token.expires_in ? Date.now() + Number(token.expires_in) * 1000 : null,
        refresh_expires_at: token.refresh_token_expires_in ? Date.now() + Number(token.refresh_token_expires_in) * 1000 : session.refresh_expires_at,
        scope: token.scope || session.scope || ''
      };
      return { session, setCookie: await sessionCookie(session, env) };
    } catch (_) {
      return { session: null, clear: true };
    }
  }
  return { session };
}

async function githubRequest(path, token, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/vnd.github+json');
  headers.set('Authorization', 'Bearer ' + token);
  headers.set('X-GitHub-Api-Version', API_VERSION);
  headers.set('User-Agent', 'Nu-Tab-Repository-Workspace');
  if (options.body) headers.set('Content-Type', 'application/json');
  const response = await fetch('https://api.github.com' + path, { ...options, headers });
  let payload = {};
  try { payload = await response.json(); } catch (_) {}
  return { response, payload };
}

function safeRepo(repo) {
  return {
    id: repo.id,
    name: repo.name,
    full_name: repo.full_name,
    description: repo.description || '',
    private: !!repo.private,
    html_url: typeof repo.html_url === 'string' && repo.html_url.startsWith('https://github.com/') ? repo.html_url : '',
    clone_url: typeof repo.clone_url === 'string' && repo.clone_url.startsWith('https://github.com/') ? repo.clone_url : '',
    language: repo.language || '',
    stargazers_count: Number(repo.stargazers_count || 0),
    forks_count: Number(repo.forks_count || 0),
    updated_at: repo.updated_at || '',
    default_branch: repo.default_branch || '',
    owner: { login: repo.owner?.login || '', avatar_url: repo.owner?.avatar_url || '' }
  };
}

function githubError(result, fallback) {
  const status = result.response.status;
  if (status === 401) return 'GitHub authorization expired. Reconnect your account.';
  if (status === 403 && result.response.headers.get('X-RateLimit-Remaining') === '0') return 'GitHub API rate limit reached. Try again shortly.';
  if (status === 422) return result.payload.message || 'GitHub could not create that repository. Check the name and try again.';
  return result.payload.message || fallback || 'GitHub returned an error (' + status + ').';
}

function validOrigin(request) {
  const origin = request.headers.get('Origin');
  return !!origin && origin === new URL(request.url).origin;
}

function callbackUrl(request, env) {
  return env.GITHUB_CALLBACK_URL || new URL('/api/github/callback', request.url).toString();
}

function repositoryNameIsValid(name) {
  return typeof name === 'string' && name.length >= 1 && name.length <= 100 &&
    /^[A-Za-z0-9._-]+$/.test(name) && name !== '.' && name !== '..';
}

const ALLOWED_GITIGNORE = new Set(['Node', 'Python', 'Godot', 'VisualStudioCode', 'Unity', 'Java', 'Go', 'Rust', '']);
const ALLOWED_LICENSE = new Set(['mit', 'apache-2.0', 'gpl-3.0', 'mpl-2.0', 'unlicense', '']);

export async function onRequest(context) {
  const { request, env } = context;
  // Cloudflare dashboard copy/paste can leave surrounding whitespace in secrets.
  const githubClientId = String(env.GITHUB_CLIENT_ID || '').trim();
  const githubClientSecret = String(env.GITHUB_CLIENT_SECRET || '').trim();
  const githubSessionSecret = String(env.GITHUB_SESSION_SECRET || '').trim();
  const url = new URL(request.url);
  const action = url.searchParams.get('action') || '';

  if (request.method === 'GET' && action === 'connect') {
    if (!githubClientId || !githubClientSecret || !githubSessionSecret) {
      return jsonResponse({ error: 'GitHub integration is not configured yet. Follow the GitHub setup steps in the Nu-Tab README.' }, 503);
    }
    const state = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
    const authorize = new URL('https://github.com/login/oauth/authorize');
    authorize.searchParams.set('client_id', githubClientId);
    authorize.searchParams.set('redirect_uri', callbackUrl(request, env));
    authorize.searchParams.set('scope', 'repo read:user offline_access');
    authorize.searchParams.set('state', state);
    authorize.searchParams.set('prompt', 'select_account');
    return jsonResponse(
      { authorize_url: authorize.toString() },
      200,
      { 'Set-Cookie': cookieHeader('nu_tab_github_oauth_state', state, 600) }
    );
  }

  if (request.method === 'POST' && action === 'disconnect') {
    if (!validOrigin(request)) return jsonResponse({ error: 'Invalid request origin.' }, 403);
    // Revoke the token at GitHub too; the cookie is cleared even if that fails.
    const session = await unsealSession(readCookies(request)[SESSION_COOKIE], githubSessionSecret);
    let revoked = false;
    if (session && githubClientId && githubClientSecret) {
      try {
        const response = await fetch('https://api.github.com/applications/' + encodeURIComponent(githubClientId) + '/token', {
          method: 'DELETE',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: 'Basic ' + btoa(githubClientId + ':' + githubClientSecret),
            'Content-Type': 'application/json',
            'X-GitHub-Api-Version': API_VERSION,
            'User-Agent': 'Nu-Tab-Repository-Workspace'
          },
          body: JSON.stringify({ access_token: session.access_token })
        });
        revoked = response.status === 204;
      } catch (_) {}
    }
    return jsonResponse({ connected: false, revoked }, 200, { 'Set-Cookie': clearCookieHeader(SESSION_COOKIE) });
  }

  if (request.method === 'GET' && action === 'status') {
    if (!githubClientId || !githubClientSecret || !githubSessionSecret) {
      return jsonResponse({ connected: false, setup_required: true });
    }
    const auth = await getSession(request, env);
    if (!auth.session) {
      return jsonResponse({ connected: false }, 200, auth.clear ? { 'Set-Cookie': clearCookieHeader(SESSION_COOKIE) } : {});
    }
    const result = await githubRequest('/user', auth.session.access_token);
    if (!result.response.ok) {
      const headers = {};
      if (auth.setCookie) headers['Set-Cookie'] = auth.setCookie;
      if (result.response.status === 401) headers['Set-Cookie'] = clearCookieHeader(SESSION_COOKIE);
      return jsonResponse({ connected: false, error: githubError(result, 'Could not verify the GitHub account.') }, 200, headers);
    }
    const user = result.payload;
    return jsonResponse({
      connected: true,
      user: {
        login: user.login,
        name: user.name || user.login,
        avatar_url: user.avatar_url || '',
        html_url: user.html_url || ''
      }
    }, 200, auth.setCookie ? { 'Set-Cookie': auth.setCookie } : {});
  }

  if (!['GET', 'POST'].includes(request.method)) {
    return jsonResponse({ error: 'Method not allowed.' }, 405, { Allow: 'GET, POST' });
  }

  if (request.method === 'POST' && !validOrigin(request)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }

  const auth = await getSession(request, env);
  if (!auth.session) {
    return jsonResponse({ error: 'Connect your GitHub account to continue.' }, 401, auth.clear ? { 'Set-Cookie': clearCookieHeader(SESSION_COOKIE) } : {});
  }

  if (request.method === 'GET' && action === 'repos') {
    const page = Math.max(1, Math.min(1000, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1));
    const query = new URLSearchParams({
      visibility: 'all',
      affiliation: 'owner,collaborator,organization_member',
      sort: 'updated',
      direction: 'desc',
      per_page: '50',
      page: String(page)
    });
    const result = await githubRequest('/user/repos?' + query.toString(), auth.session.access_token);
    if (!result.response.ok) return jsonResponse({ error: githubError(result, 'Could not load repositories.') }, result.response.status, auth.setCookie ? { 'Set-Cookie': auth.setCookie } : {});
    const links = result.response.headers.get('Link') || '';
    return jsonResponse({
      repositories: (result.payload || []).map(safeRepo),
      page,
      has_more: /rel="next"/.test(links)
    }, 200, auth.setCookie ? { 'Set-Cookie': auth.setCookie } : {});
  }

  if (request.method === 'GET' && action === 'search') {
    const term = (url.searchParams.get('q') || '').trim();
    if (term.length < 2 || term.length > 200) return jsonResponse({ error: 'Enter at least two characters (maximum 200).' }, 400);
    const query = new URLSearchParams({
      q: term + ' in:name,description',
      sort: 'updated',
      order: 'desc',
      per_page: '30'
    });
    const result = await githubRequest('/search/repositories?' + query.toString(), auth.session.access_token);
    if (!result.response.ok) return jsonResponse({ error: githubError(result, 'Repository search failed.') }, result.response.status, auth.setCookie ? { 'Set-Cookie': auth.setCookie } : {});
    return jsonResponse({
      repositories: (result.payload.items || []).map(safeRepo),
      total_count: Number(result.payload.total_count || 0),
      incomplete_results: !!result.payload.incomplete_results
    }, 200, auth.setCookie ? { 'Set-Cookie': auth.setCookie } : {});
  }

  if (request.method === 'POST' && action === 'create') {
    let input;
    try { input = await request.json(); } catch (_) { return jsonResponse({ error: 'A valid JSON request is required.' }, 400); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return jsonResponse({ error: 'A repository configuration object is required.' }, 400);
    const name = String(input.name || '').trim();
    if (!repositoryNameIsValid(name)) {
      return jsonResponse({ error: 'Use 1–100 letters, numbers, dots, hyphens or underscores for the repository name.' }, 400);
    }
    const description = String(input.description || '').trim();
    if (description.length > 350) return jsonResponse({ error: 'Descriptions must be 350 characters or fewer.' }, 400);
    let homepage = '';
    if (input.homepage) {
      try {
        const parsed = new URL(String(input.homepage));
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('scheme');
        homepage = parsed.toString();
      } catch (_) {
        return jsonResponse({ error: 'Homepage must be a valid http or https URL.' }, 400);
      }
    }
    const gitignore = ALLOWED_GITIGNORE.has(input.gitignore_template) ? input.gitignore_template : '';
    const license = ALLOWED_LICENSE.has(input.license_template) ? input.license_template : '';
    const autoInit = input.auto_init !== false;
    if (!autoInit && (gitignore || license)) {
      return jsonResponse({ error: 'Enable README initialization to add a .gitignore or licence template.' }, 400);
    }
    const payload = {
      name,
      description,
      private: input.private !== false,
      auto_init: autoInit,
      has_issues: input.has_issues !== false,
      has_projects: false,
      has_wiki: false,
      has_discussions: false
    };
    if (homepage) payload.homepage = homepage;
    if (gitignore) payload.gitignore_template = gitignore;
    if (license) payload.license_template = license;
    const result = await githubRequest('/user/repos', auth.session.access_token, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    if (!result.response.ok) {
      return jsonResponse({ error: githubError(result, 'Repository creation failed.') }, result.response.status, auth.setCookie ? { 'Set-Cookie': auth.setCookie } : {});
    }
    return jsonResponse({ repository: safeRepo(result.payload) }, 201, auth.setCookie ? { 'Set-Cookie': auth.setCookie } : {});
  }

  return jsonResponse({ error: 'Unknown GitHub action.' }, 404);
}
