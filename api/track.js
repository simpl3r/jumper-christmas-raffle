// Vercel Serverless Function: POST /api/track
// Records wallet check events in Upstash Redis / Vercel KV (zero dependencies).

const WALLET_RE = /^0x[a-fA-F0-9]{40}$/;

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return { url, token };
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { url, token } = getRedisConfig();
  if (!url || !token) {
    return res.status(503).json({ error: 'Redis storage is not configured' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Missing request body' });
  }

  const wallet = String(body.wallet || '').trim();
  if (!WALLET_RE.test(wallet)) {
    return res.status(400).json({ error: 'Invalid EVM wallet address' });
  }

  const walletLower = wallet.toLowerCase();
  const nowIso = new Date().toISOString();
  const dayKey = nowIso.slice(0, 10);

  const raw = body.rawVolumeUsd || {};
  const snapshot = {
    wallet,
    lastCheckedAt: nowIso,
    rawVolumeUsd: {
      stable: num(raw.stable),
      nonStable: num(raw.nonStable),
      rwa: num(raw.rwa),
      total: num(raw.total),
    },
    eligibleVolumeUsd: num(body.eligibleVolumeUsd),
    multiplier: Math.max(0, Math.min(15, Math.floor(Number(body.multiplier) || 0))),
    eligibleTxCount: Math.max(0, Math.floor(Number(body.eligibleTxCount) || 0)),
    totalTxCount: Math.max(0, Math.floor(Number(body.totalTxCount) || 0)),
    lang: body.lang === 'ru' ? 'ru' : 'en',
  };

  const eventRecord = {
    checkedAt: nowIso,
    wallet,
    eligibleVolumeUsd: snapshot.eligibleVolumeUsd,
    multiplier: snapshot.multiplier,
    rawVolumeUsd: snapshot.rawVolumeUsd,
    eligibleTxCount: snapshot.eligibleTxCount,
    lang: snapshot.lang,
  };

  const pipeline = [
    ['INCR', 'jcr:total_checks'],
    ['INCR', `jcr:daily:${dayKey}`],
    ['SADD', 'jcr:unique_wallets', walletLower],
    ['HINCRBY', 'jcr:wallet_counts', walletLower, '1'],
    ['HSET', 'jcr:wallet_latest', walletLower, JSON.stringify(snapshot)],
    ['LPUSH', 'jcr:recent_checks', JSON.stringify(eventRecord)],
    ['LTRIM', 'jcr:recent_checks', '0', '499'],
  ];

  try {
    const resp = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pipeline),
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      return res.status(502).json({ error: 'Storage write failed', detail: errText.slice(0, 120) });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(502).json({ error: 'Storage request failed', detail: String(err.message || err) });
  }
}
