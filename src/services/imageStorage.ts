import crypto from 'node:crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { fileTypeFromBuffer } from 'file-type';

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; 
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const R2_BUCKET = process.env.R2_BUCKET_NAME || 'vibe-media';

const s3Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  },
});

export interface UploadPhotoResult {
  basePath: string; 
  keys: {
    original: string;
    card: string;
    avatar: string;
  };
}
async function validateImageBuffer(buffer: Buffer): Promise<void> {
  if (!buffer || buffer.length === 0) {
    throw new Error('Получен пустой файл');
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error('Размер изображения превышает максимально допустимые 10 МБ');
  }

  const detectedType = await fileTypeFromBuffer(buffer);
  if (!detectedType || !ALLOWED_MIME_TYPES.has(detectedType.mime)) {
    throw new Error(
      `Неподдерживаемый формат файла (${detectedType?.mime || 'unknown'}). Разрешены только JPEG, PNG, WebP и HEIC`,
    );
  }
}
async function uploadToR2(key: string, body: Buffer): Promise<void> {
  const command = new PutObjectCommand({
    Bucket: R2_BUCKET,
    Key: key,
    Body: body,
    ContentType: 'image/webp',
    CacheControl: 'public, max-age=31536000, immutable',
  });

  await s3Client.send(command);
}
export async function processAndUploadUserPhoto(
  userId: number | string,
  rawBuffer: Buffer,
): Promise<UploadPhotoResult> {
  await validateImageBuffer(rawBuffer);
  const baseImage = sharp(rawBuffer, { failOn: 'truncated' }).rotate();

  const [originalBuffer, cardBuffer, avatarBuffer] = await Promise.all([
    baseImage
      .clone()
      .resize({
        width: 1280,
        height: 1280,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 85, effort: 4 })
      .toBuffer(),

    baseImage
      .clone()
      .resize({
        width: 400,
        height: 500,
        fit: 'cover',
        position: 'attention',
      })
      .webp({ quality: 80, effort: 4 })
      .toBuffer(),

    baseImage
      .clone()
      .resize({
        width: 120,
        height: 120,
        fit: 'cover',
        position: 'attention',
      })
      .webp({ quality: 75, effort: 4 })
      .toBuffer(),
  ]);

  // 4. Формирование относительных путей без привязки к домену
  const photoId = crypto.randomUUID();
  const basePath = `users/${userId}/${photoId}`;

  const keys = {
    original: `${basePath}_original.webp`,
    card: `${basePath}_card.webp`,
    avatar: `${basePath}_avatar.webp`,
  };

  // 5. Параллельная выгрузка всех 3 файлов в бакет Cloudflare R2
  await Promise.all([
    uploadToR2(keys.original, originalBuffer),
    uploadToR2(keys.card, cardBuffer),
    uploadToR2(keys.avatar, avatarBuffer),
  ]);

  return { basePath, keys };
}
export async function uploadMediaToR2(
  folder: 'videos' | 'chat',
  ownerId: number | string,
  buffer: Buffer,
  originalName: string,
  mimeType: string,
): Promise<string> {
  if (!buffer || buffer.length === 0) {
    throw new Error('Получен пустой медиафайл');
  }

  // Определяем безопасное расширение файла
  const rawExt = originalName.includes('.') ? originalName.split('.').pop()?.toLowerCase() : '';
  const safeExt = rawExt && /^[a-z0-9]{2,5}$/.test(rawExt) ? rawExt : mimeType.includes('audio') ? 'webm' : 'mp4';

  const fileId = crypto.randomUUID();
  const key = `${folder}/${ownerId}/${fileId}.${safeExt}`;

  const command = new PutObjectCommand({
    Bucket: R2_BUCKET,
    Key: key,
    Body: buffer,
    ContentType: mimeType || 'application/octet-stream',
    CacheControl: 'public, max-age=31536000, immutable',
  });

  await s3Client.send(command);

  // Возвращаем полный публичный URL из R2 (или относительный ключ, если домен не задан)
  const publicBase = (process.env.R2_PUBLIC_URL || process.env.VITE_R2_PUBLIC_URL || '').replace(/\/$/, '');
  return publicBase ? `${publicBase}/${key}` : key;
}
export async function importPhotoFromUrl(
  userId: number | string,
  fileUrl: string,
): Promise<UploadPhotoResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(fileUrl, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Ошибка скачивания файла (HTTP ${response.status}): ссылка устарела или недоступна`);
    }

    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > MAX_FILE_SIZE_BYTES) {
      throw new Error('Файл по ссылке превышает лимит 10 МБ');
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    return await processAndUploadUserPhoto(userId, buffer);
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new Error('Превышено время ожидания при скачивании изображения из Telegram');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
