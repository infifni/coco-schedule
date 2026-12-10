// The client address as the reverse proxy saw it. X-Real-IP is set by the
// proxy itself, and the proxy appends the address it saw to the end of
// X-Forwarded-For. The first X-Forwarded-For entry is whatever the client
// sent, so it is never used.
export const clientIp = (req: Record<string, any>): string | undefined => {
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }

  const forwarded = String(req.headers?.['x-forwarded-for'] || '')
    .split(',')
    .pop()
    ?.trim();

  return forwarded || req.ip || undefined;
};
