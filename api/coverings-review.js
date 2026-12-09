const REVIEW_BRANCH = 'dot/offspring-2026-private-review';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  const host = String(req.headers?.host ?? '').toLowerCase();
  if (!host.endsWith('.vercel.app')) return res.status(404).json({ error: 'Not found' });
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== REVIEW_BRANCH) {
    return res.status(404).json({ error: 'Not found' });
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const ref = process.env.DODEUCE_REVIEW_DB_REF;
  const key = process.env.DODEUCE_REVIEW_DB_PUBLIC_KEY;
  const token = process.env.DODEUCE_REVIEW_DB_TOKEN;
  if (ref !== 'abfyrhetmcnpaxapwuiv' ||
      !key || !/^[a-f0-9]{64}$/.test(token ?? '')) {
    return res.status(503).json({ error: 'Review database unavailable' });
  }
  try {
    const result = await fetch(`https://${ref}.supabase.co/rest/v1/rpc/read_dodeuce_review_coverings_2026_detail`, {
      method: 'POST',
      redirect: 'error',
      headers: { apikey: key, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ review_key: token }),
      signal: AbortSignal.timeout(8000),
    });
    if (!result.ok) return res.status(503).json({ error: 'Review database unavailable' });
    const rows = await result.json();
    if (!Array.isArray(rows)) return res.status(503).json({ error: 'Review database unavailable' });
    return res.status(200).json({ rows });
  } catch {
    return res.status(503).json({ error: 'Review database unavailable' });
  }
}
