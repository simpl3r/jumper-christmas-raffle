/**
 * Jumper Christmas Raffle — Calculation & Classification Engine
 *
 * Official rules (https://jumper.xyz/missions/jumper-christmas-raffle):
 * - Base tickets determined by Jumper Pass Level
 * - Multiplier determined by cumulative eligible volume (>= $1,000)
 * - Asset weights: 1x stable-to-stable, 3x non-stable, 5x Jumper RWA
 * - EVM chains only; excludes Perps, Earn, wrapping/unwrapping
 */

export const LEVEL_TIERS = [
  { min: 0, max: 5, label: 'Level <6', tickets: 1 },
  { min: 6, max: 9, label: 'Level 6–9', tickets: 2 },
  { min: 10, max: 15, label: 'Level 10–15', tickets: 3 },
  { min: 16, max: 20, label: 'Level 16–20', tickets: 5 },
  { min: 21, max: 25, label: 'Level 21–25', tickets: 8 },
  { min: 26, max: 29, label: 'Level 26–29', tickets: 11 },
  { min: 30, max: 34, label: 'Level 30–34', tickets: 15 },
  { min: 35, max: Infinity, label: 'Level 35+', tickets: 20 },
];

export const MULTIPLIER_TIERS = [
  { min: 1_000, max: 9_999.9999, label: '$1,000–$9,999', multiplier: 1 },
  { min: 10_000, max: 49_999.9999, label: '$10,000–$49,999', multiplier: 2 },
  { min: 50_000, max: 99_999.9999, label: '$50,000–$99,999', multiplier: 3 },
  { min: 100_000, max: 249_999.9999, label: '$100,000–$249,999', multiplier: 5 },
  { min: 250_000, max: 999_999.9999, label: '$250,000–$999,999', multiplier: 7 },
  { min: 1_000_000, max: 9_999_999.9999, label: '$1,000,000–$9,999,999', multiplier: 10 },
  { min: 10_000_000, max: Infinity, label: '$10,000,000+', multiplier: 15 },
];

// Common EVM stablecoin symbols (fallback for client-side PoC; production backend should match by chainId + tokenAddress)
export const STABLECOIN_SYMBOLS = new Set([
  'USDC', 'USDC.E', 'USDCE', 'USDBC', 'USDT', 'USDT.E', 'USDT0', 'DAI', 'SDAI', 'XDAI', 'WXDAI',
  'USDS', 'SUSDS', 'USDE', 'SUSDE', 'FDUSD', 'FRAX', 'SFRAX', 'FRXUSD', 'SFRXUSD', 'PYUSD',
  'EURC', 'EUROC', 'EURS', 'EURE', 'EURA', 'AGEUR', 'VEUR', 'EURT', 'CEUR',
  'GHO', 'SGHO', 'CRVUSD', 'SCRVUSD', 'LUSD', 'BOLD', 'TUSD', 'BUSD', 'USDP', 'GUSD', 'USDD',
  'USDG', 'USD0', 'USD0++', 'USD1', 'USDSC', 'AUSD', 'RLUSD', 'MIM', 'DOLA', 'ALUSD', 'SUSD',
  'CUSD', 'USDM', 'WUSDM', 'HONEY', 'USDB', 'USDTB', 'FEUSD', 'USDHL', 'USDXL', 'USDF', 'SUSDF',
  'USDY', 'DEUSD', 'FXUSD', 'OUSD', 'WOUSD', 'MUSD', 'EUSD', 'USD+', 'WUSD+', 'USR', 'WSTUSR',
  'USDZ', 'SUSDZ', 'USDX', 'SUSDX', 'USDN', 'LVLUSD', 'SLVLUSD', 'MSUSD', 'PATHUSD', 'APXUSD',
  'BYUSD', 'YUSD', 'SYUSD', 'NUSD', 'SNUSD', 'REUSD', 'ZCHF', 'XSGD', 'BRZ', 'JPYC', 'CADC',
  'FUSDC', 'FUSDT', 'AUSDC', 'AUSDT', 'CUSDC', 'SUSDC', 'SYRUPUSDC',
]);

// Known tokenized RWA tickers traded on rwa.jumper.xyz (xStocks, Ondo Global Markets, etc.)
export const RWA_SYMBOL_PATTERNS = [
  /^[A-Z]{2,5}x$/i,   // e.g. TSLAx, NVDAx, AAPLx, SPYx, QQQx, MSTRx, COINx
  /^[A-Z]{2,5}on$/i,  // e.g. SPYon, QQQon, TSLAon, NVDAon
];

