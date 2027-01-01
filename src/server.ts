import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { db } from './prisma/db.js';
import { and } from '@prisma/orm-postgres/orm-client';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import Tesseract from 'tesseract.js';
import { processAndUploadUserPhoto, uploadMediaToR2 } from './services/imageStorage.js';
import {
  generateProfileEmbedding,
  transcribeVoiceAnswer,
  generateBioFromAnswers,
  analyzeProfilePhoto,
  enhanceProfilePhotoBuffer,
} from './services/aiService.js';

const app = express();
app.use(cors({ origin: true, credentials: true }));
const PORT = 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'vibe_dev_secret';
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
// Отправка push-уведомления пользователю прямо в его Telegram от имени бота
async function sendTelegramNotification(telegramId: bigint | null | undefined, text: string) {
    if (!telegramId || !TELEGRAM_BOT_TOKEN) return;
    try {
      await fetch(`https://telegram.org{TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: String(telegramId),
          text,
          parse_mode: 'HTML',
        }),
      });
    } catch (err) {
      console.error('Ошибка отправки ТГ-уведомления:', err);
    }
  }
  
app.use(cors());
app.use(express.json());
// Создаём папки для фото анкет и документов верификации
const photosDir = path.join(process.cwd(), 'uploads', 'photos');
const docsDir = path.join(process.cwd(), 'uploads', 'verification');
fs.mkdirSync(photosDir, { recursive: true });
fs.mkdirSync(docsDir, { recursive: true });

// (Документы верификации НЕ отдаём в публичный доступ ради безопасности!)
app.use('/uploads/photos', express.static(photosDir));

const uploadPhoto = multer({
  dest: photosDir,
  limits: { fileSize: 100 * 1024 * 1024 }, 
});
const uploadMemory = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 100 * 1024 * 1024 },
  });
  const uploadVideoMemory = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 200 * 1024 * 1024 }, // до 200 МБ в оперативной памяти
  });
const uploadDoc = multer({
  dest: docsDir,
  limits: { fileSize: 100 * 1024 * 1024 }, 
});
const videosDir = path.join(process.cwd(), 'uploads', 'videos');
fs.mkdirSync(videosDir, { recursive: true });
app.use('/uploads/videos', express.static(videosDir));

const uploadVideo = multer({
  dest: videosDir,
  limits: { fileSize: 200 * 1024 * 1024 }, 
});


// Middleware: запрещает доступ к сайту, если аккаунт не верифицирован
// Middleware: запрещает доступ к сайту, если аккаунт не верифицирован
async function verifiedMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
    const user = await db.orm.public.User.where({ id: req.userId! }).first();
    if (!user || user.verificationStatus !== 'approved') {
      res.status(403).json({
        error: 'Доступ закрыт: пройдите верификацию по документу',
        verificationStatus: user?.verificationStatus || 'unverified',
      });
      return;
    }
    next();
  }
  async function adminMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
    const user = await db.orm.public.User.where({ id: req.userId! }).first();
    if (!user || user.role !== 'admin') {
      res.status(403).json({ error: 'Доступ только для администратора' });
      return;
    }
    next();
  }  
// Расширяем тип запроса, чтобы хранить id текущего пользователя
interface AuthRequest extends Request {
  userId?: number;
}

// Middleware: проверка JWT-токена для защищённых маршрутов
function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Требуется авторизация' });
      return;
    }
  
    const token = authHeader.slice(7);
    try {
      const payload = jwt.verify(token, JWT_SECRET) as { userId: number };
      req.userId = payload.userId;
      next();
    } catch {
      res.status(401).json({ error: 'Недействительный или просроченный токен' });
    }
  }  

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  const hashBuffer = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, 'hex');
  return crypto.timingSafeEqual(hashBuffer, keyBuffer);
}

// 1. Проверка сервера
app.get('/api/health', async (_req, res) => {
  try {
    const users = await db.orm.public.User.all();
    res.json({ status: 'ok', usersCount: users.length });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: 'error', message: 'Ошибка подключения к базе' });
  }
});

// 2. Регистрация на сайте
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password || password.length < 6) {
      res.status(400).json({ error: 'Укажите email и пароль (минимум 6 символов)' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db.orm.public.User.where({ email: normalizedEmail }).first();
    if (existing) {
      res.status(409).json({ error: 'Этот email уже зарегистрирован' });
      return;
    }

    const user = await db.orm.public.User.create({
      email: normalizedEmail,
      passwordHash: hashPassword(password),
    });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    res.status(201).json({ token, user: { id: user.id, email: user.email } });
  } catch (error) {
    console.error('Ошибка регистрации:', error);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

// 3. Вход на сайте
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Введите email и пароль' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await db.orm.public.User.where({ email: normalizedEmail }).first();

    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Неверный email или пароль' });
      return;
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (error) {
    console.error('Ошибка входа:', error);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

// 4. Получить свою анкету
app.get('/api/profile/me', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const profile = await db.orm.public.Profile.where({ userId: req.userId! }).first();
    if (!profile) {
      res.status(404).json({ error: 'Анкета ещё не заполнена' });
      return;
    }
    const photos = await db.orm.public.Photo
  .where({ profileId: profile.id })
  .orderBy((ph) => ph.order.asc())
  .all();
res.json({ profile: { ...profile, photos } });
    res.json({ profile });
  } catch (error) {
    console.error('Ошибка загрузки анкеты:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// 5. Создать или обновить свою анкету (со всеми расширенными полями)
app.post('/api/profile', authMiddleware, async (req: AuthRequest, res) => {
    try {
      const {
        name, age, gender, genderIdentity, lookingFor, relationshipGoal,
        city, latitude, longitude, bio, job, education, height, languages, maritalStatus,
        smoking, alcohol, zodiac, interests, mediaFavorites,
      } = req.body;  
  
      if (!name || !age || !gender || !lookingFor) {
        res.status(400).json({ error: 'Заполните имя, возраст, пол и кого ищете' });
        return;
      }
  
      const numericAge = Number(age);
      if (Number.isNaN(numericAge) || numericAge < 12 || numericAge > 50) {
        res.status(400).json({ error: 'Возраст должен быть от 12 до 50 лет' });
        return;
      }
  
      const parsedInterests = Array.isArray(interests) ? interests.map(String).filter(Boolean) : [];
      if (!(parsedInterests.length >= 3)) {
        res.status(400).json({ error: 'Выберите минимум 3 интереса' });
        return;
      }
      const existing = await db.orm.public.Profile.where({ userId: req.userId! }).first();

      const data = {
        name: String(name).trim(),
        age: numericAge,
        gender: String(gender),
        genderIdentity: genderIdentity ? String(genderIdentity).trim() : null,
        lookingFor: String(lookingFor),
        relationshipGoal: relationshipGoal ? String(relationshipGoal) : null,
        city: city ? String(city).trim() : null,
        latitude: latitude !== undefined && latitude !== null && latitude !== '' ? Number(latitude) : (existing?.latitude ?? null),
        longitude: longitude !== undefined && longitude !== null && longitude !== '' ? Number(longitude) : (existing?.longitude ?? null),  
        bio: bio ? String(bio).trim() : null,
        job: job ? String(job).trim() : null,
        education: education ? String(education) : null,
        height: height ? Number(height) : null,
        languages: Array.isArray(languages) ? languages.map(String) : [],
        maritalStatus: maritalStatus ? String(maritalStatus) : null,
        smoking: smoking ? String(smoking) : null,
        alcohol: alcohol ? String(alcohol) : null,
        zodiac: zodiac ? String(zodiac) : null,
        interests: parsedInterests,
        mediaFavorites: mediaFavorites || [],
      };
  
      let profile;
      if (existing) {
        const updateData = { ...data, gender: existing.gender };
        const plan = db.sql.public.Profile
          .update(updateData)
          .where((f, fns) => fns.eq(f.id, existing.id))
          .build();
        await db.execute(plan);
        profile = await db.orm.public.Profile.where({ id: existing.id }).first();
      } else {
        profile = await db.orm.public.Profile.create({
          userId: req.userId!,
          ...data,
        });
      }
          // Фоновое обновление семантического вектора анкеты в Neon (не тормозит сохранение)
          generateProfileEmbedding(data)
          .then(async (vector) => {
            if (!vector || !profile) return;
            const vectorLiteral = `[${vector.join(',')}]`;
            await db.execute(
              `UPDATE "Profile" SET embedding = '${vectorLiteral}'::vector WHERE id = ${Number(profile.id)}` as any,
            );
          })
          .catch((err) => console.error('Ошибка обновления embedding:', err));
    
  
      const photos = await db.orm.public.Photo.where({ profileId: profile!.id }).all();
      res.json({ profile: { ...profile, photos } });
    } catch (error) {
      console.error('Ошибка сохранения анкеты:', error);
      res.status(500).json({ error: 'Ошибка при сохранении анкеты' });
    }
  });
  // 6. Лента кандидатов для свайпов
app.get('/api/feed', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
  try {
    const me = await db.orm.public.Profile.where({ userId: req.userId! }).first();
    if (!me) {
      res.status(400).json({ error: 'Сначала заполните свою анкету' });
      return;
    }

    const mySwipes = await db.orm.public.Swipe
      .select('toUserId')
      .where({ fromUserId: req.userId! })
      .all();

    const excludedIds = [req.userId!, ...mySwipes.map((s) => s.toUserId)];

    // Вспомогательный расчёт расстояния по координатам (в км)
    const calcDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
      const R = 6371;
      const dLat = ((lat2 - lat1) * Math.PI) / 180;
      const dLon = ((lon2 - lon1) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    };

    const allPhotos = await db.orm.public.Photo.all();
    const attachPhotosAndDist = (profiles: typeof me[]) =>
      profiles.map((profile) => {
        const userPhotos = allPhotos
          .filter((ph) => ph.profileId === profile.id)
          .filter((ph) => (me.age < 18 ? !ph.isAdultOnly : true));

        let distanceKm: number | null = null;
        if (
          me.latitude != null &&
          me.longitude != null &&
          profile.latitude != null &&
          profile.longitude != null
        ) {
          distanceKm = calcDistanceKm(me.latitude, me.longitude, profile.latitude, profile.longitude);
        }

        return { ...profile, photos: userPhotos, distanceKm };
      });

    // Базовые возрастные границы
    const baseMin = me.age < 18 ? 12 : 18;
    const baseMax = me.age < 18 ? 17 : 50;

    const reqMinAge = Number(req.query.minAge);
    const reqMaxAge = Number(req.query.maxAge);
    const expandAge = req.query.expandAge === 'true';

    const minAge = reqMinAge ? Math.max(baseMin, expandAge ? reqMinAge - 3 : reqMinAge) : baseMin;
    const maxAge = reqMaxAge ? Math.min(baseMax, expandAge ? reqMaxAge + 3 : reqMaxAge) : baseMax;

    const maxDistance = Number(req.query.maxDistance) || 0;
    const expandDistance = req.query.expandDistance === 'true';

    const rawCandidates = await db.orm.public.Profile
      .where({ isVisible: true })
      .where((p) => p.userId.notIn(excludedIds))
      .all();

    const filtered = attachPhotosAndDist(rawCandidates).filter((cand) => {
      // Фильтр по полу (кого ищу)
      if (me.lookingFor !== 'all' && cand.gender !== me.lookingFor) return false;
      // Фильтр по возрасту
      if (cand.age < minAge || cand.age > maxAge) return false;
      // Фильтр по расстоянию (если включён ползунок и не включено расширение поиска)
      if (maxDistance > 0 && !expandDistance && cand.distanceKm !== null && cand.distanceKm > maxDistance) {
        return false;
      }
      return true;
    });

    res.json({ feed: filtered.slice(0, 30) });
  } catch (error) {
    console.error('Ошибка загрузки ленты:', error);
    res.status(500).json({ error: 'Ошибка при загрузке ленты' });
  }
});
  
  // 7. Свайп (лайк или дизлайк) + проверка взаимного мэтча + уведомление в ТГ
app.post('/api/swipe', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
    try {
      const toUserId = Number(req.body.toUserId);
      const isLike = Boolean(req.body.isLike);
  
      if (!toUserId || toUserId === req.userId) {
        res.status(400).json({ error: 'Некорректный ID пользователя' });
        return;
      }
  
      const existing = await db.orm.public.Swipe
        .where((s) => and(s.fromUserId.eq(req.userId!), s.toUserId.eq(toUserId)))
        .first();
  
      if (existing) {
        const plan = db.sql.public.Swipe
          .update({ isLike, isRead: false, createdAt: new Date() })
          .where((f, fns) => fns.eq(f.id, existing.id))
          .build();
        await db.execute(plan);
      } else {
        await db.orm.public.Swipe.create({
          fromUserId: req.userId!,
          toUserId,
          isLike,
        });
      }
  
      let isMatch = false;
      let match = null;
  
      if (isLike) {
        const senderProfile = await db.orm.public.Profile.where({ userId: req.userId! }).first();
        const targetUser = await db.orm.public.User.where({ id: toUserId }).first();
  
        const mutualLike = await db.orm.public.Swipe
          .where((s) =>
            and(
              s.fromUserId.eq(toUserId),
              s.toUserId.eq(req.userId!),
              s.isLike.eq(true),
            ),
          )
          .first();
  
        if (mutualLike) {
          isMatch = true;
          const [userAId, userBId] =
            req.userId! < toUserId ? [req.userId!, toUserId] : [toUserId, req.userId!];
  
          const existingMatch = await db.orm.public.Match
            .where((m) => and(m.userAId.eq(userAId), m.userBId.eq(userBId)))
            .first();
  
          match = existingMatch || (await db.orm.public.Match.create({ userAId, userBId }));
  
          await sendTelegramNotification(
            targetUser?.telegramId,
            `🎉 <b>Взаимная симпатия!</b> Вы понравились <b>${senderProfile?.name || 'пользователю'}</b> в ответ. Откройте приложение, чтобы начать чат!`,
          );
        } else {
          await sendTelegramNotification(
            targetUser?.telegramId,
            `❤️ <b>Новая симпатия!</b> Ваша анкета понравилась <b>${senderProfile?.name || 'кому-то'}</b>. Загляните во вкладку «Симпатии»!`,
          );
        }
      }
  
      res.json({ ok: true, isMatch, match });
    } catch (error) {
      console.error('Ошибка свайпа:', error);
      res.status(500).json({ error: 'Ошибка при обработке свайпа' });
    }
  });  
  
  // 8. Список всех моих мэтчей (взаимных лайков)
  app.get('/api/matches', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
    try {
      const myMatches = await db.orm.public.Match
        .where((m) => m.userAId.eq(req.userId!))
        .all();
      const myMatchesB = await db.orm.public.Match
        .where((m) => m.userBId.eq(req.userId!))
        .all();
  
      const allMatches = [...myMatches, ...myMatchesB];
      const partnerIds = allMatches.map((m) =>
        m.userAId === req.userId! ? m.userBId : m.userAId,
      );
  
      if (partnerIds.length === 0) {
        res.json({ matches: [] });
        return;
      }
  
      const profiles = await db.orm.public.Profile
        .where((p) => p.userId.in(partnerIds))
        .all();
  
      const result = allMatches.map((m) => {
        const partnerId = m.userAId === req.userId! ? m.userBId : m.userAId;
        return {
          matchId: m.id,
          createdAt: m.createdAt,
          partner: profiles.find((p) => p.userId === partnerId) || null,
        };
      });
  
      res.json({ matches: result });
    } catch (error) {
      console.error('Ошибка загрузки мэтчей:', error);
      res.status(500).json({ error: 'Ошибка при загрузке мэтчей' });
    }
  });
  // 9. Получить историю сообщений в конкретном мэтче
app.get('/api/matches/:matchId/messages', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
    try {
      const matchId = Number(req.params.matchId);
      const match = await db.orm.public.Match.where({ id: matchId }).first();
  
      // Проверяем, что мэтч существует и текущий пользователь в нём участвует
      if (!match || (match.userAId !== req.userId && match.userBId !== req.userId)) {
        res.status(403).json({ error: 'Нет доступа к этому чату' });
        return;
      }
  
      const messages = await db.orm.public.Message
      .where({ matchId })
      .orderBy((m) => m.createdAt.asc())
      .all();

    // Помечаем входящие сообщения от собеседника как прочитанные
    await db.execute(
      db.sql.public.Message
        .update({ isRead: true })
        .where((f, fns) => and(fns.eq(f.matchId, matchId), fns.ne(f.senderId, req.userId!)))
        .build(),
    );

    res.json({ messages });

    } catch (error) {
      console.error('Ошибка загрузки сообщений:', error);
      res.status(500).json({ error: 'Ошибка при загрузке сообщений' });
    }
  });
  // Закрепить или открепить сообщение в чате
app.post('/api/matches/:matchId/pin', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
    const matchId = Number(req.params.matchId);
    const messageId = req.body.messageId ? Number(req.body.messageId) : null;
  
    const match = await db.orm.public.Match.where({ id: matchId }).first();
    if (!match || (match.userAId !== req.userId && match.userBId !== req.userId)) {
      res.status(403).json({ error: 'Нет доступа' });
      return;
    }
  
    await db.execute(
      db.sql.public.Match
        .update({ pinnedMessageId: messageId })
        .where((f, fns) => fns.eq(f.id, matchId))
        .build(),
    );
  
    res.json({ ok: true, pinnedMessageId: messageId });
  });
  // Проверка текста на наличие любых сторонних ссылок и доменов (антискам)
function containsForbiddenLinks(text: string): boolean {
    const linkRegex = /(https?:\/\/|www\.|t\.me\/|telegram\.me\/|@[a-zA-Z0-9_]{4,}|[a-zA-Z0-9-]+\.(ru|com|net|org|io|me|xyz|top|club|site|online|link|dev|app|ua|by|kz|sk|cz|eu)\b)/i;
    return linkRegex.test(text);
  }
  
  // 10. Отправить сообщение в мэтч (текст, голосовые, фото, видео в R2 + кнопка передачи своего ТГ)
app.post(
  '/api/matches/:matchId/messages',
  authMiddleware,
  verifiedMiddleware,
  uploadVideoMemory.single('media'),
  async (req: AuthRequest, res) => {
    try {
      const matchId = Number(req.params.matchId);
      const isShareTelegram = req.body.shareTelegram === true || req.body.shareTelegram === 'true';
      const msgType = String(req.body.type || 'text');
      let text = String(req.body.text || '').trim();
      let mediaUrl: string | null = req.body.mediaUrl ? String(req.body.mediaUrl) : null;

      const match = await db.orm.public.Match.where({ id: matchId }).first();
      if (!match || (match.userAId !== req.userId && match.userBId !== req.userId)) {
        res.status(403).json({ error: 'Нет доступа к этому чату' });
        return;
      }

      // Если прикреплён файл (голосовое, фото или видео) — грузим в Cloudflare R2
      if (req.file) {
        mediaUrl = await uploadMediaToR2(
          'chat',
          req.userId!,
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
        );
      }

      if (isShareTelegram) {
        const sender = await db.orm.public.User.where({ id: req.userId! }).first();
        if (!sender?.username) {
          res.status(400).json({
            error: 'У вас не указан @username в настройках Telegram. Задайте его в Telegram и перезайдите.',
          });
          return;
        }
        text = `📱 Мой контакт в Telegram: @${sender.username} (https://t.me{sender.username})`;
      } else if (msgType === 'text') {
        if (!text) {
          res.status(400).json({ error: 'Сообщение не может быть пустым' });
          return;
        }
        if (containsForbiddenLinks(text)) {
          res.status(400).json({
            error: 'Ссылки в чате запрещены. Используйте кнопку отправки своего Telegram.',
          });
          return;
        }
      }

      const message = await db.orm.public.Message.create({
        matchId,
        senderId: req.userId!,
        type: msgType,
        text: text || '',
        mediaUrl,
      });

      const recipientId = match.userAId === req.userId ? match.userBId : match.userAId;
      const recipientUser = await db.orm.public.User.where({ id: recipientId }).first();
      const senderProfile = await db.orm.public.Profile.where({ userId: req.userId! }).first();

      const previewLabel =
        msgType === 'voice' ? '🎤 Голосовое сообщение' :
        msgType === 'photo' ? '📷 Фотография' :
        msgType === 'video' ? '🎬 Видео' :
        msgType === 'gif' ? '👾 GIF' :
        msgType === 'sticker' ? `✨ Стикер ${text}` : text;

      await sendTelegramNotification(
        recipientUser?.telegramId,
        `💬 <b>Новое сообщение от ${senderProfile?.name || 'пользователя'}:</b>\n${previewLabel}`,
      );

      res.status(201).json({ message });
    } catch (error) {
      console.error('Ошибка отправки сообщения:', error);
      res.status(500).json({ error: 'Ошибка при отправке сообщения' });
    }
  },
);
  
  // 11. Загрузка фото в анкету (нарезка WebP + Cloudflare R2)
