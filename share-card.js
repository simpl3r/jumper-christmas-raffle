/**
 * Renders a 1200x675 HD PNG Jumper Christmas Raffle Ticket Card on an HTML5 Canvas
 * using the festive 3D Christmas tree & gifts background (ticket-bg.jpg).
 */

const fmtUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const fmtNum = new Intl.NumberFormat('en-US');

let cachedBgPromise = null;
function loadTicketBackground() {
  if (cachedBgPromise) return cachedBgPromise;
  cachedBgPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = './ticket-bg.jpg';
  });
  return cachedBgPromise;
}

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

export async function renderShareTicketCanvas(canvas, { progress }) {
  const W = 1200;
  const H = 675;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Deep midnight-violet base + festive 3D Christmas background
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, '#070412');
  baseGrad.addColorStop(0.55, '#13082e');
  baseGrad.addColorStop(1, '#1e0b48');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  const bgImg = await loadTicketBackground();
  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, W, H);
  }

  // Subtle left-to-right readability gradient so typography pops while Christmas tree stays bright
  const scrim = ctx.createLinearGradient(0, 0, W * 0.78, 0);
  scrim.addColorStop(0, 'rgba(7, 4, 18, 0.86)');
  scrim.addColorStop(0.62, 'rgba(10, 6, 26, 0.62)');
  scrim.addColorStop(1, 'rgba(10, 6, 26, 0.0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, H);

  // Subtle festive inner frame border + luminous top bar
  roundRectPath(ctx, 22, 22, W - 44, H - 44, 28);
  const frameBorder = ctx.createLinearGradient(22, 22, W - 22, H - 22);
  frameBorder.addColorStop(0, 'rgba(211, 92, 255, 0.55)');
  frameBorder.addColorStop(0.5, 'rgba(190, 160, 235, 0.25)');
  frameBorder.addColorStop(1, 'rgba(253, 230, 138, 0.45)');
  ctx.strokeStyle = frameBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top luminous accent line clipped inside frame
  ctx.save();
  roundRectPath(ctx, 22, 22, W - 44, H - 44, 28);
  ctx.clip();
  const topBar = ctx.createLinearGradient(22, 22, W - 22, 22);
  topBar.addColorStop(0, '#8b5cf6');
  topBar.addColorStop(0.45, '#d35cff');
  topBar.addColorStop(0.78, '#fde68a');
  topBar.addColorStop(1, '#f43f8e');
  ctx.fillStyle = topBar;
  ctx.fillRect(22, 22, W - 44, 5);
  ctx.restore();

  // 2. TOP BAR: Official Jumper mark + wordmark + Eligibility stamp
  const leftX = 64;

  // Official Jumper vector mark
  ctx.save();
  const markScale = 34 / 64;
  ctx.translate(leftX, 62);
  ctx.scale(markScale, markScale);
  const pTop = new Path2D(
    'M23.3122 18.3848L34.626 7.07106L31.7976 4.2427C26.1407 -1.41415 20.4839 -1.41419 14.8267 4.24232L11.9985 7.07106L23.3122 18.3848Z',
  );
  const pBot = new Path2D(
    'M34.626 35.3554C33.3754 36.6396 11.9985 57.9828 11.9985 57.9828L14.827 60.8113C17.6554 63.6397 26.1405 66.4683 31.7974 60.8114L54.425 38.1839C57.2534 35.3554 57.2534 29.6986 54.425 26.8702L40.2828 12.728L28.9691 24.0417C28.9691 24.0417 33.2117 28.2843 34.626 29.6986C36.0402 31.1128 35.8766 34.0713 34.626 35.3554Z',
  );
  ctx.fillStyle = '#D35CFF';
  ctx.fill(pTop);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill(pBot);
  ctx.restore();

  ctx.font = '800 22px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('JUMPER', leftX + 44, 86);

  // Campaign badge pill
  roundRectPath(ctx, leftX + 154, 60, 290, 36, 18);
  ctx.fillStyle = 'rgba(211, 92, 255, 0.2)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(211, 92, 255, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = '700 13px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = '#f3e8ff';
  ctx.fillText('THE CHRISTMAS RAFFLE · $5K POOL', leftX + 174, 83);

  // Eligibility badge (top-right inside safe area)
  const badgeText = progress.isEligible ? '✓  ELIGIBLE ENTRY' : 'IN PROGRESS';
  ctx.font = '800 13px "Plus Jakarta Sans", -apple-system, sans-serif';
  const badgeW = ctx.measureText(badgeText).width + 32;
  const badgeX = W - 64 - badgeW;
  roundRectPath(ctx, badgeX, 60, badgeW, 36, 18);
  if (progress.isEligible) {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
  } else {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
  }
  ctx.lineWidth = 1.4;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = progress.isEligible ? '#6ee7b7' : '#fde68a';
  ctx.fillText(badgeText, badgeX + 16, 83);

  // 3. BIG TICKET HERO COUNT
  const ticketsStr = fmtNum.format(progress.totalTickets);
  ctx.font = '800 144px "Plus Jakarta Sans", -apple-system, sans-serif';
  const numGrad = ctx.createLinearGradient(leftX, 130, leftX + 260, 275);
  numGrad.addColorStop(0, '#ffffff');
  numGrad.addColorStop(0.58, '#f5d0fe');
  numGrad.addColorStop(1, '#fde68a');
  ctx.fillStyle = numGrad;
  ctx.fillText(ticketsStr, leftX - 4, 252);

  const numW = ctx.measureText(ticketsStr).width;
  ctx.font = '800 30px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = '#e9d5ff';
  ctx.fillText(
    progress.totalTickets === 1 ? 'RAFFLE TICKET' : 'RAFFLE TICKETS',
    leftX + numW + 20,
    244,
  );

  ctx.font = '600 16px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = '#b9aedc';
  ctx.fillText('250 Gifts · $20 Each · Ends Dec 31, 12:00 CET', leftX, 294);

  // 4. THREE FROSTED DARK-GLASS METRIC CARDS (left 62% of canvas — clear of Christmas tree!)
  const boxY = 330;
  const boxH = 104;
  const boxW = 212;
  const gap = 14;

  const boxes = [
    {
      label: 'JUMPER PASS',
      value: `${progress.baseTickets} base`,
      sub: `Level ${progress.level}`,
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

  boxes.forEach((b, idx) => {
    const bx = leftX + idx * (boxW + gap);
    roundRectPath(ctx, bx, boxY, boxW, boxH, 16);
    ctx.fillStyle = b.accent ? 'rgba(139, 92, 246, 0.34)' : 'rgba(14, 9, 34, 0.78)';
    ctx.fill();
    ctx.strokeStyle = b.accent ? 'rgba(211, 92, 255, 0.6)' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.font = '700 12px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = '#a89fd0';
    ctx.fillText(b.label, bx + 18, boxY + 28);

    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.value, bx + 18, boxY + 62);

    ctx.font = '500 13px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = '#cbbff0';
    ctx.fillText(b.sub, bx + 18, boxY + 86);
  });

  // 5. BREAKDOWN PILLS ROW
  const pillY = 462;
  const pills = [
    { dot: '#38bdf8', text: `1x Stable: ${fmtUsd.format(progress.raw.stable1xUsd)}` },
    { dot: '#c084fc', text: `3x Non-Stable: ${fmtUsd.format(progress.raw.nonStable3xUsd)}` },
    { dot: '#34d399', text: `5x RWA: ${fmtUsd.format(progress.raw.rwa5xUsd)}` },
  ];

  let curX = leftX;
  ctx.font = '600 14px "Plus Jakarta Sans", -apple-system, sans-serif';
  pills.forEach((p) => {
    const tw = ctx.measureText(p.text).width;
    const pw = tw + 38;
    roundRectPath(ctx, curX, pillY, pw, 36, 18);
    ctx.fillStyle = 'rgba(14, 9, 34, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(curX + 16, pillY + 18, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = p.dot;
    ctx.fill();

    ctx.fillStyle = '#f3eeff';
    ctx.fillText(p.text, curX + 28, pillY + 23);
    curX += pw + 10;
  });

  // 6. BOTTOM FOOTER BAR (privacy-safe, no wallet address)
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillStyle = '#e9d5ff';
  ctx.fillText('jumper-christmas-checker.vercel.app', leftX, H - 56);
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