// Native <-> Wrapped pairs excluded by mission rules ("wrapping and unwrapping")
const WRAP_PAIRS = new Set([
  'ETH:WETH', 'WETH:ETH',
  'MATIC:WMATIC', 'WMATIC:MATIC',
  'POL:WPOL', 'WPOL:POL',
  'BNB:WBNB', 'WBNB:BNB',
  'AVAX:WAVAX', 'WAVAX:AVAX',
  'FTM:WFTM', 'WFTM:FTM',
  'S:WS', 'WS:S',
  'XDAI:WXDAI', 'WXDAI:XDAI',
  'MNT:WMNT', 'WMNT:MNT',
  'BERA:WBERA', 'WBERA:BERA',
  'HYPE:WHYPE', 'WHYPE:HYPE',
  'MON:WMON', 'WMON:MON',
]);

// Non-EVM LI.FI chain IDs to exclude per "across EVM chains" rule
const NON_EVM_CHAIN_IDS = new Set([
  1151111081099710, // Solana
  20000000000001,   // Bitcoin
  9270000000000000, // Sui
]);

export function getLevelTier(level) {
  const safeLevel = Math.max(0, Math.floor(Number(level) || 0));
  const idx = LEVEL_TIERS.findIndex((t) => safeLevel >= t.min && safeLevel <= t.max);
  const tier = LEVEL_TIERS[idx === -1 ? 0 : idx];
  const nextTier = idx >= 0 && idx < LEVEL_TIERS.length - 1 ? LEVEL_TIERS[idx + 1] : null;
  return { level: safeLevel, tier, nextTier };
}

export function getMultiplierTier(eligibleVolumeUsd) {
  const vol = Math.max(0, Number(eligibleVolumeUsd) || 0);
  if (vol < 1_000) {
    return {
      multiplier: 0,
      tier: null,
      nextTier: MULTIPLIER_TIERS[0],
      isEligible: false,
    };
  }
  const idx = MULTIPLIER_TIERS.findIndex((t) => vol >= t.min && vol <= t.max);
  const tier = MULTIPLIER_TIERS[idx === -1 ? MULTIPLIER_TIERS.length - 1 : idx];
  const nextTier = idx >= 0 && idx < MULTIPLIER_TIERS.length - 1 ? MULTIPLIER_TIERS[idx + 1] : null;
  return {
    multiplier: tier.multiplier,
    tier,
    nextTier,
    isEligible: true,
  };
}

export function calculateRaffleProgress({
  level,
  rawStableUsd = 0,
  rawNonStableUsd = 0,
  rawRwaUsd = 0,
}) {
  const s1 = Math.max(0, Number(rawStableUsd) || 0);
  const s3 = Math.max(0, Number(rawNonStableUsd) || 0);
  const s5 = Math.max(0, Number(rawRwaUsd) || 0);

  const elig1 = s1 * 1;
  const elig3 = s3 * 3;
  const elig5 = s5 * 5;

  const rawTotalUsd = s1 + s3 + s5;
  const eligibleTotalUsd = elig1 + elig3 + elig5;

  const levelInfo = getLevelTier(level);
  const multInfo = getMultiplierTier(eligibleTotalUsd);

  const baseTickets = levelInfo.tier.tickets;
  const totalTickets = baseTickets * multInfo.multiplier;

  let nextTierProgress = null;
  if (multInfo.nextTier) {
    const remainingEligibleUsd = Math.max(0, multInfo.nextTier.min - eligibleTotalUsd);
    const prevFloor = multInfo.tier ? multInfo.tier.min : 0;
    const span = multInfo.nextTier.min - prevFloor;
    const pct = span > 0 ? Math.min(100, Math.max(0, ((eligibleTotalUsd - prevFloor) / span) * 100)) : 0;
    nextTierProgress = {
      multiplier: multInfo.nextTier.multiplier,
      requiredEligibleUsd: multInfo.nextTier.min,
      remainingEligibleUsd,
      progressPct: pct,
      ticketsAtNextTier: baseTickets * multInfo.nextTier.multiplier,
      ticketGain: baseTickets * (multInfo.nextTier.multiplier - multInfo.multiplier),
      equivalentRawUsd: {
        stable1x: Math.ceil(remainingEligibleUsd),
        nonStable3x: Math.ceil(remainingEligibleUsd / 3),
        rwa5x: Math.ceil(remainingEligibleUsd / 5),
      },
    };
  }

  return {
    level: levelInfo.level,
    levelTier: levelInfo.tier,
    nextLevelTier: levelInfo.nextTier,
    baseTickets,
    multiplier: multInfo.multiplier,
    multiplierTier: multInfo.tier,
    isEligible: multInfo.isEligible,
    totalTickets,
    raw: {
      stable1xUsd: s1,
      nonStable3xUsd: s3,
      rwa5xUsd: s5,
      totalUsd: rawTotalUsd,
    },
    eligible: {
      stable1xUsd: elig1,
      nonStable3xUsd: elig3,
      rwa5xUsd: elig5,
      totalUsd: eligibleTotalUsd,
    },
    nextTierProgress,
  };
}

