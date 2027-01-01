import { GoogleGenAI } from '@google/genai';
import sharp from 'sharp';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
});

export async function generateProfileEmbedding(profile: {
  bio?: string | null;
  interests?: string[];
  relationshipGoal?: string | null;
  job?: string | null;
  education?: string | null;
  mediaFavorites?: any[];
}): Promise<number[] | null> {
  if (!process.env.GEMINI_API_KEY) return null;

  const mediaSummary = Array.isArray(profile.mediaFavorites)
    ? profile.mediaFavorites.map((m) => `${m.source}: ${m.title} (${m.subtitle})`).join(', ')
    : '';

  const semanticText = [
    profile.bio ? `О себе: ${profile.bio}` : '',
    profile.interests?.length ? `Интересы: ${profile.interests.join(', ')}` : '',
    profile.relationshipGoal ? `Цель знакомства: ${profile.relationshipGoal}` : '',
    profile.job ? `Профессия: ${profile.job}` : '',
    profile.education ? `Образование: ${profile.education}` : '',
    mediaSummary ? `Любимое медиа: ${mediaSummary}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  if (!semanticText.trim()) return null;

  const response = await ai.models.embedContent({
    model: 'gemini-embedding-001',
    contents: semanticText,
    config: { outputDimensionality: 768 },
  });

  return response.embeddings?.[0]?.values || null;
}

export async function transcribeVoiceAnswer(
  audioBuffer: Buffer,
  filename = 'voice.webm',
): Promise<string> {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('Не настроен бесплатный GROQ_API_KEY для распознавания голоса');
  }

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(audioBuffer)], { type: 'audio/webm' });
  formData.append('file', blob, filename);
  formData.append('model', 'whisper-large-v3-turbo');
  formData.append('language', 'ru');

  const res = await fetch('https://groq.com', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`Ошибка распознавания речи: ${res.status}`);
  }

  const data = (await res.json()) as { text?: string };
  return (data.text || '').trim();
}

export async function generateBioFromAnswers(params: {
  answers: { question: string; answer: string }[];
  style: 'humor' | 'romantic' | 'classic' | 'bold';
  name?: string;
}): Promise<string> {
  const stylePrompts: Record<string, string> = {
    humor: 'с легкой самоиронией, остроумно, живо и непринужденно, без заезженных шуток',
    romantic: 'тепло, искренне, душевно и располагающе к глубокому общению',
    classic: 'уверенно, лаконично, стильно и по делу, подчеркивая ценности и интересы',
    bold: 'дерзко, харизматично, с интригой и крючком для начала диалога',
  };

  const formattedQA = params.answers
    .filter((item) => item.answer?.trim())
    .map((item, idx) => `${idx + 1}. Вопрос: ${item.question}\nОтвет: ${item.answer}`)
    .join('\n\n');

  const prompt = [
    'Ты — профессиональный редактор анкет для дейтинг-приложения.',
    `Напиши короткое, цепляющее описание профиля («О себе») ${stylePrompts[params.style] || stylePrompts.classic}.`,
    'Правила:',
    '- Пиши от первого лица на русском языке.',
    '- Длина строго от 180 до 380 символов (2–4 емких предложения).',
    '- Не используй клише вроде «ищу свою половинку» и не перечисляй ответы списком — сплети их в естественный текст.',
    '- Выдай только готовый текст анкеты без кавычек и вступлений.',
    '',
    `Имя: ${params.name || 'Пользователь'}`,
    `Ответы на опросник:\n${formattedQA}`,
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });

  return (response.text || '').trim();
}

export interface PhotoCritiqueResult {
  score: number;
  lighting: string;
  poseAndAngle: string;
  background: string;
  vibeAndEmotion: string;
  tips: string[];
}

export async function analyzeProfilePhoto(imageUrl: string): Promise<PhotoCritiqueResult> {
  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) throw new Error('Не удалось скачать фото для анализа');

  const arrayBuffer = await imgRes.arrayBuffer();
  const base64Image = Buffer.from(arrayBuffer).toString('base64');
  const mimeType = imgRes.headers.get('content-type') || 'image/webp';

  const prompt = [
    'Ты — эксперт по портретной фотографии для дейтинг-приложений.',
    'Оцени это фото по 4 критериям (свет, поза/ракурс, фон, эмоции/вайб) на русском языке.',
    'Верни ответ СТРОГО в формате JSON без markdown-обертки:',
    '{ "score": число от 1 до 10, "lighting": "разбор света", "poseAndAngle": "разбор позы", "background": "разбор фона", "vibeAndEmotion": "впечатление", "tips": ["совет 1", "совет 2", "совет 3"] }',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      { inlineData: { data: base64Image, mimeType } },
      prompt,
    ],
    config: {
      responseMimeType: 'application/json',
    },
  });

  return JSON.parse(response.text || '{}') as PhotoCritiqueResult;
}

export async function enhanceProfilePhotoBuffer(imageUrl: string): Promise<Buffer> {
  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) throw new Error('Не удалось скачать исходное фото');

  const rawBuffer = Buffer.from(await imgRes.arrayBuffer());

  return sharp(rawBuffer)
    .rotate()
    .normalize() // Автоматическое выравнивание теней и светов
    .modulate({
      brightness: 1.04, // Лёгкое осветление лица
      saturation: 1.08, // Более живые, тёплые оттенки
    })
    .sharpen({ sigma: 1.1 }) // Аккуратное повышение чёткости глаз и контуров
    .toBuffer();
}