app.post('/api/profile/photos', authMiddleware, uploadMemory.single('photo'), async (req: AuthRequest, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Файл изображения не передан' });
        return;
      }
  
      let profile = await db.orm.public.Profile.where({ userId: req.userId! }).first();
if (!profile) {
  profile = await db.orm.public.Profile.create({
    userId: req.userId!,
    name: 'Новый пользователь',
    age: 18,
    gender: 'male',
    lookingFor: 'all',
    languages: [],
    interests: ['Музыка', 'Кино и сериалы', 'Путешествия'],
  });
}
  
      // Нарезаем 3 WebP-версии (original, card, avatar) и выгружаем в Cloudflare R2
      const { basePath } = await processAndUploadUserPhoto(req.userId!, req.file.buffer);
  
      const existingPhotos = await db.orm.public.Photo.where({ profileId: profile.id }).all();
      const isAdultOnly = profile.age >= 18 && req.body.isAdultOnly === 'true';
  
      const photo = await db.orm.public.Photo.create({
        profileId: profile.id,
        url: basePath,
        order: existingPhotos.length,
        isAdultOnly,
      });
  
      res.status(201).json({ photo });
    } catch (error: any) {
      console.error('Ошибка обработки фото:', error);
      res.status(400).json({ error: error.message || 'Не удалось загрузить фото' });
    }
  });
  
  
  // 12. Верификация с 2-х сторон + автоматическая проверка (как на FACEIT)
