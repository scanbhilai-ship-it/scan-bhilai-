const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB raw camera photo cap
const MAX_WIDTH_PX = 800;
const MAX_HEIGHT_PX = 800;
const DEFAULT_JPEG_QUALITY = 0.65;
const FALLBACK_QUALITIES = [0.6, 0.5, 0.4, 0.3];
const MAX_BASE64_LENGTH = 480000; // safely within 500,000 char Firestore rule limit
const MIN_GOOD_WIDTH_PX = 250;

export interface CompressedCoverResult {
  dataUrl: string;
  width: number;
  height: number;
  approxKb: number;
}

export interface AdBannerDetails {
  name: string;
  categoryLabel: string;
  offerTitle?: string;
  offerBadge?: string;
  address?: string;
  phone?: string;
}

export interface SmartCoverResult extends CompressedCoverResult {
  mode: 'original' | 'auto_banner';
  reason?: 'portrait' | 'too_small' | 'invalid';
  originalDataUrl?: string;
  originalWidth?: number;
  originalHeight?: number;
  originalApproxKb?: number;
}

export function validateImageFile(file: File, language: 'en' | 'hi'): string | null {
  if (!file.type.startsWith('image/')) {
    return language === 'hi'
      ? 'कृपया केवल फोटो फाइल (JPG, PNG, WebP) चुनें।'
      : 'Please select a valid image file (JPG, PNG, or WebP).';
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    return language === 'hi'
      ? 'फोटो बहुत बड़ी है (अधिकतम 15 MB)। कृपया छोटी फोटो चुनें।'
      : 'Image is too large (max 15 MB). Please choose a smaller photo.';
  }
  return null;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image file'));
    };
    img.src = objectUrl;
  });
}

