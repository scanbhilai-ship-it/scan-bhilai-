import { Business } from '../types';
import { getPublicDisplayHost } from './siteUrl';

function loadImage(src: string, useCrossOrigin: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCrossOrigin) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    } else {
      current = test;
    }
  }
  if (lines.length < maxLines && current) {
    lines.push(current);
  }
  return lines;
}

/**
 * Generates a downloadable 1080x1350 PNG promo poster with business photo,
 * offer badge, contact info, QR code, and ScanBhilai branding.
 */
export async function downloadPromoPoster(
  biz: Business,
  profileUrl: string,
  qrSvgElement: SVGElement | null
): Promise<boolean> {
  if (!qrSvgElement) return false;

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Base background gradient
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, '#001b3b');
  bg.addColorStop(0.58, '#0b2f59');
  bg.addColorStop(1, '#065f46');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle decorative glow circles
  ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
  ctx.beginPath();
  ctx.arc(980, 140, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.beginPath();
  ctx.arc(120, 1180, 320, 0, Math.PI * 2);
  ctx.fill();

  // Header brand strip
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCANBHILAI • SMART QR NETWORK', 64, 78);

  const badgeText = biz.isDemo
    ? 'DEMO – SAMPLE PROFILE'
    : biz.plan === 'vip'
      ? 'VIP PARTNER'
      : biz.plan === 'premium'
        ? 'PREMIUM MEMBER'
        : biz.plan === 'free'
          ? 'DIGITAL CARD'
          : biz.isVerified
            ? 'VERIFIED BUSINESS'
            : 'STARTER MEMBER';
  ctx.fillStyle = biz.isDemo ? 'rgba(245,158,11,0.92)' : 'rgba(255,255,255,0.16)';
  drawRoundedRect(ctx, 720, 42, 296, 52, 26);
  ctx.fill();
  ctx.fillStyle = biz.plan === 'vip' && !biz.isDemo ? '#fde68a' : '#ffffff';
  ctx.font = biz.isDemo ? 'bold 17px Inter, sans-serif' : 'bold 22px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, 868, biz.isDemo ? 74 : 76);

  // Photo card area
  const imgX = 64;
  const imgY = 122;
  const imgW = 952;
  const imgH = 490;
  ctx.save();
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 38);
  ctx.clip();

  let photoDrawn = false;
  const targetImage = (biz.plan === 'vip' && biz.bannerUrl) || biz.image;
  if (targetImage) {
    try {
      const photo = await loadImage(targetImage, true);
      const scale = Math.max(imgW / photo.width, imgH / photo.height);
      const drawW = photo.width * scale;
      const drawH = photo.height * scale;
      const dx = imgX + (imgW - drawW) / 2;
      const dy = imgY + (imgH - drawH) / 2;
      ctx.drawImage(photo, dx, dy, drawW, drawH);
      photoDrawn = true;
    } catch {
      photoDrawn = false;
    }
  }

  if (!photoDrawn) {
    const fallback = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
    fallback.addColorStop(0, '#0f3d6e');
    fallback.addColorStop(1, '#047857');
    ctx.fillStyle = fallback;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.font = 'bold 160px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((biz.name || 'S').charAt(0).toUpperCase(), imgX + imgW / 2, imgY + imgH / 2 + 52);
  }

  // Soft bottom scrim over photo
  const scrim = ctx.createLinearGradient(0, imgY + 260, 0, imgY + imgH);
  scrim.addColorStop(0, 'rgba(0,27,59,0)');
  scrim.addColorStop(1, 'rgba(0,27,59,0.78)');
  ctx.fillStyle = scrim;
  ctx.fillRect(imgX, imgY, imgW, imgH);
  ctx.restore();

  // Offer badge overlay
  if (biz.offerBadge) {
    ctx.fillStyle = '#e11d48';
    drawRoundedRect(ctx, 96, 152, 220, 62, 18);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(biz.offerBadge.toUpperCase().slice(0, 12), 206, 193);
  }

  // Business name + offer title + location
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px Inter, sans-serif';
  const nameLines = wrapText(ctx, biz.name.toUpperCase(), 920, 2);
  let cursorY = 690;
  nameLines.forEach((line) => {
    ctx.fillText(line, 540, cursorY);
    cursorY += 66;
  });

  if (biz.offerTitle) {
    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 32px Inter, sans-serif';
    ctx.fillText(biz.offerTitle.slice(0, 48), 540, cursorY + 8);
    cursorY += 50;
  }

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '600 26px Inter, sans-serif';
  ctx.fillText((biz.address || 'Bhilai - Durg, CG').slice(0, 56), 540, cursorY + 10);

  // Bottom white QR showcase card
  const cardX = 64;
  const cardY = 890;
  const cardW = 952;
  const cardH = 384;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 38);
  ctx.fill();

  // QR SVG rendering
  try {
    const svgData = new XMLSerializer().serializeToString(qrSvgElement);
    const qrUrl =
      'data:image/svg+xml;base64,' +
      btoa(unescape(encodeURIComponent(svgData)));
    const qrImg = await loadImage(qrUrl, false);
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, 106, 932, 300, 300, 26);
    ctx.fill();
    ctx.drawImage(qrImg, 126, 952, 260, 260);
  } catch {
    return false;
  }

  // Right side CTA text inside white card
  ctx.textAlign = 'left';
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText('SCAN TO CONNECT', 446, 996);

  ctx.fillStyle = '#001b3b';
  ctx.font = 'bold 42px Inter, sans-serif';
  ctx.fillText('Call • Offer • Details', 446, 1054);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillText(`📞 ${biz.phone}`, 446, 1126);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 22px Inter, sans-serif';
  ctx.fillText(`Timings: ${(biz.timings || 'Open Daily').replace(/\s+/g, ' ').trim().slice(0, 34)}`, 446, 1172);

  ctx.fillStyle = '#0f766e';
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.fillText(`${getPublicDisplayHost()}/business/${biz.id}`.slice(0, 44), 446, 1216);

  // Footer micro-line
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '600 20px Inter, sans-serif';
  ctx.fillText('Bhilai-Durg Smart QR Directory  •  Powered by ScanBhilai', 540, 1316);

  const pngUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `Poster-${biz.id}.png`;
  link.href = pngUrl;
  link.click();
  return true;
}
