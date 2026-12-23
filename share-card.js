/**
 * Renders a 1200x675 HD PNG Jumper Christmas Raffle Ticket Card on an HTML5 Canvas
 * for sharing on X (Twitter), downloading, or copying to clipboard.
 */

const fmtUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const fmtNum = new Intl.NumberFormat('en-US');

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function ticketPath(ctx, x, y, w, h, r, notchX, notchR) {
  ctx.beginPath();
  // Top edge with notch
  ctx.moveTo(x + r, y);
  ctx.lineTo(notchX - notchR, y);
  ctx.arc(notchX, y, notchR, Math.PI, 0, true);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  // Right edge
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  // Bottom edge with notch
  ctx.lineTo(notchX + notchR, y + h);
  ctx.arc(notchX, y + h, notchR, 0, Math.PI, true);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  // Left edge
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSparkle(ctx, cx, cy, outerR, innerR, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderShareTicketCanvas(canvas, { progress, shortAddr, sourceKind }) {
  const W = 1200;
  const H = 675;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Deep cosmic violet background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#090617');
  bg.addColorStop(0.5, '#160d36');
  bg.addColorStop(1, '#0b071e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ambient aurora blobs
  const orb1 = ctx.createRadialGradient(180, 120, 20, 180, 120, 420);
  orb1.addColorStop(0, 'rgba(139, 92, 246, 0.42)');
  orb1.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  const orb2 = ctx.createRadialGradient(1020, 160, 20, 1020, 160, 400);
  orb2.addColorStop(0, 'rgba(225, 57, 245, 0.34)');
  orb2.addColorStop(1, 'rgba(225, 57, 245, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);

  const orb3 = ctx.createRadialGradient(780, 620, 20, 780, 620, 360);
  orb3.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
  orb3.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = orb3;
  ctx.fillRect(0, 0, W, H);

  // Subtle background sparkles
  const stars = [
    [95, 70, 5], [1120, 82, 6], [620, 48, 4], [1145, 595, 5],
    [68, 610, 4], [480, 635, 3.5], [960, 625, 4],
  ];
  stars.forEach(([sx, sy, sr]) => drawSparkle(ctx, sx, sy, sr, sr * 0.32, 'rgba(255,255,255,0.55)'));

  // 2. Main Ticket Shape with Top/Bottom Perforation Notches
  const tx = 64;
  const ty = 64;
  const tw = W - 128;
  const th = H - 128;
  const notchX = 838;
  const notchR = 24;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 45;
  ctx.shadowOffsetY = 20;
  ticketPath(ctx, tx, ty, tw, th, 32, notchX, notchR);
  const cardGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
  cardGrad.addColorStop(0, 'rgba(34, 23, 74, 0.96)');
  cardGrad.addColorStop(0.6, 'rgba(22, 15, 50, 0.97)');
  cardGrad.addColorStop(1, 'rgba(38, 18, 66, 0.96)');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.restore();

  // Clip inside ticket for internal glows & top ribbon
  ctx.save();
  ticketPath(ctx, tx, ty, tw, th, 32, notchX, notchR);
  ctx.clip();

  // Top luminous accent bar
  const topBar = ctx.createLinearGradient(tx, ty, tx + tw, ty);
  topBar.addColorStop(0, '#8b5cf6');
  topBar.addColorStop(0.45, '#e139f5');
  topBar.addColorStop(0.8, '#fde68a');
  topBar.addColorStop(1, '#f43f8e');
  ctx.fillStyle = topBar;
  ctx.fillRect(tx, ty, tw, 6);

  // Subtle right stub tint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.fillRect(notchX, ty, tx + tw - notchX, th);

  // Dashed vertical perforation line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(notchX, ty + notchR + 10);
  ctx.lineTo(notchX, ty + th - notchR - 10);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();

  // Crisp outer gradient border on ticket
  ctx.save();
  ticketPath(ctx, tx, ty, tw, th, 32, notchX, notchR);
  const borderGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
  borderGrad.addColorStop(0, 'rgba(192, 132, 252, 0.6)');
  borderGrad.addColorStop(0.5, 'rgba(225, 57, 245, 0.45)');
  borderGrad.addColorStop(1, 'rgba(253, 230, 138, 0.5)');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // 3. LEFT MAIN TICKET CONTENT
  const leftX = tx + 52;

  // Top campaign badge
  roundRectPath(ctx, leftX, ty + 46, 376, 38, 19);
  ctx.fillStyle = 'rgba(139, 92, 246, 0.24)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = '700 15px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = '#ede9fe';
  ctx.fillText('JUMPER CHRISTMAS RAFFLE  ·  $5,000 POOL', leftX + 20, ty + 70);

  // Big Ticket Number
  const ticketsStr = fmtNum.format(progress.totalTickets);
  ctx.font = '800 132px "Plus Jakarta Sans", -apple-system, sans-serif';
  const numGrad = ctx.createLinearGradient(leftX, ty + 115, leftX + 280, ty + 245);
  numGrad.addColorStop(0, '#ffffff');
  numGrad.addColorStop(0.58, '#f5d0fe');
  numGrad.addColorStop(1, '#fde68a');
  ctx.fillStyle = numGrad;
  ctx.fillText(ticketsStr, leftX - 4, ty + 224);

  const numWidth = ctx.measureText(ticketsStr).width;
  ctx.font = '700 28px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText(
    progress.totalTickets === 1 ? 'RAFFLE TICKET' : 'RAFFLE TICKETS',
    leftX + numWidth + 18,
    ty + 216,
  );

  // Formula boxes row
  const boxY = ty + 264;
  const boxH = 88;
  const boxes = [
    {
      label: 'JUMPER PASS',
      value: `${progress.baseTickets} base`,
      sub: `Lvl ${progress.level} (${progress.levelTier.label.replace('Level ', '')})`,
      accent: false,
    },
    {
      label: 'MULTIPLIER',
      value: `${progress.multiplier}x`,
      sub: `${fmtUsd.format(progress.eligible.totalUsd)} eligible`,
      accent: false,
    },
    {
      label: 'RAW VOLUME',
      value: fmtUsd.format(progress.raw.totalUsd),
      sub: progress.isEligible ? 'Eligible + 15 XP' : 'Need $1k eligible',
      accent: true,
    },
  ];

  const boxW = 216;
  const gap = 16;
  boxes.forEach((b, idx) => {
    const bx = leftX + idx * (boxW + gap);
    roundRectPath(ctx, bx, boxY, boxW, boxH, 16);
    ctx.fillStyle = b.accent ? 'rgba(139, 92, 246, 0.22)' : 'rgba(11, 8, 26, 0.65)';
    ctx.fill();
    ctx.strokeStyle = b.accent ? 'rgba(217, 70, 239, 0.45)' : 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '700 12px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = '#9e96bf';
    ctx.fillText(b.label, bx + 16, boxY + 24);

    ctx.font = '800 26px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.value, bx + 16, boxY + 54);

    ctx.font = '500 13px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = '#b4acd6';
    ctx.fillText(b.sub, bx + 16, boxY + 75);
  });

  // Volume breakdown pills
  const pillY = ty + 382;
  const breakdownPills = [
    { dot: '#38bdf8', text: `1x Stable: ${fmtUsd.format(progress.raw.stable1xUsd)}` },
    { dot: '#c084fc', text: `3x Non-Stable: ${fmtUsd.format(progress.raw.nonStable3xUsd)}` },
    { dot: '#34d399', text: `5x RWA: ${fmtUsd.format(progress.raw.rwa5xUsd)}` },
  ];

  let curX = leftX;
  ctx.font = '600 14px "Plus Jakarta Sans", -apple-system, sans-serif';
  breakdownPills.forEach((p) => {
    const textW = ctx.measureText(p.text).width;
    const pw = textW + 38;
    roundRectPath(ctx, curX, pillY, pw, 34, 17);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(curX + 16, pillY + 17, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = p.dot;
    ctx.fill();

    ctx.fillStyle = '#e9e4ff';
    ctx.fillText(p.text, curX + 28, pillY + 22);
    curX += pw + 10;
  });

  // Bottom footer bar inside ticket (privacy-safe: no wallet address)
  const footY = ty + th - 40;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillStyle = '#a59cc9';
  ctx.fillText('JUMPER CHRISTMAS RAFFLE · 2026', leftX, footY);

  ctx.font = '600 15px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = '#e9d5ff';
  const siteText = 'jumper-christmas-checker.vercel.app';
  const siteW = ctx.measureText(siteText).width;
  ctx.fillText(siteText, notchX - 42 - siteW, footY);

  // 4. RIGHT STUB CONTENT
  const stubCenterX = notchX + (tx + tw - notchX) / 2;

  // Emblem circle
  const embY = ty + 148;
  const embGrad = ctx.createLinearGradient(stubCenterX - 54, embY - 54, stubCenterX + 54, embY + 54);
  embGrad.addColorStop(0, '#9b4dff');
  embGrad.addColorStop(0.55, '#e139f5');
  embGrad.addColorStop(1, '#ff57b9');
  ctx.beginPath();
  ctx.arc(stubCenterX, embY, 54, 0, Math.PI * 2);
  ctx.fillStyle = embGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Official Jumper vector mark inside circular emblem
  ctx.save();
  const markSize = 54;
  const scale = markSize / 64;
  ctx.translate(stubCenterX - markSize / 2, embY - (65 * scale) / 2);
  ctx.scale(scale, scale);
  const jumperPathTop = new Path2D(
    'M23.3122 18.3848L34.626 7.07106L31.7976 4.2427C26.1407 -1.41415 20.4839 -1.41419 14.8267 4.24232L11.9985 7.07106L23.3122 18.3848Z',
  );
  const jumperPathBottom = new Path2D(
    'M34.626 35.3554C33.3754 36.6396 11.9985 57.9828 11.9985 57.9828L14.827 60.8113C17.6554 63.6397 26.1405 66.4683 31.7974 60.8114L54.425 38.1839C57.2534 35.3554 57.2534 29.6986 54.425 26.8702L40.2828 12.728L28.9691 24.0417C28.9691 24.0417 33.2117 28.2843 34.626 29.6986C36.0402 31.1128 35.8766 34.0713 34.626 35.3554Z',
  );
  ctx.fillStyle = '#ffffff';
  ctx.fill(jumperPathTop);
  ctx.fill(jumperPathBottom);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = '800 20px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('HOLIDAY PASS', stubCenterX, ty + 244);

  ctx.font = '600 14px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText('250 GIFTS · $20 EACH', stubCenterX, ty + 272);
  ctx.fillText('ENDS DEC 31 · 12:00 CET', stubCenterX, ty + 296);

  // Eligibility stamp
  const stampW = 192;
  const stampH = 44;
  roundRectPath(ctx, stubCenterX - stampW / 2, ty + 340, stampW, stampH, 12);
  if (progress.isEligible) {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.18)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
  } else {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
  }
  ctx.lineWidth = 1.6;
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 15px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = progress.isEligible ? '#6ee7b7' : '#fde68a';
  ctx.fillText(progress.isEligible ? '✓  ELIGIBLE ENTRY' : 'IN PROGRESS', stubCenterX, ty + 367);

  // Decorative barcode lines at bottom of stub
  const bcY = ty + 430;
  const bcStart = stubCenterX - 82;
  const widths = [3, 6, 2, 4, 2, 7, 3, 2, 5, 3, 2, 6, 4, 2, 3, 7, 2, 5, 3, 4];
  let bx = bcStart;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  widths.forEach((bw, i) => {
    if (i % 2 === 0) {
      ctx.fillRect(bx, bcY, bw, 46);
    }
    bx += bw + 4;
  });

  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillStyle = '#9e96bf';
  ctx.fillText(`JUMPER-2026-${String(progress.totalTickets).padStart(4, '0')}`, stubCenterX, bcY + 66);
  ctx.textAlign = 'left';
}

export function buildXShareIntentUrl({ progress, lang }) {
  const tickets = fmtNum.format(progress.totalTickets);
  const elig = fmtUsd.format(progress.eligible.totalUsd);

  const shareParams = new URLSearchParams({
    t: String(Math.round(progress.totalTickets)),
    b: String(Math.round(progress.baseTickets)),
    m: String(Math.round(progress.multiplier)),
    l: String(Math.round(progress.level)),
    e: String(Math.round(progress.eligible.totalUsd)),
    r: String(Math.round(progress.raw.totalUsd)),
    s1: String(Math.round(progress.raw.stable1xUsd)),
    s3: String(Math.round(progress.raw.nonStable3xUsd)),
    s5: String(Math.round(progress.raw.rwa5xUsd)),
  });
  const dynamicShareUrl = `https://jumper-christmas-checker.vercel.app/share?${shareParams.toString()}`;

  // Keep dynamicShareUrl as the ONLY URL in the tweet so X renders the personalized Holiday Pass card automatically!
  const text =
    lang === 'ru'
      ? `Мой прогресс в @jumperapp Christmas Raffle: ${tickets} билетов (множитель ${progress.multiplier}x · ${elig} eligible volume) 🎄🎟️\n\nПроверить свой кошелёк:`
      : `My @jumperapp Christmas Raffle progress: ${tickets} raffle tickets (${progress.multiplier}x multiplier · ${elig} eligible volume) 🎄🎟️\n\nCheck your wallet:`;

  const params = new URLSearchParams({ text, url: dynamicShareUrl });
  return `https://x.com/intent/tweet?${params.toString()}`;
}