function approximateBytesFromDataUrl(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  const base64Len = commaIndex >= 0 ? dataUrl.length - commaIndex - 1 : dataUrl.length;
  return Math.round((base64Len * 3) / 4);
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        // Append remaining words on the final line and ellipsize if needed
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let finalLine = rest;
        while (
          ctx.measureText(`${finalLine}…`).width > maxWidth &&
          finalLine.length > 3
        ) {
          finalLine = finalLine.slice(0, -1).trim();
        }
        lines.push(finalLine === rest ? finalLine : `${finalLine}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Generates a professional 16:9 Landscape Advertisement Banner (800×450px)
 * on HTML5 Canvas using Scan Bhilai's Emerald Green, Deep Navy, and Gold theme.
 */
export function generateAdBannerDataUrl(details: AdBannerDetails): CompressedCoverResult {
  const width = 800;
  const height = 450;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas for banner generation.');
  }

  // Deep Navy -> Emerald gradient background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#031B39');
  bg.addColorStop(0.55, '#063B32');
  bg.addColorStop(1, '#008C44');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow circles
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#FFB800';
  ctx.beginPath();
  ctx.arc(width - 60, 70, 170, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(90, height - 40, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp gold-emerald accent border
  ctx.strokeStyle = 'rgba(255, 184, 0, 0.72)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 16, 16, width - 32, height - 32, 22);
  ctx.stroke();

  // Top left: Scan Bhilai Brand Badge
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  drawRoundedRect(ctx, 40, 38, 220, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#FFB800';
  ctx.beginPath();
  ctx.arc(58, 55, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '800 13px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('SCAN BHILAI • VERIFIED AD', 72, 60);

  // Top right: Category Pill
  const catText = (details.categoryLabel || 'LOCAL BUSINESS').toUpperCase().slice(0, 26);
  ctx.font = '800 13px Inter, system-ui, sans-serif';
  const catW = Math.min(280, ctx.measureText(catText).width + 36);
  ctx.fillStyle = '#10B981';
  drawRoundedRect(ctx, width - 40 - catW, 38, catW, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#031B39';
  ctx.textAlign = 'center';
  ctx.fillText(catText, width - 40 - catW / 2, 60);
  ctx.textAlign = 'left';

  // Main Business Name (centered left block)
  const bizName = (details.name || '').trim() || 'Your Business Name';
  ctx.font = '900 44px Inter, system-ui, sans-serif';
  let nameLines = wrapCanvasText(ctx, bizName.toUpperCase(), width - 96, 2);
  if (nameLines.length === 1 && bizName.length > 22) {
    ctx.font = '900 36px Inter, system-ui, sans-serif';
    nameLines = wrapCanvasText(ctx, bizName.toUpperCase(), width - 96, 2);
  }
  ctx.fillStyle = '#FFFFFF';
  let cursorY = nameLines.length === 1 ? 168 : 148;
  for (const line of nameLines) {
    ctx.fillText(line, 44, cursorY);
    cursorY += 50;
  }

  // Decorative gold underline
  ctx.fillStyle = '#FFB800';
  drawRoundedRect(ctx, 44, cursorY - 26, 92, 5, 3);
  ctx.fill();

  // Special Offer Banner Pill (if offer title or badge provided)
  const offerRaw = [details.offerBadge?.trim(), details.offerTitle?.trim()]
    .filter(Boolean)
    .join(' • ');
  if (offerRaw) {
    const offerY = Math.min(cursorY - 2, 260);
    ctx.font = '800 20px Inter, system-ui, sans-serif';
    const offerLines = wrapCanvasText(ctx, `★ ${offerRaw}`, width - 130, 2);
    const pillH = offerLines.length === 1 ? 52 : 76;
    ctx.fillStyle = '#FFB800';
    drawRoundedRect(ctx, 44, offerY, width - 88, pillH, 14);
    ctx.fill();
    ctx.fillStyle = '#031B39';
    let oy = offerY + 33;
    for (const line of offerLines) {
      ctx.fillText(line, 62, oy);
      oy += 26;
    }
  } else {
    ctx.font = '600 20px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(209, 250, 229, 0.92)';
    ctx.fillText('Trusted Local Business on Bhilai-Durg Smart QR Network', 44, Math.min(cursorY + 20, 285));
  }

  // Bottom Contact Bar
  const barY = height - 86;
  ctx.fillStyle = 'rgba(3, 27, 57, 0.72)';
  drawRoundedRect(ctx, 36, barY, width - 72, 54, 14);
  ctx.fill();

  const areaText = (details.address || '').trim() || 'Bhilai - Durg, Chhattisgarh';
  ctx.font = '700 16px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  const maxAreaWidth = 420;
  let clippedArea = areaText;
  while (ctx.measureText(`📍 ${clippedArea}`).width > maxAreaWidth && clippedArea.length > 6) {
    clippedArea = clippedArea.slice(0, -1).trim();
  }
  if (clippedArea !== areaText) clippedArea += '…';
  ctx.fillText(`📍 ${clippedArea}`, 54, barY + 33);

  const phoneText = (details.phone || '').trim();
  if (phoneText) {
    ctx.textAlign = 'right';
    ctx.font = '800 18px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#FFB800';
    ctx.fillText(`📞 ${phoneText}`, width - 54, barY + 33);
    ctx.textAlign = 'left';
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return {
    dataUrl,
    width,
    height,
    approxKb: Math.max(1, Math.round(approximateBytesFromDataUrl(dataUrl) / 1024)),
  };
}

function compressLoadedImage(img: HTMLImageElement): CompressedCoverResult {
  const origW = img.naturalWidth || img.width || 1;
  const origH = img.naturalHeight || img.height || 1;
  // Cap width at 800px (and height proportionally, never upscaling)
  const scale = Math.min(MAX_WIDTH_PX / origW, MAX_HEIGHT_PX / origH, 1);
  const targetW = Math.max(1, Math.round(origW * scale));
  const targetH = Math.max(1, Math.round(origH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser could not process this image.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let dataUrl = canvas.toDataURL('image/jpeg', DEFAULT_JPEG_QUALITY);
  if (dataUrl.length > MAX_BASE64_LENGTH) {
    for (const q of FALLBACK_QUALITIES) {
      dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= MAX_BASE64_LENGTH) break;
    }
  }

  return {
    dataUrl,
    width: targetW,
    height: targetH,
    approxKb: Math.max(1, Math.round(approximateBytesFromDataUrl(dataUrl) / 1024)),
  };
}

/**
 * Smart Auto-Detect & Fallback Cover Image Processor:
 * - Case A: Landscape / Square (width >= height), readable, width >= 250px ->
 *   compress to max 800px width, 0.65 JPEG quality and use directly.
 * - Case B: Vertical/Portrait (height > width), too small (<250px), or invalid ->
 *   automatically generate a 16:9 (800×450px) Advertisement Banner on HTML5 Canvas,
 *   while also returning the compressed original so the user can choose
 *   "Use Original Image Anyway".
 */
export async function processCoverImageWithFallback(
  file: File,
  bannerDetails: AdBannerDetails,
  language: 'en' | 'hi'
): Promise<SmartCoverResult> {
  const validationError = validateImageFile(file, language);
  if (validationError) {
    const banner = generateAdBannerDataUrl(bannerDetails);
    return {
      ...banner,
      mode: 'auto_banner',
      reason: 'invalid',
    };
  }

  let img: HTMLImageElement;
  try {
    img = await loadImageElement(file);
  } catch {
    const banner = generateAdBannerDataUrl(bannerDetails);
    return {
      ...banner,
      mode: 'auto_banner',
      reason: 'invalid',
    };
  }

  const origW = img.naturalWidth || img.width || 0;
  const origH = img.naturalHeight || img.height || 0;
  if (origW <= 0 || origH <= 0) {
    const banner = generateAdBannerDataUrl(bannerDetails);
    return {
      ...banner,
      mode: 'auto_banner',
      reason: 'invalid',
    };
  }

  const compressedOriginal = compressLoadedImage(img);
  if (compressedOriginal.dataUrl.length > MAX_BASE64_LENGTH) {
    const banner = generateAdBannerDataUrl(bannerDetails);
    return {
      ...banner,
      mode: 'auto_banner',
      reason: 'invalid',
    };
  }

  // Case B: Vertical/Portrait or too small
  if (origH > origW) {
    const banner = generateAdBannerDataUrl(bannerDetails);
    return {
      ...banner,
      mode: 'auto_banner',
      reason: 'portrait',
      originalDataUrl: compressedOriginal.dataUrl,
      originalWidth: compressedOriginal.width,
      originalHeight: compressedOriginal.height,
      originalApproxKb: compressedOriginal.approxKb,
    };
  }

  if (origW < MIN_GOOD_WIDTH_PX) {
    const banner = generateAdBannerDataUrl(bannerDetails);
    return {
      ...banner,
      mode: 'auto_banner',
      reason: 'too_small',
      originalDataUrl: compressedOriginal.dataUrl,
      originalWidth: compressedOriginal.width,
      originalHeight: compressedOriginal.height,
      originalApproxKb: compressedOriginal.approxKb,
    };
  }

  // Case A: Good Landscape / Square photo
  return {
    ...compressedOriginal,
    mode: 'original',
  };
}

/**
 * Compresses and resizes a camera or gallery image directly in the browser to
 * fit within max 800px width at 65% JPEG quality, returning a Base64 data URL.
 * Works completely free without Firebase Storage or a Blaze billing plan.
 */
export async function compressCoverImageToDataUrl(
  file: File,
  language: 'en' | 'hi'
): Promise<CompressedCoverResult> {
  const validationError = validateImageFile(file, language);
  if (validationError) {
    throw new Error(validationError);
  }

  let img: HTMLImageElement;
  try {
    img = await loadImageElement(file);
  } catch {
    throw new Error(
      language === 'hi'
        ? 'यह फोटो फाइल पढ़ी नहीं जा सकी। कृपया JPG या PNG फोटो चुनें।'
        : 'Could not read this image file. Please try a JPG or PNG photo.'
    );
  }

  const compressed = compressLoadedImage(img);
  if (compressed.dataUrl.length > MAX_BASE64_LENGTH) {
    throw new Error(
      language === 'hi'
        ? 'कम्प्रेस होने के बाद भी फोटो बड़ी है। कृपया दूसरी फोटो चुनें या URL पेस्ट करें।'
        : 'Image is still too large after compression. Please pick a simpler photo or paste a URL.'
    );
  }

  return compressed;
}

/**
 * Compresses a camera/gallery image directly in the browser within maxSize x maxSize
 * pixels (e.g. 400x400px for quiz winner selfies or 500x500px for verification proof)
 * as a free Base64 JPEG data URL with zero Firebase Storage dependency.
 */
export async function compressSquareImageToDataUrl(
  file: File,
  maxSizePx: number,
  quality: number,
  language: 'en' | 'hi',
  centerCropSquare = true
): Promise<CompressedCoverResult> {
  const validationError = validateImageFile(file, language);
  if (validationError) {
    throw new Error(validationError);
  }

  let img: HTMLImageElement;
  try {
    img = await loadImageElement(file);
  } catch {
    throw new Error(
      language === 'hi'
        ? 'यह फोटो फाइल पढ़ी नहीं जा सकी। कृपया JPG या PNG फोटो चुनें।'
        : 'Could not read this image file. Please try a JPG or PNG photo.'
    );
  }

  const origW = img.naturalWidth || img.width || 1;
  const origH = img.naturalHeight || img.height || 1;
  const canvas = document.createElement('canvas');

  let targetW = maxSizePx;
  let targetH = maxSizePx;

  if (centerCropSquare) {
    const side = Math.min(origW, origH);
    const sx = Math.round((origW - side) / 2);
    const sy = Math.round((origH - side) / 2);
    targetW = Math.min(maxSizePx, side);
    targetH = Math.min(maxSizePx, side);
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser could not process this image.');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetW, targetH);
  } else {
    const scale = Math.min(maxSizePx / origW, maxSizePx / origH, 1);
    targetW = Math.max(1, Math.round(origW * scale));
    targetH = Math.max(1, Math.round(origH * scale));
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser could not process this image.');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);
  }

  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  if (dataUrl.length > MAX_BASE64_LENGTH) {
    for (const q of FALLBACK_QUALITIES) {
      dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= MAX_BASE64_LENGTH) break;
    }
  }
  if (dataUrl.length > MAX_BASE64_LENGTH) {
    throw new Error(
      language === 'hi'
        ? 'फोटो अभी भी बड़ी है। कृपया दूसरी फोटो चुनें।'
        : 'Photo is still too large after compression. Please pick another image.'
    );
  }

  return {
    dataUrl,
    width: targetW,
    height: targetH,
    approxKb: Math.max(1, Math.round(approximateBytesFromDataUrl(dataUrl) / 1024)),
  };
}