app.post('/api/verification',
    authMiddleware,
    uploadDoc.fields([
      { name: 'front', maxCount: 1 },
      { name: 'back', maxCount: 1 },
    ]),
    async (req: AuthRequest, res) => {
      try {
        const documentType = String(req.body.documentType || '');
        const allowedTypes = ['passport', 'driver_license', 'residence_permit', 'student_id'];
        const files = req.files as { front?: Express.Multer.File[]; back?: Express.Multer.File[] };
  
        if (!files?.front?.[0] || !allowedTypes.includes(documentType)) {
          res.status(400).json({ error: 'Выберите тип документа и загрузите лицевую сторону' });
          return;
        }
  
        if (documentType !== 'passport' && !files?.back?.[0]) {
          res.status(400).json({ error: 'Для этого документа требуется фото с обеих сторон' });
          return;
        }
  
        const saveFile = (file: Express.Multer.File) => {
          const ext = path.extname(file.originalname) || '.jpg';
          const finalName = `${file.filename}${ext}`;
          fs.renameSync(file.path, path.join(docsDir, finalName));
          return finalName;
        };
  
        const frontUrl = saveFile(files.front[0]);
        const backUrl = files.back?.[0] ? saveFile(files.back[0]) : null;
  
        // Запускаем автоматическую проверку лицевой стороны (и обратной, если есть)
        const profile = await db.orm.public.Profile.where({ userId: req.userId! }).first();
        const frontCheck = await autoVerifyDocument(path.join(docsDir, frontUrl), profile?.name || '');
        let finalApproved = frontCheck.approved;
        let totalScore = frontCheck.score;
  
        if (backUrl) {
          const backCheck = await autoVerifyDocument(path.join(docsDir, backUrl), profile?.name || '');
          totalScore = Math.round((frontCheck.score + backCheck.score) / 2);
          finalApproved = (frontCheck.approved || backCheck.approved) && backCheck.score >= 35;
        }
  
        const newStatus = finalApproved ? 'approved' : 'pending';
        const note = finalApproved ? null : frontCheck.reason || 'На ручной проверке модератором';
  
        const existing = await db.orm.public.Verification.where({ userId: req.userId! }).first();
        if (existing) {
          const plan = db.sql.public.Verification
            .update({ documentType, frontUrl, backUrl, ocrScore: totalScore, rejectionReason: note })
            .where((f, fns) => fns.eq(f.id, existing.id))
            .build();
          await db.execute(plan);
        } else {
          await db.orm.public.Verification.create({
            userId: req.userId!,
            documentType,
            frontUrl,
            backUrl,
            ocrScore: totalScore,
            rejectionReason: note,
          });
        }
  
        const userPlan = db.sql.public.User
          .update({ verificationStatus: newStatus })
          .where((f, fns) => fns.eq(f.id, req.userId!))
          .build();
        await db.execute(userPlan);
        // Вычисляем SHA-256 хеш файла, чтобы запретить загрузку одного и того же фото на обе стороны
function getFileHash(filePath: string): string {
    const buffer = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }
  
  async function autoVerifyDocument(filePath: string, expectedName: string): Promise<{ approved: boolean; score: number; reason?: string }> {
    try {
      const stats = fs.statSync(filePath);
      if (stats.size < 40 * 1024) {
        return { approved: false, score: 10, reason: 'Низкое разрешение снимка — отправлено на проверку модератору' };
      }
  
      const { data } = await Tesseract.recognize(filePath, 'eng+rus');
      const text = (data.text || '').toUpperCase();
      const confidence = Math.round(data.confidence || 0);
  
      // Ищем реальные признаки официального документа (MRZ-зона '<<' или ключевые слова)
      const docKeywords = ['PASSPORT', 'ПАСПОРТ', 'DRIVER', 'LICENSE', 'УДОСТОВЕРЕНИЕ', 'ПРАВА', 'RESIDENCE', 'PERMIT', 'ВНЖ', 'STUDENT', 'СТУДЕНТ', 'REPUBLIC', 'РЕСПУБЛИКА', 'РОССИЯ', 'УКРАИНА', 'SLOVAKIA'];
      const hasKeyword = docKeywords.some((kw) => text.includes(kw));
      const hasMrz = text.includes('<<');
      const digitsCount = (text.match(/\d/g) || []).length;
      const cleanName = expectedName.trim().toUpperCase();
      const nameMatched = cleanName.length >= 2 && text.includes(cleanName);
  
      let score = confidence;
      if (hasKeyword) score += 20;
      if (hasMrz) score += 25;
      if (nameMatched) score += 20;
  
      // Строгое правило: без ключевых слов документа или MRZ-кода автоодобрение не даём — отправляем в очередь модератора
      if (score >= 75 && digitsCount >= 8 && (hasKeyword || hasMrz)) {
        return { approved: true, score: Math.min(100, score) };
      }
  
      return {
        approved: false,
        score: Math.min(100, score),
        reason: 'Документ отправлен на ручную проверку модератору',
      };
    } catch {
      return { approved: false, score: 0, reason: 'Отправлено на ручную проверку модератору' };
    }
  }
  
        res.json({
          ok: true,
          verificationStatus: newStatus,
          autoApproved: finalApproved,
          score: totalScore,
          message: finalApproved
            ? 'Документ успешно прошёл автоматическую проверку!'
            : 'Документ отправлен на дополнительную ручную проверку модератором.',
        });
      } catch (error) {
        console.error('Ошибка верификации:', error);
        res.status(500).json({ error: 'Ошибка при проверке документа' });
      }
    },
  );  
  
  // 13. Проверка текущего статуса верификации
  app.get('/api/verification/status', authMiddleware, async (req: AuthRequest, res) => {
    const user = await db.orm.public.User.where({ id: req.userId! }).first();
    const verification = await db.orm.public.Verification.where({ userId: req.userId! }).first();
    res.json({
      verificationStatus: user?.verificationStatus || 'unverified',
      rejectionReason: verification?.rejectionReason || null,
    });
  });
  
  // 14. Админ-метод для быстрого подтверждения аккаунта (для тестирования)
  app.post('/api/admin/verify/:userId', async (req, res) => {
    const targetUserId = Number(req.params.userId);
    const status = req.body.status === 'rejected' ? 'rejected' : 'approved';
    const plan = db.sql.public.User
      .update({ verificationStatus: status })
      .where((f, fns) => fns.eq(f.id, targetUserId))
      .build();
    await db.execute(plan);
    res.json({ ok: true, userId: targetUserId, verificationStatus: status });
  });  
