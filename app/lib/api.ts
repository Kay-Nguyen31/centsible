const API_BASE = '';
const TOKEN_KEY = 'centsible_access_token';

let cachedAccessToken: string | null = null;
let isRefreshing = false;
let refreshPromise: any = null;
let tokenExpiryMs: number = 0;

const ACCESS_TOKEN_TTL_MS = (Number(import.meta.env.VITE_ACCESS_TOKEN_TTL) || 900) * 1000;

function loadTokenFromStorage(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveTokenToStorage(token: string) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token);
  } catch {}
}

function clearTokenFromStorage() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {}
}

/**
 * Returns true only if we have a known expiry time AND it has already passed.
 * On cold-start (tokenExpiryMs === 0), we cannot know if the cookie-backed
 * server token is still valid, so we return false and let the 401 handler
 * trigger a refresh if needed.
 */
function isTokenKnownExpired(): boolean {
  if (!cachedAccessToken) {
    cachedAccessToken = loadTokenFromStorage();
  }
  // We only know it is expired when we have a concrete expiry timestamp.
  if (!tokenExpiryMs) return false;
  return Date.now() >= tokenExpiryMs;
}

export function setAccessToken(token: string | null) {
  cachedAccessToken = token;
  if (token) {
    tokenExpiryMs = Date.now() + ACCESS_TOKEN_TTL_MS - 5000;
    saveTokenToStorage(token);
    console.log('💾 Access token cached, expires in:', ACCESS_TOKEN_TTL_MS / 1000, 's');
  } else {
    clearTokenFromStorage();
    tokenExpiryMs = 0;
  }
}

export function getAccessToken(): string | null {
  if (!cachedAccessToken) {
    cachedAccessToken = loadTokenFromStorage();
  }
  return cachedAccessToken;
}

/** Build the headers for an authenticated request. */
function buildAuthHeaders(extraHeaders?: HeadersInit): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(extraHeaders as Record<string, string> | undefined),
  };
  if (cachedAccessToken) {
    headers['Authorization'] = `Bearer ${cachedAccessToken}`;
  }
  return headers;
}

export async function apiFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  // Proactively refresh only when we have a known expiry and it has passed.
  // On cold-start (tokenExpiryMs === 0) we rely on the 401 path below.
  if (isTokenKnownExpired() && !isRefreshing) {
    console.log('⏰ Access token expired, refreshing proactively...');
    await doRefresh();
  }

  // If another call is already refreshing, wait for it before sending.
  if (isRefreshing && refreshPromise) {
    console.log('⏳ Waiting for in-flight refresh...');
    await refreshPromise;
  }

  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    credentials: 'include',
    headers: buildAuthHeaders(options.headers),
  });
  console.log(`📡 ${url}`, res.status);

  if (res.status === 401) {
    // If someone else already started a refresh while we were waiting, use it.
    if (isRefreshing && refreshPromise) {
      console.log('⏳ 401 — waiting for in-flight refresh then retrying...');
      const refreshOk = await refreshPromise;
      if (refreshOk && cachedAccessToken) {
        return fetch(`${API_BASE}${url}`, {
          ...options,
          credentials: 'include',
          headers: buildAuthHeaders(options.headers),
        });
      }
      redirectToLogin();
      return res;
    }

    // Start a new refresh.
    const refreshOk = await doRefresh();
    if (refreshOk && cachedAccessToken) {
      console.log('✅ 401 recovered — retrying request with new token...');
      return fetch(`${API_BASE}${url}`, {
        ...options,
        credentials: 'include',
        headers: buildAuthHeaders(options.headers),
      });
    }

    redirectToLogin();
    return res;
  }

  return res;
}

/** Runs a single refresh cycle. Returns true if the new token was obtained. */
async function doRefresh(): Promise<boolean> {
  if (isRefreshing && refreshPromise) {
    // Coalesce: wait for the already-running refresh.
    const result = await refreshPromise;
    return result !== null && (result as Response).ok;
  }

  isRefreshing = true;
  refreshPromise = (async (): Promise<Response | null> => {
    try {
      console.log('🔄 Refreshing token...');
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      console.log('📨 Refresh response:', res.status);
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success && data.accessToken) {
        setAccessToken(data.accessToken);
        console.log('✅ Token refreshed, userId:', data.userId);
        return res;
      }

      console.warn('🔴 Refresh failed:', data);
      return null;
    } catch (err) {
      console.error('🔴 Refresh error:', err);
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  const result = await refreshPromise;
  return result !== null && result.ok;
}

function redirectToLogin() {
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
    console.warn('🔴 Session expired — redirecting to login');
    window.location.href = '/login?expired=1';
  }
}