// Vercel Serverless Function: GET/DELETE /api/stats
// Protected admin analytics endpoint returning aggregated counters and unique wallets.

import crypto from 'node:crypto';

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return { url, token };
}

function isAuthorized(req) {
  const expected = process.env.STATS_ADMIN_TOKEN;
  if (!expected) return { ok: false, status: 503, error: 'STATS_ADMIN_TOKEN is not configured' };

  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const queryToken = typeof req.query?.token === 'string' ? req.query.token.trim() : '';
  const provided = bearer || queryToken;

  if (!provided) return { ok: false, status: 401, error: 'Unauthorized' };

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }
  return { ok: true };
}

function pairsToObject(raw) {
  if (!raw) return {};
  if (Array.isArray(raw)) {
    const out = {};
    for (let i = 0; i < raw.length; i += 2) {
      out[raw[i]] = raw[i + 1];
    }
    return out;
  }
  return typeof raw === 'object' ? raw : {};
}

async function redisPipeline(url, token, commands) {
  const resp = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  });
  if (!resp.ok) {
    throw new Error(`Redis HTTP ${resp.status}`);
  }
  return resp.json();
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const isReset =
    req.method === 'DELETE' ||
    (req.method === 'POST' && req.query?.action === 'reset');

  if (req.method !== 'GET' && !isReset) {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const auth = isAuthorized(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error });
  }

  const { url, token } = getRedisConfig();
  if (!url || !token) {
    return res.status(503).json({ error: 'Redis storage is not configured' });
  }

  const today = new Date().toISOString().slice(0, 10);

  if (isReset) {
    try {
      const scanRes = await redisPipeline(url, token, [['KEYS', 'jcr:*']]);
      const keys = Array.isArray(scanRes[0]?.result) ? scanRes[0].result : [];
      if (keys.length > 0) {
        await redisPipeline(url, token, [['DEL', ...keys]]);
      }
      return res.status(200).json({ ok: true, clearedKeys: keys.length, clearedAt: new Date().toISOString() });
    } catch (err) {
      return res.status(502).json({ error: 'Failed to reset stats', detail: String(err.message || err) });
    }
  }

  try {
    const results = await redisPipeline(url, token, [
      ['GET', 'jcr:total_checks'],
      ['SCARD', 'jcr:unique_wallets'],
      ['GET', `jcr:daily:${today}`],
      ['HGETALL', 'jcr:wallet_counts'],
      ['HGETALL', 'jcr:wallet_latest'],
    ]);

    const totalChecks = Number(results[0]?.result || 0);
    const uniqueWalletsCount = Number(results[1]?.result || 0);
    const checksToday = Number(results[2]?.result || 0);
    const countsMap = pairsToObject(results[3]?.result);
    const latestMap = pairsToObject(results[4]?.result);

    const wallets = Object.keys(countsMap).map((addrLower) => {
      let info = {};
      try {
        info = JSON.parse(latestMap[addrLower] || '{}');
      } catch {
        info = {};
      }
      return {
        wallet: info.wallet || addrLower,
        checksCount: Number(countsMap[addrLower] || 1),
        lastCheckedAt: info.lastCheckedAt || null,
        jumperPassLevel: typeof info.jumperPassLevel === 'number' ? info.jumperPassLevel : null,
        baseTickets: typeof info.baseTickets === 'number' ? info.baseTickets : null,
        multiplier: Number(info.multiplier || 0),
        totalTickets: typeof info.totalTickets === 'number' ? info.totalTickets : null,
        rawVolumeUsd: info.rawVolumeUsd || { stable: 0, nonStable: 0, rwa: 0, total: 0 },
        eligibleVolumeUsd: Number(info.eligibleVolumeUsd || 0),
        eligibleTxCount: Number(info.eligibleTxCount || 0),
        totalTxCount: Number(info.totalTxCount || 0),
        lang: info.lang || 'en',
      };
    });

    const sortBy = String(req.query?.sort || 'recent');
    if (sortBy === 'checks') {
      wallets.sort((a, b) => b.checksCount - a.checksCount);
    } else if (sortBy === 'volume') {
      wallets.sort((a, b) => b.eligibleVolumeUsd - a.eligibleVolumeUsd);
    } else if (sortBy === 'tickets') {
      wallets.sort((a, b) => (b.totalTickets || 0) - (a.totalTickets || 0));
    } else {
      wallets.sort((a, b) => String(b.lastCheckedAt || '').localeCompare(String(a.lastCheckedAt || '')));
    }

    const round2 = (v) => Math.round(v * 100) / 100;
    const aggStable = round2(wallets.reduce((s, w) => s + (w.rawVolumeUsd?.stable || 0), 0));
    const aggNonStable = round2(wallets.reduce((s, w) => s + (w.rawVolumeUsd?.nonStable || 0), 0));
    const aggRwa = round2(wallets.reduce((s, w) => s + (w.rawVolumeUsd?.rwa || 0), 0));
    const aggRawTotal = round2(aggStable + aggNonStable + aggRwa);
    const aggEligible = round2(wallets.reduce((s, w) => s + (w.eligibleVolumeUsd || 0), 0));

    const payload = {
      generatedAt: new Date().toISOString(),
      summary: {
        totalChecks,
        uniqueWallets: uniqueWalletsCount,
        checksTodayUtc: checksToday,
        aggregateRawVolumeUsd: {
          stable: aggStable,
          nonStable: aggNonStable,
          rwa: aggRwa,
          total: aggRawTotal,
        },
        aggregateEligibleVolumeUsd: aggEligible,
      },
      wallets,
    };

    if (req.query?.download === '1' || req.query?.download === 'true') {
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="jumper-raffle-stats-${today}.json"`,
      );
    }

    return res.status(200).json(payload);
  } catch (err) {
    return res.status(502).json({ error: 'Storage request failed', detail: String(err.message || err) });
  }
}