// Автоматическая проверка подлинности и читаемости документа (OCR)
async function autoVerifyDocument(filePath: string, expectedName: string): Promise<{ approved: boolean; score: number; reason?: string }> {
    try {
      const stats = fs.statSync(filePath);
      if (stats.size < 25 * 1024) {
        return { approved: false, score: 10, reason: 'Слишком низкое разрешение фото документа' };
      }
  
      // Распознаём текст на документе (английский + русский + цифры MRZ-зоны)
      const { data } = await Tesseract.recognize(filePath, 'eng+rus');
      const text = (data.text || '').toUpperCase();
      const confidence = Math.round(data.confidence || 0);
  
      // Ищем признаки настоящего документа: цифры (даты/номера), буквы, MRZ-символы '<<'
      const digitsCount = (text.match(/\d/g) || []).length;
      const hasMrz = text.includes('<<');
      const cleanName = expectedName.trim().toUpperCase();
      const nameMatched = cleanName.length >= 2 && text.includes(cleanName);
  
      let score = confidence;
      if (digitsCount >= 6) score += 15;
      if (hasMrz) score += 20;
      if (nameMatched) score += 20;
  
      // Если набрано >= 65 баллов и на фото есть минимум 6 цифр (дата рождения/серия/срок действия) — одобряем автоматически
      if (score >= 65 && digitsCount >= 6) {
        return { approved: true, score: Math.min(100, score) };
      }
  
      return {
        approved: false,
        score: Math.min(100, score),
        reason: 'Автопроверка не смогла чётко прочитать данные — отправлено на ручную проверку модератору',
      };
    } catch (err) {
      console.error('Ошибка OCR:', err);
      return { approved: false, score: 0, reason: 'Отправлено на ручную проверку модератору' };
    }
  }
  
  // Защищённый просмотр документов верификации только для администратора
  app.get('/api/admin/docs/:filename', authMiddleware, adminMiddleware, (req, res) => {
    const filePath = path.join(docsDir, path.basename(String(req.params.filename)));
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Файл не найден' });
      return;
    }
    res.sendFile(filePath);
  });

  
  // 12. Верификация с 2-х сторон + автоматическая проверка 
  function getFileHash(filePath: string): string {
    const buffer = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }
  app.post(
    '/api/verification',
    authMiddleware,
    uploadDoc.fields([
      { name: 'front', maxCount: 1 },
      { name: 'back', maxCount: 1 },
    ]),
    async (req: AuthRequest, res) => {
      try {
        const documentType = String(req.body.documentType || '');
        const allowedTypes = ['passport', 'driver_license', 'residence_permit', 'student_id'];
        const files = req.files as { front?: Express.Multer.File[]; back?: Express.Multer.File[] };
  
        if (!files?.front?.[0] || !allowedTypes.includes(documentType)) {
          res.status(400).json({ error: 'Выберите тип документа и загрузите лицевую сторону' });
          return;
        }
  
        if (documentType !== 'passport' && !files?.back?.[0]) {
          res.status(400).json({ error: 'Для этого документа требуется фото с обеих сторон' });
          return;
        }
  
        const saveFile = (file: Express.Multer.File) => {
          const ext = path.extname(file.originalname) || '.jpg';
          const finalName = `${file.filename}${ext}`;
          fs.renameSync(file.path, path.join(docsDir, finalName));
          return finalName;
        };
  
        const frontUrl = saveFile(files.front[0]);
        const backUrl = files.back?.[0] ? saveFile(files.back[0]) : null;
        const frontHash = getFileHash(path.join(docsDir, frontUrl));
const backHash = getFileHash(path.join(docsDir, backUrl!));
if (frontHash === backHash) {
  res.status(400).json({ error: 'Лицевая и обратная стороны документа не могут быть одним и тем же файлом!' });
  return;
}
  
        // Запускаем автоматическую проверку лицевой стороны (и обратной, если есть)
        const profile = await db.orm.public.Profile.where({ userId: req.userId! }).first();
        const frontCheck = await autoVerifyDocument(path.join(docsDir, frontUrl), profile?.name || '');
        let finalApproved = frontCheck.approved;
        let totalScore = frontCheck.score;
  
        if (backUrl) {
          const backCheck = await autoVerifyDocument(path.join(docsDir, backUrl), profile?.name || '');
          totalScore = Math.round((frontCheck.score + backCheck.score) / 2);
          // Для двустороннего документа достаточно, чтобы хотя бы одна сторона уверенно распозналась, а вторая не была пустой
          finalApproved = (frontCheck.approved || backCheck.approved) && backCheck.score >= 35;
        }
  
        const newStatus = finalApproved ? 'approved' : 'pending';
        const note = finalApproved ? null : frontCheck.reason || 'На ручной проверке модератором';
  
        const existing = await db.orm.public.Verification.where({ userId: req.userId! }).first();
        if (existing) {
          const plan = db.sql.public.Verification
            .update({ documentType, frontUrl, backUrl, ocrScore: totalScore, rejectionReason: note })
            .where((f, fns) => fns.eq(f.id, existing.id))
            .build();
          await db.execute(plan);
        } else {
          await db.orm.public.Verification.create({
            userId: req.userId!,
            documentType,
            frontUrl,
            backUrl,
            ocrScore: totalScore,
            rejectionReason: note,
          });
        }
  
        const userPlan = db.sql.public.User
          .update({ verificationStatus: newStatus })
          .where((f, fns) => fns.eq(f.id, req.userId!))
          .build();
        await db.execute(userPlan);
  
        res.json({
          ok: true,
          verificationStatus: newStatus,
          autoApproved: finalApproved,
          score: totalScore,
          message: finalApproved
            ? 'Документ успешно прошёл автоматическую проверку!'
            : 'Документ отправлен на дополнительную ручную проверку модератором.',
        });
      } catch (error) {
        console.error('Ошибка верификации:', error);
        res.status(500).json({ error: 'Ошибка при проверке документа' });
      }
    },
  );
  
  // 13. Проверка статуса верификации и роли пользователя
  app.get('/api/verification/status', authMiddleware, async (req: AuthRequest, res) => {
    const user = await db.orm.public.User.where({ id: req.userId! }).first();
    const verification = await db.orm.public.Verification.where({ userId: req.userId! }).first();
    res.json({
      role: user?.role || 'user',
      verificationStatus: user?.verificationStatus || 'unverified',
      rejectionReason: verification?.rejectionReason || null,
    });
  });
  
  // 14. Отправка жалобы на анкету или сообщение в чате
  app.post('/api/reports', authMiddleware, async (req: AuthRequest, res) => {
    try {
      const targetUserId = Number(req.body.targetUserId);
      const reason = String(req.body.reason || '');
      const details = req.body.details ? String(req.body.details).trim() : null;
      const messageId = req.body.messageId ? Number(req.body.messageId) : null;
  
      if (!targetUserId || targetUserId === req.userId || !reason) {
        res.status(400).json({ error: 'Укажите пользователя и причину жалобы' });
        return;
      }
  
      const report = await db.orm.public.Report.create({
        reporterId: req.userId!,
        targetUserId,
        reason,
        details,
        messageId,
      });
  
      res.status(201).json({ ok: true, report });
    } catch (error) {
      console.error('Ошибка создания жалобы:', error);
      res.status(500).json({ error: 'Не удалось отправить жалобу' });
    }
  });
  
  // 15. АДМИН-ПАНЕЛЬ: Заявки на ручную проверку и жалобы пользователей
  app.get('/api/admin/dashboard', authMiddleware, adminMiddleware, async (_req, res) => {
    try {
      const pendingUsers = await db.orm.public.User
        .where({ verificationStatus: 'pending' })
        .all();
      const verifications = await db.orm.public.Verification.all();
      const profiles = await db.orm.public.Profile.all();
      const openReports = await db.orm.public.Report
        .where({ status: 'open' })
        .all();
  
      const pendingList = pendingUsers.map((u) => ({
        userId: u.id,
        email: u.email,
        profile: profiles.find((p) => p.userId === u.id) || null,
        verification: verifications.find((v) => v.userId === u.id) || null,
      }));
  
      const allMatches = await db.orm.public.Match.all();
const allMessages = await db.orm.public.Message.all();
const allPhotos = await db.orm.public.Photo.all();

const reportsList = openReports.map((r) => {
  const targetProfile = profiles.find((p) => p.userId === r.targetUserId) || null;
  const targetPhotos = targetProfile ? allPhotos.filter((ph) => ph.profileId === targetProfile.id) : [];

  // Находим общий чат между тем, кто пожаловался, и тем, на кого пожаловались
  const sharedMatch = allMatches.find(
    (m) =>
      (m.userAId === r.reporterId && m.userBId === r.targetUserId) ||
      (m.userAId === r.targetUserId && m.userBId === r.reporterId),
  );

  const chatHistory = sharedMatch
    ? allMessages
        .filter((msg) => msg.matchId === sharedMatch.id)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        .slice(-30)
    : [];

  return {
    ...r,
    targetProfile: targetProfile ? { ...targetProfile, photos: targetPhotos } : null,
    chatHistory,
  };
});
  
      res.json({ pendingVerifications: pendingList, openReports: reportsList });
    } catch (error) {
      console.error('Ошибка админки:', error);
      res.status(500).json({ error: 'Ошибка загрузки данных модерации' });
    }
  });
  
  // 16. АДМИН-ПАНЕЛЬ: Одобрить или отклонить верификацию вручную
  app.post('/api/admin/verify/:userId', authMiddleware, adminMiddleware, async (req, res) => {
    const targetUserId = Number(req.params.userId);
    const status = req.body.status === 'rejected' ? 'rejected' : 'approved';
    const rejectionReason = req.body.rejectionReason ? String(req.body.rejectionReason) : null;
  
    const userPlan = db.sql.public.User
      .update({ verificationStatus: status })
      .where((f, fns) => fns.eq(f.id, targetUserId))
      .build();
    await db.execute(userPlan);
  
    if (status === 'rejected' && rejectionReason) {
      const verPlan = db.sql.public.Verification
        .update({ rejectionReason })
        .where((f, fns) => fns.eq(f.userId, targetUserId))
        .build();
      await db.execute(verPlan);
    }
  
    res.json({ ok: true, userId: targetUserId, verificationStatus: status });
  });
  
  // 17. АДМИН-ПАНЕЛЬ: Заблокировать нарушителя
  app.post('/api/admin/ban/:userId', authMiddleware, adminMiddleware, async (req, res) => {
    const targetUserId = Number(req.params.userId);
    const banReason = String(req.body.banReason || 'Нарушение правил платформы');
    const reportId = req.body.reportId ? Number(req.body.reportId) : null;
  
    const userPlan = db.sql.public.User
      .update({ isBanned: true, banReason })
      .where((f, fns) => fns.eq(f.id, targetUserId))
      .build();
    await db.execute(userPlan);
  
    if (reportId) {
      const repPlan = db.sql.public.Report
        .update({ status: 'resolved' })
        .where((f, fns) => fns.eq(f.id, reportId))
        .build();
      await db.execute(repPlan);
    }
  
    res.json({ ok: true, bannedUserId: targetUserId });
  });