const STABLECOIN_DERIVATIVE_RE =
  /(USDC|USDT|USDBC|DAI|USDE|USDS|CRVUSD|PYUSD|EURC|EURE|^USD[A-Z0-9.+_-]{0,4}$|^[A-Z0-9._-]{1,6}USD[A-Z0-9.+_-]{0,2}$)/;

export function isStablecoinSymbol(symbol) {
  if (!symbol) return false;
  const normalized = symbol.trim().toUpperCase().replace(/₮/g, 'T');
  return STABLECOIN_SYMBOLS.has(normalized) || STABLECOIN_DERIVATIVE_RE.test(normalized);
}

export function isRwaSymbol(symbol) {
  if (!symbol) return false;
  const clean = symbol.trim();
  return RWA_SYMBOL_PATTERNS.some((re) => re.test(clean));
}

export function isWrapUnwrap(fromSym, toSym, fromChainId, toChainId, tool = '') {
  if (String(tool || '').toLowerCase().includes('wrapper')) return true;
  if (fromChainId !== toChainId) return false;
  const f = (fromSym || '').trim().toUpperCase();
  const t = (toSym || '').trim().toUpperCase();
  if (!f || !t) return false;
  if (f === t) return true;
  if (f === `W${t}` || t === `W${f}`) return true;
  return WRAP_PAIRS.has(`${f}:${t}`);
}

export function isJumperIntegrator(integrator) {
  if (!integrator) return false;
  const lower = String(integrator).toLowerCase();
  return lower.includes('jumper');
}

export function isEarnOrPerpsTransfer(tx, integrator) {
  const lowerInt = String(integrator || '').toLowerCase();
  if (lowerInt.includes('earn') || lowerInt.includes('perp')) {
    return true;
  }

  const tools = [
    tx.tool,
    tx.sending?.tool,
    tx.receiving?.tool,
    tx.substatus,
    tx.metadata?.action,
  ]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase());

  return tools.some(
    (t) =>
      t.includes('earn') ||
      t.includes('perp') ||
      t.includes('vault') ||
      t.includes('deposit'),
  );
}

/**
 * Classify a single LI.FI transfer record from /v2/analytics/transfers
 */
