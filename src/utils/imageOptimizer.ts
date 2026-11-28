interface OptimizeOptions {
  maxDimension?: number;
  quality?: number;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
    img.src = src;
  });
}

/**
 * 업로드된 이미지를 최대 해상도(기본 640px, 2x Retina 대응)로 비율 유지 리사이즈하고
 * WebP Data URL로 자동 변환해 localStorage 용량과 렌더링 성능을 최적화합니다.
 */
export async function optimizeImageFileToWebP(
  file: File,
  options: OptimizeOptions = {}
): Promise<string> {
  const maxDimension = options.maxDimension ?? 640;
  const quality = options.quality ?? 0.84;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const srcWidth = img.naturalWidth || img.width;
    const srcHeight = img.naturalHeight || img.height;

    const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight, 1));
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D 컨텍스트를 생성할 수 없습니다.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const webpDataUrl = canvas.toDataURL('image/webp', quality);
    if (webpDataUrl.startsWith('data:image/webp')) {
      return webpDataUrl;
    }

    // WebP 인코딩 미지원 환경 폴백
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