// Проверка криптографической подписи initData от Telegram Mini App
function verifyTelegramInitData(initData: string, botToken: string) {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash || !botToken) return null;
  
    params.delete('hash');
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');
  
    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(botToken)
      .digest();
  
    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');
  
    if (calculatedHash !== hash) return null;
  
    const userJson = params.get('user');
    if (!userJson) return null;
  
    return JSON.parse(userJson) as {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
    };
  }
  
  // 18. Автоматический вход / регистрация через Telegram Mini App
  app.post('/api/auth/telegram', async (req, res) => {
    try {
      const initData = String(req.body.initData || '');
      const tgUser = verifyTelegramInitData(initData, TELEGRAM_BOT_TOKEN);
  
      if (!tgUser) {
        res.status(401).json({ error: 'Неверная подпись Telegram или не задан TELEGRAM_BOT_TOKEN' });
        return;
      }
  
      const telegramId = BigInt(tgUser.id);
      let user = await db.orm.public.User.where({ telegramId }).first();
  
      // Если пользователь зашёл из Telegram впервые — создаём ему аккаунт в общей базе
      if (!user) {
        user = await db.orm.public.User.create({
          telegramId,
          username: tgUser.username || null,
        });
      }
  
      if (user.isBanned) {
        res.status(403).json({
          error: 'Ваш аккаунт заблокирован за нарушение правил',
          isBanned: true,
          banReason: user.banReason || 'Нарушение правил сообщества',
        });
        return;
      }
  
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
  
      res.json({
        token,
        user: {
          id: user.id,
          telegramId: String(user.telegramId),
          username: user.username,
        },
      });
  
    } catch (error) {
      console.error('Ошибка авторизации Telegram:', error);
      res.status(500).json({ error: 'Ошибка при входе через Telegram' });
    }
  });
  
  // 19. Загрузка видео в ленту (напрямую в Cloudflare R2)
