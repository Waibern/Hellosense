import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  ATTACHMENT_JPEG_QUALITY,
  ATTACHMENT_MAX_DIMENSION,
  ATTACHMENT_WEBP_QUALITY,
  buildAttachmentFileName,
  type OptimizedImageFormat,
} from './attachmentUtils.ts';

export interface OptimizedAttachmentImage {
  uri: string;
  fileName: string;
  mimeType: 'image/webp' | 'image/jpeg';
  format: OptimizedImageFormat;
  width: number;
  height: number;
}

/**
 * Downsamples large camera/gallery photos to fit within ATTACHMENT_MAX_DIMENSION
 * and encodes as WebP (with JPEG fallback on browsers lacking WebP canvas export).
 */
export async function optimizeLeavePhoto(
  uri: string,
  originalFileName?: string | null,
  fallbackPrefix = 'lampiran'
): Promise<OptimizedAttachmentImage> {
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: ATTACHMENT_MAX_DIMENSION,
    maxHeight: ATTACHMENT_MAX_DIMENSION,
  });

  let imageRef: Awaited<ReturnType<typeof context.renderAsync>> | undefined;
  try {
    imageRef = await context.renderAsync();

    let format: OptimizedImageFormat = 'webp';
    let saved;
    try {
      saved = await imageRef.saveAsync({
        format: SaveFormat.WEBP,
        compress: ATTACHMENT_WEBP_QUALITY,
      });
    } catch {
      format = 'jpeg';
      saved = await imageRef.saveAsync({
        format: SaveFormat.JPEG,
        compress: ATTACHMENT_JPEG_QUALITY,
      });
    }

    return {
      uri: saved.uri,
      fileName: buildAttachmentFileName(originalFileName, format, fallbackPrefix),
      mimeType: format === 'webp' ? 'image/webp' : 'image/jpeg',
      format,
      width: saved.width,
      height: saved.height,
    };
  } finally {
    imageRef?.release();
    context.release();
  }
}