export function classifyTransfer(
  tx,
  { jumperOnly = true, excludeWraps = true, excludeEarn = true } = {},
) {
  const sending = tx.sending || {};
  const receiving = tx.receiving || {};
  const fromToken = sending.token || {};
  const toToken = receiving.token || {};

  const fromChainId = Number(sending.chainId || fromToken.chainId || 0);
  const toChainId = Number(receiving.chainId || toToken.chainId || 0);
  const fromSymbol = fromToken.symbol || '?';
  const toSymbol = toToken.symbol || '?';
  const integrator = tx.integrator || tx.metadata?.integrator || '';

  const rawUsd = Number(sending.amountUSD || receiving.amountUSD || 0);
  const timestamp = Number(sending.timestamp || receiving.timestamp || 0);

  const base = {
    txId: tx.transactionId || sending.txHash || '',
    txHash: sending.txHash || receiving.txHash || '',
    explorerUrl: tx.lifiExplorerLink || (sending.txHash ? `https://scan.li.fi/tx/${sending.txHash}` : ''),
    timestamp,
    fromChainId,
    toChainId,
    fromSymbol,
    toSymbol,
    integrator,
    rawUsd,
  };

  if (NON_EVM_CHAIN_IDS.has(fromChainId) || NON_EVM_CHAIN_IDS.has(toChainId)) {
    return { ...base, weight: 0, eligibleUsd: 0, reasonCode: 'non_evm' };
  }

  if (jumperOnly && !isJumperIntegrator(integrator)) {
    return { ...base, weight: 0, eligibleUsd: 0, reasonCode: 'non_jumper' };
  }

  if (excludeWraps && isWrapUnwrap(fromSymbol, toSymbol, fromChainId, toChainId, tx.tool)) {
    return { ...base, weight: 0, eligibleUsd: 0, reasonCode: 'wrap' };
  }

  if (excludeEarn && isEarnOrPerpsTransfer(tx, integrator)) {
    return { ...base, weight: 0, eligibleUsd: 0, reasonCode: 'earn' };
  }

  if (!Number.isFinite(rawUsd) || rawUsd <= 0) {
    return { ...base, weight: 0, eligibleUsd: 0, reasonCode: 'no_usd' };
  }

  // Priority 1: 5x Jumper RWA (explicitly via Jumper RWA integrator)
  const lowerInt = String(integrator).toLowerCase();
  const isRwaApp = lowerInt.includes('rwa');
  const hasRwaToken = isRwaSymbol(fromSymbol) || isRwaSymbol(toSymbol);

  if (isRwaApp) {
    return { ...base, weight: 5, eligibleUsd: rawUsd * 5, reasonCode: 'rwa_5x' };
  }

  // Priority 2: 1x Stable-to-Stable
  if (isStablecoinSymbol(fromSymbol) && isStablecoinSymbol(toSymbol)) {
    return { ...base, weight: 1, eligibleUsd: rawUsd * 1, reasonCode: 'stable_1x' };
  }

  // Priority 3: 3x Non-stable swap or bridge
  const reasonCode = hasRwaToken ? 'rwa_no_tag_3x' : 'non_stable_3x';
  return { ...base, weight: 3, eligibleUsd: rawUsd * 3, reasonCode };
}

/**
 * Fetch paginated DONE transfers for a wallet from LI.FI v2 Analytics API
 */
export async function fetchWalletTransfers({
  wallet,
  fromTimestampSec,
  toTimestampSec,
  maxPages = 10,
  signal,
  onProgress,
}) {
  const all = [];
  let nextCursor = null;
  let page = 0;

  while (page < maxPages) {
    page += 1;
    const params = new URLSearchParams({
      wallet,
      status: 'DONE',
      fromTimestamp: String(fromTimestampSec),
      toTimestamp: String(toTimestampSec),
      limit: '100',
    });
    if (nextCursor) {
      params.set('next', nextCursor);
    }

    const url = `https://li.quest/v2/analytics/transfers?${params.toString()}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`LI.FI API вернул HTTP ${res.status}${text ? `: ${text.slice(0, 140)}` : ''}`);
    }

    const payload = await res.json();
    const batch = Array.isArray(payload.data)
      ? payload.data
      : Array.isArray(payload.transfers)
        ? payload.transfers
        : [];

    all.push(...batch);
    if (onProgress) onProgress({ page, count: all.length });

    nextCursor = payload.next || null;
    if (!nextCursor || batch.length === 0) break;
  }

  return all;
}

/**
 * Fetch Jumper Pass Level & XP for a wallet.
 * Tries local CORS-free proxy (/api/jumper-pass/:wallet) first,
 * then falls back to direct https://api.jumper.xyz/v1/wallets/:wallet/rewards.
 */
export async function fetchJumperPassLevel(wallet) {
  const endpoints = [
    `/api/jumper-pass/${wallet}`,
    `https://api.jumper.xyz/v1/wallets/${wallet}/rewards`,
  ];

  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status}`);
        // If our local proxy reached api.jumper.xyz and got rate-limited/denied, skip direct CORS call
        if (url.startsWith('/api/') && (res.status === 429 || res.status === 401 || res.status === 403)) {
          break;
        }
        continue;
      }
      const payload = await res.json();
      const data = payload?.data ?? payload;
      if (data && typeof data.level !== 'undefined') {
        return {
          level: Number(data.level) || 0,
          points: Number(data.sum ?? data.points ?? 0) || 0,
          source: url.startsWith('/api/') ? 'proxy' : 'direct',
        };
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Не удалось загрузить уровень Jumper Pass');
}

