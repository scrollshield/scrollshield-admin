export const PRODUCTION_BACKEND_URL = 'https://scrollshiled-backend.onrender.com';
const LOCAL_BACKEND_PORT = (process.env.NEXT_PUBLIC_LOCAL_BACKEND_PORT || '5000').trim();

function isIpv4Address(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
}

export function isPrivateIpv4(host: string): boolean {
  if (!isIpv4Address(host)) return false;
  const parts = host.split('.').map(Number);
  if (parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  return (
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

export function isLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return false;
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    isPrivateIpv4(host)
  );
}

export function isLocalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return isLocalHostname(parsed.hostname);
  } catch {
    return false;
  }
}

export function getProductionBackendUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_BACKEND_URL || '').trim().replace(/\/+$/, '');
  if (configured && !isLocalUrl(configured)) {
    return configured;
  }
  return PRODUCTION_BACKEND_URL;
}

export function isRunningLocally(): boolean {
  if (typeof window !== 'undefined') {
    return isLocalHostname(window.location.hostname);
  }
  if (
    process.env.NETLIFY === 'true' ||
    process.env.VERCEL === '1' ||
    process.env.CI === 'true' ||
    process.env.NODE_ENV === 'production'
  ) {
    return false;
  }
  return true;
}

function getBuildDetectedLocalIp(): string {
  const detected = (process.env.NEXT_PUBLIC_LOCAL_LAN_IP || '').trim();
  if (detected && isIpv4Address(detected)) {
    return detected;
  }
  return '127.0.0.1';
}

/**
 * Synchronous initial backend URL:
 * - On Netlify / any deployed domain -> https://scrollshiled-backend.onrender.com
 * - Locally -> http://<current-LAN-IP>:5000 (never localhost)
 */
export function getInitialBackendBaseUrl(): string {
  if (!isRunningLocally()) {
    return getProductionBackendUrl();
  }

  if (typeof window !== 'undefined') {
    const currentHost = window.location.hostname;
    if (isPrivateIpv4(currentHost) && currentHost !== '127.0.0.1') {
      return `http://${currentHost}:${LOCAL_BACKEND_PORT}`;
    }
  }

  return `http://${getBuildDetectedLocalIp()}:${LOCAL_BACKEND_PORT}`;
}

let cachedLocalBackendUrl: string | null = null;
let inflightLocalResolution: Promise<string> | null = null;

/**
 * Async backend URL resolver:
 * - On Netlify / production servers -> returns Render URL immediately (0 extra calls).
 * - Locally -> queries /api/local-backend once to get the machine's LIVE active LAN IPv4
 *   so Wi-Fi / IP changes work automatically without restarting or editing files.
 */
export async function resolveBackendBaseUrl(forceRefresh = false): Promise<string> {
  if (!isRunningLocally()) {
    return getProductionBackendUrl();
  }

  if (typeof window !== 'undefined') {
    const currentHost = window.location.hostname;
    if (isPrivateIpv4(currentHost) && currentHost !== '127.0.0.1') {
      return `http://${currentHost}:${LOCAL_BACKEND_PORT}`;
    }
  }

  if (cachedLocalBackendUrl && !forceRefresh) {
    return cachedLocalBackendUrl;
  }

  if (inflightLocalResolution && !forceRefresh) {
    return inflightLocalResolution;
  }

  const promise: Promise<string> = (async () => {
    try {
      const res = await fetch('/api/local-backend', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.backendUrl === 'string' && data.backendUrl.trim()) {
          const resolved = data.backendUrl.trim().replace(/\/+$/, '');
          cachedLocalBackendUrl = resolved;
          return resolved;
        }
      }
    } catch {
      // Fallback to startup auto-detected LAN IP
    } finally {
      inflightLocalResolution = null;
    }
    return getInitialBackendBaseUrl();
  })();

  inflightLocalResolution = promise;
  return promise;
}
