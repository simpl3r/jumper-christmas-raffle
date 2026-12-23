// Vercel Edge Function: GET /api/og
// Dynamically generates a 1200x630 PNG Jumper Christmas Raffle Holiday Pass card for X & Open Graph.

import { ImageResponse } from '@vercel/og';

export const config = {
  runtime: 'edge',
};

function h(type, props, ...children) {
  const flat = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  return {
    type,
    props: {
      ...(props || {}),
      children: flat.length === 0 ? undefined : flat.length === 1 ? flat[0] : flat,
    },
  };
}

function parseCleanInt(raw, fallback = 0, max = 100_000_000) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : fallback;
}

function intParam(params, key, fallback = 0, max = 100_000_000) {
  return parseCleanInt(params.get(key), fallback, max);
}

function fmtUsd(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

function fmtNum(n) {
  return Math.round(n).toLocaleString('en-US');
}

export default async function handler(req) {
  const { searchParams } = new URL(req.url);
  const packed = searchParams.get('d');
  const parts = packed ? packed.split('-') : null;
  const isCustom = Boolean((parts && parts.length >= 1) || searchParams.has('t'));

  const tickets = parts ? parseCleanInt(parts[0], 40, 100_000) : intParam(searchParams, 't', 40, 100_000);
  const base = parts ? parseCleanInt(parts[1], 8, 100) : intParam(searchParams, 'b', 8, 100);
  const mult = parts ? parseCleanInt(parts[2], 5, 15) : intParam(searchParams, 'm', 5, 15);
  const level = parts ? parseCleanInt(parts[3], 23, 200) : intParam(searchParams, 'l', 23, 200);
  const eligible = parts ? parseCleanInt(parts[4], 180_000) : intParam(searchParams, 'e', 180_000);
  const rawTotal = parts ? parseCleanInt(parts[5], 80_000) : intParam(searchParams, 'r', 80_000);
  const s1 = parts ? parseCleanInt(parts[6], 40_000) : intParam(searchParams, 's1', 40_000);
  const s3 = parts ? parseCleanInt(parts[7], 30_000) : intParam(searchParams, 's3', 30_000);
  const s5 = parts ? parseCleanInt(parts[8], 10_000) : intParam(searchParams, 's5', 10_000);
  const isEligible = eligible >= 1000;

  const jumperLogoSvg = h(
    'svg',
    { width: 46, height: 47, viewBox: '0 0 64 65', fill: 'none' },
    h('path', {
      d: 'M23.3122 18.3848L34.626 7.07106L31.7976 4.2427C26.1407 -1.41415 20.4839 -1.41419 14.8267 4.24232L11.9985 7.07106L23.3122 18.3848Z',
      fill: '#ffffff',
    }),
    h('path', {
      d: 'M34.626 35.3554C33.3754 36.6396 11.9985 57.9828 11.9985 57.9828L14.827 60.8113C17.6554 63.6397 26.1405 66.4683 31.7974 60.8114L54.425 38.1839C57.2534 35.3554 57.2534 29.6986 54.425 26.8702L40.2828 12.728L28.9691 24.0417C28.9691 24.0417 33.2117 28.2843 34.626 29.6986C36.0402 31.1128 35.8766 34.0713 34.626 35.3554Z',
      fill: '#ffffff',
    }),
  );

  const metricBox = (label, value, sub, accent = false) =>
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          padding: '14px 18px',
          borderRadius: 16,
          background: accent ? 'rgba(139, 92, 246, 0.24)' : 'rgba(11, 8, 26, 0.68)',
          border: accent
            ? '1.5px solid rgba(217, 70, 239, 0.5)'
            : '1.5px solid rgba(255, 255, 255, 0.1)',
        },
      },
      h('span', { style: { fontSize: 12, fontWeight: 700, color: '#9e96bf', letterSpacing: '0.06em' } }, label),
      h('span', { style: { fontSize: 28, fontWeight: 800, color: '#ffffff', marginTop: 4 } }, value),
      h('span', { style: { fontSize: 13, color: '#b4acd6', marginTop: 2 } }, sub),
    );

  const breakdownPill = (dotColor, text) =>
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '7px 14px',
          borderRadius: 999,
          background: 'rgba(255, 255, 255, 0.06)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          fontSize: 14,
          fontWeight: 600,
          color: '#e9e4ff',
        },
      },
      h('div', { style: { width: 9, height: 9, borderRadius: 99, background: dotColor } }),
      h('span', null, text),
    );

  const tree = h(
    'div',
    {
      style: {
        width: 1200,
        height: 630,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #090617 0%, #170d38 52%, #0c0720 100%)',
        padding: 46,
        fontFamily: 'sans-serif',
        color: '#ffffff',
      },
    },
    // Ticket container
    h(
      'div',
      {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'row',
          borderRadius: 30,
          overflow: 'hidden',
          background: 'linear-gradient(145deg, rgba(36, 24, 78, 0.96), rgba(18, 12, 42, 0.98))',
          border: '2px solid rgba(217, 70, 239, 0.5)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
          position: 'relative',
        },
      },
      // Top luminous gradient accent bar
      h('div', {
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 6,
          background: 'linear-gradient(90deg, #8b5cf6 0%, #e139f5 50%, #fde68a 82%, #f43f8e 100%)',
        },
      }),
      // Left main panel
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flex: 1,
            padding: '40px 44px 34px 48px',
          },
        },
        // Top badge
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center' } },
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                padding: '8px 18px',
                borderRadius: 999,
                background: 'rgba(139, 92, 246, 0.24)',
                border: '1px solid rgba(216, 180, 254, 0.45)',
                fontSize: 15,
                fontWeight: 700,
                color: '#ede9fe',
                letterSpacing: '0.03em',
              },
            },
            'JUMPER CHRISTMAS RAFFLE  ·  $5,000 POOL',
          ),
        ),
        // Headline
        isCustom
          ? h(
              'div',
              { style: { display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 6 } },
              h(
                'span',
                {
                  style: {
                    fontSize: 112,
                    fontWeight: 800,
                    lineHeight: 1,
                    color: '#ffffff',
                  },
                },
                fmtNum(tickets),
              ),
              h(
                'span',
                { style: { fontSize: 28, fontWeight: 700, color: '#c4b5fd' } },
                tickets === 1 ? 'RAFFLE TICKET' : 'RAFFLE TICKETS',
              ),
            )
          : h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 } },
              h(
                'span',
                { style: { fontSize: 56, fontWeight: 800, lineHeight: 1.08, color: '#ffffff' } },
                'Check Your Raffle Tickets',
              ),
              h(
                'span',
                { style: { fontSize: 22, color: '#c4b5fd' } },
                'EVM Wallet Checker · 1x Stable / 3x Non-Stable / 5x RWA',
              ),
            ),
        // Metric boxes
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'row', gap: 14, width: '100%' } },
          metricBox('JUMPER PASS', `${base} base`, `Level ${level}`),
          metricBox('MULTIPLIER', `${mult}x`, `${fmtUsd(eligible)} eligible`),
          metricBox(
            'RAW VOLUME',
            fmtUsd(rawTotal),
            isEligible ? 'Eligible + 15 XP' : 'Need $1k eligible',
            true,
          ),
        ),
        // Breakdown pills
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'row', gap: 10, flexWrap: 'wrap' } },
          breakdownPill('#38bdf8', `1x Stable: ${fmtUsd(s1)}`),
          breakdownPill('#c084fc', `3x Non-Stable: ${fmtUsd(s3)}`),
          breakdownPill('#34d399', `5x RWA: ${fmtUsd(s5)}`),
        ),
        // Bottom footer
        h(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 15,
              fontWeight: 600,
              color: '#a59cc9',
            },
          },
          h('span', null, 'JUMPER CHRISTMAS RAFFLE · 2026'),
          h('span', { style: { color: '#e9d5ff' } }, 'jumper-christmas-checker.vercel.app'),
        ),
      ),
      // Right stub
      h(
        'div',
        {
          style: {
            width: 300,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            padding: '32px 24px',
            background: 'rgba(255, 255, 255, 0.03)',
            borderLeft: '2px dashed rgba(255, 255, 255, 0.18)',
          },
        },
        h(
          'div',
          {
            style: {
              width: 96,
              height: 96,
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #9b4dff 0%, #e139f5 55%, #ff57b9 100%)',
              border: '2px solid rgba(255, 255, 255, 0.35)',
            },
          },
          jumperLogoSvg,
        ),
        h('span', { style: { fontSize: 22, fontWeight: 800, color: '#ffffff', marginTop: 4 } }, 'HOLIDAY PASS'),
        h(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              fontSize: 14,
              fontWeight: 600,
              color: '#c4b5fd',
            },
          },
          h('span', null, '250 GIFTS · $20 EACH'),
          h('span', null, 'ENDS DEC 31 · 12:00 CET'),
        ),
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px 20px',
              borderRadius: 12,
              marginTop: 8,
              background: isEligible ? 'rgba(52, 211, 153, 0.18)' : 'rgba(251, 191, 36, 0.16)',
              border: isEligible
                ? '1.5px solid rgba(52, 211, 153, 0.65)'
                : '1.5px solid rgba(251, 191, 36, 0.6)',
              color: isEligible ? '#6ee7b7' : '#fde68a',
              fontSize: 15,
              fontWeight: 800,
            },
          },
          isEligible ? 'ELIGIBLE ENTRY' : 'IN PROGRESS',
        ),
        h(
          'span',
          { style: { fontSize: 13, fontWeight: 600, color: '#9e96bf', marginTop: 12 } },
          `JUMPER-2026-${String(tickets).padStart(4, '0')}`,
        ),
      ),
    ),
  );

  const imageResponse = new ImageResponse(tree, {
    width: 1200,
    height: 630,
  });

  // Buffer PNG so X/Twitterbot receives an exact Content-Length without chunked streaming
  const pngBuffer = await imageResponse.arrayBuffer();
  return new Response(pngBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Content-Length': String(pngBuffer.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