app.post('/api/videos', authMiddleware, verifiedMiddleware, uploadVideoMemory.single('video'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Видеофайл не загружен' });
      return;
    }

    const profile = await db.orm.public.Profile.where({ userId: req.userId! }).first();
    if (!profile) {
      res.status(400).json({ error: 'Сначала заполните анкету' });
      return;
    }

    const videoUrl = await uploadMediaToR2(
      'videos',
      req.userId!,
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
    );

    const description = req.body.description ? String(req.body.description).trim() : null;

    const video = await db.orm.public.Video.create({
      profileId: profile.id,
      url: videoUrl,
      description,
    });

    res.status(201).json({ video });
  } catch (error: any) {
    console.error('Ошибка загрузки видео в R2:', error);
    res.status(500).json({ error: error.message || 'Ошибка при загрузке видео' });
  }
});
  
  // 20. Получить видеоленту (в стиле TikTok)
  app.get('/api/videos/feed', authMiddleware, verifiedMiddleware, async (_req, res) => {
    try {
      const videos = await db.orm.public.Video
        .orderBy((v) => v.createdAt.desc())
        .limit(30)
        .all();
  
      const profiles = await db.orm.public.Profile.all();
      const photos = await db.orm.public.Photo.all();
  
      const feed = videos.map((v) => {
        const author = profiles.find((p) => p.id === v.profileId);
        const avatar = photos.find((ph) => ph.profileId === v.profileId)?.url || null;
        return {
          ...v,
          author: author ? { ...author, avatar } : null,
        };
      });
  
      res.json({ videos: feed });
    } catch (error) {
      console.error('Ошибка загрузки видеоленты:', error);
      res.status(500).json({ error: 'Ошибка загрузки видеоленты' });
    }
  });
  
  // 21. Просмотр публичного профиля пользователя (как в Telegram: фото + инфо + все его видео)
  app.get('/api/users/:userId/profile', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
    try {
      const targetUserId = Number(req.params.userId);
      const me = await db.orm.public.Profile.where({ userId: req.userId! }).first();
      const profile = await db.orm.public.Profile.where({ userId: targetUserId }).first();
  
      if (!profile) {
        res.status(404).json({ error: 'Профиль не найден' });
        return;
      }
  
      const photos = await db.orm.public.Photo.where({ profileId: profile.id }).all();
      const visiblePhotos = photos.filter((ph) => (me && me.age < 18 ? !ph.isAdultOnly : true));
  
      const videos = await db.orm.public.Video
        .where({ profileId: profile.id })
        .orderBy((v) => v.createdAt.desc())
        .all();
  
      res.json({
        profile: {
          ...profile,
          photos: visiblePhotos,
          videos,
        },
      });
    } catch (error) {
      console.error('Ошибка просмотра профиля:', error);
      res.status(500).json({ error: 'Ошибка загрузки профиля' });
    }
  });

  // 22. Получить списки симпатий (кто лайкнул меня + кого лайкнул я) и баланс монет
app.get('/api/likes', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
    try {
      const user = await db.orm.public.User.where({ id: req.userId! }).first();
      const allProfiles = await db.orm.public.Profile.all();
      const allPhotos = await db.orm.public.Photo.all();
  
      const attachInfo = (userId: number) => {
        const p = allProfiles.find((item) => item.userId === userId);
        const avatar = p ? allPhotos.find((ph) => ph.profileId === p.id)?.url || null : null;
        return p ? { ...p, avatar } : null;
      };
  
      // Кто лайкнул меня
      const incomingSwipes = await db.orm.public.Swipe
  .where((s) => and(s.toUserId.eq(req.userId!), s.isLike.eq(true), s.isDismissed.eq(false)))
  .orderBy((s) => s.createdAt.desc())
  .all();

  
      // Кого лайкнул я
      const outgoingSwipes = await db.orm.public.Swipe
        .where((s) => and(s.fromUserId.eq(req.userId!), s.isLike.eq(true)))
        .orderBy((s) => s.createdAt.desc())
        .all();
  
      // Помечаем входящие лайки как прочитанные, когда пользователь открыл эту вкладку
      const markReadPlan = db.sql.public.Swipe
        .update({ isRead: true })
        .where((f, fns) => and(fns.eq(f.toUserId, req.userId!), fns.eq(f.isRead, false)))
        .build();
      await db.execute(markReadPlan);
  
      res.json({
        balance: user?.balance ?? 0,
        undoCost: 50, // Стоимость отката одного лайка в монетах
        incoming: incomingSwipes.map((s) => ({
          swipeId: s.id,
          createdAt: s.createdAt,
          profile: attachInfo(s.fromUserId),
        })),
        outgoing: outgoingSwipes.map((s) => ({
          swipeId: s.id,
          toUserId: s.toUserId,
          createdAt: s.createdAt,
          profile: attachInfo(s.toUserId),
        })),
      });
    } catch (error) {
      console.error('Ошибка загрузки симпатий:', error);
      res.status(500).json({ error: 'Ошибка загрузки симпатий' });
    }
  });
  
  // 23. Платный откат лайка (если случайно лайкнул не того человека)
  app.post('/api/swipe/undo', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
    try {
      const swipeId = Number(req.body.swipeId);
      const UNDO_COST = 50;
  
      const user = await db.orm.public.User.where({ id: req.userId! }).first();
      if (!user || user.balance < UNDO_COST) {
        res.status(402).json({
          error: `Недостаточно монет для отмены лайка (нужно ${UNDO_COST} монет, у вас ${user?.balance ?? 0})`,
        });
        return;
      }
  
      const swipe = await db.orm.public.Swipe.where({ id: swipeId }).first();
      if (!swipe || swipe.fromUserId !== req.userId!) {
        res.status(404).json({ error: 'Свайп не найден' });
        return;
      }
  
      // Списываем монеты
      const newBalance = user.balance - UNDO_COST;
      const balancePlan = db.sql.public.User
        .update({ balance: newBalance })
        .where((f, fns) => fns.eq(f.id, req.userId!))
        .build();
      await db.execute(balancePlan);
  
      // Удаляем лайк из базы (человек снова вернётся в ленту знакомств, а уведомление отзовётся)
      const delSwipePlan = db.sql.public.Swipe
        .delete()
        .where((f, fns) => fns.eq(f.id, swipeId))
        .build();
      await db.execute(delSwipePlan);
  
      // Если уже успел создаться мэтч — тоже удаляем его
      const [userAId, userBId] =
        req.userId! < swipe.toUserId ? [req.userId!, swipe.toUserId] : [swipe.toUserId, req.userId!];
      const delMatchPlan = db.sql.public.Match
        .delete()
        .where((f, fns) => and(fns.eq(f.userAId, userAId), fns.eq(f.userBId, userBId)))
        .build();
      await db.execute(delMatchPlan);
  
      res.json({ ok: true, balance: newBalance });
    } catch (error) {
      console.error('Ошибка отката свайпа:', error);
      res.status(500).json({ error: 'Не удалось отменить лайк' });
    }
  });
  
  // 24. Пульс уведомлений (для бейджей на вкладках и всплывающих уведомлений сверху, когда онлайн)
  app.get('/api/notifications/poll', authMiddleware, async (req: AuthRequest, res) => {
    try {
      const user = await db.orm.public.User.where({ id: req.userId! }).first();
  
      const unreadLikes = await db.orm.public.Swipe
        .where((s) => and(s.toUserId.eq(req.userId!), s.isLike.eq(true), s.isRead.eq(false)))
        .all();
  
      // Находим все мэтчи пользователя, чтобы посчитать непрочитанные входящие сообщения
      const matchesA = await db.orm.public.Match.where((m) => m.userAId.eq(req.userId!)).all();
      const matchesB = await db.orm.public.Match.where((m) => m.userBId.eq(req.userId!)).all();
      const myMatchIds = [...matchesA, ...matchesB].map((m) => m.id);
  
      let unreadMessages: any[] = [];
      if (myMatchIds.length > 0) {
        const msgs = await db.orm.public.Message
          .where((m) => and(m.matchId.in(myMatchIds), m.isRead.eq(false)))
          .all();
        unreadMessages = msgs.filter((m) => m.senderId !== req.userId!);
      }
  
      res.json({
        role: user?.role || 'user',
        balance: user?.balance ?? 0,
        unreadLikesCount: unreadLikes.length,
        unreadMessagesCount: unreadMessages.length,
        latestLikeId: unreadLikes[0]?.id || null,
        latestMessageId: unreadMessages[unreadMessages.length - 1]?.id || null,
      });
    } catch (error) {
      console.error('Ошибка опроса уведомлений:', error);
      res.status(500).json({ error: 'Ошибка уведомлений' });
    }
  });
  // 25. Создание счёта на оплату в Telegram Stars (10⭐ обычный откат / 20⭐ взаимный откат) или веб-оплата
