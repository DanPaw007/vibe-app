import express from 'express';
import multer from 'multer';
import { processAndUploadUserPhoto, importPhotoFromUrl } from '../services/imageStorage.js';

const router = express.Router();

// Храним загружаемый файл строго в RAM с жёстким лимитом 10 МБ
const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024,
    files: 1,
  },
});

// 1. Загрузка файла от клиента (multipart/form-data, поле "photo")
router.post('/api/profile/photos', authMiddleware, uploadMemory.single('photo'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Файл изображения не передан' });
      return;
    }

    const profile = await db.orm.public.Profile.where({ userId: req.userId! }).first();
    if (!profile) {
      res.status(400).json({ error: 'Сначала создайте анкету' });
      return;
    }

    // Нарезаем 3 WebP-версии и загружаем в Cloudflare R2
    const { basePath } = await processAndUploadUserPhoto(req.userId!, req.file.buffer);

    const existingPhotos = await db.orm.public.Photo.where({ profileId: profile.id }).all();
    const isAdultOnly = profile.age >= 18 && req.body.isAdultOnly === 'true';

    // В базу пишем только относительный базовый путь (например: "users/42/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d")
    const photo = await db.orm.public.Photo.create({
      profileId: profile.id,
      url: basePath,
      order: existingPhotos.length,
      isAdultOnly,
    });

    res.status(201).json({
      photo,
      // Подсказка для фронтенда, как собирать URL: `${CDN_URL}/${photo.url}_card.webp`
      variants: {
        original: `${basePath}_original.webp`,
        card: `${basePath}_card.webp`,
        avatar: `${basePath}_avatar.webp`,
      },
    });
  } catch (error: any) {
    console.error('Ошибка обработки фото:', error);
    const isValidationError =
      error.message?.includes('формат') ||
      error.message?.includes('превышает') ||
      error.message?.includes('пустой');

    res.status(isValidationError ? 400 : 500).json({
      error: error.message || 'Не удалось обработать и загрузить изображение',
    });
  }
});

// 2. Импорт фото по ссылке (например, при переносе аватара из Telegram)
router.post('/api/profile/photos/import-url', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const fileUrl = String(req.body.url || '').trim();
    if (!fileUrl.startsWith('https://')) {
      res.status(400).json({ error: 'Некорректная HTTPS-ссылка на изображение' });
      return;
    }

    const { basePath } = await importPhotoFromUrl(req.userId!, fileUrl);
    res.status(201).json({ basePath });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Ошибка импорта изображения' });
  }
});

export default router;
