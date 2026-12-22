const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB raw camera photo cap
const MAX_WIDTH_PX = 500;
const MAX_HEIGHT_PX = 300;
const DEFAULT_JPEG_QUALITY = 0.7;
const FALLBACK_QUALITIES = [0.6, 0.5, 0.4, 0.3];
const MAX_BASE64_LENGTH = 150000; // ~110 KB raw binary, well within Firestore 1 MB doc limit

export interface CompressedCoverResult {
  dataUrl: string;
  width: number;
  height: number;
  approxKb: number;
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

/**
 * Compresses and resizes a camera or gallery image directly in the browser to
 * fit within max 500x300px at 70% JPEG quality, returning a Base64 data URL.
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

  const origW = img.naturalWidth || img.width || 1;
  const origH = img.naturalHeight || img.height || 1;
  const scale = Math.min(MAX_WIDTH_PX / origW, MAX_HEIGHT_PX / origH, 1);
  const targetW = Math.max(1, Math.round(origW * scale));
  const targetH = Math.max(1, Math.round(origH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error(
      language === 'hi'
        ? 'ब्राउज़र इमेज प्रोसेस नहीं कर पाया। कृपया दोबारा कोशिश करें।'
        : 'Browser could not process this image. Please try again.'
    );
  }

  // White background prevents transparent PNGs from turning black in JPEG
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

  if (dataUrl.length > MAX_BASE64_LENGTH) {
    throw new Error(
      language === 'hi'
        ? 'कम्प्रेस होने के बाद भी फोटो बड़ी है। कृपया दूसरी फोटो चुनें या URL पेस्ट करें।'
        : 'Image is still too large after compression. Please pick a simpler photo or paste a URL.'
    );
  }

  return {
    dataUrl,
    width: targetW,
    height: targetH,
    approxKb: Math.max(1, Math.round(approximateBytesFromDataUrl(dataUrl) / 1024)),
  };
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