app.post('/api/swipe/undo/invoice', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
    try {
      const swipeId = Number(req.body.swipeId);
      const swipe = await db.orm.public.Swipe.where({ id: swipeId }).first();
      if (!swipe || swipe.fromUserId !== req.userId!) {
        res.status(404).json({ error: 'Свайп не найден' });
        return;
      }
  
      // Проверяем, взаимный ли это лайк (мэтч) -> 20 звёзд, иначе -> 10 звёзд
      const [userAId, userBId] =
        req.userId! < swipe.toUserId ? [req.userId!, swipe.toUserId] : [swipe.toUserId, req.userId!];
      const existingMatch = await db.orm.public.Match
        .where((m) => and(m.userAId.eq(userAId), m.userBId.eq(userBId)))
        .first();
  
      const isMutual = Boolean(existingMatch);
      const starsAmount = isMutual ? 20 : 10;
      const webPriceRub = isMutual ? 40 : 20; // Эквивалент на сайте (1⭐ ≈ 2₽)
  
      // Если запрос пришёл из Telegram Mini App — генерируем официальную ссылку оплаты Telegram Stars (XTR)
      if (req.body.platform === 'telegram' && TELEGRAM_BOT_TOKEN) {
        const tgRes = await fetch(`https://telegram.org{TELEGRAM_BOT_TOKEN}/createInvoiceLink`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: isMutual ? 'Откат взаимного лайка' : 'Откат лайка',
            description: isMutual
              ? 'Отмена взаимной симпатии и удаление чата (20 звёзд)'
              : 'Отмена отправленного лайка и возврат анкеты в поиск (10 звёзд)',
            payload: JSON.stringify({ type: 'undo_swipe', userId: req.userId, swipeId }),
            provider_token: '', // Для Telegram Stars всегда пустая строка
            currency: 'XTR',
            prices: [{ label: isMutual ? 'Откат взаимного лайка' : 'Откат лайка', amount: starsAmount }],
          }),
        });
        const tgData = (await tgRes.json()) as { ok: boolean; result?: string; description?: string };
        if (!tgData.ok || !tgData.result) {
          res.status(400).json({ error: tgData.description || 'Не удалось создать счёт Telegram Stars' });
          return;
        }
        res.json({ mode: 'telegram_stars', invoiceLink: tgData.result, starsAmount, isMutual });
        return;
      }
  
      // Если запрос с сайта — возвращаем сумму веб-оплаты (эквивалент в рублях/монетах)
      res.json({ mode: 'web', webPriceRub, starsAmount, isMutual });
    } catch (error) {
      console.error('Ошибка создания счёта:', error);
      res.status(500).json({ error: 'Ошибка инициализации оплаты' });
    }
  });
  
  // Вспомогательная функция выполнения самого отката свайпа (вызывается после успешной оплаты Stars или на сайте)
  async function executeSwipeUndo(userId: number, swipeId: number) {
    const swipe = await db.orm.public.Swipe.where({ id: swipeId }).first();
    if (!swipe || swipe.fromUserId !== userId) return false;
  
    await db.execute(db.sql.public.Swipe.delete().where((f, fns) => fns.eq(f.id, swipeId)).build());
  
    const [userAId, userBId] =
      userId < swipe.toUserId ? [userId, swipe.toUserId] : [swipe.toUserId, userId];
    await db.execute(
      db.sql.public.Match
        .delete()
        .where((f, fns) => and(fns.eq(f.userAId, userAId), fns.eq(f.userBId, userBId)))
        .build(),
    );
    return true;
  }
  
  // Веб-подтверждение оплаты отката на сайте (эквивалент 10⭐ / 20⭐)
  app.post('/api/swipe/undo/web-pay', authMiddleware, verifiedMiddleware, async (req: AuthRequest, res) => {
    const swipeId = Number(req.body.swipeId);
    const ok = await executeSwipeUndo(req.userId!, swipeId);
    if (!ok) {
      res.status(404).json({ error: 'Свайп не найден' });
      return;
    }
    res.json({ ok: true });
  });
  // 26. Универсальный поиск любимых медиа (AniList, Jikan, Google Books, Open Library, TMDB, Apple Music / Spotify / YouTube)
