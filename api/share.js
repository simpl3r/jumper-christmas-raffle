// Vercel Serverless Function: GET /api/share (rewritten from /share)
// Serves dynamic Open Graph / Twitter Card metadata for X, Telegram, Discord,
// and redirects human visitors immediately to the main calculator.

function cleanInt(value, fallback = 0, max = 100_000_000) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : fallback;
}

function escapeAttr(str) {
  return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

export default function handler(req, res) {
  const q = req.query || {};
  const tickets = cleanInt(q.t, 0, 100_000);
  const base = cleanInt(q.b, 1, 100);
  const mult = cleanInt(q.m, 0, 15);
  const level = cleanInt(q.l, 1, 200);
  const eligible = cleanInt(q.e, 0);
  const rawTotal = cleanInt(q.r, 0);
  const s1 = cleanInt(q.s1, 0);
  const s3 = cleanInt(q.s3, 0);
  const s5 = cleanInt(q.s5, 0);

  const params = new URLSearchParams({
    t: String(tickets),
    b: String(base),
    m: String(mult),
    l: String(level),
    e: String(eligible),
    r: String(rawTotal),
    s1: String(s1),
    s3: String(s3),
    s5: String(s5),
  });

  const origin = 'https://jumper-christmas-checker.vercel.app';
  const shareUrl = `${origin}/share?${params.toString()}`;
  const slug = `${tickets}-${base}-${mult}-${level}-${eligible}-${rawTotal}-${s1}-${s3}-${s5}`;
  const ogImageUrl = `${origin}/og/${slug}.png`;

  const ticketsFmt = tickets.toLocaleString('en-US');
  const eligFmt = '$' + eligible.toLocaleString('en-US');
  const title = `${ticketsFmt} Raffle ${tickets === 1 ? 'Ticket' : 'Tickets'} · Jumper Christmas Raffle`;
  const description = `${mult}x Multiplier · ${eligFmt} Eligible Volume · Check your wallet & calculate your tickets.`;

  const ua = String(req.headers['user-agent'] || '');
  const isBot = /twitterbot|bot|crawler|spider|preview|telegram|discord|slack|whatsapp|facebookexternalhit/i.test(ua);

  const redirectMeta = isBot ? '' : `<meta http-equiv="refresh" content="0;url=${origin}/" />`;
  const redirectScript = isBot ? '' : `<script>window.location.replace('${origin}/');</script>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeAttr(title)}</title>
  <meta name="description" content="${escapeAttr(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${escapeAttr(shareUrl)}" />
  <meta property="og:title" content="${escapeAttr(title)}" />
  <meta property="og:description" content="${escapeAttr(description)}" />
  <meta property="og:image" content="${ogImageUrl}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeAttr(title)}" />
  <meta name="twitter:description" content="${escapeAttr(description)}" />
  <meta name="twitter:image" content="${ogImageUrl}" />
  <meta name="twitter:image:alt" content="${escapeAttr(title)}" />
  ${redirectMeta}
</head>
<body style="background:#090617;color:#f8f7ff;font-family:sans-serif;display:grid;place-items:center;min-height:100vh;margin:0">
  <p>Redirecting to <a href="${origin}/" style="color:#d35cff">Jumper Christmas Raffle Checker</a>…</p>
  ${redirectScript}
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
  return res.status(200).send(html);
}
