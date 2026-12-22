export interface WinnerStatusCardInput {
  winnerName: string;
  winnerPhotoDataUrl: string;
  score: number;
  totalQuestions: number;
  sponsorName?: string;
  prizeText?: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load photo for status card.'));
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
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Generates a vertical 9:16 (1080x1920) WhatsApp Status Card PNG data URL
 * entirely in the browser via HTML5 Canvas. Zero backend cost.
 */
export async function generateWinnerStatusCardDataUrl(
  input: WinnerStatusCardInput
): Promise<string> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported.');

  // Celebratory Navy -> Deep Emerald gradient background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.5, '#0b3b2e');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative glow circles
  ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.beginPath();
  ctx.arc(920, 220, 300, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.beginPath();
  ctx.arc(160, 1680, 340, 0, Math.PI * 2);
  ctx.fill();

  // Outer gold frame border
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 8;
  drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 56);
  ctx.stroke();

  // Top brand pill
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  drawRoundedRect(ctx, 290, 120, 500, 74, 37);
  ctx.fill();
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 30px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCAN BHILAI • WEEKLY CONTEST', W / 2, 168);

  // Gold Winner Headline
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 76px Inter, Arial, sans-serif';
  ctx.fillText('🏆 WINNER! 🏆', W / 2, 315);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Inter, Arial, sans-serif';
  ctx.fillText('Winner - Scan Bhilai Weekly Contest', W / 2, 392);

  // Score badge
  ctx.fillStyle = '#10b981';
  drawRoundedRect(ctx, 370, 440, 340, 68, 34);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px Inter, Arial, sans-serif';
  ctx.fillText(`SCORE: ${input.score}/${input.totalQuestions}`, W / 2, 486);

  // Circular winner photo with glowing gold border
  const cx = W / 2;
  const cy = 835;
  const radius = 250;

  ctx.save();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.3)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 10, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  try {
    const img = await loadImage(input.winnerPhotoDataUrl);
    const scale = Math.max((radius * 2) / img.width, (radius * 2) / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  } catch {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 120px Inter, Arial, sans-serif';
    ctx.fillText((input.winnerName || 'W').charAt(0).toUpperCase(), cx, cy + 40);
  }
  ctx.restore();

  // Winner Name
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 66px Inter, Arial, sans-serif';
  ctx.fillText((input.winnerName || 'Champion').toUpperCase().slice(0, 22), W / 2, 1215);

  // Decorative divider
  ctx.fillStyle = '#fbbf24';
  drawRoundedRect(ctx, 420, 1255, 240, 8, 4);
  ctx.fill();

  // Sponsor Box (if provided)
  if (input.sponsorName && input.sponsorName.trim()) {
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    drawRoundedRect(ctx, 130, 1320, W - 260, 150, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 26px Inter, Arial, sans-serif';
    ctx.fillText('SPONSORED BY', W / 2, 1375);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px Inter, Arial, sans-serif';
    ctx.fillText(input.sponsorName.trim().slice(0, 30), W / 2, 1435);
  } else if (input.prizeText && input.prizeText.trim()) {
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    drawRoundedRect(ctx, 130, 1320, W - 260, 130, 32);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 34px Inter, Arial, sans-serif';
    ctx.fillText(input.prizeText.trim().slice(0, 34), W / 2, 1398);
  }

  // Footer CTA & branding
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 32px Inter, Arial, sans-serif';
  ctx.fillText('Play Free Every Week & Win Exciting Prizes!', W / 2, 1605);

  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 200, 1655, W - 400, 118, 59);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 42px Inter, Arial, sans-serif';
  ctx.fillText('scan-bhilai.vercel.app', W / 2, 1730);

  return canvas.toDataURL('image/png');
}

export function downloadDataUrlPng(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function shareStatusCardToWhatsApp(
  dataUrl: string,
  winnerName: string,
  sponsorName?: string
): Promise<'shared' | 'downloaded'> {
  const text = `🏆 I won the Scan Bhilai Weekly Contest!${
    sponsorName ? ` Sponsored by ${sponsorName}.` : ''
  } Play free at https://scan-bhilai.vercel.app/`;

  // Use native Web Share API with PNG file on mobile browsers that support it
  if (typeof navigator !== 'undefined' && navigator.canShare) {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File(
        [blob],
        `scan-bhilai-winner-${winnerName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'card'}.png`,
        { type: 'image/png' }
      );
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Scan Bhilai Winner Status Card',
          text,
          files: [file],
        });
        return 'shared';
      }
    } catch {
      // Fallback below
    }
  }

  downloadDataUrlPng(dataUrl, 'scan-bhilai-winner-status.png');
  return 'downloaded';
}