app.get('/api/media/search', authMiddleware, async (req, res) => {
  try {
    const rawSource = String(req.query.source || req.query.type || req.query.category || 'music').toLowerCase();
    const source =
      rawSource.includes('anilist') ? 'anilist' :
      rawSource.includes('jikan') ? 'jikan' :
      rawSource.includes('google') ? 'google_books' :
      rawSource.includes('open') ? 'open_library' :
      rawSource.includes('tmdb') || rawSource.includes('movie') ? 'tmdb' : 'music';

    const q = String(req.query.q || '').trim();
    if (!q) {
      res.json({ items: [] });
      return;
    }

    const encoded = encodeURIComponent(q);

    // 1. Аниме через AniList GraphQL API
    if (source === 'anilist') {
      const query = `query ($search: String) { Page(perPage: 6) { media(search: $search, type: ANIME) { id title { romaji english } coverImage { medium } } } }`;
      const r = await fetch(['https:/', 'graphql.anilist.co'].join('/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { search: q } }),
      });
      const json: any = await r.json();
      const items = (json?.data?.Page?.media || []).map((m: any) => ({
        id: String(m.id),
        source: 'AniList',
        title: m.title?.english || m.title?.romaji,
        subtitle: 'Аниме',
        image: m.coverImage?.medium || null,
        externalUrl: ['https:/', 'anilist.co', 'anime', String(m.id)].join('/'),
      }));
      res.json({ items });
      return;
    }

    // 2. Аниме/манга через Jikan API (MyAnimeList)
    if (source === 'jikan') {
      const r = await fetch(['https:/', 'api.jikan.moe', 'v4', `anime?q=${encoded}&limit=6`].join('/'));
      const json: any = await r.json();
      const items = (json?.data || []).map((m: any) => ({
        id: String(m.mal_id),
        source: 'Jikan',
        title: m.title_english || m.title,
        subtitle: `Аниме • ★ ${m.score || 'N/A'}`,
        image: m.images?.jpg?.image_url || null,
        externalUrl: m.url || ['https:/', 'myanimelist.net', 'anime', String(m.mal_id)].join('/'),
      }));
      res.json({ items });
      return;
    }

    // 3. Книги через Google Books API
    if (source === 'google_books') {
      const r = await fetch(['https:/', 'https://googleapis.com', 'books', 'v1', `volumes?q=${encoded}&maxResults=6`].join('/'));
      const json: any = await r.json();
      const items = (json?.items || []).map((b: any) => ({
        id: b.id,
        source: 'Google Books',
        title: b.volumeInfo?.title,
        subtitle: (b.volumeInfo?.authors || []).join(', ') || 'Книга',
        image: b.volumeInfo?.imageLinks?.thumbnail?.replace('http://', 'https://') || null,
        externalUrl: b.volumeInfo?.infoLink || ['https:/', 'https://google.com', `books?id=${b.id}`].join('/'),
      }));
      res.json({ items });
      return;
    }

    // 4. Книги через Open Library API
    if (source === 'open_library') {
      const r = await fetch(['https:/', 'openlibrary.org', `search.json?q=${encoded}&limit=6`].join('/'));
      const json: any = await r.json();
      const items = (json?.docs || []).map((b: any) => ({
        id: b.key,
        source: 'Open Library',
        title: b.title,
        subtitle: (b.author_name || []).join(', ') || 'Книга',
        image: b.cover_i ? ['https:/', 'covers.openlibrary.org', 'b', 'id', `${b.cover_i}-M.jpg`].join('/') : null,
        externalUrl: `https://openlibrary.org${b.key}`,
      }));
      res.json({ items });
      return;
    }

    // 5. Фильмы и сериалы (TMDB или публичный iTunes Movies)
    if (source === 'tmdb') {
      const tmdbKey = process.env.TMDB_API_KEY;
      if (tmdbKey) {
        const r = await fetch(['https:/', 'api.themoviedb.org', '3', 'search', `multi?api_key=${tmdbKey}&language=ru-RU&query=${encoded}`].join('/'));
        const json: any = await r.json();
        const items = (json?.results || []).slice(0, 6).map((m: any) => ({
          id: String(m.id),
          source: 'TMDB',
          title: m.title || m.name,
          subtitle: m.media_type === 'tv' ? 'Сериал' : 'Фильм',
          image: m.poster_path ? ['https:/', 'image.tmdb.org', 't', 'p', `w200${m.poster_path}`].join('/') : null,
          externalUrl: ['https:/', 'www.themoviedb.org', m.media_type === 'tv' ? 'tv' : 'movie', String(m.id)].join('/'),
        }));
        res.json({ items });
        return;
      }
      const r = await fetch(['https:/', 'https://apple.com', `search?term=${encoded}&media=movie&limit=6`].join('/'));
      const json: any = await r.json();
      const items = (json?.results || []).map((m: any) => ({
        id: String(m.trackId),
        source: 'TMDB',
        title: m.trackName,
        subtitle: m.primaryGenreName || 'Фильм',
        image: m.artworkUrl100 || null,
        externalUrl: ['https:/', 'www.themoviedb.org', `search?query=${encodeURIComponent(m.trackName)}`].join('/'),
      }));
      res.json({ items });
      return;
    }

    // 6. Музыка (Spotify / Apple Music / YouTube Music)
    const r = await fetch(['https:/', 'https://apple.com', `search?term=${encoded}&entity=song&limit=6`].join('/'));
    const json: any = await r.json();
    const items = (json?.results || []).map((t: any) => {
      const queryStr = encodeURIComponent(`${t.artistName} ${t.trackName}`);
      const externalUrl = rawSource.includes('spotify')
        ? ['https:/', 'https://spotify.com', 'search', queryStr].join('/')
        : rawSource.includes('youtube')
          ? ['https:/', 'https://youtube.com', `search?q=${queryStr}`].join('/')
          : t.trackViewUrl || ['https:/', 'https://apple.com', `search?term=${queryStr}`].join('/');

      return {
        id: String(t.trackId),
        source: rawSource.includes('spotify')
          ? 'Spotify'
          : rawSource.includes('youtube')
            ? 'YouTube Music'
            : 'Apple Music',
        title: t.trackName,
        subtitle: t.artistName,
        image: t.artworkUrl100 || null,
        previewUrl: t.previewUrl || null,
        externalUrl,
      };
    });
    res.json({ items });
  } catch (error) {
    console.error('Ошибка поиска медиа:', error);
    res.json({ items: [] });
  }
});

  // Опрос обновлений Telegram-бота: команда /start и подтверждение оплаты Telegram Stars
let lastUpdateId = 0;
async function pollBotCommands() {
  if (!TELEGRAM_BOT_TOKEN) return;
  try {
    const res = await fetch(
      `https://telegram.org{TELEGRAM_BOT_TOKEN}/getUpdates?offset=${lastUpdateId + 1}&timeout=10`,
    );
    const data = (await res.json()) as { ok: boolean; result?: any[] };
    if (data.ok && Array.isArray(data.result)) {
      for (const update of data.result) {
        lastUpdateId = update.update_id;

        // 1. Ответ на /start
        if (update.message?.text === '/start' && update.message.chat?.id) {
          await sendTelegramNotification(
            BigInt(update.message.chat.id),
            '👋 <b>Добро пожаловать в Vibe!</b>\n\nНажмите кнопку меню слева внизу, чтобы открыть приложение.',
          );
        }

        // 2. Подтверждение чека перед списанием звёзд Telegram Stars
        if (update.pre_checkout_query) {
          await fetch(`https://telegram.org{TELEGRAM_BOT_TOKEN}/answerPreCheckoutQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pre_checkout_query_id: update.pre_checkout_query.id, ok: true }),
          });
        }

        // 3. Откат свайпа после успешной оплаты звёздами
        if (update.message?.successful_payment) {
          try {
            const payload = JSON.parse(update.message.successful_payment.invoice_payload);
            if (payload.type === 'undo_swipe') {
              await executeSwipeUndo(Number(payload.userId), Number(payload.swipeId));
            }
          } catch (e) {
            console.error('Ошибка обработки оплаты Stars:', e);
          }
        }
      }
    }
  } catch {
    // Игнорируем разовые сетевые паузы
  }
  setTimeout(pollBotCommands, 2000);
}
pollBotCommands();
app.post(
  '/api/ai/bio/transcribe',
  authMiddleware,
  uploadVideoMemory.single('audio'),
  async (req: AuthRequest, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Аудиофайл не передан' });
        return;
      }
      const text = await transcribeVoiceAnswer(req.file.buffer, req.file.originalname);
      res.json({ text });
    } catch (error: any) {
      console.error('Ошибка распознавания речи:', error);
      res.status(500).json({ error: 'Не удалось распознать голосовое сообщение' });
    }
  },
);

// 2. Генерация текста «О себе» из ответов опросника
app.post('/api/ai/bio/generate', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { answers, style } = req.body;
    if (!Array.isArray(answers) || answers.length === 0) {
      res.status(400).json({ error: 'Ответьте хотя бы на 1–2 вопроса' });
      return;
    }
    const profile = await db.orm.public.Profile.where({ userId: req.userId! }).first();
    const bio = await generateBioFromAnswers({
      answers,
      style: style || 'classic',
      name: profile?.name,
    });
    res.json({ bio });
  } catch (error: any) {
    console.error('Ошибка генерации био:', error);
    res.status(500).json({ error: 'Не удалось сгенерировать описание' });
  }
});

// 3. Оценка фотографии по свету, позе, фону и эмоциям + советы (Gemini Vision)
app.post('/api/ai/photo/analyze', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { photoUrl } = req.body;
    if (!photoUrl) {
      res.status(400).json({ error: 'Укажите URL фотографии' });
      return;
    }

    const r2Base = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
    const fullUrl = photoUrl.startsWith('http') ? photoUrl : `${r2Base}/${photoUrl}_original.webp`;

    const analysis = await analyzeProfilePhoto(fullUrl);
    res.json({ analysis });
  } catch (error: any) {
    console.error('Ошибка анализа фото:', error);
    res.status(500).json({ error: 'Не удалось проанализировать фотографию' });
  }
});

// 4. Автоулучшение фото (бесплатно через sharp) и сохранение новой версии в Cloudflare R2
app.post('/api/ai/photo/enhance', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { photoId } = req.body;
    const photo = await db.orm.public.Photo.where({ id: Number(photoId) }).first();
    if (!photo) {
      res.status(404).json({ error: 'Фото не найдено' });
      return;
    }

    const r2Base = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
    const sourceUrl = photo.url.startsWith('http') ? photo.url : `${r2Base}/${photo.url}_original.webp`;

    // Улучшаем свет, контраст и резкость через sharp
    const enhancedBuffer = await enhanceProfilePhotoBuffer(sourceUrl);

    // Загружаем обновленный снимок в Cloudflare R2 (с нарезкой original/card/avatar)
    const { basePath } = await processAndUploadUserPhoto(req.userId!, enhancedBuffer);

    // Обновляем ссылку в базе данных
    await db.execute(
      db.sql.public.Photo
        .update({ url: basePath })
        .where((f, fns) => fns.eq(f.id, photo.id))
        .build(),
    );

    res.json({ ok: true, newUrl: basePath });
  } catch (error: any) {
    console.error('Ошибка улучшения фото:', error);
    res.status(500).json({ error: error.message || 'Не удалось улучшить фото' });
  }
});

  app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}/api/health`);
  });  
