import sharp from 'sharp';

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
] as const;

export interface ImageOptimizationOptions {
  maxDimension: number;
  maxBytes?: number;
  initialQuality?: number;
}

export interface OptimizedImage {
  buffer: Buffer;
  width: number;
  height: number;
  format: 'webp';
}

export function isAllowedImageType(type: string): boolean {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(type);
}

export async function optimizeImage(
  input: Buffer,
  options: ImageOptimizationOptions
): Promise<OptimizedImage> {
  const initialQuality = options.initialQuality ?? 82;
  const maxBytes = options.maxBytes;

  const metadata = await sharp(input).rotate().metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error('INVALID_IMAGE');
  }

  let quality = initialQuality;
  let processed: Buffer;

  do {
    processed = await sharp(input)
      .rotate()
      .resize(options.maxDimension, options.maxDimension, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality, effort: 5 })
      .toBuffer();

    if (!maxBytes || processed.length <= maxBytes) break;
    quality -= 8;
  } while (quality >= 50);

  const outputMetadata = await sharp(processed).metadata();

  return {
    buffer: processed,
    width: outputMetadata.width ?? metadata.width,
    height: outputMetadata.height ?? metadata.height,
    format: 'webp',
  };
}
