const BLOCKED_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "169.254.169.254",
]);

function isPrivateIp(host: string): boolean {
  if (BLOCKED_HOSTS.has(host.toLowerCase())) return true;
  if (/^10\./.test(host)) return true;
  if (/^192\.168\./.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
  return false;
}

/**
 * Validates that an outbound affiliate redirect URL uses http(s)
 * and does not target local or private network endpoints.
 */
export function validateSafeRedirectUrl(
  rawUrl: string | null | undefined,
): URL | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === "#") return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (!parsed.hostname || isPrivateIp(parsed.hostname)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Applies configured store affiliate tracking parameter if present and not already set.
 */
export function applyAffiliateTracking(
  url: URL,
  trackingParam?: string | null,
  trackingId?: string | null,
): string {
  const result = new URL(url.toString());
  if (trackingParam && trackingId && !result.searchParams.has(trackingParam)) {
    result.searchParams.set(trackingParam, trackingId);
  }
  return result.toString();
}
