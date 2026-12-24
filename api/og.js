// Vercel Edge Function: GET /api/og
// Dynamically generates a 1200x630 PNG Jumper Christmas Raffle card
// layered over the festive 3D Christmas tree & gifts scene (ticket-bg.jpg).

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
  const url = new URL(req.url);
  const { searchParams } = url;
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

  const bgImageUrl = `${url.origin}/ticket-bg.jpg`;

  const jumperLogoSvg = h(
    'svg',
    { width: 32, height: 33, viewBox: '0 0 64 65', fill: 'none' },
    h('path', {
      d: 'M23.3122 18.3848L34.626 7.07106L31.7976 4.2427C26.1407 -1.41415 20.4839 -1.41419 14.8267 4.24232L11.9985 7.07106L23.3122 18.3848Z',
      fill: '#D35CFF',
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
          width: 212,
          padding: '14px 18px',
          borderRadius: 16,
          background: accent ? 'rgba(139, 92, 246, 0.36)' : 'rgba(14, 9, 34, 0.8)',
          border: accent
            ? '1.5px solid rgba(211, 92, 255, 0.62)'
            : '1.5px solid rgba(255, 255, 255, 0.14)',
        },
      },
      h('span', { style: { fontSize: 12, fontWeight: 700, color: '#a89fd0', letterSpacing: '0.05em' } }, label),
      h('span', { style: { fontSize: 28, fontWeight: 800, color: '#ffffff', marginTop: 4 } }, value),
      h('span', { style: { fontSize: 13, color: '#cbbff0', marginTop: 3 } }, sub),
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
          background: 'rgba(14, 9, 34, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          fontSize: 14,
          fontWeight: 600,
          color: '#f3eeff',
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
        position: 'relative',
        background: '#070412',
        fontFamily: 'sans-serif',
        color: '#ffffff',
        overflow: 'hidden',
      },
    },
    // Full-bleed festive 3D Christmas background
    h('img', {
      src: bgImageUrl,
      width: 1200,
      height: 630,
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: 1200,
        height: 630,
        objectFit: 'cover',
      },
    }),
    // Left readability scrim so text pops while Christmas tree stays bright
    h('div', {
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: 920,
        height: 630,
        background:
          'linear-gradient(90deg, rgba(7, 4, 18, 0.88) 0%, rgba(10, 6, 26, 0.62) 65%, rgba(10, 6, 26, 0) 100%)',
      },
    }),
    // Inner luminous border frame
    h(
      'div',
      {
        style: {
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '44px 56px 40px 56px',
        },
      },
      // Top luminous bar
      h('div', {
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 6,
          background: 'linear-gradient(90deg, #8b5cf6 0%, #d35cff 45%, #fde68a 78%, #f43f8e 100%)',
        },
      }),
      // Top header row
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          },
        },
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 14 } },
          jumperLogoSvg,
          h('span', { style: { fontSize: 22, fontWeight: 800, letterSpacing: '0.04em', color: '#ffffff' } }, 'JUMPER'),
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                padding: '7px 16px',
                borderRadius: 999,
                marginLeft: 8,
                background: 'rgba(211, 92, 255, 0.22)',
                border: '1px solid rgba(211, 92, 255, 0.5)',
                fontSize: 13,
                fontWeight: 700,
                color: '#f3e8ff',
                letterSpacing: '0.03em',
              },
            },
            'THE CHRISTMAS RAFFLE · $5K POOL',
          ),
        ),
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              padding: '7px 16px',
              borderRadius: 999,
              background: isEligible ? 'rgba(16, 185, 129, 0.24)' : 'rgba(251, 191, 36, 0.2)',
              border: isEligible
                ? '1.5px solid rgba(52, 211, 153, 0.7)'
                : '1.5px solid rgba(251, 191, 36, 0.65)',
              color: isEligible ? '#6ee7b7' : '#fde68a',
              fontSize: 13,
              fontWeight: 800,
            },
          },
          isEligible ? 'ELIGIBLE ENTRY' : 'IN PROGRESS',
        ),
      ),
      // Main ticket hero number
      isCustom
        ? h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'baseline', gap: 18 } },
              h(
                'span',
                { style: { fontSize: 126, fontWeight: 800, lineHeight: 1, color: '#ffffff' } },
                fmtNum(tickets),
              ),
              h(
                'span',
                { style: { fontSize: 28, fontWeight: 800, color: '#e9d5ff' } },
                tickets === 1 ? 'RAFFLE TICKET' : 'RAFFLE TICKETS',
              ),
            ),
            h(
              'span',
              { style: { fontSize: 16, fontWeight: 600, color: '#b9aedc' } },
              '250 Gifts · $20 Each · Ends Dec 31, 12:00 CET',
            ),
          )
        : h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 680 } },
            h(
              'span',
              { style: { fontSize: 58, fontWeight: 800, lineHeight: 1.06, color: '#ffffff' } },
              'The Christmas Raffle',
            ),
            h(
              'span',
              { style: { fontSize: 22, fontWeight: 600, color: '#d8b4fe' } },
              'Track your EVM volume & tickets · 1x / 3x / 5x RWA',
            ),
          ),
      // Metric boxes (left side, clear of Christmas tree!)
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'row', gap: 14 } },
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
      // Bottom URL footer
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', fontSize: 15, fontWeight: 700, color: '#e9d5ff' } },
        'jumper-christmas-checker.vercel.app',
      ),
    ),
  );

  const imageResponse = new ImageResponse(tree, {
    width: 1200,
    height: 630,
  });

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
