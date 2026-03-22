/** Decode JWT payload (client-side only; does not verify signature). */
export function decodeJwtPayload(token: string): { exp?: number; iat?: number } | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payload = parts[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as { exp?: number; iat?: number };
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string, skewSeconds = 45): boolean {
  const p = decodeJwtPayload(token);
  if (p?.exp == null) return false;
  return Date.now() >= p.exp * 1000 - skewSeconds * 1000;
}
