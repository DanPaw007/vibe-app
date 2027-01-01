import TelegramSDK from '@twa-dev/sdk';
// Vite may wrap the CommonJS default export during development.
const WebApp =
  (TelegramSDK as { default?: typeof TelegramSDK }).default ?? TelegramSDK;
import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  LoaderCircle,
  Square,
  WandSparkles,
  Headphones,
  BookOpen,
  Mic,
  Pencil,
  Navigation,
  Clapperboard,
  Volume2,
  VolumeX,
  Play,
  Share2,
  LockKeyhole,
  Flag,
  Camera,
  BookUser,
  Car,
  IdCard,
  GraduationCap,
  Send,
  Trash2,
  ShieldCheck,
  Clock,
  Upload,
  Pause,
  Plus,
  Eye,
  EyeOff,
  Heart,
  Maximize2,
  X,
  Settings,
  Palette,
  MessageCircle,
  User,
  SlidersHorizontal,
  Sparkles,
  MapPin,
} from 'lucide-react';
const API_ORIGIN = window.location.hostname.includes('workers.dev')
  ? 'https://vibe-app-mr4q.onrender.com'
  : '';

  if (API_ORIGIN && !(window as any).__apiPatched) {
    (window as any).__apiPatched = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      if (typeof input === 'string' && input.startsWith('/api/')) {
        return origFetch(`${API_ORIGIN}${input}`, init);
      }
      return origFetch(input, init);
    };
  }
type Profile = Extra & {
  matchPercent?: number | string | null;
  compatibilityScore?: number | string | null;
  distanceKm?: number | string | null;
  distance?: number | string | null;
  relationshipGoal?: string | null;
  userId: number;
  name: string;
  age: number;
  gender: string;
  sensitiveContentMode?: boolean;
  lookingFor: string;
  city: string | null;
  bio: string | null;
  interests: string[];
  photos?: Photo[];
};
const sources: Record<string, string> = {
  apple_music: 'Apple Music',
  spotify: 'Spotify',
  soundcloud: 'SoundCloud',
  youtube_music: 'YouTube Music',
  anilist: 'AniList',
  jikan: 'Jikan',
  tmdb: 'TMDB',
  google_books: 'Google Books',
  open_library: 'Open Library',
};
const musicChoices = ['auto', 'spotify', 'youtube_music', 'apple_music'] as const;
type MusicPreference = (typeof musicChoices)[number];
const musicPreferenceKey = 'vibe_preferred_music';
const MusicPreferenceContext = React.createContext<MusicPreference>('auto');

function readMusicPreference(): MusicPreference {
  try {
    const saved = localStorage.getItem(musicPreferenceKey);
    return musicChoices.find((choice) => choice === saved) ?? 'auto';
  } catch {
    return 'auto';
  }
}

const musicProviders = ['spotify', 'apple_music', 'youtube_music'];
const mediaGroups = [
  { title: 'Музыка', heading: 'Мой саундтрек / На репите', icon: Headphones, providers: musicProviders },
  { title: 'Фильмы и сериалы', heading: 'Кинозал / Что смотрю', icon: Clapperboard, providers: ['tmdb'] },
  { title: 'Аниме', heading: 'Аниме-полка / Любимые тайтлы', icon: Sparkles, providers: ['anilist', 'jikan'] },
  { title: 'Книги', heading: 'Книжная полка / Сейчас читаю', icon: BookOpen, providers: ['google_books', 'open_library'] },
];
function mediaGroup(source: string) {
  const key = String(source || '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
  if (key === 'soundcloud') return mediaGroups[0];
  return mediaGroups.find((group) =>
    group.providers.some((id) => id.replaceAll('_', '') === key),
  );
}
type Favorite = {
  image?: string;
  cover?: string;
  thumbnail?: string;
  id?: EventId;
  externalId?: EventId;
  externalUrl?: string;
  title: string;
  name?: string;
  subtitle?: string;
  artist?: string;
  author?: string;
  source: string;
  coverUrl?: string;
  imageUrl?: string;
  artworkUrl?: string;
  previewUrl?: string;
};
const options = {
  education: [
    'Неоконченное среднее',
    'Среднее',
    'Среднее специальное',
    'Неоконченное высшее',
    'Высшее',
    'Магистратура / Аспирантура',
  ],
  genderIdentity: [
    'Мужчина',
    'Женщина',
    'Небинарная персона',
    'Другое / Предпочитаю не указывать',
  ],
  searchPurpose: [
    'Серьёзные отношения',
    'Несерьёзные / краткосрочные',
    'Дружба',
    'Интернет-знакомства',
    'Флирт',
    'Пока не определился',
  ],
  maritalStatus: [
    'Свободен / свободна',
    'В отношениях',
    'В браке',
    'В разводе',
    'Вдовец / вдова',
  ],
  smoking: ['Не курю', 'Иногда курю', 'Курю', 'Бросаю'],
  alcohol: ['Не пью', 'По праздникам', 'Иногда', 'Регулярно'],
  zodiacSign:
    'Овен Телец Близнецы Рак Лев Дева Весы Скорпион Стрелец Козерог Водолей Рыбы'.split(
      ' ',
    ),
};
const labels = {
  work: 'Работа',
  education: 'Образование',
  height: 'Рост (см)',
  genderIdentity: 'Гендер',
  languages: 'Языки',
  searchPurpose: 'Суть поиска',
  maritalStatus: 'Семейное положение',
  smoking: 'Курение',
  alcohol: 'Алкоголь',
  zodiacSign: 'Знак зодиака',
};
type Extra = Partial<
  Record<Exclude<keyof typeof labels, 'height' | 'languages'>, string | null>
> & {
  height?: number | null;
  languages?: string[];
  mediaFavorites?: Favorite[];
};
const keysOf = <T extends object>(obj: T) => Object.keys(obj) as (keyof T)[];
function favoriteKey(f: Favorite) {
  return JSON.stringify([
    f.source.toLowerCase().replace(/[^a-z]/g, ''),
    f.externalId ?? f.id ?? [f.title, f.subtitle, f.artist, f.author],
  ]);
}

function Preview({ src, limit }: { src: string; limit?: number }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, set] = useState(false),
    [error, fail] = useState(false);
  useEffect(() => {
    const audio = ref.current!;
    const stop = () => {
      audio.pause();
      audio.currentTime = 0;
    };
    const tick = () => {
      if (limit && audio.currentTime >= limit) stop();
    };
    audio.addEventListener('timeupdate', tick);
    return () => {
      audio.removeEventListener('timeupdate', tick);
      audio.pause();
    };
  }, [src, limit]);
  return (
    <>
      <audio
        ref={ref}
        preload="none"
        src={src}
        onPlay={(e) => {
          document.querySelectorAll('audio').forEach((a) => {
            if (a !== e.currentTarget) a.pause();
          });
          set(true);
        }}
        onPause={() => set(false)}
      />
      <button
        type="button"
        className="pill"
        aria-label={playing ? 'Пауза' : 'Прослушать'}
        onClick={() => {
          const a = ref.current!;
          fail(false);
          if (a.paused) void a.play().catch(() => fail(true));
          else a.pause();
        }}
      >
        {playing ? <Pause size={15} /> : <Play size={15} />}
        {limit ? '30 с' : 'Голосовое'}
      </button>
      {error && <small>Аудио недоступно</small>}
    </>
  );
}
function mediaLink(value?: string): string | undefined {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === 'http:') url.protocol = 'https:';
    if (url.protocol === 'https:') return url.href;
  } catch {
    return;
  }
}

function favoriteLink(item: Favorite) {
  const direct = mediaLink(item.externalUrl);
  if (direct) return direct;
  const title = encodeURIComponent(item.title || item.name || '');
  const song = encodeURIComponent(
    [item.artist || item.subtitle, item.title || item.name].filter(Boolean).join(' '),
  );
  switch (item.source) {
    case 'spotify': return 'https://open.spotify.com/search/' + song;
    case 'youtube_music': return 'https://music.youtube.com/search?q=' + song;
    case 'apple_music': return 'https://music.apple.com/ru/search?term=' + song;
    case 'soundcloud': return 'https://soundcloud.com/search/sounds?q=' + song;
    case 'tmdb': return 'https://www.themoviedb.org/search?query=' + title;
    case 'anilist': return 'https://anilist.co/search/anime?search=' + title;
    case 'jikan': return 'https://myanimelist.net/anime.php?q=' + title;
    case 'google_books': return 'https://books.google.com/books?q=' + title;
    case 'open_library': return 'https://openlibrary.org/search?q=' + title;
  }
}

function resolveMusicLink(item: Favorite, preferredService: MusicPreference) {
  const music = musicProviders.includes(item.source) || item.source === 'soundcloud';
  const service = music && preferredService !== 'auto' ? preferredService : item.source;
  if (!music) return { service, href: favoriteLink(item) };

  // Resolve only the viewer's link. Keep the saved source and URL intact.
  const href = favoriteLink({
    ...item,
    source: service,
    externalUrl: service === item.source ? item.externalUrl : undefined,
    artist: item.subtitle?.trim() || item.artist?.trim(),
    title: item.title?.trim() || item.name || '',
  });
  return { service, href };
}

function trackLink(input: string) {
  try {
    const url = new URL(input.trim());
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return;
    const host = url.hostname.replace(/^www\./, '');
    const parts = url.pathname.split('/').filter(Boolean);
    let source: string, endpoint: string, externalUrl: string;
    if (['spotify.com', 'open.spotify.com'].includes(host)) {
      const id = url.pathname.match(/^\/(?:intl-[\w-]+\/)?(?:embed\/)?track\/([a-zA-Z0-9]+)\/?$/)?.[1];
      if (!id) return;
      source = 'spotify';
      endpoint = 'https://open.spotify.com/oembed';
      externalUrl = 'https://open.spotify.com/track/' + id;
    } else if (['youtu.be', 'youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
      const id = host === 'youtu.be' ? parts[0]
        : ['embed', 'shorts', 'live'].includes(parts[0]) ? parts[1] : url.searchParams.get('v');
      if (!id || !/^[\w-]+$/.test(id)) return;
      source = 'youtube_music';
      endpoint = 'https://www.youtube.com/oembed';
      externalUrl = 'https://www.youtube.com/watch?v=' + id;
    } else if (['soundcloud.com', 'm.soundcloud.com', 'on.soundcloud.com'].includes(host) && parts.length) {
      source = 'soundcloud';
      endpoint = 'https://soundcloud.com/oembed';
      externalUrl = 'https://' + (host === 'm.soundcloud.com' ? 'soundcloud.com' : host) + url.pathname;
    } else return;
    return {
      source, externalUrl,
      externalId: externalUrl,
      endpoint: endpoint + '?format=json&url=' + encodeURIComponent(externalUrl),
    };
  } catch {
    return;
  }
}

function LinkedTrack({ item, added, add }: {
  item: Favorite;
  added: boolean;
  add: (value: Favorite) => void;
}) {
  const [title, rename] = useState(item.title);
  const [artist, credit] = useState(item.artist || '');
  const value = { ...item, title: title.trim(), artist: artist.trim(), subtitle: artist.trim() };
  return (
    <div className="fields">
      {!item.title && <input autoComplete="off" placeholder="Название трека"
        aria-label="Название трека" value={title} onChange={(e) => rename(e.target.value)} />}
      {!item.artist && <input autoComplete="off" placeholder="Исполнитель (необязательно)"
        aria-label="Исполнитель" value={artist} onChange={(e) => credit(e.target.value)} />}
      <MediaCard item={value} result action={
        <button type="button" className="pill" disabled={added || !value.title}
          onClick={() => add(value)}>
          {added ? 'Добавлено' : 'Добавить'}
        </button>
      } />
    </div>
  );
}

function manualTrack(source: string, query: string): Favorite | null {
  const title = query.trim();
  if (!title || /^https?:\/\//i.test(title) || !musicProviders.includes(source)) return null;
  const item = { source, title, externalId: 'manual:' + title.toLowerCase() };
  return { ...item, externalUrl: favoriteLink(item) };
}

async function searchFavorites(
  source: string,
  query: string,
  signal: AbortSignal,
): Promise<Favorite[]> {
  const q = encodeURIComponent(query.trim());
  const limit = musicProviders.includes(source) ? 15 : 6;
  async function get<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await fetch(url, { ...init, signal, credentials: 'omit' });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }

  if (musicProviders.includes(source) && /^https?:\/\//i.test(query.trim())) {
    const link = trackLink(query);
    if (!link) return [];
    const data = await get<{
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    }>(link.endpoint);
    let title = data.title?.trim() || '';
    if (!title) throw new Error('oEmbed');
    let artist = data.author_name?.trim() || '';
    const credit = title.match(/^(.+?)\s+[-–]\s+song (?:and lyrics )?by (.+?)(?: \| Spotify)?$/i);
    if (link.source === 'spotify' && credit) {
      title = credit[1];
      artist ||= credit[2];
    }
    if (link.source === 'soundcloud' && artist && title.endsWith(' by ' + artist)) {
      title = title.slice(0, -artist.length - 4);
    }
    const parts = title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (!artist && parts) {
      artist = parts[1];
      title = parts[2];
    }
    return [{
      source: link.source, externalUrl: link.externalUrl, externalId: link.externalId,
      title, artist, subtitle: artist, coverUrl: mediaLink(data.thumbnail_url),
    }];
  }

  let items: Favorite[];
  switch (source) {
    case 'spotify':
    case 'youtube_music':
    case 'apple_music':
    case 'tmdb': {
      const movie = source === 'tmdb';
      const params = movie ? 'media=movie' : 'entity=song';
      const data = await get<{ results: {
        trackId: number;
        trackName: string;
        artistName?: string;
        artworkUrl100?: string;
        previewUrl?: string;
        trackViewUrl?: string;
      }[] }>(`https://itunes.apple.com/search?term=${q}&${params}&limit=${limit}${movie ? '' : '&country=RU'}`);
      items = data.results.map((t) => ({
        source,
        externalId: String(t.trackId),
        title: t.trackName,
        subtitle: t.artistName,
        coverUrl: mediaLink(t.artworkUrl100),
        previewUrl: movie ? undefined : mediaLink(t.previewUrl),
        externalUrl: source === 'apple_music' ? mediaLink(t.trackViewUrl) : undefined,
      }));
      break;
    }
    case 'jikan': {
      const data = await get<{ data: {
        mal_id: number;
        title: string;
        url: string;
        images?: { jpg?: { image_url?: string } };
      }[] }>(`https://api.jikan.moe/v4/anime?q=${q}&limit=6`);
      items = data.data.map((m) => ({
        source,
        externalId: String(m.mal_id),
        title: m.title,
        coverUrl: mediaLink(m.images?.jpg?.image_url),
        externalUrl: m.url,
      }));
      break;
    }
    case 'anilist': {
      const result = await get<{
        errors?: unknown[];
        data?: { Page: { media: {
          id: number;
          title: { romaji: string; english?: string | null };
          coverImage?: { medium?: string };
        }[] } };
      }>('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `query ($search: String!) {
            Page(perPage: 6) {
              media(search: $search, type: ANIME) {
                id title { romaji english } coverImage { medium }
              }
            }
          }`,
          variables: { search: query.trim() },
        }),
      });
      if (result.errors?.length || !result.data) throw new Error('AniList');
      items = result.data.Page.media.map((m) => ({
        source,
        externalId: String(m.id),
        title: m.title.english || m.title.romaji,
        coverUrl: mediaLink(m.coverImage?.medium),
        externalUrl: `https://anilist.co/anime/${m.id}`,
      }));
      break;
    }
    case 'google_books': {
      const data = await get<{ items?: {
        id: string;
        volumeInfo?: {
          title: string;
          authors?: string[];
          imageLinks?: { thumbnail?: string };
          infoLink?: string;
        };
      }[] }>(`https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=6`);
      items = (data.items ?? []).map((b) => ({
        source,
        externalId: b.id,
        title: b.volumeInfo?.title || '',
        subtitle: b.volumeInfo?.authors?.join(', '),
        coverUrl: mediaLink(b.volumeInfo?.imageLinks?.thumbnail),
        externalUrl: b.volumeInfo?.infoLink,
      }));
      break;
    }
    case 'open_library': {
      const data = await get<{ docs: {
        key: string;
        title: string;
        author_name?: string[];
        cover_i?: number;
      }[] }>(`https://openlibrary.org/search.json?q=${q}&limit=6`);
      items = data.docs.map((b) => ({
        source,
        externalId: b.key,
        title: b.title,
        subtitle: b.author_name?.join(', '),
        coverUrl: b.cover_i
          ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg`
          : undefined,
        externalUrl: `https://openlibrary.org${b.key}`,
      }));
      break;
    }
    default: return [];
  }
  return items.filter((item) => item.title?.trim()).slice(0, limit)
    .map((item) => ({ ...item, externalUrl: favoriteLink(item) }));
}

function MediaHeading({ source }: { source: string }) {
  const group = mediaGroup(source);
  if (!group) return null;
  const Icon = group.icon;
  const [title, subtitle] = group.heading.split(' / ');
  return <h2 className="media-heading" aria-label={group.heading}>
    <Icon size={22} aria-hidden="true" />
    <span>{title}<small>{subtitle}</small></span>
  </h2>;
}

// Inline paths from Simple Icons (CC0), plus compact service marks.
const mediaMarks: Record<string, [string, string]> = {
  spotify: ['#1ED760', 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z'],
  youtube_music: ['#FF0033', 'M12 0C5.376 0 0 5.376 0 12s5.376 12 12 12 12-5.376 12-12S18.624 0 12 0zm0 19.104c-3.924 0-7.104-3.18-7.104-7.104S8.076 4.896 12 4.896s7.104 3.18 7.104 7.104-3.18 7.104-7.104 7.104zm0-13.332c-3.432 0-6.228 2.796-6.228 6.228S8.568 18.228 12 18.228s6.228-2.796 6.228-6.228S15.432 5.772 12 5.772zM9.684 15.54V8.46L15.816 12l-6.132 3.54z'],
  apple_music: ['#FA354F', 'M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.496 10.496 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026-.747.043-1.49.123-2.193.4-1.336.53-2.3 1.452-2.865 2.78-.192.448-.292.925-.363 1.408-.056.392-.088.785-.1 1.18 0 .032-.007.062-.01.093v12.223c.01.14.017.283.027.424.05.815.154 1.624.497 2.373.65 1.42 1.738 2.353 3.234 2.801.42.127.856.187 1.293.228.555.053 1.11.06 1.667.06h11.03a12.5 12.5 0 001.57-.1c.822-.106 1.596-.35 2.295-.81a5.046 5.046 0 001.88-2.207c.186-.42.293-.87.37-1.324.113-.675.138-1.358.137-2.04-.002-3.8 0-7.595-.003-11.393zm-6.423 3.99v5.712c0 .417-.058.827-.244 1.206-.29.59-.76.962-1.388 1.14-.35.1-.706.157-1.07.173-.95.045-1.773-.6-1.943-1.536a1.88 1.88 0 011.038-2.022c.323-.16.67-.25 1.018-.324.378-.082.758-.153 1.134-.24.274-.063.457-.23.51-.516a.904.904 0 00.02-.193c0-1.815 0-3.63-.002-5.443a.725.725 0 00-.026-.185c-.04-.15-.15-.243-.304-.234-.16.01-.318.035-.475.066-.76.15-1.52.303-2.28.456l-2.325.47-1.374.278c-.016.003-.032.01-.048.013-.277.077-.377.203-.39.49-.002.042 0 .086 0 .13-.002 2.602 0 5.204-.003 7.805 0 .42-.047.836-.215 1.227-.278.64-.77 1.04-1.434 1.233-.35.1-.71.16-1.075.172-.96.036-1.755-.6-1.92-1.544-.14-.812.23-1.685 1.154-2.075.357-.15.73-.232 1.108-.31.287-.06.575-.116.86-.177.383-.083.583-.323.6-.714v-.15c0-2.96 0-5.922.002-8.882 0-.123.013-.25.042-.37.07-.285.273-.448.546-.518.255-.066.515-.112.774-.165.733-.15 1.466-.296 2.2-.444l2.27-.46c.67-.134 1.34-.27 2.01-.403.22-.043.442-.088.663-.106.31-.025.523.17.554.482.008.073.012.148.012.223.002 1.91.002 3.822 0 5.732z'],
  soundcloud: ['#FF6600', 'M23.999 14.165c-.052 1.796-1.612 3.169-3.4 3.169h-8.18a.68.68 0 0 1-.675-.683V7.862a.747.747 0 0 1 .452-.724s.75-.513 2.333-.513a5.364 5.364 0 0 1 2.763.755 5.433 5.433 0 0 1 2.57 3.54c.282-.08.574-.121.868-.12.884 0 1.73.358 2.347.992s.948 1.49.922 2.373ZM10.721 8.421c.247 2.98.427 5.697 0 8.672a.264.264 0 0 1-.53 0c-.395-2.946-.22-5.718 0-8.672a.264.264 0 0 1 .53 0ZM9.072 9.448c.285 2.659.37 4.986-.006 7.655a.277.277 0 0 1-.55 0c-.331-2.63-.256-5.02 0-7.655a.277.277 0 0 1 .556 0Zm-1.663-.257c.27 2.726.39 5.171 0 7.904a.266.266 0 0 1-.532 0c-.38-2.69-.257-5.21 0-7.904a.266.266 0 0 1 .532 0Zm-1.647.77a26.108 26.108 0 0 1-.008 7.147.272.272 0 0 1-.542 0 27.955 27.955 0 0 1 0-7.147.275.275 0 0 1 .55 0Zm-1.67 1.769c.421 1.865.228 3.5-.029 5.388a.257.257 0 0 1-.514 0c-.21-1.858-.398-3.549 0-5.389a.272.272 0 0 1 .543 0Zm-1.655-.273c.388 1.897.26 3.508-.01 5.412-.026.28-.514.283-.54 0-.244-1.878-.347-3.54-.01-5.412a.283.283 0 0 1 .56 0Zm-1.668.911c.4 1.268.257 2.292-.026 3.572a.257.257 0 0 1-.514 0c-.241-1.262-.354-2.312-.023-3.572a.283.283 0 0 1 .563 0Z'],
  tmdb: ['#12CDB4', 'M6.62 12a2.291 2.291 0 0 1 2.292-2.295h-.013A2.291 2.291 0 0 1 11.189 12a2.291 2.291 0 0 1-2.29 2.291h.013A2.291 2.291 0 0 1 6.62 12zm10.72-4.062h4.266a2.291 2.291 0 0 0 2.29-2.291 2.291 2.291 0 0 0-2.29-2.296H17.34a2.291 2.291 0 0 0-2.291 2.296 2.291 2.291 0 0 0 2.29 2.29zM2.688 20.645h8.285a2.291 2.291 0 0 0 2.291-2.292 2.291 2.291 0 0 0-2.29-2.295H2.687a2.291 2.291 0 0 0-2.291 2.295 2.291 2.291 0 0 0 2.29 2.292zm10.881-6.354h.81l1.894-4.586H15.19l-1.154 3.008h-.013l-1.135-3.008h-1.154zm4.208 0h1.011V9.705h-1.011zm2.878 0h3.235v-.93h-2.223v-.933h1.99v-.934h-1.99v-.855h2.107v-.934h-3.112zM1.31 7.941h1.01V4.247h1.31v-.895H0v.895h1.31zm3.747 0h1.011V5.959h1.958v1.984h1.011v-4.59h-1.01v1.711H6.061V3.351H5.057zm5.348 0h3.242v-.933H11.41v-.934h1.99v-.933h-1.99v-.856h2.107v-.934h-3.112zM.162 14.296h1.005v-3.52h.013l1.167 3.52h.765l1.206-3.52h.013v3.52h1.011v-4.59H3.82L2.755 12.7h-.013L1.686 9.705H.156zm14.534 6.353h1.641a3.188 3.188 0 0 0 .98-.149 2.531 2.531 0 0 0 .824-.437 2.123 2.123 0 0 0 .567-.713 2.193 2.193 0 0 0 .223-.983 2.399 2.399 0 0 0-.218-1.07 1.958 1.958 0 0 0-.586-.716 2.405 2.405 0 0 0-.873-.392 4.349 4.349 0 0 0-1.046-.13h-1.519zm1.013-3.656h.596a2.26 2.26 0 0 1 .606.08 1.514 1.514 0 0 1 .503.244 1.167 1.167 0 0 1 .34.412 1.28 1.28 0 0 1 .13.587 1.546 1.546 0 0 1-.13.658 1.127 1.127 0 0 1-.347.433 1.41 1.41 0 0 1-.518.238 2.797 2.797 0 0 1-.649.07h-.538zm4.686 3.656h1.88a2.997 2.997 0 0 0 .613-.064 1.735 1.735 0 0 0 .554-.214 1.221 1.221 0 0 0 .402-.39 1.105 1.105 0 0 0 .155-.606 1.188 1.188 0 0 0-.071-.415 1.01 1.01 0 0 0-.204-.34 1.087 1.087 0 0 0-.317-.24 1.297 1.297 0 0 0-.413-.13v-.012a1.203 1.203 0 0 0 .575-.366.962.962 0 0 0 .216-.648 1.081 1.081 0 0 0-.149-.603 1.022 1.022 0 0 0-.389-.354 1.673 1.673 0 0 0-.54-.169 4.463 4.463 0 0 0-.6-.041h-1.712zm1.011-3.734h.687a1.4 1.4 0 0 1 .24.022.748.748 0 0 1 .22.075.432.432 0 0 1 .16.147.418.418 0 0 1 .061.236.47.47 0 0 1-.055.233.433.433 0 0 1-.146.156.62.62 0 0 1-.204.084 1.058 1.058 0 0 1-.23.026h-.745zm0 1.835h.765a1.96 1.96 0 0 1 .266.02 1.015 1.015 0 0 1 .26.07.519.519 0 0 1 .204.152.406.406 0 0 1 .08.26.481.481 0 0 1-.06.253.519.519 0 0 1-.16.168.62.62 0 0 1-.217.09 1.155 1.155 0 0 1-.237.027H21.4z'],
  anilist: ['#02A9FF', 'M24 17.53v2.421c0 .71-.391 1.101-1.1 1.101h-5l-.057-.165L11.84 3.736c.106-.502.46-.788 1.053-.788h2.422c.71 0 1.1.391 1.1 1.1v12.38H22.9c.71 0 1.1.392 1.1 1.101zM11.034 2.947l6.337 18.104h-4.918l-1.052-3.131H6.019l-1.077 3.131H0L6.361 2.948h4.673zm-.66 10.96-1.69-5.014-1.541 5.015h3.23z'],
  jikan: ['#497DEB', 'M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM8 5h9v9a5.5 5.5 0 0 1-11 0h3a2.5 2.5 0 0 0 5 0V8H8Z'],
  open_library: ['#B78648', 'M1 4q6-2 10 2v15q-4-4-10-2zm22 0q-6-2-10 2v15q4-4 10-2Z'],
};
function ServiceMark({ source }: { source: string }) {
  const mark = mediaMarks[source];
  return <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
    {mark ? <path fill={mark[0]} fillRule="evenodd" d={mark[1]} /> :
      <><path fill="#4285F4" d="M3 2h13v20H3z" /><path fill="#85C6FF" d="M7 2l15 10L7 22z"/>
        <path fill="#1658BB" d="M3 2h4v20H3z"/><path fill="white" d="M10 2h4v7l-2-1.6L10 9z"/></>}
  </svg>;
}

function MediaCard({
  item,
  action,
  result = false,
  compact = false,
}: {
  result?: boolean;
  compact?: boolean;
  item: Favorite;
  action?: React.ReactNode;
}) {
  const preference = React.useContext(MusicPreferenceContext);
  const { service, href } = resolveMusicLink(item, result ? 'auto' : preference);
  const image = [
    item.coverUrl,
    item.imageUrl,
    item.artworkUrl,
    item.image,
    item.cover,
    item.thumbnail,
  ].find((v) => typeof v === 'string' && v.trim());
  return (
    <div className="media-row">
      {image && mediaUrlForDisplay(image) ? (
        <img
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          src={mediaUrlForDisplay(image)}
        />
      ) : (
        <Sparkles />
      )}
      <div>
        <b>{item.title || item.name}</b>
        <small>
          {[
            item.subtitle || item.artist || item.author,
            sources[service] || service,
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
        {!compact && item.previewUrl && mediaUrlForDisplay(item.previewUrl) && (
          <Preview limit={30} src={mediaUrlForDisplay(item.previewUrl)} />
        )}
      </div>
      {action}
      {!result && href && (
        <a
          className="pill media-link text-xs font-medium py-1.5 px-3 w-full justify-center"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onTouchStart={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          <ServiceMark source={service} />
          {['anilist', 'jikan', 'tmdb', 'soundcloud'].includes(service)
            ? 'Открыть на ' : 'Открыть в '}
          {sources[service] || service}
        </a>
      )}
    </div>
  );
}
function ExtendedFields({ initial }: { initial: Profile | null }) {
  const [chosen, set] = useState<Extra>(() => ({
    ...initial,
    height:
      initial?.height && initial.height >= 140 && initial.height <= 220
        ? initial.height
        : null,
  }));
  const langs = chosen.languages ?? [],
    items = chosen.mediaFavorites ?? [];
  const [source, pick] = useState('spotify'),
    [query, search] = useState(''),
    [results, list] = useState<Favorite[]>([]),
    [hint, note] = useState(''),
    [failed, setFailed] = useState(false),
    [attempt, retry] = useState(0);
  const isMusic = musicProviders.includes(source);
  const link = isMusic ? trackLink(query) : undefined;
  const manual = manualTrack(source, query);
  const manualAdded = manual && items.some((f) => favoriteKey(f) === favoriteKey(manual));
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    setFailed(false);
    list([]);
    note('');
    if (!query.trim()) return;
    note('Поиск...');
    const timer = setTimeout(async () => {
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const cards = await searchFavorites(source, query, controller.signal);
        if (!alive) return;
        list(
          Array.from(new Map(cards.map((f) => [favoriteKey(f), f])).values()),
        );
        note(cards.length ? '' : musicProviders.includes(source) && /^https?:\/\//i.test(query.trim())
          ? 'Вставьте прямую ссылку на трек Spotify, YouTube или SoundCloud.'
          : 'Ничего не найдено');
      } catch (error) {
        if (!alive) return;
        setFailed(true);
        note(
          controller.signal.aborted
            ? 'Сервис не ответил вовремя. Повторите поиск.'
            : error instanceof Error && error.message === '429'
              ? 'Слишком много запросов. Повторите поиск чуть позже.'
              : 'Поиск недоступен. Проверьте соединение или выберите другой источник.',
        );
      } finally {
        clearTimeout(timeout);
      }
    }, 220);
    return () => {
      alive = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, source, attempt]);
  return (
    <>
      <label>
        Работа
        <input autoComplete="off" name="work" maxLength={120} defaultValue={initial?.work ?? ''} />
      </label>
      <label className="height-control">
        Рост{' '}
        <output>{chosen.height ? chosen.height + ' см' : 'не указан'}</output>
        <input autoComplete="off" type="hidden" name="height" value={chosen.height ?? ''} />
        <input autoComplete="off"
          type="range"
          min={140}
          max={220}
          step={1}
          value={chosen.height ?? 175}
          onChange={(e) => set({ ...chosen, height: Number(e.target.value) })}
          onClick={(e) =>
            set({ ...chosen, height: Number(e.currentTarget.value) })
          }
        />
      </label>
      {chosen.height && (
        <button
          className="text-btn"
          type="button"
          onClick={() => set({ ...chosen, height: null })}
        >
          Не указывать рост
        </button>
      )}
      <input autoComplete="off" type="hidden" name="languages" value={JSON.stringify(langs)} />
      <b>Языки</b>
      <div className="tags">
        {Array.from(
          new Set([
            ...'Русский Английский Украинский Словацкий Немецкий Испанский Польский Чешский Французский Итальянский Венгерский Румынский Португальский Китайский Японский Турецкий'.split(
              ' ',
            ),
            ...langs,
          ]),
        ).map((l) => (
          <button
            type="button"
            key={l}
            aria-pressed={langs.includes(l)}
            onClick={() =>
              set({
                ...chosen,
                languages: langs.includes(l)
                  ? langs.filter((v) => v !== l)
                  : [...langs, l],
              })
            }
          >
            {l}
          </button>
        ))}
      </div>
      {keysOf(options).map((k) => (
        <React.Fragment key={k}>
          <b>{labels[k]}</b>
          <input autoComplete="off" type="hidden" name={k} value={chosen[k] ?? ''} />
          <div className={k === 'searchPurpose' ? 'tags goals' : 'tags'}>
            {options[k].map((v) => (
              <button
                type="button"
                key={v}
                aria-pressed={chosen[k] === v}
                onClick={() =>
                  set({ ...chosen, [k]: chosen[k] === v ? '' : v })
                }
              >
                {v}
              </button>
            ))}
          </div>
        </React.Fragment>
      ))}
      <MediaHeading source={source} />
      <input autoComplete="off"
        type="hidden"
        name="mediaFavorites"
        value={JSON.stringify(items)}
      />
      <div
        className="tags media-tabs"
        role="group"
        aria-label="Категория медиа"
      >
        {mediaGroups.map((group) => (
          <button
            type="button"
            key={group.title}
            aria-pressed={group.providers.includes(source)}
            onClick={() => {
              if (!group.providers.includes(source)) {
                pick(group.providers[0]);
                search('');
              }
            }}
          >
            {group.title}
          </button>
        ))}
      </div>
      <div className="tags">
        {mediaGroup(source)?.providers.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === source}
            onClick={() => pick(s)}
          >
            {sources[s]}
          </button>
        ))}
      </div>
      <input autoComplete="off"
        aria-label="Поиск медиа"
        placeholder={isMusic ? 'Трек, исполнитель или ссылка' : 'Поиск в ' + sources[source]}
        value={query}
        onChange={(e) => search(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault();
        }}
      />
      {isMusic && <small>Поддерживаются ссылки Spotify, YouTube и SoundCloud.</small>}
      {hint && <small role="status">{hint}</small>}
      {failed && (
        <button type="button" className="pill" onClick={() => retry((n) => n + 1)}>
          Повторить поиск
        </button>
      )}
      {link && failed && (
        <LinkedTrack
          item={{ source: link.source, title: '', externalId: link.externalId, externalUrl: link.externalUrl }}
          added={items.some((item) => item.externalUrl === link.externalUrl)}
          add={(f) => set({ ...chosen, mediaFavorites: [...items, f] })} />
      )}
      {(results.length > 0 || manual) && (
        <div className="results">
          {results.map((f) => {
            const added = items.some((i) => favoriteKey(i) === favoriteKey(f));
            if (link) return (
              <LinkedTrack  item={f} added={added}
                add={(value) => set({ ...chosen, mediaFavorites: [...items, value] })} />
            );
            return (
              <MediaCard
                result
                item={f}
                action={
                  <button
                    type="button"
                    className="pill"
                    disabled={added}
                    aria-label={
                      (added ? 'Добавлено — ' : 'Добавить — ') + f.title
                    }
                    onClick={() =>
                      set({ ...chosen, mediaFavorites: [...items, f] })
                    }
                  >
                    {added ? 'Добавлено' : 'Добавить'}
                  </button>
                }
              />
            );
          })}
          {manual && (
            <button
              type="button"
              className="pill"
              style={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}
              disabled={!!manualAdded}
              onClick={() => set({ ...chosen, mediaFavorites: [...items, manual] })}
            >
              {manualAdded
                ? `«${manual.title}» уже добавлено`
                : `Добавить «${manual.title}» вручную`}
            </button>
          )}
        </div>
      )}
      {items
        .filter((f) => mediaGroup(f.source) === mediaGroup(source))
        .map((f) => (
          <MediaCard
            item={f}
            action={
              <button
                type="button"
                aria-label="Убрать из избранного"
                className="pill"
                onClick={() =>
                  set({
                    ...chosen,
                    mediaFavorites: items.filter((i) => i !== f),
                  })
                }
              >
                <X size={16} />
              </button>
            }
          />
        ))}
    </>
  );
}
function Details({ profile: p }: { profile: Profile }) {
  const facts: Record<string, string | number | null | undefined> = {
    Пол:
      ({ male: 'Мужской', female: 'Женский' } as Record<string, string>)[
        p.gender
      ] || p.gender,
    'Кого ищу':
      (
        { male: 'Мужчин', female: 'Женщин', all: 'Всех' } as Record<
          string,
          string
        >
      )[p.lookingFor] || p.lookingFor,
  };
  for (const k of keysOf(labels)) {
    const v = p[k];
    facts[labels[k]] = Array.isArray(v) ? v.join(', ') : v;
  }
  return (
    <div className="details">
      <dl>
        {Object.entries(facts).map(([label, v]) =>
          v ? (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{v}</dd>
            </div>
          ) : null,
        )}
      </dl>
      {!!p.mediaFavorites?.length && (
        <>
          {mediaGroups.map((group) => {
            const entries = p.mediaFavorites?.filter(
              (f) => mediaGroup(f.source) === group,
            );
            return entries?.length ? (
              <section className="fields" key={group.title}>
                <MediaHeading source={group.providers[0]} />
                {entries.map((f) => (
                  <MediaCard item={f} />
                ))}
              </section>
            ) : null;
          })}
        </>
      )}
    </div>
  );
}

const bioPrompts = [
  'Чем ты любишь заниматься в свободное время?',
  'Какого человека ищешь и какой вайб тебе близок?',
  'Твой идеальный выходной или забавный факт о тебе?',
];
const bioStyles = [
  { id: 'humor', label: 'Юмор' },
  { id: 'romantic', label: 'Романтика' },
  { id: 'classic', label: 'Классика' },
  { id: 'bold', label: 'Дерзкий' },
] as const;
type BioStyle = (typeof bioStyles)[number]['id'];
type AiRun = (task: () => Promise<void>) => Promise<void>;

function aiText(response: unknown, fields: string[]) {
  if (typeof response === 'string') return response.trim();
  if (!response || typeof response !== 'object') return '';
  const row = response as Record<string, unknown>;
  for (const key of fields) {
    const value = row[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function aiPayload(response: unknown) {
  if (!response || typeof response !== 'object') return response;
  const row = response as Record<string, unknown>;
  if (row.ok === false || row.success === false || row.error)
    throw new Error(aiText(row, ['error', 'message']) || 'Сервис ИИ недоступен.');
  return row.data ?? row.result ?? row;
}

function aiError(error: unknown) {
  if (error instanceof TypeError || error instanceof DOMException)
    return 'Не удалось получить ответ. Проверьте соединение и повторите попытку.';
  return error instanceof Error ? error.message : 'Повторите попытку позже.';
}

function BioEditor({ initial, token, run }: { initial: string; token: string; run: AiRun }) {
  const [bio, setBio] = useState(initial);
  const [answers, setAnswers] = useState(() => bioPrompts.map(() => ''));
  const [style, setStyle] = useState<BioStyle>('classic');
  const [generated, setGenerated] = useState(false);
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<'idle' | 'permission' | 'recording' | 'transcribing' | 'generating'>('idle');
  const [active, setActive] = useState(-1);
  const dialog = useRef<HTMLDialogElement>(null);
  const recording = useRef<MediaRecorder | null>(null);
  const job = useRef<AbortController | null>(null);
  const busy = phase !== 'idle';

  function cancel() {
    job.current?.abort();
    job.current = null;
    const mic = recording.current;
    recording.current = null;
    if (mic) {
      mic.onstop = null;
      mic.ondataavailable = null;
      mic.onerror = null;
      if (mic.state !== 'inactive') mic.stop();
      stopTracks(mic.stream);
    }
  }
  useEffect(() => {
    const pause = () => {
      if (document.hidden && recording.current?.state === 'recording') {
        cancel();
        setPhase('idle');
        setError('Запись прервана. Нажмите на микрофон, чтобы начать заново.');
      }
    };
    document.addEventListener('visibilitychange', pause);
    return () => {
      document.removeEventListener('visibilitychange', pause);
      cancel();
    };
  }, []);

  function finish(task: AbortController, failure?: unknown) {
    if (job.current !== task) return;
    cancel();
    setPhase('idle');
    if (failure) {
      if (failure instanceof BanError || (failure instanceof ApiError && [401, 403].includes(failure.status))) {
        dialog.current?.close();
        void run(async () => { throw failure; });
      } else setError(aiError(failure));
    }
  }

  async function dictate(index: number) {
    if (recording.current?.state === 'recording' && index === active) {
      setPhase('transcribing');
      recording.current.stop();
      return;
    }
    if (job.current) return;
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined' ||
        (MediaRecorder.isTypeSupported && !MediaRecorder.isTypeSupported('audio/webm'))) {
      setError('Запись WebM недоступна в этом браузере. Введите ответ вручную.');
      return;
    }
    const task = new AbortController();
    job.current = task;
    setActive(index);
    setPhase('permission');
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (task.signal.aborted || document.hidden) {
        stopTracks(stream);
        finish(task);
        return;
      }
      const mic = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      recording.current = mic;
      const chunks: Blob[] = [];
      mic.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      mic.onerror = () => finish(task, new Error('Не удалось записать голос. Попробуйте ещё раз.'));
      mic.onstop = async () => {
        stopTracks(mic.stream);
        if (task.signal.aborted) return;
        recording.current = null;
        setPhase('transcribing');
        try {
          if (!chunks.length) throw new Error('Запись пустая. Запишите ответ ещё раз.');
          const form = new FormData();
          form.append('audio', new Blob(chunks, { type: 'audio/webm' }), 'answer.webm');
          const response = await request<unknown>('/api/ai/bio/transcribe', token, form, task.signal);
          if (task.signal.aborted) return;
          const text = aiText(aiPayload(response), ['text', 'transcript', 'transcription']);
          if (!text) throw new Error('Не удалось распознать речь. Попробуйте ещё раз.');
          setAnswers((old) => old.map((a, i) => i === index ? [a.trim(), text].filter(Boolean).join(' ') : a));
          finish(task);
        } catch (e) { finish(task, e); }
      };
      mic.start();
      setPhase('recording');
    } catch {
      stopTracks(stream);
      finish(task, new Error('Микрофон недоступен. Проверьте разрешение или введите ответ вручную.'));
    }
  }

  async function generate() {
    if (job.current) return;
    const task = new AbortController();
    job.current = task;
    setError('');
    setPhase('generating');
    try {
      const result = await request<unknown>('/api/ai/bio/generate', token, {
        answers: answers.map((a) => a.trim()), style,
      }, task.signal);
      if (task.signal.aborted) return;
      const text = aiText(aiPayload(result), ['bio', 'text', 'description', 'generatedBio']);
      if (!text) throw new Error('Описание не получено. Попробуйте ещё раз.');
      setBio(text);
      setGenerated(true);
      finish(task);
    } catch (e) { finish(task, e); }
  }

  return (
    <div className="ai-stack">
      <div className="ai-line">
        <label htmlFor="profile-bio">О себе</label>
        <button type="button" className="pill ai-trigger" onClick={() => {
          setError('');
          dialog.current?.showModal();
        }}><Sparkles size={16} /> Написать с ИИ</button>
      </div>
      <textarea id="profile-bio" autoComplete="off" className="resize-none" name="bio"
        placeholder="Чем увлекаетесь? О чём любите говорить?"
        value={bio} onChange={(e) => setBio(e.target.value)} />
      <dialog ref={dialog} className="ai-dialog" aria-labelledby="ai-title"
        onClose={() => { cancel(); setPhase('idle'); }}>
        <div className="ai-stack">
          <div className="ai-line">
            <h2 id="ai-title"><Sparkles size={20} /> О себе с ИИ</h2>
            <button type="button" aria-label="Закрыть" className="pill ai-mic"
              onClick={() => dialog.current?.close()}><X size={18} /></button>
          </div>
          <small>Напишите или продиктуйте ответы. После остановки записи аудио отправится на распознавание.</small>
          {bioPrompts.map((prompt, i) => {
            const listening = active === i && phase === 'recording';
            return (
              <div className="ai-answer" key={prompt}>
                <label htmlFor={'ai-answer-' + i}>{prompt}</label>
                <textarea autoComplete="off" id={'ai-answer-' + i} rows={2}
                  className="resize-none" placeholder="Ваш ответ" value={answers[i]}
                  readOnly={phase === 'generating' || (busy && active === i)}
                  onChange={(e) => {
                    const value = e.target.value;
                    setAnswers((old) => old.map((a, j) => i === j ? value : a));
                  }} />
                <button type="button" className="pill ai-mic" aria-pressed={listening}
                  aria-label={(listening ? 'Остановить запись' : 'Записать ответ') + ' ' + (i + 1)}
                  disabled={busy && !listening} onClick={() => void dictate(i)}>
                  {listening ? <Square size={16} fill="currentColor" /> : <Mic size={18} />}
                </button>
              </div>
            );
          })}
          <div className="tags" role="group" aria-label="Стиль описания">
            {bioStyles.map(({ id, label }) => (
              <button key={id} type="button" disabled={busy}
                aria-pressed={id === style} onClick={() => setStyle(id)}>{label}</button>
            ))}
          </div>
          {busy && <small role="status">{phase === 'permission' ? 'Разрешите доступ к микрофону…'
            : phase === 'recording' ? 'Идёт запись. Нажмите на квадрат, чтобы остановить.'
            : phase === 'transcribing' ? 'Распознаём речь…' : 'Пишем описание…'}</small>}
          {error && <small role="alert">{error}</small>}
          {generated && <p className="ai-result" aria-live="polite">{bio}</p>}
          <button type="button" className={generated ? 'pill' : 'primary-btn'}
            disabled={busy || !answers.some((a) => a.trim())} onClick={() => void generate()}>
            {generated ? 'Сгенерировать ещё раз' : 'Сгенерировать'}
          </button>
          {generated && <button type="button" className="primary-btn" disabled={busy}
            onClick={() => dialog.current?.close()}>Готово</button>}
        </div>
      </dialog>
    </div>
  );
}

function aiNumber(value: unknown, max: number) {
  const number = typeof value === 'string' && value.trim()
    ? Number(value.trim().replace(/%$/, '').replace(',', '.')) : value;
  return typeof number === 'number' && Number.isFinite(number) && number >= 0 && number <= max
    ? number : null;
}

function photoReport(response: unknown) {
  const payload = aiPayload(response);
  if (!payload || typeof payload !== 'object') throw new Error('Нет данных для разбора фотографии.');
  const root = payload as Record<string, unknown>;
  const nested = root.analysis ?? root.details ?? root.breakdown;
  const data = nested && typeof nested === 'object' ? { ...root, ...nested } : root;
  const score = aiNumber(data.score ?? data.rating ?? data.overallScore, 10);
  const fields = [
    ['Свет', aiText(data, ['lighting', 'light'])],
    ['Поза', aiText(data, ['pose', 'posture'])],
    ['Фон', aiText(data, ['background'])],
    ['Эмоции', aiText(data, ['emotions', 'emotion', 'expression', 'facialExpression'])],
  ].filter(([, value]) => value);
  const raw = data.tips ?? data.suggestions ?? data.recommendations ?? data.advice;
  const tips = (Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split('\n') : [])
    .map((t) => aiText(t, ['text', 'tip', 'description'])).filter(Boolean).slice(0, 3);
  if (score === null && !tips.length && !fields.length) throw new Error('Сервис не вернул разбор. Попробуйте ещё раз.');
  return { score, fields, tips };
}

function PhotoTools({ photo, position, token, run, replace }: {
  photo: Photo;
  position: number;
  token: string;
  run: AiRun;
  replace: (value: Photo) => void;
}) {
  const [pending, setPending] = useState<'analyze' | 'enhance' | null>(null);
  const [report, setReport] = useState<ReturnType<typeof photoReport> | null>(null);
  const [error, setError] = useState('');
  function perform(action: 'analyze' | 'enhance') {
    if (pending) return;
    if (action === 'analyze' && report) { setReport(null); return; }
    void run(async () => {
      setPending(action);
      setError('');
      try {
        if (action === 'analyze') {
          const result = await request<unknown>('/api/ai/photo/analyze', token, { photoUrl: photo.url });
          setReport(photoReport(result));
        } else {
          let photoId = photo.id ?? photo.photoId;
          if (photoId == null) {
            const data = await request<{ profile: Profile }>('/profile/me', token);
            const saved = data.profile?.photos?.find((p) => p.url === photo.url);
            photoId = saved?.id ?? saved?.photoId;
          }
          if (photoId == null) throw new Error('У фотографии нет ID. Сохраните анкету и откройте её снова.');
          const result = await request<unknown>('/api/ai/photo/enhance', token, { photoId });
          const url = aiText(aiPayload(result), ['newUrl']);
          if (!url) throw new Error('Сервис не вернул улучшенное фото. Исходный снимок сохранён.');
          replace({ ...photo, id: photoId, url });
          setReport(null);
        }
      } catch (e) {
        if (e instanceof BanError || (e instanceof ApiError && [401, 403].includes(e.status))) throw e;
        setError(aiError(e));
      } finally { setPending(null); }
    });
  }
  return (
    <section className="ai-photo ai-stack" aria-label={'Фото ' + position} aria-busy={!!pending}>
      <FitPhoto frame="edit-photo" src={resolvePhotoUrl(photo.url, 'original')} alt={'Фото ' + position} />
      <div className="ai-tools">
        <button type="button" className="pill" disabled={!!pending} aria-expanded={!!report}
          onClick={() => perform('analyze')}>
          {pending === 'analyze' ? <LoaderCircle className="ai-spin" size={15} /> : <Search size={15} />}
          {pending === 'analyze' ? 'Анализ…' : report ? 'Скрыть' : 'Советы ИИ'}
        </button>
        <button type="button" className="pill" disabled={!!pending} onClick={() => perform('enhance')}>
          {pending === 'enhance' ? <LoaderCircle className="ai-spin" size={15} /> : <WandSparkles size={15} />}
          {pending === 'enhance' ? 'Улучшаем…' : 'Улучшить'}
        </button>
      </div>
      {error && <small role="alert">{error}</small>}
      {report && <div className="ai-report" aria-live="polite">
        <div className="ai-line"><b>Разбор фото</b>
          {report.score !== null && <strong>{report.score} / 10</strong>}
        </div>
        {report.fields.map(([label, value]) => <p key={label}><b>{label}</b> {value}</p>)}
        {!!report.tips.length && <><b>Что улучшить</b>
          <ol>{report.tips.map((tip, i) => <li key={i}>{tip}</li>)}</ol></>}
      </div>}
    </section>
  );
}

function CompatibilityBadge({ profile }: { profile: Profile }) {
  const percent = aiNumber(profile.matchPercent, 100) ?? aiNumber(profile.compatibilityScore, 100);
  if (percent === null) return null;
  return <span className="ai-match"><Sparkles size={14} /> Совместимость {percent}%</span>;
}

function stopTracks(stream?: MediaStream) {
  stream?.getTracks().forEach((t) => t.stop());
}
function startRecording(
  stream: MediaStream,
  done: (file: File | null) => void,
) {
  const video = stream.getVideoTracks().length > 0;
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  let failed = false;
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  recorder.onerror = () => {
    failed = true;
  };
  recorder.onstop = () => {
    const type = (recorder.mimeType || chunks[0]?.type || '').split(';')[0];
    const ext = type.includes('mp4')
      ? video
        ? 'mp4'
        : 'm4a'
      : type.includes('ogg')
        ? 'ogg'
        : 'webm';
    done(
      failed || !chunks.length
        ? null
        : new File(
            chunks,
            (video ? 'video' : 'voice') + '-' + Date.now() + '.' + ext,
            { type },
          ),
    );
  };
  recorder.start(1000);
  return recorder;
}
function discardRecording(r: MediaRecorder | null) {
  if (!r) return;
  r.onstop = null;
  if (r.state !== 'inactive') r.stop();
  stopTracks(r.stream);
}

function LiveCamera({
  close,
  take,
  video = false,
}: {
  close: () => void;
  take: (f: File) => void;
  video?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [error, fail] = useState(''),
    [ready, set] = useState(false);

  const [cameras, list] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, select] = useState('');
  const [facingMode, face] = useState('environment');
  const [active, identify] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, record] = useState(false);
  useEffect(() => {
    let alive = true;
    let stream: MediaStream | undefined;
    const element = ref.current!;
    set(false);
    fail('');
    async function open() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: deviceId
            ? { deviceId: { exact: deviceId } }
            : { facingMode: { ideal: facingMode } },
          audio: video,
        });
        if (!alive) return stopTracks(stream);
        const track = stream.getVideoTracks()[0];
        identify(track.getSettings?.().deviceId || deviceId);
        element.srcObject = stream;
        await element.play();
        if (!alive) return;
        if (!navigator.mediaDevices.enumerateDevices) return;
        const devices = await navigator.mediaDevices
          .enumerateDevices()
          .catch(() => []);
        if (alive)
          list(devices.filter((d) => d.kind === 'videoinput' && d.deviceId));
      } catch {
        stopTracks(stream);
        if (alive) {
          set(false);
          fail(
            'Не удалось открыть камеру. Проверьте HTTPS и разрешение на доступ к камере' +
              (video ? ' и микрофону' : '') +
              ' в настройках браузера или Telegram.',
          );
        }
      }
    }
    void open();
    return () => {
      alive = false;
      discardRecording(recorder.current);
      recorder.current = null;
      stopTracks(stream);
      element.srcObject = null;
    };
  }, [deviceId, facingMode, video]);
  function switchCamera() {
    const i = cameras.findIndex((d) => d.deviceId === active);
    if (cameras.length > 1 && !error)
      select(cameras[(i + 1) % cameras.length].deviceId);
    else {
      select('');
      face((f) => (f === 'environment' ? 'user' : 'environment'));
    }
  }
  function shoot() {
    if (recorder.current) {
      if (recorder.current.state !== 'inactive') recorder.current.stop();
      return;
    }
    try {
      recorder.current = startRecording(
        ref.current!.srcObject as MediaStream,
        (file) => {
          recorder.current = null;
          record(false);
          if (!file) return fail('Запись не получилась. Попробуйте ещё раз.');
          take(file);
          close();
        },
      );
      record(true);
    } catch {
      fail('Запись видео недоступна. Выберите видео из галереи.');
    }
  }

  function capture() {
    const v = ref.current!,
      c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext('2d');
    if (!ctx || !c.width || !c.height) return fail('Камера ещё не готова');
    ctx.drawImage(v, 0, 0);
    set(false);
    c.toBlob(
      (blob) => {
        if (!ref.current) return;
        if (!blob) {
          fail('Попробуйте снять ещё раз');
          set(true);
          return;
        }
        take(
          new File([blob], 'photo-' + Date.now() + '.jpg', {
            type: 'image/jpeg',
          }),
        );
        close();
      },
      'image/jpeg',
      0.92,
    );
  }
  return (
    <Sheet title={video ? 'Снять видео' : 'Сделать фото'} close={close}>
      <div className="live">
        <video
          ref={ref}
          autoPlay
          playsInline
          muted
          onCanPlay={() => set(true)}
        />
        {error && <p role="alert">{error}</p>}
        <button
          className="conversation"
          type="button"
          disabled={recording || (!ready && !error)}
          onClick={switchCamera}
        >
          Переключить камеру ·{' '}
          {cameras.find((d) => d.deviceId === active)?.label ||
            (facingMode === 'user' ? 'Фронтальная' : 'Основная')}
        </button>
        <button
          type="button"
          className="primary-btn"
          disabled={!ready}
          onClick={video ? shoot : capture}
        >
          <Camera />
          {video
            ? recording
              ? 'Остановить запись'
              : 'Начать запись'
            : 'Снять'}
        </button>
      </div>
    </Sheet>
  );
}
type AttachmentKind = 'photo' | 'video' | 'voice' | 'gif' | 'sticker';
type Message = {
  id: number;
  senderId: number;
  text?: string;
  type?: AttachmentKind | 'text';
  mediaUrl?: string;
  fileUrl?: string;
  createdAt?: string;
  sentAt?: string;
  readAt?: string | null;
  isRead?: boolean;
};
type PinInfo = {
  pinnedMessage?: Message | null;
  pinnedMessageId?: number | null;
};
type ThreadReply = PinInfo & { messages: Message[] };
function readPin(data: PinInfo, messages: Message[]) {
  if (data.pinnedMessage) return data.pinnedMessage;
  return messages.find((m) => m.id === data.pinnedMessageId) ?? null;
}
type Match = PinInfo & {
  matchId: number;
  partner: Profile | null;
  lastMessage?: Message | string | null;
  lastMessageAt?: string;
  lastMessageSenderId?: number;
  lastMessageRead?: boolean;
};
function timeOf(stamp?: string, relative = false) {
  if (!stamp) return '';
  const d = new Date(stamp);
  if (!Number.isFinite(d.getTime())) return '';
  if (!relative)
    return d.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  const minutes = Math.floor((Date.now() - d.getTime()) / 60000);
  return minutes < 1
    ? 'сейчас'
    : minutes < 60
      ? minutes + ' мин назад'
      : minutes < 1440
        ? Math.floor(minutes / 60) + ' ч назад'
        : Math.floor(minutes / 1440) + ' дн. назад';
}
function Checks({
  message,
  owner,
}: {
  message?: Partial<Message>;
  owner?: number;
}) {
  return owner && message?.senderId === owner ? (
    <span
      className={'checks ' + (message.isRead || message.readAt ? 'read' : '')}
      aria-label={
        message.isRead || message.readAt ? 'Прочитано' : 'Не прочитано'
      }
    >
      ✓✓
    </span>
  ) : null;
}
const kinds = {
  voice: 'Голосовое сообщение',
  photo: 'Фото',
  gif: 'GIF',
  video: 'Видео',
  sticker: 'Стикер',
  text: 'Сообщение',
};
function MessageContent({ m }: { m: Message }) {
  const path = m.mediaUrl || m.fileUrl || '';
  const url = m.type === 'photo' ? resolvePhotoUrl(path, 'card') : mediaUrlForDisplay(path);
  const hasMedia = !!(m.mediaUrl || m.fileUrl) && !!url;
  return (
    <>
      {hasMedia &&
        (m.type === 'voice' ? (
          <Preview src={url} />
        ) : m.type === 'video' ? (
          <video controls playsInline preload="metadata" src={url} />
        ) : (
          <FitPhoto
            frame={m.type === 'sticker' ? 'chat-photo sticker' : 'chat-photo'}
            className={m.type === 'sticker' ? 'sticker' : ''}
            src={url}
            alt={kinds[m.type || 'photo']}
            referrerPolicy="no-referrer"
          />
        ))}
      {m.text ? <ChatText text={m.text} /> : !hasMedia && 'Вложение недоступно'}
    </>
  );
}

type DraftMedia = { file: File; type: AttachmentKind };
function ChatComposer({
  busy,
  warning,
  error,
  send,
  share,
}: {
  busy: boolean;
  warning: string;
  error: (s: string) => void;
  send: (data: FormData | { text: string }, success: () => void) => void;
  share: () => void;
}) {
  const [expanded, toggle] = useState(false);
  const [text, write] = useState('');
  const [attachment, attach] = useState<DraftMedia | null>(null);
  const [url, preview] = useState('');
  const file = useRef<HTMLInputElement>(null),
    kind = useRef<AttachmentKind>('photo');
  const [mode, change] = useState<
    'idle' | 'opening' | 'recording' | 'paused' | 'saving'
  >('idle');
  const current = useRef<MediaRecorder | null>(null);
  const generation = useRef(0);
  const submitVoice = useRef(false);
  useEffect(
    () => () => {
      generation.current++;
      discardRecording(current.current);
    },
    [],
  );
  useEffect(() => {
    if (!attachment) {
      preview('');
      return;
    }
    const src = URL.createObjectURL(attachment.file);
    preview(src);
    return () => URL.revokeObjectURL(src);
  }, [attachment]);
  function cancel() {
    ++generation.current;
    discardRecording(current.current);
    current.current = null;
    change('idle');
    submitVoice.current = false;
  }
  function deliver(media: DraftMedia | null) {
    const caption = media?.type === 'voice' ? '' : text.trim();
    if (!media && !caption) return;
    if (
      /(?:https?:\/\/|www\.|\bt\.me\/|\btelegram\.me\/)/i.test(caption) ||
      caption.startsWith(contactPrefix)
    )
      return error(linkWarning);
    if (!media) return send({ text: caption }, () => write(''));
    const data = new FormData();
    data.set('media', media.file);
    data.set('text', caption);
    data.set('type', media.type);
    send(data, () => {
      attach(null);
      if (media.type !== 'voice') write('');
    });
  }
  async function start() {
    const id = ++generation.current;
    toggle(false);
    error('');
    change('opening');
    submitVoice.current = false;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== generation.current) return stopTracks(stream);
      current.current = startRecording(stream, (f) => {
        stopTracks(stream);
        if (id !== generation.current) return;
        current.current = null;
        change('idle');
        if (!f) return error('Пустая запись. Попробуйте ещё раз.');
        const media: DraftMedia = { file: f, type: 'voice' };
        attach(media);
        if (submitVoice.current) deliver(media);
      });
      change('recording');
    } catch {
      stopTracks(stream);
      if (id !== generation.current) return;
      change('idle');
      error(
        'Микрофон недоступен. Разрешите доступ к микрофону в настройках браузера или Telegram и повторите запись.',
      );
    }
  }
  function pause() {
    const mediaRecorder = current.current;
    if (mediaRecorder?.state === 'recording') {
      mediaRecorder.pause();
      change('paused');
    } else if (mediaRecorder?.state === 'paused') {
      mediaRecorder.resume();
      change('recording');
    }
  }
  return (
    <form autoComplete="off"
      className="write"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        if (mode === 'idle') return deliver(attachment);
        const r = current.current;
        if (r && r.state !== 'inactive') {
          submitVoice.current = true;
          change('saving');
          r.stop();
        }
      }}
    >
      {warning && (
        <div role="alert" className="chat-warning">
          {warning}
        </div>
      )}
      {attachment && url && (
        <div className="pending-media">
          {attachment.type === 'video' ? (
            <video controls playsInline src={url} />
          ) : attachment.type === 'voice' ? (
            <Preview src={url} />
          ) : (
            <FitPhoto frame="draft-photo" src={url} alt="Вложение" />
          )}
          <button
            type="button"
            className="pill"
            disabled={busy}
            aria-label="Удалить вложение"
            onClick={() => attach(null)}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {mode !== 'idle' ? (
        <div className="record-panel">
          <button
            className="pill"
            type="button"
            aria-label="Удалить запись"
            onClick={cancel}
          >
            <Trash2 size={18} />
          </button>
          <span role="status">
            {mode === 'opening'
              ? 'Доступ…'
              : mode === 'saving'
                ? 'Сохранение…'
                : mode === 'paused'
                  ? 'Пауза'
                  : '● Запись'}
          </span>
          {(mode === 'paused' || mode === 'recording') && (
            <button
              type="button"
              className="pill"
              onClick={pause}
              aria-label={mode === 'paused' ? 'Продолжить' : 'Пауза'}
            >
              {mode === 'paused' ? <Play size={18} /> : <Pause size={18} />}
            </button>
          )}
        </div>
      ) : (
        <>
          {!attachment && (
            <fieldset className="attachments" disabled={busy}>
              <input autoComplete="off"
                hidden
                type="file"
                ref={file}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  if (kind.current === 'gif' && f.type !== 'image/gif')
                    return error('Выберите GIF');
                  if (
                    kind.current === 'sticker' &&
                    !['image/png', 'image/webp'].includes(f.type)
                  )
                    return error('Выберите PNG или WebP');
                  if (kind.current === 'photo' && !f.type.startsWith('image/'))
                    return error('Выберите фото');
                  if (kind.current === 'video' && !f.type.startsWith('video/'))
                    return error('Выберите видео');
                  attach({ file: f, type: kind.current });
                  toggle(false);
                  error('');
                }}
              />
              {expanded && (
                <div className="tools">
                  {(['photo', 'video', 'gif', 'sticker'] as const).map((k) => (
                    <button
                      type="button"
                      className="pill"
                      key={k}
                      onClick={() => {
                        kind.current = k;
                        const el = file.current!;
                        el.accept = {
                          photo: 'image/*',
                          video: 'video/*',
                          gif: 'image/gif',
                          sticker: 'image/png,image/webp',
                        }[k];
                        el.click();
                      }}
                    >
                      {kinds[k]}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="pill"
                    onClick={() => {
                      toggle(false);
                      share();
                    }}
                  >
                    <Share2 size={16} />
                    Поделиться моим Telegram
                  </button>
                </div>
              )}

              <button
                type="button"
                className="pill"
                aria-label="Вложения"
                aria-expanded={expanded}
                onClick={() => toggle(!expanded)}
              >
                <Plus size={19} />
              </button>
              <button
                type="button"
                className="pill"
                aria-label="Записать голосовое"
                onClick={start}
              >
                <Mic size={18} />
              </button>
            </fieldset>
          )}
          {attachment?.type === 'voice' ? (
            <span>Голосовое</span>
          ) : (
            <input autoComplete="off"
              name="text"
              disabled={busy}
              value={text}
              onChange={(e) => {
                error('');
                write(e.target.value);
              }}
              aria-label="Сообщение"
              placeholder={
                attachment ? 'Добавить подпись' : 'Напишите сообщение'
              }
            />
          )}
        </>
      )}
      <button
        type="submit"
        className="primary-btn"
        disabled={
          busy ||
          mode === 'opening' ||
          mode === 'saving' ||
          (mode === 'idle' && !attachment && !text.trim())
        }
        aria-label="Отправить"
      >
        <Send size={18} />
      </button>
    </form>
  );
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  token: string,
  body?: object,
  signal?: AbortSignal,
): Promise<T> {
  const url = path.startsWith('/api/') ? path : '/api' + path;
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(body &&
        !(body instanceof FormData) && { 'Content-Type': 'application/json' }),
    },
    body: body instanceof FormData ? body : JSON.stringify(body),
    signal:
      signal && typeof AbortSignal.any === 'function'
        ? AbortSignal.any([signal, AbortSignal.timeout(20000)])
        : AbortSignal.timeout(
            path === '/videos'
              ? 180000
              : body instanceof FormData
                ? 60000
                : 20000,
          ),
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null);
  if (response.status === 403 && data?.isBanned)
    throw new BanError(banReason(data));
  if (response.status === 204) return {} as T;
  if (response.ok && body instanceof FormData && !data) return {} as T;

  if (
    !response.ok ||
    !data ||
    (body &&
      /^\/(swipe|likes|profile)(\/|$)/.test(path) &&
      (data.success === false || data.ok === false))
  ) {
    throw new ApiError(
      response.status,
      data?.error ||
        data?.message ||
        'Проверьте подключение к API (' + response.status + ')',
    );
  }
  return data;
}
type Theme = 'midnight' | 'light' | 'neon' | 'lavender';
const themes: { id: Theme; label: string; note: string }[] = [
  { id: 'midnight', label: 'Midnight', note: 'Тёмный минимализм' },
  { id: 'light', label: 'Light', note: 'Светлый и спокойный' },
  { id: 'neon', label: 'Neon', note: 'Яркий и энергичный' },
  { id: 'lavender', label: 'Lavender', note: 'Мягкий фиолетовый' },
];
type Photo = { id?: EventId; photoId?: EventId; url: string; isAdultOnly?: boolean; isSensitive?: boolean };
type PhotoPolicy = {
  allowed: boolean;
  sensitiveMode: boolean;
  reveal: () => void;
};
function sensitive(photo: Photo) {
  return Boolean(photo.isAdultOnly || photo.isSensitive);
}

type Status = 'unverified' | 'pending' | 'rejected' | 'verified' | 'unknown';
type StatusReply = {
  verificationStatus?: string;
  role?: string;
  isBanned?: boolean;
  banReason?: string;
};
function resolvePhotoUrl(
  url: string | null | undefined,
  size: 'avatar' | 'card' | 'original' = 'card',
): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('/uploads')) return url;
  const base = ((import.meta as any).env?.VITE_R2_PUBLIC_URL || 'https://pub-a443c03b95bb417585b496c56360fcdf.r2.dev').replace(/\/$/, '');
  return `${base}/${url.replace(/^\/+/, '')}_${size}.webp`;
}

function mediaUrlForDisplay(path: string) {
  if (!path) return '';
  if (!path.includes('/') && !path.includes(':'))
    return '/uploads/' + encodeURIComponent(path);
  try {
    const base = window.location.origin;
    const u = new URL(path, base + '/');
    if (u.pathname.startsWith('/uploads/')) return u.pathname + u.search;
    return u.protocol === 'https:' || u.origin === base ? u.href : '';
  } catch {
    return '';
  }
}
function FitPhoto({
  frame = '',
  src,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement> & {
  frame?: string;
  src: string;
}) {
  return (
    <i className={'fit-photo ' + frame}>
      <i
        aria-hidden="true"
        className="bg-cover bg-center blur-xl opacity-40"
        style={{ backgroundImage: 'url(' + JSON.stringify(src) + ')' }}
      />
      <img
        {...props}
        src={src}
        referrerPolicy="no-referrer"
        className={'object-contain ' + (props.className || '')}
      />
    </i>
  );
}
function MyAvatar({
  profile,
  policy,
}: {
  profile: Profile;
  policy: PhotoPolicy;
}) {
  const first = profile.photos?.[0];
  const src = resolvePhotoUrl(first?.url, 'avatar');
  return src ? (
    <FitPhoto
      frame="my-avatar"
      src={src}
      alt=""
      className={first && sensitive(first) && !policy.allowed ? 'obscured' : ''}
    />
  ) : (
    <i className="my-avatar avatar-empty" aria-hidden="true">
      {profile.name.slice(0, 1)}
    </i>
  );
}
function imageFile(file?: File) {
  return (
    file &&
    file.size > 0 &&
    file.type.startsWith('image/') &&
    !file.type.includes('svg')
  );
}

const tags =
  'Музыка,Кино и сериалы,Путешествия,Спорт и фитнес,Кофе и кофейни,Видеоигры,Книги,Искусство,Программирование,Кулинария,Фотография,Домашние животные,Настольные игры,Бег,Психология,Авто и мото,Аниме,Танцы,Йога,Горы и походы,Стендап,Настольный теннис,Велосипед,Мода и стиль,Инвестиции,Изучение языков,Концерты,Кальян,Саморазвитие,Астрология,Дизайн,Театр,Волонтёрство,Плавание,Подкасты,Караоке,Сноуборд,Шахматы'.split(
    ',',
  );
const aliases = new Map([
  ['Кино', 'Кино и сериалы'],
  ['Спорт', 'Спорт и фитнес'],
  ['Кофе', 'Кофе и кофейни'],
  ['Игры', 'Видеоигры'],
  ['Животные', 'Домашние животные'],
  ['Настолки', 'Настольные игры'],
  ['Авто', 'Авто и мото'],
]);
function interests(items: string[] = []) {
  return [
    ...new Set(
      (items ?? [])
        .map((x) => aliases.get(x.trim()) ?? x.trim())
        .filter(Boolean),
    ),
  ];
}
const plurals = new Intl.PluralRules('ru');
function interestCount(n: number) {
  const form = plurals.select(n);
  return (
    n +
    ' ' +
    (form === 'one'
      ? 'общий интерес'
      : form === 'few'
        ? 'общих интереса'
        : 'общих интересов')
  );
}
const contactPrefix = '📱 Мой контакт в Telegram:';
const linkWarning =
  'Ссылки в чате запрещены для вашей безопасности. Используйте кнопку отправки Telegram';
function ChatText({ text }: { text: string }) {
  if (!text.startsWith(contactPrefix)) return <>{text}</>;
  const value = text.slice(contactPrefix.length).trim();
  const user =
    value.match(
      /(?:^|\s)(?:@|https:\/\/t\.me\/)([a-z][a-z0-9_]{0,31})(?=\s|\/?$)/i,
    )?.[1] ?? value.match(/^[a-z][a-z0-9_]{0,31}$/i)?.[0];
  if (!user) return <>{text}</>;
  return (
    <div className="tg-contact">
      <Send size={20} />
      <b>@{user}</b>
      <a
        href={'https://t.me/' + user}
        target="_blank"
        rel="noopener noreferrer"
      >
        Открыть профиль в Telegram
      </a>
    </div>
  );
}
function ChoiceRow({
  title,
  options,
  value,
  select,
  locked = false,
}: {
  title: string;
  options: string[][];
  value: string;
  select: (v: string) => void;
  locked?: boolean;
}) {
  return (
    <div className="choice-row">
      {title && <b>{title}</b>}
      <div
        role="group"
        aria-label={title}
        className="segments"
        style={{
          gridTemplateColumns: 'repeat(' + options.length + ',minmax(0,1fr))',
        }}
      >
        {options.map(([id, label]) => (
          <button
            type="button"
            disabled={locked}
            key={id}
            aria-pressed={value === id}
            onClick={() => select(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {locked && (
        <small className="gender-note">
          <LockKeyhole size={14} />
          Пол можно выбрать только при создании анкеты
        </small>
      )}
    </div>
  );
}

const cities = [
  'Братислава, Словакия',
  'Кошице, Словакия',
  'Прага, Чехия',
  'Вена, Австрия',
  'Варшава, Польша',
  'Киев, Украина',
  'Львов, Украина',
  'Ужгород, Украина',
  'Одесса, Украина',
  'Харьков, Украина',
  'Днепр, Украина',
  'Берлин, Германия',
  'Лондон, Великобритания',
  'Париж, Франция',
  'Bratislava, Slovakia',
  'Kyiv, Ukraine',
  'Київ, Україна',
  'Львів, Україна',
];
type Place = {
  name?: string;
  state?: string;
  country?: string;
  osm_value?: string;
  type?: string;
};
function bounds(age: number) {
  return age < 18
    ? { allowedMin: Math.max(12, age - 2), allowedMax: Math.min(17, age + 3) }
    : { allowedMin: 18, allowedMax: 50 };
}
function cityKey(value?: string | null) {
  const name = value?.split(',')[0].trim().toLowerCase() || '';
  const aliases: Record<string, string> = {
    братислава: 'bratislava',
    киев: 'kyiv',
    київ: 'kyiv',
    львов: 'lviv',
    львів: 'lviv',
    прага: 'praha',
    prague: 'praha',
    вена: 'wien',
    vienna: 'wien',
    варшава: 'warszawa',
    warsaw: 'warszawa',
  };
  return Object.hasOwn(aliases, name) ? aliases[name] : name;
}
function CityField({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [selected, select] = useState(initial);
  const [open, setOpen] = useState(false);
  const [locating, locateBusy] = useState(false);
  const [point, setPoint] = useState('');
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function locate() {
    setOpen(false);
    setOptions([]);
    if (!navigator.geolocation) {
      setHint('Геолокация недоступна. Выберите город вручную.');
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    locateBusy(true);
    setHint('Определяем город…');
    try {
      const { coords } = await new Promise<GeolocationPosition>(
        (resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            timeout: 10000,
            maximumAge: 60000,
          }),
      );
      if (controller.signal.aborted) return;
      const lat = coords.latitude.toFixed(2),
        lon = coords.longitude.toFixed(2);
      const params = new URLSearchParams({
        lat,
        lon,
        format: 'jsonv2',
        zoom: '10',
        addressdetails: '1',
        'accept-language': 'ru',
      });
      const res = await fetch(
        'https://nominatim.openstreetmap.org/reverse?' + params,
        {
          credentials: 'omit',
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(8000),
          ]),
        },
      );
      if (!res.ok) throw Error();
      const { address } = await res.json();
      const city =
        address?.city ||
        address?.town ||
        address?.village ||
        address?.municipality;
      if (!city) throw Error();
      if (controller.signal.aborted) return;
      const label = [city, address.country].filter(Boolean).join(', ');
      setValue(label);
      select(label);
      setPoint(
        JSON.stringify({
          latitude: Number(lat),
          longitude: Number(lon),
          city: label,
        }),
      );
      setHint('');
    } catch {
      if (!controller.signal.aborted)
        setHint(
          'Не удалось определить город. Проверьте разрешение или выберите город вручную.',
        );
    } finally {
      if (!controller.signal.aborted) locateBusy(false);
    }
  }

  const [options, setOptions] = useState<string[]>([]);
  const [hint, setHint] = useState('');
  useEffect(() => {
    const q = value.trim();
    if (!open || q.length < 2 || selected) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const fallback = cities.filter((c) =>
        c.toLowerCase().startsWith(q.toLowerCase()),
      );
      try {
        const params = new URLSearchParams({ q, limit: '12' });
        for (const kind of ['city', 'town', 'village'])
          params.append('osm_tag', 'place:' + kind);
        const response = await fetch(
          'https://photon.komoot.io/api/?' + params,
          {
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(6000),
            ]),
            credentials: 'omit',
          },
        );
        if (!response.ok) throw Error();
        const { features } = (await response.json()) as {
          features: { properties: Place }[];
        };
        const names = features
          .map((f) => f.properties)
          .filter(
            (p) =>
              p.name &&
              p.country &&
              ['city', 'town', 'village'].includes(p.osm_value || p.type || ''),
          )
          .map((p) => [p.name, p.state, p.country].filter(Boolean).join(', '));
        if (controller.signal.aborted) return;
        const results = [...new Set([...names, ...fallback])].slice(0, 8);
        setOptions(results);
        setHint(
          results.length
            ? 'Выберите город из списка'
            : 'Город не найден. Проверьте название.',
        );
      } catch {
        if (controller.signal.aborted) return;
        setOptions(fallback);
        setHint(
          'Поиск недоступен. Доступны только города из резервного списка.',
        );
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, selected, open]);
  return (
    <div className="fields">
      <input autoComplete="off" type="hidden" name="_point" value={point} />
      <div
        style={{ position: 'relative' }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
      >
        <label className="profile-field">
          <span className="text-xs font-medium uppercase tracking-wider opacity-70">
            Город
          </span>

          <input autoComplete="off"
            required
            name="city"
            placeholder="Начните вводить город"
            readOnly={locating}
            onFocus={() => {
              if (!selected && value.trim().length >= 2) setOpen(true);
            }}
            value={value}
            ref={(el) => {
              el?.setCustomValidity(
                !locating && selected && selected === value
                  ? ''
                  : 'Выберите город из подсказок',
              );
            }}
            onChange={(e) => {
              setOpen(true);
              setPoint('');
              setValue(e.target.value);
              select('');
              setOptions([]);
              setHint(e.target.value.trim().length >= 2 ? 'Поиск…' : '');
            }}
          />
        </label>
        {open && options.length > 0 && (
          <div className="city-results">
            {options.map((c) => (
              <button
                type="button"
                className="conversation"
                key={c}
                onClick={() => {
                  setOpen(false);
                  setHint('');
                  select(c);
                  setValue(c);
                  setOptions([]);
                }}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
      <small className="city-hint" aria-live="polite">
        {hint || (!selected ? 'Введите две буквы и выберите город' : null)}
      </small>

      <button
        type="button"
        className="conversation geo"
        disabled={locating}
        onClick={locate}
      >
        <Navigation size={17} />
        Определить мою геопозицию
      </button>
      <small className="muted">
        {' '}
        <a
          style={{ color: 'var(--accent)' }}
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          {' '}
          © OpenStreetMap contributors{' '}
        </a>
      </small>
    </div>
  );
}
function visiblePhotos(profile: Profile, age: number) {
  return (profile.photos || []).filter(
    (p) =>
      p &&
      typeof p.url === 'string' &&
      !!p.url.trim() &&
      !!resolvePhotoUrl(p.url, 'original') &&
      (!sensitive(p) || age >= 18),
  );
}
function ExpandPhoto({ url, alt }: { url: string; alt: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="expand-photo"
        aria-label="Открыть фото на весь экран"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <Maximize2 size={19} />
      </button>
      <dialog
        ref={dialog}
        className="full-photo"
        aria-label={alt}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          event.stopPropagation();
          dialog.current?.close();
        }}
      >
        <button type="button" className="expand-photo" aria-label="Закрыть фото">
          <X size={22} />
        </button>
        {open && (
          <img src={resolvePhotoUrl(url, 'original')} alt={alt} referrerPolicy="no-referrer" />
        )}
      </dialog>
    </>
  );
}

function SlideInfo({ profile: p, index, count }: {
  profile: Profile;
  index: number;
  count: number;
}) {
  const track = p.mediaFavorites?.find((item) => mediaGroup(item.source) === mediaGroup('spotify'));
  const km = p.distanceKm ?? p.distance;
  const place = [p.city, count > 1 && km != null && km !== ''
    ? (typeof km === 'number' || /^\d+([.,]\d+)?$/.test(km) ? km + ' км' : km) : null]
    .filter(Boolean).join(' · ');
  const goal = p.relationshipGoal || p.searchPurpose;
  const tags = interests(p.interests);
  const facts = [
    p.work, p.education, p.height && p.height + ' см', p.languages?.join(', '),
    p.smoking && 'Курение · ' + p.smoking, p.alcohol && 'Алкоголь · ' + p.alcohol,
  ].filter(Boolean);
  let body: React.ReactNode = (
    <>
      <strong className="photo-name">{p.name}, {p.age}</strong>
      {place && <span className="photo-place"><MapPin size={14} />{place}</span>}
    </>
  );
  if (count >= 2 && index === 1 && (p.bio?.trim() || track)) {
    body = <>
      {p.bio && <p className="photo-bio">{p.bio}</p>}
      {track && <MediaCard item={track} compact />}
    </>;
  } else if (count >= 2 && index === 2 && (tags.length || goal)) {
    body = <>
      {goal && <strong>{goal}</strong>}
      <div className="photo-tags">{tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
    </>;
  } else if (count >= 2 && index >= 3 && facts.length) {
    body = <div className="photo-tags">{facts.map((fact, i) => <span key={i}>{fact}</span>)}</div>;
  }
  return (
    <div className="slide-info" onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}>
      {body}
    </div>
  );
}

function Gallery({
  expandable = false,
  profile,
  age,
  policy,
}: {
  expandable?: boolean;
  profile: Profile;
  age: number;
  policy: PhotoPolicy;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [slide, indexSlide] = useState(0);
  function step(direction: number) {
    const el = strip.current;
    if (!el) return;
    const next = Math.round(el.scrollLeft / el.clientWidth) + direction;
    el.scrollTo({
      left: ((next + photos.length) % photos.length) * el.clientWidth,
      behavior: 'smooth',
    });
  }
  const [failed, fail] = useState<string[]>([]);

  const photos = visiblePhotos(profile, age).filter(
    (p) => !failed.includes(p.url),
  );
  const active = Math.max(0, Math.min(slide, photos.length - 1));
  return photos.length ? (
    <div className="gallery-frame">
      <div className="indicators">
        {photos.map((p, i) => (
          <i
            key={p.url + i}
            className={i === active ? 'lit' : ''}
          />
        ))}
      </div>
      <div
        ref={strip}
        className="slides"
        onScroll={(e) => {
          const el = e.currentTarget;
          indexSlide(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        style={{
          display: 'flex',
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
        }}
        onTouchStart={(e) => {
          if (photos.length > 1) e.stopPropagation();
        }}
        onTouchEnd={(e) => {
          if (photos.length > 1) e.stopPropagation();
        }}
      >
        {photos.map((p, i) => {
          const covered =
            age >= 18 &&
            !policy.allowed &&
            (sensitive(p) || policy.sensitiveMode);
          return (
            <div key={p.url + i} className="photo-slide">
              <FitPhoto
                onClick={(e) => {
                  if (
                    photos.length < 2 ||
                    !e.currentTarget.closest('.portrait')
                  )
                    return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  step(e.clientX - rect.left < rect.width / 2 ? -1 : 1);
                }}
                className={covered ? 'obscured' : ''}
                src={resolvePhotoUrl(p.url, 'original')}
                referrerPolicy="no-referrer"
                alt={covered ? 'Скрытое фото' : profile.name}
                onError={() => fail((old) => [...old, p.url])}
              />
              {expandable && !covered && <ExpandPhoto url={p.url} alt={profile.name} />}
              {covered && (
                <button
                  type="button"
                  className="glass-cover"
                  onTouchStart={(e) => e.stopPropagation()}
                  onClick={policy.reveal}
                >
                  <EyeOff size={28} />
                  <span>Контент 18+ • Нажмите, чтобы посмотреть</span>
                  <strong>
                    <Eye size={17} /> Показать
                  </strong>
                </button>
              )}
            </div>
          );
        })}
      </div>
      <SlideInfo profile={profile} index={active} count={photos.length} />
      {photos.length > 1 && (
        <>
          <button
            type="button"
            className="slide-arrow prev"
            aria-label="Предыдущее фото"
            onClick={() => step(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="slide-arrow next"
            aria-label="Следующее фото"
            onClick={() => step(1)}
          >
            ›
          </button>
        </>
      )}
    </div>
  ) : (
    <div
      className="profile-art"
      style={{
        background: 'linear-gradient(145deg,#e7a5bd,#8063a8 58%,#323b69)',
      }}
    >
      <div className="avatar-letter">{profile.name.slice(0, 1)}</div>
      <SlideInfo profile={profile} index={0} count={0} />
    </div>
  );
}
const documentOptions = [
  ['passport', 'Паспорт', BookUser],
  ['driver_license', 'Водительские права', Car],
  ['residence_permit', 'ВНЖ', IdCard],
  ['student_id', 'Студенческий', GraduationCap],
] as const;

function Presentation() {
  return (
    <aside className="presentation">
      <div className="brand">
        <span className="brand-mark">v</span>vibe
      </div>
      <h2>
        Новые люди.
        <br />
        <span>Ваш вайб.</span>
      </h2>
      <ul>
        <li>
          <ShieldCheck />
          100% проверенные анкеты
        </li>
        <li>
          <MapPin />
          Умный подбор рядом с вами
        </li>
        <li>
          <Send />
          Единый аккаунт на сайте и в Telegram
        </li>
      </ul>
    </aside>
  );
}

function PhotoPicker({
  file,
  onChange,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const [camera, setCamera] = useState(false);
  const gallery = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!file) {
      setUrl('');
      return;
    }
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  const [dragging, drag] = useState(false);
  function pick(input: HTMLInputElement) {
    accept(input.files?.[0]);
    input.value = '';
  }
  function accept(next?: File) {
    if (!next) return;
    if (!imageFile(next)) {
      setError('Выберите изображение.');
      return;
    }
    setError('');
    setUrl('');
    onChange(next);
  }
  return (
    <div
      className={'picker' + (dragging ? ' dragging' : '')}
      onDragOver={(e) => {
        e.preventDefault();
        if (!e.currentTarget.closest('fieldset:disabled')) drag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          drag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        drag(false);
        if (!e.currentTarget.closest('fieldset:disabled'))
          accept(e.dataTransfer.files[0]);
      }}
    >
      {dragging && (
        <strong className="drop-hint">Отпустите файл, чтобы загрузить</strong>
      )}
      {camera && <LiveCamera close={() => setCamera(false)} take={accept} />}
      <input autoComplete="off"
        hidden
        className="hidden"
        ref={gallery}
        type="file"
        accept="image/*"
        onChange={(e) => pick(e.currentTarget)}
      />
      {file && (
        <figure>
          {url && (
            <FitPhoto
              frame="preview-photo"
              src={url}
              alt="Предпросмотр снимка"
              onError={() =>
                setError(
                  'Браузер не может показать снимок. Попробуйте JPEG или PNG.',
                )
              }
            />
          )}
          <figcaption>
            <span title={file.name}>{file.name}</span>
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setError('');
              }}
            >
              <Trash2 size={15} />
              Удалить
            </button>
          </figcaption>
        </figure>
      )}
      <div className="choices sources">
        <button type="button" onClick={() => setCamera(true)}>
          <Camera />
          {file ? 'Переснять' : 'Сделать фото'}
        </button>
        <button type="button" onClick={() => gallery.current?.click()}>
          <Upload />
          Загрузить из галереи
        </button>
      </div>
      <small className="file-tip">
        Нажмите для выбора или перетащите файл сюда
      </small>{' '}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}

const page = new URL(window.location.href);
if (page.searchParams.has('verifyToken')) {
  page.searchParams.delete('verifyToken');
  history.replaceState(
    history.state,
    '',
    page.pathname + page.search + page.hash,
  );
}
const reasons = [
  'Фейковая анкета',
  'Непристойное фото',
  'Оскорбления / спам',
  'Нарушение возрастных правил',
  'Другое',
];
type Target = { targetUserId: number; messageId?: number };
type Review = {
  userId: number;
  name?: string;
  age?: number;
  profile?: Profile;
  user?: { profile?: Profile };
  documentType: string;
  ocrScore?: number;
  front?: string;
  back?: string;
  frontFilename?: string;
  backFilename?: string;
  frontPath?: string;
  backPath?: string;
};
type ReviewMessage = Message & {
  recipientId?: number;
  receiverId?: number;
  toUserId?: number;
  matchId?: EventId;
  chatId?: EventId;
};
type Complaint = Target & {
  reporterId?: number;
  reporterUserId?: number;
  authorId?: number;
  fromUserId?: number;
  reporter?: { id?: number; userId?: number };
  matchId?: EventId;
  chatId?: EventId;
  targetProfile?: Profile;
  chatHistory?: ReviewMessage[];
  id: number;
  targetName?: string;
  targetUser?: { profile?: Profile };
  reason: string;
  details?: string;
};
function complaintMessages(report: Complaint) {
  const author = Number(
    report.reporterUserId ??
      report.reporterId ??
      report.authorId ??
      report.fromUserId ??
      report.reporter?.userId ??
      report.reporter?.id,
  );
  const target = Number(report.targetUserId);
  if (
    !author ||
    !target ||
    author === target ||
    !Array.isArray(report.chatHistory)
  )
    return [];
  return report.chatHistory.filter((m) => {
    if (!m) return false;
    const sender = Number(m.senderId);
    if (sender !== author && sender !== target) return false;
    const peer = sender === author ? target : author;
    const recipients = [m.receiverId, m.recipientId, m.toUserId].filter(
      (id) => id != null,
    );
    if (recipients.some((id) => Number(id) !== peer)) return false;
    let matched = false;
    for (const key of ['chatId', 'matchId'] as const) {
      if (report[key] == null || m[key] == null) continue;
      if (String(report[key]) !== String(m[key])) return false;
      matched = true;
    }
    return matched || recipients.length > 0;
  });
}
function Dossier({
  report,
  age,
  policy,
}: {
  report: Complaint;
  age: number;
  policy: PhotoPolicy;
}) {
  const [open, setOpen] = useState(false);
  const target = report.targetProfile ?? report.targetUser?.profile;
  const profile =
    target &&
    (target.userId == null ||
      Number(target.userId) === Number(report.targetUserId))
      ? target
      : null;
  const history = open ? complaintMessages(report) : [];
  const flagged = (m: Message) =>
    report.messageId != null && String(m.id) === String(report.messageId);
  return (
    <>
      <button
        type="button"
        className="conversation"
        onClick={() => setOpen(true)}
      >
        Открыть досье и переписку
      </button>
      {open && (
        <Sheet title={'Жалоба №' + report.id} close={() => setOpen(false)}>
          <div className="dossier">
            {profile ? (
              <>
                <h2>
                  {profile.name}, {profile.age}
                </h2>
                {profile.city && <b>{profile.city}</b>}
                {visiblePhotos(profile, age).map((photo, i) => {
                  const hidden =
                    !policy.allowed &&
                    (sensitive(photo) || policy.sensitiveMode);
                  return (
                    <div key={photo.url + i} style={{ position: 'relative' }}>
                      <FitPhoto
                        frame="dossier-photo"
                        loading="lazy"
                        src={resolvePhotoUrl(photo.url, 'original')}
                        alt={'Фото ' + (i + 1)}
                        className={hidden ? 'obscured' : ''}
                      />
                      {!hidden && <ExpandPhoto url={photo.url} alt={'Фото ' + (i + 1)} />}
                      {hidden && (
                        <button
                          className="glass-cover"
                          type="button"
                          onClick={policy.reveal}
                        >
                          Показать фото
                        </button>
                      )}
                    </div>
                  );
                })}
                <p className="bio">{profile.bio || 'Без описания'}</p>
                <div className="tags">
                  {interests(profile.interests || []).map((x) => (
                    <span key={x}>{x}</span>
                  ))}
                </div>
                <Details profile={profile} />
              </>
            ) : (
              <p>Профиль недоступен.</p>
            )}
            <h2>Переписка по жалобе</h2>
            {!Array.isArray(report.chatHistory) ? (
              <p>История не предоставлена.</p>
            ) : !report.chatHistory.length ? (
              <p>Нет сообщений.</p>
            ) : (
              history.length !== report.chatHistory.length && (
                <p>
                  Часть сообщений скрыта. Не удалось подтвердить участников
                  диалога.
                </p>
              )
            )}
            {report.messageId != null && !history.some(flagged) && (
              <small>Сообщение из жалобы недоступно.</small>
            )}
            {history.map((m) => (
              <article
                key={m.id}
                className={'dossier-message' + (flagged(m) ? ' flagged' : '')}
              >
                {flagged(m) && <strong>Сообщение из жалобы</strong>}
                <div>
                  <b>
                    {Number(m.senderId) === Number(report.targetUserId)
                      ? profile?.name || 'Пользователь'
                      : 'Автор жалобы'}
                  </b>{' '}
                  <small>{timeOf(m.createdAt || m.sentAt)}</small>
                </div>
                <MessageContent m={m} />
              </article>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}
type Dashboard = {
  openReports?: Complaint[];
  pendingVerifications?: Review[];
  verifications?: Review[];
  pending?: Review[];
  reports: Complaint[];
};
class BanError extends Error {}
function banReason(data: {
  banReason?: string;
  reason?: string;
  message?: string;
  error?: string;
}) {
  return String(
    data.banReason ||
      data.reason ||
      data.message ||
      data.error ||
      'Причина не указана',
  );
}
function PhoneLink() {
  const local = ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(
    location.hostname,
  );
  const link = location.origin + location.pathname + '?verify=1';
  const [failed, fail] = useState(false);
  return (
    <section className="phone-link">
      <b>Отсканируйте QR-код телефоном</b>
      {local ? (
        <p>
          Откройте сайт на ПК по его Wi-Fi адресу вместо localhost. Тогда
          появится QR-код для телефона.
        </p>
      ) : (
        <>
          {!failed && (
            <img
              width="188"
              height="188"
              referrerPolicy="no-referrer"
              alt="QR-код для перехода к проверке"
              onError={() => fail(true)}
              src={
                'https://api.qrserver.com/v1/create-qr-code/?size=300x300&qzone=4&data=' +
                encodeURIComponent(link)
              }
            />
          )}
          <small>
            Откройте адрес в той же сети и войдите в тот же аккаунт. После
            отправки нажмите «Проверить статус» на ПК.
          </small>
          <small>{link}</small>
        </>
      )}
    </section>
  );
}
function ReportDialog({
  close,
  send,
  busy,
  error,
}: {
  close: () => void;
  send: (reason: string, details: string) => void;
  busy: boolean;
  error: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, selectReason] = useState(reasons[0]);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="panel report-box"
      ref={ref}
      aria-label="Пожаловаться"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form autoComplete="off"
        className="fields"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          send(reason, String(f.get('details')).trim());
        }}
      >
        <h2>Пожаловаться</h2>
        <div className="reason-list">
          {reasons.map((r) => (
            <button
              type="button"
              className="pill"
              aria-pressed={reason === r}
              key={r}
              onClick={() => selectReason(r)}
            >
              {r}
              {reason === r && <span>✓</span>}
            </button>
          ))}
        </div>

        <label>
          Комментарий
          <textarea autoComplete="off"
            className="resize-none"
            name="details"
            rows={3}
            maxLength={1500}
          />
        </label>
        {error && <small role="alert">{error}</small>}
        <button disabled={busy} className="primary-btn">
          Отправить жалобу
        </button>
        <button
          disabled={busy}
          type="button"
          className="text-btn"
          onClick={close}
        >
          Отмена
        </button>
      </form>
    </dialog>
  );
}
function AdminDoc({
  filename,
  label,
  token,
  onDenied,
}: {
  filename?: string;
  label: string;
  token: string;
  onDenied: (error: Error) => void;
}) {
  const [url, setUrl] = useState('');
  const [failed, fail] = useState(false);
  const denial = useRef(onDenied);
  denial.current = onDenied;
  useEffect(() => {
    const ctrl = new AbortController();
    let objectUrl = '';
    const name = filename?.split(/[\\/]/).pop();
    setUrl('');
    fail(false);
    if (!name || name === '.' || name === '..') return;
    async function load() {
      try {
        const res = await fetch(
          '/api/admin/docs/' + encodeURIComponent(name!),
          {
            headers: { Authorization: 'Bearer ' + token },
            cache: 'no-store',
            redirect: 'error',
            signal: ctrl.signal,
          },
        );
        if (!res.ok) {
          const info = await res.json().catch(() => null);
          if (
            !ctrl.signal.aborted &&
            (res.status === 401 || res.status === 403)
          )
            denial.current(
              info?.isBanned
                ? new BanError(banReason(info))
                : new ApiError(res.status, 'Нет доступа к документам'),
            );
          throw Error();
        }
        const blob = await res.blob();
        if (ctrl.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } catch {
        if (!ctrl.signal.aborted) fail(true);
      }
    }
    void load();
    return () => {
      ctrl.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [filename, token]);
  return (
    <div>
      <small>{label}</small>
      {!filename ? (
        ' · Нет файла'
      ) : failed ? (
        ' · Ошибка загрузки'
      ) : url ? (
        <img
          className="doc-image"
          alt={label}
          src={url}
          onError={() => fail(true)}
        />
      ) : (
        ' · Загрузка…'
      )}
    </div>
  );
}
type Author = Partial<Profile> & {
  id?: number;
  avatarUrl?: string;
  profile?: Partial<Profile>;
};
type Clip = {
  id: number;
  userId?: number;
  authorId?: number;
  authorName?: string;
  authorAvatar?: string;
  authorAge?: number;
  authorCity?: string;
  url?: string;
  videoUrl?: string;
  filename?: string;
  description?: string;
  author?: Author;
  profile?: Author;
  user?: Author;
  isAdultOnly?: boolean;
};
type PublicProfile = { profile: Profile; videos: Clip[] };
function clipURL(c: Clip) {
  const value = c.url || c.videoUrl || c.filename || '';
  if (!value) return '';
  const local = value.replace(
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/uploads\//,
    '/uploads/',
  );
  if (local.startsWith('/uploads/')) return local;
  if (local.startsWith('uploads/')) return '/' + local;
  if (!local.includes('/')) return '/uploads/' + encodeURIComponent(local);
  return mediaUrlForDisplay(local);
}
function Identity({
  person,
  open,
  age,
  policy,
  details = false,
}: {
  person: Author;
  open: () => void;
  age: number;
  policy: PhotoPolicy;
  details?: boolean;
}) {
  const safe = (person.photos || []).find(
    (p) =>
      p.url &&
      (!sensitive(p) || (age >= 18 && policy.allowed)) &&
      (!policy.sensitiveMode || policy.allowed),
  );
  const url =
    safe?.url ||
    (!person.photos?.length && !policy.sensitiveMode
      ? person.avatarUrl
      : undefined);
  const avatar = resolvePhotoUrl(url, 'avatar');
  const name = person.name || 'Профиль';
  return (
    <button type="button" className="identity" onClick={open}>
      <span>
        {avatar ? (
          <FitPhoto frame="round-photo" src={avatar} alt="" />
        ) : (
          name.slice(0, 1)
        )}
      </span>
      <b>
        {name}
        {details && person.age ? ', ' + person.age : ''}
        {details && person.city && (
          <small>
            <MapPin size={13} />
            <em>{person.city.split(',')[0].trim()}</em>
          </small>
        )}
      </b>
    </button>
  );
}
function Reel({
  clip,
  active,
  open,
  age,
  policy,
}: {
  clip: Clip;
  active: boolean;
  open: (id: number) => void;
  age: number;
  policy: PhotoPolicy;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const [muted, mute] = useState(true);
  const [failed, fail] = useState(false);
  const [paused, setPaused] = useState(true);
  const manualPause = useRef(false);
  function togglePlayback() {
    const el = player.current;
    if (!active || !el) return;
    if (el.paused) {
      manualPause.current = false;
      void el.play().catch(() => setPaused(true));
    } else {
      manualPause.current = true;
      el.pause();
    }
  }
  const user = clip.author ?? clip.user ?? clip.profile ?? {};
  const person = {
    ...user,
    ...clip.profile,
    ...user.profile,
    name:
      user.profile?.name ?? clip.profile?.name ?? user.name ?? clip.authorName,
    age: user.profile?.age ?? clip.profile?.age ?? user.age ?? clip.authorAge,
    city:
      user.profile?.city ?? clip.profile?.city ?? user.city ?? clip.authorCity,
    avatarUrl: user.avatarUrl ?? clip.authorAvatar,
  };
  const id = clip.userId ?? clip.authorId ?? person.userId ?? user.id;
  const gated = !!clip.isAdultOnly && !policy.allowed;
  useEffect(() => {
    const v = player.current;
    if (!v) return;
    function sync() {
      if (active && !document.hidden && !gated && !manualPause.current) {
        void v!.play().catch(() => {});
      } else {
        v!.pause();
        v!.muted = true;
        mute(true);
      }
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      v.pause();
    };
  }, [active, gated, clip]);
  function sound() {
    const v = player.current;
    if (!v || !active) return;
    manualPause.current = false;
    v.muted = !v.muted;

    mute(v.muted);
    if (v.paused)
      void v.play().catch(() => {
        v.muted = true;
        mute(true);
      });
  }
  return (
    <article
      className="reel"
      ref={(node) => {
        if (node) node.inert = !active;
      }}
      aria-hidden={!active}
    >
      <video
        ref={player}
        src={clipURL(clip)}
        autoPlay={active && !gated}
        loop
        muted={muted}
        playsInline
        preload={active ? 'auto' : 'metadata'}
        onClick={sound}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onError={() => fail(true)}
      />
      {failed && <p className="unplayable">Не удалось воспроизвести видео</p>}
      <div className="caption">
        {id && (
          <Identity
            details
            person={person}
            age={age}
            policy={policy}
            open={() => open(id)}
          />
        )}
        {clip.description && <p>{clip.description}</p>}
      </div>
      <div className="reel-tools">
        <button
          type="button"
          aria-label={paused ? 'Воспроизвести' : 'Пауза'}
          onClick={togglePlayback}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button
          aria-pressed={!muted}
          type="button"
          className="sound"
          onClick={sound}
          aria-label={muted ? 'Включить звук' : 'Выключить звук'}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
      </div>
      {gated && (
        <button className="glass-cover" onClick={policy.reveal}>
          Контент 18+ · Показать
        </button>
      )}
    </article>
  );
}
function Sheet({
  title,
  close,
  children,
  locked = false,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="people-sheet"
      ref={ref}
      aria-label={title || 'Анкета'}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) close();
      }}
    >
      <header>
        {title && <b>{title}</b>}
        <button
          type="button"
          disabled={locked}
          className="icon-btn"
          aria-label="Закрыть"
          onClick={close}
        >
          <X size={19} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
function Composer({
  send,
  busy,
  error,
}: {
  send: (data: FormData) => void;
  busy: boolean;
  error: string;
}) {
  const [file, pick] = useState<File | null>(null);
  const [camera, setCamera] = useState(false);
  const preview = useRef<HTMLVideoElement>(null);
  const [invalid, warn] = useState('');
  const [dragging, drag] = useState(false);
  function chooseVideo(f?: File) {
    if (!f || busy) return;
    if (
      f.type
        ? !f.type.startsWith('video/')
        : !/[.](mp4|mov|webm|m4v|avi|mkv|3gp)$/i.test(f.name)
    ) {
      warn('Выберите видео');
      return;
    }
    warn('');
    pick(f);
  }
  useEffect(() => {
    if (!file || !preview.current) return;
    const url = URL.createObjectURL(file);
    preview.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <form autoComplete="off"
      noValidate
      className="fields compose"
      onSubmit={(e) => {
        e.preventDefault();
        if (!file || busy) return;
        preview.current?.pause();
        const data = new FormData(e.currentTarget);
        data.set('video', file);
        send(data);
      }}
    >
      <div
        className={'picker' + (dragging ? ' dragging' : '')}
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) drag(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            drag(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          drag(false);
          chooseVideo(e.dataTransfer.files[0]);
        }}
      >
        {dragging && (
          <strong className="drop-hint">Отпустите файл, чтобы загрузить</strong>
        )}
        <div className="choices sources">
          {['Снять видео', 'Из галереи'].map((label, i) => (
            <button
              type="button"
              key={label}
              disabled={busy}
              onClick={(e) =>
                i
                  ? e.currentTarget.querySelector('input')?.click()
                  : setCamera(true)
              }
            >
              {i ? <Upload /> : <Camera />}
              {label}
              <input autoComplete="off"
                hidden
                type="file"
                accept="video/*"

                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  chooseVideo(f);
                }}
              />
            </button>
          ))}
        </div>
        {camera && (
          <LiveCamera video close={() => setCamera(false)} take={chooseVideo} />
        )}
        {file && (
          <>
            <video ref={preview} controls playsInline />
            <small>{file.name}</small>
          </>
        )}
        <small className="file-tip">
          Нажмите для выбора или перетащите файл сюда
        </small>
      </div>
      <label>
        Описание
        <textarea autoComplete="off"
          className="resize-none"
          name="description"
          rows={3}
          placeholder="О чём это видео?"
          disabled={busy}
        />
      </label>
      {(invalid || error) && <p role="alert">{invalid || error}</p>}
      <button className="primary-btn" disabled={busy || !file}>
        {busy ? 'Загружаем…' : 'Опубликовать'}
      </button>
    </form>
  );
}
type EventId = number | string;
type PollReply = {
  role?: string;
  unreadLikesCount: number;
  unreadMessagesCount: number;
  latestLikeId?: EventId | null;
  latestMessageId?: EventId | null;
};
type AlertItem = { tab: 'likes' | 'chats'; id: EventId };
type LikeRow = Author & {
  isMatch?: boolean;
  matched?: boolean;
  isMatched?: boolean;
  matchId?: EventId | null;
  isMutual?: boolean;
  profile?: Author;
  swipeId?: EventId;
  fromUserId?: number;
  toUserId?: number;
  user?: Author;
  fromUser?: Author;
  toUser?: Author;
};
type LikesReply = {
  incomingLikes?: LikeRow[];
  outgoingLikes?: LikeRow[];
  incoming?: LikeRow[];
  outgoing?: LikeRow[];
  received?: LikeRow[];
  sent?: LikeRow[];
  receivedLikes?: LikeRow[];
  sentLikes?: LikeRow[];
  likedMe?: LikeRow[];
  myLikes?: LikeRow[];
};
function parseLikes(data: LikesReply) {
  const incoming =
    data.incoming ??
    data.incomingLikes ??
    data.received ??
    data.receivedLikes ??
    data.likedMe;
  const outgoing =
    data.outgoing ??
    data.outgoingLikes ??
    data.sent ??
    data.sentLikes ??
    data.myLikes;
  if (!Array.isArray(incoming) || !Array.isArray(outgoing))
    throw new ApiError(502, 'Не удалось прочитать список симпатий.');
  return { incoming, outgoing };
}
function RefreshButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="primary-btn refresh-btn" onClick={onClick}>
      Обновить
    </button>
  );
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem('vibe-theme') as Theme) || 'midnight',
  );
  function changeTheme(value: Theme) {
    setTheme(value);
    localStorage.setItem('vibe-theme', value);
  }
  const [initData] = useState(() => WebApp.initData || '');
  const telegram = initData.trim().length > 0;
  const [token, setToken] = useState(() =>
    telegram ? '' : localStorage.getItem('vibe_token') || '',
  );
  const [gender, setGender] = useState('');
  const [lookingFor, setLookingFor] = useState('all');
  const [chatError, setChatError] = useState('');
  const initialized = useRef(false);
  const [register, setRegister] = useState(false);
  const [me, setMe] = useState<Profile | null>(null);
  const hasProfile = me !== null;
  const [consent, setConsent] = useState<number | null>(null);
  const consentKey = me ? 'vibe_allow_adult_photos:' + me.userId : null;
  useEffect(() => {
    setConsent(null);
    if (!consentKey || !me || me.age < 18) return;
    try {
      if (localStorage.getItem(consentKey) === 'true') setConsent(me.userId);
    } catch {}
  }, [consentKey, me?.age]);

  const [tab, setTab] = useState('start');
  const [feed, setFeed] = useState<Profile[]>([]);

  const [overview, setOverview] = useState<Clip[]>([]);
  const [activeClip, setActiveClip] = useState(0);
  const [uploading, compose] = useState(false);
  const [guest, setGuest] = useState<PublicProfile | null>(null);
  const [watch, setWatch] = useState<Clip | null>(null);
  const reelList = useRef<HTMLDivElement>(null);
  function playable(items: Clip[]) {
    return items.filter(
      (c) => clipURL(c) && (!c.isAdultOnly || (me?.age ?? 0) >= 18),
    );
  }
  async function loadOverview() {
    setTab('overview');
    const data = await request<{ videos: Clip[] }>('/videos/feed', token);
    if (!Array.isArray(data.videos))
      throw new ApiError(500, 'Не удалось получить видео');
    setOverview(playable(data.videos));
    setActiveClip(0);
    if (reelList.current) reelList.current.scrollTop = 0;
  }
  function showPerson(id: number) {
    if (!id || !verified) return;
    void run(async () => {
      const data = await request<{
        profile: Profile & { videos?: Clip[] };
        videos?: Clip[];
      }>('/users/' + id + '/profile', token);
      if (!data.profile) throw new ApiError(404, 'Профиль недоступен');
      setGuest({
        profile: { ...data.profile, userId: id },
        videos: playable(data.videos ?? data.profile.videos ?? []),
      });
    });
  }
  function publish(data: FormData) {
    void run(async () => {
      await request('/videos', token, data);
      compose(false);
      await loadOverview();
      setNotice('Видео опубликовано');
    });
  }

  function validate(form: HTMLFormElement) {
    const ageInput = form.querySelector<HTMLInputElement>('input[name="age"]');
    if (ageInput) {
      const years = Number(ageInput.value);
      ageInput.setCustomValidity(
        years >= 12 && years <= 50 ? '' : 'Укажите целое число от 12 до 50 лет.',
      );
    }
    const invalid = form.querySelector<HTMLInputElement | HTMLSelectElement>(
      'input:invalid,select:invalid,textarea:invalid',
    );
    if (!invalid) return true;
    const errors: Record<string, string> = {
      height: 'Укажите рост в сантиметрах от 140 до 220.',
      age: 'Укажите целое число от 12 до 50 лет.',
      name: 'Укажите имя.',
      city: 'Выберите город из подсказок или определите геопозицию.',
      gender: 'Выберите пол.',
      lookingFor: 'Укажи, кого ищешь.',
      email: 'Введите корректный адрес электронной почты.',
      password: register
        ? 'Нужно минимум 6 символов в пароле.'
        : 'Введите пароль.',
      text: 'Напишите сообщение.',
    };
    setNotice(
      errors[invalid.name] || 'Укажите корректную HTTPS-ссылку на фото.',
    );
    invalid.focus();
    return false;
  }

  const [matches, setMatches] = useState<Match[]>([]);
  const [chat, setChat] = useState<Match | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (notice !== 'Изменения сохранены') return;
    const timer = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preferredMusic, setPreferredMusic] = useState<MusicPreference>(readMusicPreference);
  function chooseMusic(service: MusicPreference) {
    setPreferredMusic(service);
    try {
      localStorage.setItem(musicPreferenceKey, service);
    } catch {
      setNotice('Выбор музыкального сервиса сохранён только до перезагрузки.');
    }
  }
  const [showPassword, reveal] = useState(false);
  const [filters, toggleFilters] = useState(false);
  const [chosen, choose] = useState<string[]>([]);
  const [age, setAge] = useState('');

  const [status, setStatus] = useState<Status>('unknown');
  const verified = status === 'verified';
  const photoPolicy: PhotoPolicy = {
    allowed: !!me && me.age >= 18 && consent === me.userId,
    sensitiveMode: me?.sensitiveContentMode === true,
    reveal() {
      if (!me || me.age < 18 || !verified || !consentKey) return;
      setConsent(me.userId);
      try {
        localStorage.setItem(consentKey, 'true');
      } catch {
        setNotice('Выбор сохранён только до перезагрузки страницы.');
      }
    },
  };
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState('passport');
  const [back, setBack] = useState<File | null>(null);
  const [desktopUpload, setDesktopUpload] = useState(
    page.searchParams.get('verify') === '1',
  );
  const [scanning, setScanning] = useState(false);
  const [userRole, setUserRole] = useState('user');
  const admin = userRole === 'admin';
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [report, setReport] = useState<Target | null>(null);
  const [ban, setBan] = useState('');
  const [likes, setLikes] = useState<ReturnType<typeof parseLikes> | null>(
    null,
  );
  const [direction, setDirection] = useState<'incoming' | 'outgoing'>(
    'incoming',
  );
  const [counts, setCounts] = useState({ likes: 0, chats: 0 });
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const alertItem = alerts[0];
  const incoming = direction === 'incoming';
  const rows = likes?.[direction] ?? [];

  useEffect(() => {
    if (!token || !verified || !hasProfile) return;
    let stopped = false;
    let pending = false;
    let initialized = false;
    const seen = { likes: new Set<string>(), chats: new Set<string>() };
    async function poll() {
      if (pending) return;
      pending = true;
      try {
        const data = await request<PollReply>('/notifications/poll', token);
        if (stopped) return;
        if (data.role) setUserRole(data.role);
        const likes = data.unreadLikesCount || 0;
        const chats = data.unreadMessagesCount || 0;
        setCounts((old) =>
          old.likes === likes && old.chats === chats ? old : { likes, chats },
        );
        const fresh: AlertItem[] = [];
        function track(tab: AlertItem['tab'], id?: EventId | null) {
          if (!id || seen[tab].has(String(id))) return;
          seen[tab].add(String(id));
          if (initialized) fresh.push({ tab, id });
        }
        track('likes', data.latestLikeId);
        track('chats', data.latestMessageId);
        initialized = true;
        if (fresh.length) setAlerts((old) => [...old, ...fresh]);
      } catch (error) {
        if (stopped) return;
        if (error instanceof BanError) banned(error.message);
        else if (error instanceof ApiError && error.status === 401) logout();
        // Временная ошибка сети не должна прерывать работу с анкетой.
      } finally {
        pending = false;
      }
    }
    void poll();
    const timer = window.setInterval(poll, 5000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [token, verified, hasProfile]);

  const [busy, setBusy] = useState(false);
  const canNotify =
    verified && !busy && !guest && !watch && !report && !uploading;
  useEffect(() => {
    if (!alertItem || !canNotify) return;
    const timer = window.setTimeout(
      () => setAlerts((old) => old.slice(1)),
      4200,
    );
    return () => window.clearTimeout(timer);
  }, [alertItem, canNotify]);

  const [decision, confirmAction] = useState<{
    title: string;
    apply: () => void;
  } | null>(null);
  const [invoice, setInvoice] = useState<EventId | null>(null);
  const session = useRef(token);
  session.current = token;
  const likeVersion = useRef(0);
  useEffect(() => {
    if (!verified || !token) return;
    void reloadLikes().catch((e) => {
      if (session.current !== token) return;
      if (e instanceof BanError) banned(e.message);
      else if (e instanceof ApiError && e.status === 401) logout();
    });
    return () => {
      ++likeVersion.current;
    };
  }, [verified, token]);
  useEffect(() => {
    if (tab !== 'likes' || !verified || !token) return;
    let pending = false;
    async function refresh() {
      if (document.hidden || pending || lock.current) return;
      pending = true;
      try {
        await reloadLikes();
      } catch (e) {
        if (session.current !== token) return;
        if (e instanceof BanError) banned(e.message);
        else if (e instanceof ApiError && e.status === 401) logout();
      } finally {
        pending = false;
      }
    }
    const timer = window.setInterval(refresh, 5000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      ++likeVersion.current;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [tab, verified, token]);
  async function reloadLikes() {
    const v = ++likeVersion.current;
    const data = parseLikes(await request<LikesReply>('/likes', token));
    if (v === likeVersion.current && session.current === token) setLikes(data);
  }
  async function loadLikes() {
    setLikes(null);
    setTab('likes');
    await reloadLikes();
  }
  async function syncAfterSwipe() {
    try {
      await reloadLikes();
    } catch (error) {
      if (
        error instanceof BanError ||
        (error instanceof ApiError && error.status === 401)
      )
        throw error;
      setLikes(null);
      setNotice(
        'Действие принято. Не удалось обновить симпатии, откройте вкладку ещё раз.',
      );
    }
  }
  async function respond(userId: number, positive: boolean) {
    ++likeVersion.current;
    const result = positive
      ? await request<{ isMatch: boolean }>('/swipe', token, {
          toUserId: userId,
          isLike: true,
        })
      : await request('/likes/dismiss', token, { fromUserId: userId }).then(
          () => null,
        );
    if (positive) setFeed((old) => old.filter((p) => p.userId !== userId));
    setCounts((c) => ({ ...c, likes: Math.max(0, c.likes - 1) }));
    setNotice(
      result?.isMatch
        ? 'Взаимная симпатия! Теперь можно написать в «Чатах».'
        : positive
          ? 'Лайк отправлен.'
          : 'Симпатия отклонена.',
    );
    await syncAfterSwipe();
  }
  async function undoLike(swipeId: EventId) {
    if (invoice != null) return;
    const { invoiceLink } = await request<{ invoiceLink?: string }>(
      '/swipe/undo/invoice',
      token,
      { swipeId, platform: telegram ? 'telegram' : 'web' },
    );
    if (telegram) {
      if (!invoiceLink || !WebApp.openInvoice)
        throw new ApiError(400, 'Не удалось открыть счёт Telegram.');
      setInvoice(swipeId);
      try {
        WebApp.openInvoice(invoiceLink, (status) => {
          if (session.current !== token) return;
          setInvoice(null);
          if (status === 'paid')
            void reloadLikes().catch(() =>
              setNotice('Оплата прошла. Список обновится автоматически.'),
            );
          else if (status === 'failed') setNotice('Оплата не прошла.');
          else if (status === 'pending')
            setNotice('Ожидаем подтверждения оплаты.');
        });
      } catch {
        setInvoice(null);
        throw new ApiError(400, 'Не удалось открыть счёт Telegram.');
      }
      return;
    }
    const result = await request<{ success?: boolean; paid?: boolean }>(
      '/swipe/undo/web-pay',
      token,
      { swipeId },
    );
    if (result.success === false || result.paid === false)
      throw new ApiError(400, 'Оплата не прошла.');
    await syncAfterSwipe();
  }

  function clearSensitive() {
    setRegistrationPhotos([]);
    confirmAction(null);
    setInvoice(null);
    ++likeVersion.current;
    setLikes(null);
    setDirection('incoming');
    setCounts({ likes: 0, chats: 0 });
    setAlerts([]);
    setGuest(null);
    setWatch(null);
    compose(false);
    setUserRole('user');

    setDashboard(null);
    setReport(null);
    setBack(null);
    setDocumentFile(null);
    setDesktopUpload(page.searchParams.get('verify') === '1');
  }
  function banned(reason: string) {
    block();
    setBan(reason);
    setMe(null);
    setTab('banned');
    setNotice('');
  }
  function flag(targetUserId?: number, messageId?: number) {
    if (!targetUserId || targetUserId === me?.userId) return null;
    return (
      <button
        type="button"
        className="flag"
        onClick={() => {
          setNotice('');
          setReport({ targetUserId, messageId });
        }}
      >
        <Flag size={14} />
        Пожаловаться
      </button>
    );
  }
  async function loadDashboard() {
    if (!admin || !verified) return;
    setDashboard(null);
    setTab('admin');
    const data = await request<Dashboard>('/admin/dashboard', token);
    const reports = data.openReports ?? data.reports;
    const pendingVerifications =
      data.pendingVerifications ?? data.verifications ?? data.pending;
    if (!Array.isArray(reports) || !Array.isArray(pendingVerifications))
      throw new ApiError(502, 'Не удалось загрузить заявки и жалобы.');
    setDashboard({ ...data, reports, pendingVerifications });
  }
  function decide(
    userId: number,
    action: 'approve' | 'reject' | 'ban',
    reason = '',
  ) {
    if (!admin || !verified || !Number.isSafeInteger(userId) || userId <= 0)
      return;
    const title = {
      approve: 'Одобрить заявку',
      reject: 'Отклонить заявку',
      ban: 'Заблокировать аккаунт',
    }[action];
    confirmAction({
      title: title + ' №' + userId + '?',
      apply: () => {
        void run(async () => {
          if (action === 'ban')
            await request('/admin/ban/' + userId, token, { reason });
          else await request('/admin/verify/' + userId, token, { action });
          await loadDashboard();
          setNotice('Решение сохранено.');
        });
      },
    });
  }
  function denied(error: Error) {
    if (error instanceof BanError) banned(error.message);
    else if (error instanceof ApiError && error.status === 401) logout();
    else {
      block();
      setNotice(error.message);
    }
  }

  useEffect(() => {
    if (
      tab !== 'verification' ||
      status === 'unknown' ||
      status === 'pending'
    ) {
      setDocumentFile(null);
      setBack(null);
      setDocumentType('passport');
    }
    if (tab !== 'profile') setPhotoFile(null);
  }, [tab, status]);
  function block() {
    clearSensitive();
    setStatus('unknown');

    setTab('verification');
    setSettingsOpen(false);
    setOverview([]);
    setFeed([]);
    setChat(null);
    setMessages([]);
    setMatches([]);
  }
  async function readStatus(key: string) {
    const result = await request<StatusReply>('/verification/status', key);
    if (result.isBanned) throw new BanError(banReason(result));
    setUserRole(result.role ?? 'user');
    const s = result.verificationStatus;
    if (s === 'approved' || s === 'verified') return 'verified';

    if (s === 'pending' || s === 'rejected' || s === 'unverified') return s;
    throw new Error('Unknown verification status');
  }
  async function checkStatus(key: string, hasProfile = true) {
    block();
    const next = await readStatus(key);
    if (next === 'verified' && !hasProfile) {
      await start(key);
      return;
    }
    setStatus(next);
    if (next === 'verified') await discover(key);
  }
  const [registrationPhotos, setRegistrationPhotos] = useState<Photo[]>([]);
  async function uploadPhoto() {
    const file = photoFile;
    if (!file || !imageFile(file))
      throw new ApiError(400, 'Выберите изображение.');
    const data = new FormData();
    data.append('photo', file);
    data.append('isAdultOnly', 'false');
    const response = await request<{
      profile?: Profile;
      photo?: Photo;
      photos?: Photo[];
      id?: EventId;
      photoId?: EventId;
      url?: string;
    }>('/profile/photos', token, data);

    const photo =
      response.photo ?? (response.url ? { url: response.url, id: response.photoId ?? response.id } : null);
    const reported = response.profile?.photos ?? response.photos;
    const photos =
      Array.isArray(reported) && reported.length
        ? [...reported]
        : photo
          ? [...(me?.photos ?? registrationPhotos)]
          : [
              ...((await request<{ profile: Profile }>('/profile/me', token))
                .profile.photos ?? []),
            ];
    if (photo) {
      const match = photos.findIndex((item) => item.url === photo.url);
      const id = photo.id ?? photo.photoId ?? response.photoId ?? response.id;
      if (match < 0) photos.push({ ...photo, id });
      else if (id != null && photos[match].id == null) photos[match] = { ...photos[match], id };
    }
    if (
      !photos.some(
        (item) =>
          item.url?.trim() &&
          resolvePhotoUrl(item.url, 'original') &&
          (photo?.url === item.url ||
            !(me?.photos ?? registrationPhotos).some(
              (old) => resolvePhotoUrl(old.url, 'original') === resolvePhotoUrl(item.url, 'original'),
            )),
      )
    )
      throw new ApiError(422, 'Сервер не подтвердил загрузку фото.');
    setPhotoFile(null);
    if (me) setMe({ ...me, ...response.profile, photos });
    else setRegistrationPhotos(photos);
    return photos;
  }

  function editProfile(p: Profile | null) {
    setAge(String(p?.age ?? ''));
    setRegistrationPhotos([]);
    choose(interests(p?.interests));
    setGender(p?.gender || '');
    setLookingFor(p?.lookingFor || 'all');

    setTab('profile');
  }
  function defaults(age: number) {
    const b = bounds(age);
    setMinAge(b.allowedMin);
    setMaxAge(b.allowedMax);
    setNearby(false);
  }
  function accept(p: Profile) {
    setMe(p);
    defaults(p.age);
    toggleFilters(false);
    if (!Number.isInteger(p.age) || p.age < 12 || p.age > 50) {
      editProfile(p);
      setNotice('Укажите возраст от 12 до 50 лет.');
      return false;
    }
    return true;
  }
  const [minAge, setMinAge] = useState(18);

  const [maxAge, setMaxAge] = useState(50);
  const [nearby, setNearby] = useState(false);
  const { allowedMin, allowedMax } = bounds(me?.age ?? 18);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const lock = useRef(false);
  // Сброс снимает предпочтения, но сохраняет обязательные границы.
  const eligible = feed.filter(
    (p) =>
      Number.isInteger(p.age) &&
      p.age >= allowedMin &&
      p.age <= allowedMax &&
      p.userId !== me?.userId,
  );
  const home = cityKey(me?.city);
  const current = eligible.find(
    (p) =>
      p.age >= minAge &&
      p.age <= maxAge &&
      (!nearby || !home || cityKey(p.city) === home),
  );

  function logout() {
    clearSensitive();
    setBan('');
    localStorage.removeItem('vibe_token');

    setToken('');
    setTab('start');
    setMe(null);
    reveal(false);
    choose([]);
    setStatus('unknown');

    setAge('');
    toggleFilters(false);
    setChat(null);
    setMessages([]);
    setMatches([]);
    setFeed([]);
    setOverview([]);
    setSettingsOpen(false);
    setNotice('');
    setRegister(false);
    setMinAge(18);
    setMaxAge(50);
    setNearby(false);
  }
  async function run(task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice('');
    try {
      await task();
    } catch (e) {
      if (e instanceof BanError) {
        banned(e.message);
        return;
      }
      const key = localStorage.getItem('vibe_token');

      if (
        e instanceof ApiError &&
        e.status === 403 &&
        tab === 'profile' &&
        !me
      ) {
        setNotice(e.message);
        return;
      }
      if (e instanceof ApiError && e.status === 403 && key) {
        block();
        try {
          const s = await readStatus(key);
          if (s === 'verified' && me) {
            setStatus(s);
            editProfile(me);
          } else if (s !== 'verified') setStatus(s);
        } catch (error) {
          if (error instanceof BanError) {
            banned(error.message);
            return;
          }
          if (error instanceof ApiError && error.status === 401) logout();
        }
        setNotice(e.message);
        return;
      }
      if (tab === 'verification' && !(e instanceof ApiError))
        setNotice('Не удалось проверить статус.');
      if (
        e instanceof ApiError &&
        e.status === 401 &&
        localStorage.getItem('vibe_token')
      )
        logout();
      setNotice(
        e instanceof ApiError
          ? e.message
          : 'Нет связи с сервером. Попробуйте ещё раз.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function discover(key = token) {
    setTab('discover');
    if (tab !== 'discover') setFeed([]);
    const result = await request<{ feed: Profile[] }>('/feed', key);
    setFeed(result.feed);
  }
  async function loginTelegram() {
    if (!telegram) return;
    localStorage.removeItem('vibe_token');
    const data = await request<{
      token: string;
    }>('/auth/telegram', '', { initData });
    if (typeof data.token !== 'string' || !data.token.trim())
      throw new ApiError(502, 'Сервер не вернул токен Telegram.');
    localStorage.setItem('vibe_token', data.token);
    setToken(data.token);

    await start(data.token);
  }
  async function start(key: string) {
    let profile: Profile;
    try {
      profile = (await request<{ profile: Profile }>('/profile/me', key))
        .profile;
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        if (telegram) {
          try {
            await readStatus(key);
          } catch (error) {
            if (!(error instanceof ApiError && error.status === 404))
              throw error;
          }
        }
        editProfile(null);
        return;
      }
      throw e;
    }
    if (!accept(profile)) return;
    await checkStatus(key);
  }
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    WebApp.ready();
    WebApp.expand();
    if (telegram) void run(loginTelegram);
    else if (token) void run(() => start(token));
  }, []);
  function next(action: 'like' | 'pass') {
    if (!current) return;
    void run(async () => {
      let result;
      try {
        result = await request<{ isMatch: boolean }>('/swipe', token, {
          toUserId: current.userId,
          isLike: action === 'like',
        });
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) await discover();
        throw e;
      }
      setFeed((old) => old.filter((p) => p.userId !== current.userId));
      if (result.isMatch)
        setNotice('Взаимная симпатия! Теперь можно написать в «Чатах».');
      await syncAfterSwipe();
    });
  }
  async function openMatches() {
    const data = await request<{ matches: Match[] }>('/matches', token);
    setMatches(data.matches);
    setChat(null);
    setTab('chats');
  }
  const [pinned, setPinned] = useState<Message | null>(null);
  const [selected, selectMessage] = useState<number | null>(null);
  function pin(message: Message | null) {
    if (!chat) return;
    void run(async () => {
      revision.current++;
      const response = await request<PinInfo>(
        '/matches/' + chat.matchId + '/pin',
        token,
        { messageId: message?.id ?? null },
      );
      setPinned(message ? (response.pinnedMessage ?? message) : null);
      selectMessage(null);
    });
  }
  async function openChat(match: Match) {
    const data = await request<ThreadReply>(
      '/matches/' + match.matchId + '/messages',
      token,
    );
    setChatError('');
    selectMessage(null);
    setPinned(
      readPin(
        'pinnedMessage' in data || 'pinnedMessageId' in data ? data : match,
        data.messages,
      ),
    );
    follow.current = true;
    setChat(match);
    setMessages(data.messages);
  }
  function sendMessage(
    payload: FormData | { text: string } | { shareTelegram: true },
    success?: () => void,
  ) {
    if (!chat || lock.current) return;
    setChatError('');
    revision.current++;
    void run(async () => {
      try {
        const { message } = await request<{ message: Message }>(
          '/matches/' + chat.matchId + '/messages',
          token,
          payload,
        );
        revision.current++;
        follow.current = true;
        setMessages((old) =>
          old.some((m) => m.id === message.id) ? old : [...old, message],
        );
        success?.();
      } catch (error) {
        if (
          error instanceof BanError ||
          (error instanceof ApiError && [401, 403].includes(error.status))
        )
          throw error;
        setChatError(
          error instanceof ApiError
            ? error.status === 400 && 'text' in payload
              ? linkWarning
              : error.message
            : 'Сообщение не отправлено. Проверьте соединение.',
        );
      }
    });
  }
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, settingsOpen]);
  const inChat = tab === 'chats' && !!chat && !settingsOpen;
  const messagePane = useRef<HTMLDivElement>(null),
    follow = useRef(true);
  const revision = useRef(0);
  useEffect(() => {
    if (!verified || !token || tab !== 'chats') return;
    let disposed = false,
      pending = false;
    async function sync() {
      if (pending || document.hidden || lock.current) return;
      pending = true;
      const version = revision.current;
      try {
        if (chat) {
          const data = await request<ThreadReply>(
            '/matches/' + chat.matchId + '/messages',
            token,
          );
          if (
            !disposed &&
            version === revision.current &&
            !lock.current &&
            Array.isArray(data.messages)
          ) {
            setMessages(data.messages);
            if ('pinnedMessage' in data || 'pinnedMessageId' in data)
              setPinned(readPin(data, data.messages));
          }
        } else {
          const data = await request<{ matches: Match[] }>('/matches', token);
          if (!disposed && !lock.current && Array.isArray(data.matches))
            setMatches(data.matches);
        }
      } catch (e) {
        if (disposed) return;
        if (e instanceof BanError) banned(e.message);
        else if (e instanceof ApiError && e.status === 401) logout();
        else if (e instanceof ApiError && e.status === 404 && chat) {
          setChat(null);
          setMessages([]);
          setNotice('Чат больше недоступен.');
        }
      } finally {
        pending = false;
      }
    }
    const timer = window.setInterval(sync, 3500);
    document.addEventListener('visibilitychange', sync);
    return () => {
      disposed = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [tab, chat, verified, token]);
  React.useLayoutEffect(() => {
    const pane = messagePane.current;
    if (!pane || !inChat) return;
    const bottom = () => {
      if (follow.current) pane.scrollTop = pane.scrollHeight;
    };
    bottom();
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(bottom);
    observer?.observe(pane);
    if (pane.firstElementChild) observer?.observe(pane.firstElementChild);
    const viewport = window.visualViewport;
    const fit = () => {
      const el = pane.closest<HTMLElement>('.thread');
      if (el && viewport) {
        el.style.height = viewport.height + 'px';
        el.style.top = viewport.offsetTop + 'px';
      }
      bottom();
    };
    fit();
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    return () => {
      observer?.disconnect();
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
    };
  }, [inChat, chat?.matchId, messages[messages.length - 1]?.id]);

  return (
    <MusicPreferenceContext.Provider value={preferredMusic}>
    <main
      className={`app ${inChat ? 'chat-mode' : ''} ${tab === 'overview' && !settingsOpen ? 'cinema' : ''} theme-${theme} ${!settingsOpen && (!token || tab === 'verification') ? 'split' : ''}`}
    >
      <style>{`fieldset{border:0;padding:0;margin:16px 0;min-width:0}



.fields,.fields label{display:grid;gap:12px;min-width:0}
.fields label{font-size:14px;gap:5px}
.fields :is(input,textarea,select),.conversation,.bubble{border:1px solid var(--line);border-radius:12px;background:var(--panel2);color:var(--text);font:inherit;padding:12px;min-width:0;max-width:100%}
.fields .primary-btn{justify-content:center;margin:0}
.bubble{white-space:pre-wrap;justify-self:start}
.mine{justify-self:end;background:var(--accent);color:#171321}
.panel,.profile-info{overflow-wrap:anywhere}

.tags{display:flex;flex-wrap:wrap;gap:7px}.tags button{font:inherit;font-size:13px;border-radius:20px;padding:8px 12px;color:var(--text);background:var(--panel2);border:1px solid var(--line)}.tags button[aria-pressed=true]{background:var(--accent);color:#171321}.fields .adult{display:flex;align-items:center}.password-wrap{position:relative}.password-wrap input{width:100%;padding-right:46px}.password-wrap button{position:absolute;right:4px;top:50%;transform:translateY(-50%);background:transparent;border:0;color:var(--text);padding:8px}

.app input[type=number]{appearance:none;-moz-appearance:textfield}
.app input[type=number]::-webkit-inner-spin-button,.app input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;appearance:none;margin:0}

.app .toast{position:sticky;bottom:16px;z-index:60;font-size:14px;line-height:1.45;padding:14px 16px;background:#1f2336;color:#f6f3ff;border:1px solid #62548e;box-shadow:0 6px 24px #0005}
.app .toast button{color:inherit}
.near-switch{display:flex;align-items:center;justify-content:space-between;width:100%;padding:14px 0;border:none;background:transparent;color:var(--text);font:inherit}
.near-switch span{display:block;width:46px;height:26px;border-radius:20px;background:#596078;transition:background .18s;padding:3px}
.near-switch span:after{content:"";display:block;width:20px;height:20px;border-radius:50%;background:white;box-shadow:0 1px 5px #0004;transition:transform .18s}
.near-switch[aria-checked=true] span{background:var(--accent)}
.near-switch[aria-checked=true] span:after{transform:translateX(20px)}
.overview{display:grid;gap:18px;min-width:0;grid-template-columns:minmax(0,1fr)}
.overview .profile-card{min-height:0}

.app input:-webkit-autofill,.app input:-webkit-autofill:hover,.app input:-webkit-autofill:focus{-webkit-box-shadow:0 0 0 1000px #151828 inset !important;-webkit-text-fill-color:#ffffff !important;caret-color:#fff}
.app .profile-card,.app .empty-state,.deck-loading{min-height:480px}
.app form.panel.fields{min-height:380px;align-content:start}
.app form.profile-editor{min-height:960px}
.city-results{position:absolute;z-index:50;top:100%;left:0;right:0;display:grid;max-height:220px;overflow:auto;background:var(--panel);padding:5px;border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 20px #0004}
.city-results button{text-align:left}
.city-hint{min-height:3em;line-height:1.4}

.app{isolation:isolate;position:relative;--ink:#131122;--glow2:#6478ec}
.app.theme-neon{--glow2:#00a4ed}
.app.theme-lavender{--glow2:#e471ae}
.app.theme-light{--ink:white;--glow2:#56bfe0}
.app:before,.app:after{content:"";position:fixed;inset:0;pointer-events:none;z-index:-1}
.app:before{background:radial-gradient(ellipse 52% 62% at 13% 22%,var(--accent),transparent),radial-gradient(ellipse 54% 60% at 90% 86%,var(--glow2),transparent),radial-gradient(ellipse 34% 50% at 70% 8%,var(--accent),transparent);filter:blur(64px);opacity:.2}
.app:after{background-image:radial-gradient(var(--muted) .8px,transparent 1px);background-size:22px 22px;opacity:.14}
.presentation,.picker .hidden{display:none!important}
.app .kyc,.app form.panel{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;padding:clamp(18px,4vw,30px);border-radius:26px;background:var(--panel);border:1px solid color-mix(in srgb,var(--accent) 18%,var(--line));box-shadow:0 25px 80px #0002}
.app .kyc h1,.app form.panel h1{font-size:clamp(24px,5vw,31px);letter-spacing:-.045em;margin:0;line-height:1.13}
.app .kyc p,.kyc small{color:var(--muted);margin:0;line-height:1.45;font-size:13px}
.kyc .eyebrow{display:flex;align-items:center;gap:9px}
.app .kyc .primary-btn,.app form.panel .primary-btn{justify-content:center;border-radius:15px;min-height:48px;color:var(--ink);background:var(--accent);font-size:15px;margin:0}
.app .kyc .text-btn,.app form.panel .text-btn{background:transparent;justify-content:center;font-size:13px}
.app .kyc .fields,.app .picker{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
.app .kyc b{font-size:13px;margin-top:3px}
.choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.choices button,.picker figcaption button{background:var(--panel2);color:var(--text);font:inherit;font-size:13px;font-weight:600;display:flex;align-items:center;gap:9px;border:1px solid var(--line);border-radius:15px;text-align:left;padding:12px;min-height:60px;transition:background .18s,border-color .18s}
.choices svg{width:21px;height:21px;flex-shrink:0;color:var(--muted)}
.choices button:hover,.choices [aria-pressed=true]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 13%,var(--panel))}
.choices [aria-pressed=true] svg,.sources svg{color:var(--accent)}
.sources button{flex-direction:column;justify-content:center;text-align:center;border-style:dashed;min-height:85px}
.picker figure{margin:0;min-width:0;background:var(--panel2);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.picker img{display:block;width:100%;height:clamp(150px,26vh,250px);object-fit:contain;background:#080912}
.picker figcaption{display:flex;align-items:center;gap:8px;justify-content:space-between;padding:8px 12px;font-size:13px}
.picker figcaption span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.picker figcaption button{min-height:34px;padding:6px;color:var(--text)}
.app :focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.app .kyc-actions{display:flex;align-items:center;justify-content:space-between;gap:6px}
.app .kyc-actions .primary-btn{flex:1;font-size:13px}
@media(max-width:420px){.choices button{padding:9px 6px;gap:6px;font-size:12px;overflow-wrap:anywhere;flex-direction:column;text-align:center;justify-content:center}.app .kyc{gap:12px}.app .kyc-actions button{padding:9px}}
@media(min-width:1024px){
.app.split{padding:24px max(34px,calc((100% - 1024px)/2))}
.split>.topbar{justify-content:flex-end}
.split>.topbar>.brand{display:none}
.split>.layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,480px);gap:6%;align-items:center;min-height:calc(100dvh - 116px)}
.split .presentation{display:flex!important;flex-direction:column;align-items:flex-start}
.presentation .brand{font-size:32px}
.presentation .brand-mark{color:var(--ink);width:45px;height:45px;border-radius:15px}
.presentation h2{font-size:clamp(52px,5.3vw,69px);line-height:1.04;letter-spacing:-.068em;margin:38px 0}
.presentation h2 span{color:var(--accent)}
.presentation ul{padding:0;margin:0;display:grid;gap:16px;list-style:none}
.presentation li{display:flex;align-items:center;gap:14px;font-weight:500;font-size:16px}
.presentation svg{box-sizing:content-box;padding:11px;width:21px;height:21px;border-radius:15px;color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,var(--panel))}
.split .toast{max-width:480px;margin-left:auto}
}

.phone-link,.desktop-action{display:none}
@media(min-width:768px){.phone-link{display:grid;justify-items:center;gap:12px;text-align:center;overflow-wrap:anywhere;min-width:0}.phone-link img{border-radius:16px}.desktop-action{display:flex}.kyc .fields.desktop-hidden{display:none}}
.side{border:1px solid var(--line);border-radius:18px;padding:14px;display:grid;gap:12px;background:linear-gradient(var(--accent),var(--accent)) left 10px top 0/24px 2px no-repeat,linear-gradient(var(--accent),var(--accent)) right 10px bottom 0/24px 2px no-repeat}
.scanner{height:110px;border:1px solid var(--line);background:var(--panel2);border-radius:18px;overflow:hidden}
.scanner:before{content:"";display:block;height:3px;background:var(--accent);box-shadow:0 0 24px var(--accent);animation:scan 1.3s ease-in-out infinite alternate}
@keyframes scan{to{transform:translateY(105px)}}
@media(prefers-reduced-motion:reduce){.scanner:before{animation:none}}
.flag{background:transparent;color:inherit;opacity:.8;display:flex;gap:6px;align-items:center;font:inherit;font-size:12px;padding:10px 12px;border:0}
.flag:hover{color:var(--accent)}
.report-box{color:var(--text);width:min(420px,92vw);margin:auto}
.report-box::backdrop{background:#000a;backdrop-filter:blur(5px)}
.report-box .fields .reason{display:flex;align-items:center;gap:10px}
.report-box input{accent-color:var(--accent)}
.app .tabs.admin-tabs button{font-size:clamp(8px,2.1vw,11px);overflow-wrap:anywhere}
.doc-image{width:100%;max-height:420px;object-fit:contain;display:block;border-radius:12px}

.app select[name=gender]:disabled{opacity:.63;cursor:not-allowed;background:var(--panel2);color:var(--muted)}
.gender-note{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:12px}
.gender-note svg{flex-shrink:0}
.photo-slide{position:relative;flex:0 0 100%;height:320px;overflow:hidden;scroll-snap-align:start}
.photo-slide img{width:100%;height:100%;object-fit:contain;display:block}
.photo-slide img.obscured{filter:blur(24px);transform:scale(1.25);pointer-events:none}
.glass-cover{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:16px;background:rgba(12,13,28,.54);color:white;-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);font:inherit;font-weight:600;cursor:pointer;border:none}
.glass-cover span{max-width:230px;line-height:1.45}
.glass-cover strong{border-radius:24px;display:flex;align-items:center;gap:8px;padding:11px 20px;background:#ffffff24;border:1px solid #ffffff63;font-size:14px}
.glass-cover:hover strong,.glass-cover:focus-visible strong{background:#ffffff42}
.segments,.filter-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;width:100%}
.segments{padding:5px;background:var(--panel2);border:1px solid var(--line);border-radius:16px}
.segments button,.share-tg{border:1px solid transparent;border-radius:12px;background:transparent;color:var(--muted);font:inherit;font-weight:650;font-size:13px;padding:12px 4px;transition:background .18s}
.segments [aria-pressed=true]{color:var(--ink);background:var(--accent);box-shadow:0 3px 12px #08091525}
.choice-row{display:grid;gap:8px;font-size:14px}
.app .common,.tag-hint{display:flex;align-items:center;gap:6px;color:var(--accent);font-size:13px;font-weight:650;line-height:1.45}
.app .interests .shared{display:inline-flex;align-items:center;gap:5px;background:var(--accent);color:var(--ink);border-color:transparent;font-weight:700}
.app .interests span:not(.shared){background:#222637;color:#e3e5f5}
.picker{position:relative;border:1px dashed var(--line);padding:9px;border-radius:17px}
.picker.dragging{border-color:var(--accent);outline:2px solid var(--accent)}
.picker .drop-hint{position:absolute;inset:0;z-index:5;display:grid;place-items:center;pointer-events:none;text-align:center;padding:12px;background:var(--panel2);border-radius:16px;color:var(--accent)}
.empty-chat{display:flex;flex-direction:column;align-items:center;text-align:center;gap:16px;padding:40px 24px}
.empty-chat h2,.empty-chat p{margin:0}.empty-chat p{line-height:1.5;color:var(--muted)}
.chat-mark{display:grid;place-items:center;width:82px;height:82px;border-radius:50%;background:var(--panel2);color:var(--accent)}
.empty-chat button,.filter-actions button{justify-content:center;min-height:44px;margin:0}
.empty-chat button{width:min(100%,260px)}
.filter-actions{gap:12px;margin-top:16px}
.app .near-switch{border:1px solid var(--line);padding:14px;border-radius:16px;background:var(--panel2);gap:10px;margin:14px 0}
.near-switch svg{color:var(--accent);flex-shrink:0}
.near-switch b{flex:1;text-align:left;font-size:14px;min-width:0}
.near-switch small{display:block;width:fit-content;background:var(--panel);color:var(--accent);padding:5px 8px;border-radius:10px;overflow-wrap:anywhere;margin-top:5px}
.share-tg{display:flex;align-items:center;justify-content:center;gap:8px;background:var(--panel2);color:var(--accent)}
.tg-contact{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:10px;padding:4px;white-space:normal}
.tg-contact a{grid-column:1/-1;background:#1468ab;color:white;border-radius:12px;padding:11px;text-align:center;text-decoration:none;font-size:13px}
.chat-warning{padding:12px 14px;border-radius:14px;border:1px solid #c78849;background:#382819;color:#ffdead;line-height:1.45;font-size:14px}
/* Общие элементы интерфейса */
.app{--title-size:clamp(25px,6.6vw,32px);--edge:clamp(12px,4vw,18px);--safe:env(safe-area-inset-bottom,0px)}
.app :is(button,input,textarea,select){font-family:inherit}
.app button{cursor:pointer}
.app button:disabled{opacity:.55;cursor:not-allowed}
.app :is(h1,h2,h3,.people-sheet header b){font-family:inherit;line-height:1.13;font-weight:750;letter-spacing:-.035em;color:var(--text);text-wrap:balance}
.app .panel h1,.app .intro h1,.app .kyc h1,.app form.panel h1,.app .section-head h1,.app .overview h1{font-size:var(--title-size);letter-spacing:-.04em;margin:0}
.app .intro{padding:20px 2px}
.app .intro h1{margin-top:7px}
.app :is(.panel,.empty-state,.profile-info,.moderation,.people-sheet,.kyc) h2{font-size:clamp(20px,5.3vw,24px)}
.app h3,.app .people-sheet header b{font-size:18px}
.app .fields label,.app .choice-row>b,.app .fields>b,.app .range-label,.app .kyc .side>b{font-size:14px;letter-spacing:-.01em;font-weight:600;color:var(--text)}
.app .fields :is(input,textarea,select){font-size:16px;line-height:1.35;font-weight:400;letter-spacing:normal}
.app textarea[name=bio]{min-height:110px}





.app .file-tip{color:var(--muted);font-size:12px;line-height:1.45;text-align:center;display:block;padding:4px 2px}
.app .empty-state .primary-btn{margin:18px auto 0;justify-content:center}
.app .near-switch{gap:12px;display:grid;grid-template-columns:38px minmax(0,1fr) 46px;align-items:center;text-align:left;padding:13px;border-radius:20px;background:var(--panel2)}
.app .near-switch>svg{width:38px;height:38px;border-radius:50%;padding:9px;color:var(--accent);background:color-mix(in srgb,var(--accent) 15%,var(--panel))}
.app .near-switch b{font-size:14px;white-space:nowrap;letter-spacing:-.02em}
.app .near-switch small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:min(100%,180px);color:var(--muted);font-size:12px;font-weight:500;display:block;background:none;padding:0;margin:3px 0 0}
.app .near-switch[aria-checked=true]{border-color:color-mix(in srgb,var(--accent) 60%,var(--line))}
.app:has(nav.tabs){padding-bottom:calc(94px + var(--safe))}
.app .tabs{position:fixed;z-index:20;bottom:calc(8px + var(--safe));left:50%;transform:translateX(-50%);width:min(500px,calc(100% - 16px));display:grid;gap:2px;margin:0;padding:5px;border-radius:21px;background:color-mix(in srgb,var(--panel) 90%,transparent);backdrop-filter:blur(16px);box-shadow:0 6px 26px #0002}
.app .tabs button,.app .tabs.admin-tabs button{min-width:0;padding:9px 0;font-weight:600;white-space:nowrap;letter-spacing:-.025em;font-size:clamp(9px,2.6vw,12px);border-radius:16px}
.app .tabs button.active{background:color-mix(in srgb,var(--accent) 13%,var(--panel));color:var(--accent)}
.app .tabs svg{width:20px;height:20px}
.app:has(nav.tabs) .toast{bottom:calc(84px + var(--safe))}
@media(max-width:350px){.app .tabs.admin-tabs button{font-size:8px}.app .near-switch{gap:7px;padding:10px}.app .near-switch b{font-size:13px}}

.app .geo,.identity{display:flex;align-items:center;justify-content:center;gap:8px}
.identity{color:inherit;background:none;border:0;text-align:left;font:inherit;min-width:0;max-width:100%;padding:0}
.identity b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.identity span{position:relative;display:grid;place-items:center;width:36px;height:36px;flex:none;border-radius:50%;overflow:hidden;background:var(--accent);color:var(--ink);font-weight:bold;border:1px solid #fff9}
.identity span:has(.round-photo){background:var(--panel2)}
/* Видеолента */
.app.cinema:has(nav.tabs){padding-top:12px;padding-bottom:0}
.cinema fieldset{margin:0}
.section-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 0}
.add-video{display:flex;align-items:center;gap:6px;min-height:42px;border-radius:16px;border:0;padding:10px 15px;background:var(--accent);color:var(--ink);font-size:13px;font-weight:700;letter-spacing:-.015em;box-shadow:0 5px 22px color-mix(in srgb,var(--accent) 15%,transparent)}
.reel-list{height:clamp(300px,calc(100vh - 218px),850px);height:clamp(300px,calc(100dvh - 218px - var(--safe)),850px);overflow-y:auto;scrollbar-width:none;scroll-snap-type:y mandatory;overscroll-behavior:contain;border-radius:26px;background:var(--panel);box-shadow:0 14px 45px #0002}
.reel-list::-webkit-scrollbar{display:none}
.reel{height:100%;position:relative;isolation:isolate;overflow:hidden;border:1px solid var(--line);border-radius:26px;scroll-snap-align:start;scroll-snap-stop:always;background:linear-gradient(145deg,var(--panel2),var(--panel))}
.reel video{display:block;width:100%;height:100%;object-fit:cover;cursor:pointer;border-radius:inherit}
.reel:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,transparent 42%,#0a0a1626 60%,#080815d9 100%)}
.reel .caption,.reel-tools{position:absolute;z-index:2;bottom:var(--edge)}
.reel .caption{left:var(--edge);right:calc(var(--edge) + 56px);color:white;overflow-wrap:anywhere}
.reel .caption p{margin:12px 0 0;line-height:1.45;max-height:clamp(54px,13vh,130px);overflow:auto;scrollbar-width:thin;font-size:14px;white-space:pre-line;text-shadow:0 1px 5px #0007}
.reel .identity,.reel-tools button{border:1px solid color-mix(in srgb,var(--text) 18%,transparent);color:var(--text);background:color-mix(in srgb,var(--panel) 70%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 4px 20px #0002}
.reel .identity{padding:7px 14px 7px 7px;border-radius:21px;gap:10px;text-align:left}
.reel .identity span{width:40px;height:40px;border:2px solid var(--accent)}
.reel .identity b{font-size:15px;letter-spacing:-.02em}
.reel .identity small{display:flex;align-items:center;gap:3px;margin-top:3px;font-size:12px;font-weight:500;opacity:.9}
.reel .identity small svg{flex:none;color:var(--accent)}
.reel .identity em{font-style:normal;text-overflow:ellipsis;overflow:hidden}
.reel-tools{right:var(--edge);display:grid;gap:10px}
.reel-tools button{width:44px;height:44px;border-radius:16px;display:grid;place-items:center}
.reel-tools button:hover,.reel-tools button[aria-pressed=true]{color:var(--ink);background:var(--accent)}
.reel-tools svg{width:20px;height:20px}
.no-clips,.unplayable{display:grid;place-items:center;align-content:center;gap:14px;height:100%;text-align:center}
.no-clips>svg{color:var(--accent)}.no-clips h2{font-size:21px;margin:0}
.unplayable{position:absolute;inset:0;color:white;background:#121321b0;pointer-events:none}
.reel .glass-cover{z-index:3}
@media(max-width:355px){.add-video{padding:9px;font-size:12px}.app .section-head h1{font-size:23px}}

body:has(.people-sheet[open]){overflow:hidden}
.people-sheet{background:var(--panel);color:var(--text);border:0;margin:auto;padding:0 0 32px;width:min(100vw,600px);max-width:100%;max-height:100dvh;height:100dvh;overscroll-behavior:contain;overflow-x:hidden}
.people-sheet::backdrop{background:#070710bb;backdrop-filter:blur(8px)}
.people-sheet header{position:sticky;top:0;z-index:6;background:var(--panel);display:flex;align-items:center;justify-content:space-between;padding:12px 18px}
.people-sheet h3,.people-sheet>p{margin:14px 18px}
.people-sheet .flag{margin-left:6px}
.people-sheet .photo-slide{height:min(54dvh,520px)}
.people-sheet .profile-info{padding:18px}
.video-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.video-grid button{aspect-ratio:3/4;background:var(--panel2);border:0;padding:0;position:relative;color:white;overflow:hidden}
.video-grid video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.video-grid svg{position:absolute;left:7px;bottom:7px;filter:drop-shadow(0 1px 3px #000)}
.compose{padding:18px;overflow-wrap:anywhere}
.compose video,.watch{width:100%;max-height:60dvh;background:black}
.watch{max-height:80dvh}
.profile-link{display:block;color:inherit;background:none;border:0;font:inherit;text-align:left;padding:0}
.profile-link .photo-slide,.profile-link .profile-art{cursor:pointer}
.slide-arrow{position:absolute;top:50%;transform:translateY(-50%);border:none;background:#08081280;color:white;font-size:28px;border-radius:50%;width:36px;height:36px;line-height:1}
.slide-arrow.prev{left:10px}.slide-arrow.next{right:10px}

.app .people-sheet .interests{flex-wrap:wrap}
.app .tabs{grid-template-columns:repeat(5,minmax(0,1fr))}
.app .tabs.admin-tabs{grid-template-columns:repeat(6,minmax(0,1fr))}
.app .tabs button{font-size:clamp(9px,2.65vw,12px)}
.app .tabs.admin-tabs button{font-size:clamp(8px,2.25vw,11px)}
.tab-icon{position:relative;display:inline-flex}
.tab-icon i{position:absolute;top:-3px;right:-5px;width:9px;height:9px;border-radius:50%;background:#ff304f;box-shadow:0 0 0 2px var(--panel)}
.app .live-alert{position:fixed;z-index:200;top:calc(12px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);width:min(400px,92vw);display:flex;align-items:center;justify-content:space-between;gap:12px;padding:17px 20px;border-radius:22px;border:1px solid var(--line);background:var(--panel);background:color-mix(in srgb,var(--panel) 92%,var(--accent));backdrop-filter:blur(20px);color:var(--text);font:inherit;font-weight:650;box-shadow:0 14px 40px #0003;cursor:pointer}
.live-alert span{color:var(--accent)}
@media(prefers-reduced-motion:no-preference){.live-alert{animation:alert-in .35s ease-out}}
@keyframes alert-in{from{opacity:0;transform:translate(-50%,-130%)}}
.app .fields label.profile-field{gap:8px}
.profile-field>span{font-size:12px;font-weight:500;line-height:16px;text-transform:uppercase;letter-spacing:.05em;opacity:.7}
.app .fields .profile-field :is(input,textarea){width:100%;height:48px;box-sizing:border-box;margin:0;padding:12px 14px}
.app .fields .profile-field textarea{min-height:96px}
.app .city-hint{min-height:0}
.app .city-hint:empty{display:none}
.app button.primary-btn.refresh-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:auto;height:42px;min-height:42px;padding:0 15px;margin:0;background:var(--accent);color:var(--ink);border:0;border-radius:15px;font:inherit;font-size:14px;font-weight:700;letter-spacing:normal;line-height:1;white-space:nowrap;box-shadow:none}
.app .empty-state .refresh-btn{margin:18px auto 0}
.app .section-head,.app .panel-heading,.app .discover-toolbar{flex-wrap:wrap;gap:8px}
.app .section-head .add-video{margin-left:auto}

.balance{display:block;color:var(--accent);font-weight:600;margin-top:5px}
.like-switch,.like-card{display:grid;gap:6px;border:1px solid var(--line);border-radius:20px;background:var(--panel2);padding:5px}
.like-switch{grid-template-columns:1fr 1fr}
.like-switch button{border:0;color:var(--text);background:transparent;font:inherit;font-weight:600;font-size:14px;min-height:42px;border-radius:15px}
.like-switch button[aria-pressed=true]{color:var(--ink);background:var(--accent)}
.like-card{gap:14px;padding:14px;grid-template-columns:minmax(0,1fr)}
.like-person{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.like-person .identity{justify-content:flex-start;flex:1 1 125px}
.like-person .identity span{width:44px;height:44px}
.like-person small{display:flex;align-items:center;gap:4px;margin-top:4px;opacity:.72}
.like-person em{font-style:normal;text-overflow:ellipsis;overflow:hidden}
.like-card .primary-btn,.like-card .undo-like{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;font-size:14px}

html,body,.app *{scrollbar-color:#45485e #15162355;scrollbar-width:thin}
::-webkit-scrollbar{width:5px;height:5px}
::-webkit-scrollbar-thumb{background:#45485e;border-radius:20px}
::-webkit-scrollbar-track,::-webkit-scrollbar-corner{background:#15162355}
.app textarea.resize-none{resize:none!important;overflow:auto}
.app textarea[name=description]{height:104px;min-height:104px;max-height:104px}
.app :is(input,textarea,button){box-sizing:border-box}
.app :is(input,textarea):focus-visible,.app button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.app :is(.panel,.people-sheet,.profile-card,.like-card,.media-row,.pill,.thread-head,.write,.tools){backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.app :is(.panel,.profile-card,.people-sheet){border-radius:24px}
.app .fields :is(input,textarea),.app .conversation,.app .primary-btn,.app .text-btn{border-radius:16px}
.app .pill,.app .summary{display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:16px;background:var(--panel2);color:var(--text);padding:10px;font:inherit;font-weight:600;font-size:13px;justify-content:center}
.app .pill[aria-pressed=true],.app .tags button[aria-pressed=true]{color:var(--ink);background:var(--accent)}
.app .report-box{padding:22px;border:1px solid var(--line);background:var(--panel);max-height:90dvh;overflow:auto}
.reason-list,.details,.account,.live,.results{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
.reason-list .pill{justify-content:space-between;text-align:left;padding:13px}
.responses{display:flex;flex-wrap:wrap;gap:8px}
.responses .primary-btn{flex:2 1 158px}
.responses .pill{flex:1}
.live{padding:18px}
.live video{display:block;width:100%;height:62dvh;background:#10121c;object-fit:contain;border-radius:24px}
.people-sheet:has(>.live),.people-sheet[aria-label="Новое видео"]{height:auto;max-height:94dvh}
.people-sheet[aria-label="Анкета"]>header{height:0;padding:0;justify-content:flex-end;background:transparent}
.people-sheet[aria-label="Анкета"]>header button{margin:0 12px 0 0;transform:translateY(42px);background:#161521b0;backdrop-filter:blur(12px);color:white}
.slides{scrollbar-width:none}
.slides::-webkit-scrollbar{display:none}
.indicators{position:absolute;inset:12px 14px auto;display:flex;gap:5px;pointer-events:none;z-index:2}
.indicators i{background:#15132355;box-shadow:0 1px 5px #0003;border-radius:6px;height:4px;flex:1}
.indicators .lit{background:white}
.portrait{position:relative;overflow:hidden;border-radius:28px;box-shadow:0 16px 38px #0003;isolation:isolate}
.portrait :is(.photo-slide,.profile-art){height:clamp(440px,70dvh,700px)}
.portrait .caption{position:absolute;inset:auto 0 0;display:grid;gap:12px;color:#fff;padding:110px 20px 20px;background:linear-gradient(transparent,#09091ac7 49%,#09091af5);pointer-events:none;overflow-wrap:anywhere}
.portrait .caption h1{color:white;font-size:clamp(32px,8vw,46px);margin:0}
.portrait .caption h1 span{font-weight:400}
.portrait .caption>div,.badges{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.badges span{background:#ffffff20;border:1px solid #ffffff36;backdrop-filter:blur(10px);border-radius:16px;padding:6px 10px;font-size:13px}
.app .portrait .primary-btn,.app .live .primary-btn{display:flex;align-items:center;justify-content:center;gap:8px;color:var(--ink);background:var(--accent);min-height:46px;pointer-events:auto;margin:5px 0 0}
.portrait .slide-arrow{z-index:3}
.app .expand-photo{position:absolute;top:24px;right:12px;z-index:4;display:grid;place-items:center;width:40px;height:40px;border:1px solid #ffffff30;border-radius:50%;background:#10121ccc;color:white;cursor:pointer}
dialog.full-photo{position:fixed;inset:0;margin:0;padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;background:#090a10;color:white;overflow:hidden}
dialog.full-photo::backdrop{background:#090a10}
dialog.full-photo .expand-photo{top:calc(12px + env(safe-area-inset-top))}
.app dialog.full-photo>img{display:block;width:100%;height:100%;object-fit:contain;cursor:zoom-out}
.tags.goals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.tags.goals button{min-height:64px;border-radius:16px;overflow-wrap:anywhere;text-align:left}
.details dl{margin:14px 0}
.details dl div{display:grid;grid-template-columns:40% 1fr;gap:12px;border-bottom:1px solid var(--line);padding:12px 0;font-size:14px}
.details dt,.media-row small{color:var(--muted)}
.details dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.results{max-height:330px;overflow:auto}
.media-row{display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:10px;border:1px solid var(--line);border-radius:18px;background:var(--panel2);padding:10px;font-size:14px;overflow-wrap:anywhere}
.media-row img{width:48px;height:56px;object-fit:contain;border-radius:12px}
.media-row small{display:block;margin:4px 0}
.media-row .pill{padding:7px}
.app .music-choice{margin:20px 0 0;min-width:0}
.app .music-choice legend{padding:0 0 10px;font-size:15px;font-weight:600;line-height:1.35;color:var(--text)}
.app .music-choice-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));gap:7px}
.app .music-choice-grid .pill{display:flex;justify-content:center;min-height:42px;width:100%;padding:7px 5px;font:inherit;font-size:13px;font-weight:500;line-height:1.25;white-space:normal;cursor:pointer}
.app .music-choice-grid .pill[aria-pressed=true]{background:var(--panel2);border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);color:var(--text)}
.app .music-choice-grid svg{flex:none}
.app .media-heading{display:flex;align-items:center;gap:10px;line-height:1.2;margin:8px 0;font-weight:700}
.app .media-heading svg{flex:none;color:var(--accent)}
.app .media-heading small{font-weight:500;display:block;font-size:13px;margin-top:3px;color:var(--muted)}
.app .media-row .media-link{grid-column:1/-1;display:flex;width:100%;max-width:100%;justify-content:center;align-items:center;gap:7px;box-sizing:border-box;white-space:normal;text-align:center;text-decoration:none;color:var(--text);font-size:12px;font-weight:500;line-height:18px;padding:6px 12px;min-height:32px;border:1px solid var(--line);border-radius:11px;background:var(--panel2);pointer-events:auto}
.app .media-link svg{flex:none}
.app .media-link:hover{border-color:var(--accent)}
.app .media-link:active{opacity:.76}
.app .gallery-frame{position:relative;isolation:isolate;overflow:hidden}
.app .gallery-frame .slide-arrow{z-index:3}
.app .gallery-frame .glass-cover{z-index:2}
.app .slide-info{position:absolute;inset:auto 0 0;display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:52px 16px 14px;pointer-events:none;color:white;background:linear-gradient(transparent,rgba(6,7,17,.75) 40%,rgba(6,7,17,.94));font-size:14px;line-height:1.35;overflow-wrap:anywhere;text-shadow:0 1px 5px #0008}
.app .slide-info .photo-name{font-size:clamp(22px,6vw,32px);line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.app .photo-place{display:flex;align-items:center;gap:5px}
.app .slide-info .photo-bio{margin:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;white-space:pre-line}
.app .photo-tags{display:flex;flex-wrap:wrap;gap:5px;max-height:140px;overflow:auto;pointer-events:auto;scrollbar-width:thin;scrollbar-color:#ffffff60 transparent}
.app .photo-tags span{padding:5px 9px;border:1px solid #ffffff36;background:#121324aa;border-radius:15px;font-size:12px}
.app .slide-info .media-row{--text:#fff;--line:#ffffff30;--muted:#d6d6e5;--panel2:#ffffff12;color:white;background:#101222c9;grid-template-columns:36px minmax(0,1fr);gap:6px 10px;padding:8px;border-radius:15px;text-shadow:none}
.app .slide-info .media-row img{width:36px;height:36px;border-radius:8px}
.app .slide-info .media-row :is(b,small){display:block;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;margin:0}
.app .portrait .primary-btn.edit-portrait{width:100%;border-radius:0;margin:0}
.app .profile-art{position:relative}
.chat-row{position:relative;padding:14px 0;border-bottom:1px solid var(--line);text-align:left;min-width:0}
.chat-row .identity{width:100%;justify-content:start;gap:12px}
.chat-row .identity span{width:49px;height:49px}
.chat-row .identity b{align-self:flex-start;margin-top:3px;padding-right:90px}
.chat-row .identity small,.thread-head .identity small{display:none}
.app .chat-row .summary{position:absolute;bottom:15px;left:61px;right:0;justify-content:space-between;text-align:left;font-weight:400;background:none;border:0;color:var(--muted);padding:0}
.summary>span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.summary time{position:absolute;right:0;bottom:26px;font-size:11px}
body:has(.chat-mode){overflow:hidden}
.app.chat-mode :is(.tabs,.topbar){display:none}
.app.chat-mode .thread{position:fixed;top:0;left:50%;transform:translateX(-50%);width:min(100%,680px);height:100dvh;display:grid;grid-template-rows:auto minmax(0,1fr) auto;background:var(--panel);z-index:40;color:var(--text)}
.thread-head,.write,.attachments,.tools,.bubble footer{display:flex;align-items:center;gap:6px}
.thread-head{position:sticky;top:0;z-index:20;justify-content:space-between;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));border-bottom:1px solid var(--line)}
.thread-head .text-btn,.thread-head .flag{flex:none;margin:0}
.thread .flag{font-size:0;padding:7px;gap:0}
.history{overflow:auto;overscroll-behavior:contain;overflow-anchor:none;background:radial-gradient(ellipse at top left,color-mix(in srgb,var(--accent) 10%,transparent),transparent 80%)}
.history>div{display:grid;gap:8px;padding:14px 12px}
.thread .bubble{min-width:0;max-width:85%;overflow-wrap:anywhere;white-space:pre-wrap;padding:10px 13px 5px;border-radius:19px 19px 19px 5px}
.thread .bubble.mine{background:color-mix(in srgb,var(--accent) 22%,var(--panel));color:var(--text);border-radius:19px 19px 5px 19px}
.bubble footer{justify-content:flex-end;font-size:11px;color:var(--muted)}
.checks{letter-spacing:-3px;padding-right:3px;font-weight:bold;color:var(--muted)}
.checks.read{color:var(--accent)}
.bubble :is(img,video){display:block;border-radius:14px;max-width:100%;max-height:46dvh}
.bubble img.sticker{max-width:130px}
.write{position:relative;border-top:1px solid var(--line);padding:10px 8px calc(10px + var(--safe))}
.write input[name=text]{min-width:0;flex:1;padding:12px 10px;border:1px solid var(--line);border-radius:16px;background:var(--panel2);color:var(--text);font:inherit;font-size:16px}
.app .write .primary-btn,.app .write .pill{width:auto;margin:0;min-height:39px;padding:9px;display:flex;justify-content:center;align-items:center}
.write .tools,.write .chat-warning{position:absolute;bottom:100%;left:8px;right:8px;background:var(--panel);padding:12px;border:1px solid var(--line);border-radius:20px;flex-wrap:wrap;box-shadow:0 5px 28px #0003}
.write .tools{z-index:2}
@media(max-width:480px){.app .section-head .add-video{width:auto;font-size:14px;padding:10px 14px;gap:7px}.thread-head .text-btn{padding:8px}}
.app input[type=range]{appearance:none;display:block;width:100%;height:6px;border:0;border-radius:12px;padding:0;background:color-mix(in srgb,var(--accent) 32%,var(--panel2));margin:14px 0}
.app input[type=range]::-webkit-slider-thumb{appearance:none;width:20px;height:20px;border-radius:50%;border:2px solid var(--panel);background:var(--accent)}
.app input[type=range]::-moz-range-thumb{width:18px;height:18px;border-radius:50%;border:2px solid var(--panel);background:var(--accent)}
.app input[type=file][hidden]{display:none!important}
.app .chat-row .summary{width:auto}
.app .attachments{border:none;margin:0;padding:0;min-width:0}
.app .chat-row .identity{min-height:49px}
.app .thread .history>div{grid-template-columns:minmax(0,1fr)}
.app .thread .bubble{box-sizing:border-box}
.app .thread .bubble video,.app .compose video,.app .watch,.app .video-grid button{border-radius:16px}
.app .thread-head .identity{flex:1}

.app .height-control input[type=range]{width:100%;padding:0;accent-color:var(--accent);height:32px;cursor:pointer;color-scheme:dark}
.height-control output{font-weight:700;color:var(--accent)}
.app .ai-stack{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.app .ai-line,.app .ai-dialog h2,.app .ai-match{display:flex;align-items:center;gap:8px}
.app .ai-line{justify-content:space-between;flex-wrap:wrap}
.app .ai-trigger,.app .ai-photo .pill,.app .ai-dialog .pill{justify-content:center;min-height:38px;padding:8px 12px;font-size:13px;font-weight:600}
.app .ai-trigger,.app .ai-report strong{background:color-mix(in srgb,var(--accent) 15%,var(--panel));border:1px solid color-mix(in srgb,var(--accent) 45%,var(--line))}
.app dialog.ai-dialog{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(92vw,490px);max-width:92vw;max-height:88dvh;overflow:auto;overscroll-behavior:contain;padding:clamp(14px,4vw,24px);border:1px solid var(--line);border-radius:24px;color:var(--text);background:var(--panel);box-shadow:0 24px 84px #0006;backdrop-filter:blur(24px)}
.app .ai-dialog::backdrop{background:#070812b8;backdrop-filter:blur(7px)}
.app .ai-dialog h2{margin:0;font-size:20px}
.app .ai-dialog small{font-size:13px;color:var(--muted);line-height:1.45}
.app .ai-answer{display:grid;grid-template-columns:minmax(0,1fr) 40px;gap:7px;align-items:center}
.app .ai-answer label{grid-column:1/-1;line-height:1.35}
.app .ai-answer textarea,.app #profile-bio{width:100%;margin:0;resize:none;padding:11px 12px;border:1px solid var(--line);border-radius:15px;background:var(--panel2);color:var(--text)}
.app .ai-answer textarea{height:66px;min-height:66px}
.app .ai-dialog .ai-mic{width:40px;height:40px;border-radius:50%;padding:0}
.app .ai-dialog .ai-mic[aria-pressed=true]{background:#c82650;color:white}
.app .ai-stack button:disabled{opacity:.6;cursor:default}
.app .ai-stack [role=alert]{color:var(--text);border-left:3px solid #ee6f87;padding-left:9px}
.app .ai-result,.app .ai-report{background:var(--panel2);margin:0;padding:13px;border-radius:16px;line-height:1.45;overflow-wrap:anywhere;white-space:pre-wrap}
.app .ai-photos{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:12px;align-items:start}
.app .ai-photos:empty{display:none}
.app .ai-photo{border-radius:20px;padding:10px;background:var(--panel2);border:1px solid var(--line);gap:9px}
.app .ai-photo .fit-photo.edit-photo{width:100%;height:clamp(155px,26dvh,240px)}
.app .ai-tools{display:flex;gap:6px;flex-wrap:wrap}
.app .ai-photo .pill{flex:1 0 96px;padding:6px 4px;gap:4px;font-size:12px}
.app .ai-report{font-size:13px}
.app .ai-report strong{border-radius:12px;padding:3px 8px}
.app .ai-report ol{padding-left:19px;margin:6px 0 0;list-style:decimal}
.app .ai-report li+li{margin-top:5px}
.app .ai-spin{animation:ai-rotate 1s linear infinite}
@keyframes ai-rotate{to{transform:rotate(360deg)}}
.app .ai-candidate{position:relative}
.app .ai-match{position:absolute;top:26px;left:12px;z-index:3;pointer-events:none;background:#151529d9;backdrop-filter:blur(12px);border:1px solid #ffffff38;border-radius:18px;color:white;font-size:12px;font-weight:600;padding:7px 10px;gap:5px}
.app .ai-match svg{color:#cdb4ff}
.app .profile-editor,.app .likes-panel{grid-template-columns:minmax(0,1fr)}
.app .likes-list{display:flex;flex-direction:column;gap:12px;min-width:0}
.app .likes-list .like-card{flex:none}
.app :is(.name-line,.interests,.badges,.panel-heading,.bubble footer){display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.app :is(.portrait .caption,.name-line,.profile-info,.like-person,.chat-heading,.write,.media-row,.identity b,.section-head,.panel-heading)>*{min-width:0;max-width:100%;box-sizing:border-box}
.app :is(.truncate,.portrait h1,.name-line h2,.name-line button,.badges span,.identity em,.identity b,.panel-heading h2,.section-head h1){white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;min-width:0}
.app .toast button{background:transparent;border:0;color:inherit;font-size:18px}
.app .identity small{display:flex;align-items:center;gap:3px}
.app .identity small svg{flex:none}
.app .chat-row .identity small,.app .thread-head .identity small{display:none}
.app .interests span,.app .tags button{max-width:100%;overflow-wrap:anywhere;white-space:normal;box-sizing:border-box}
.app .portrait .caption{grid-template-columns:minmax(0,1fr)}
.app .portrait .photo-slide img{cursor:pointer}
.app .live video{height:min(53dvh,520px);max-width:100%;object-fit:contain}
.app .live button{overflow-wrap:anywhere}
.app .toast{position:fixed;left:50%;transform:translateX(-50%);width:max-content;max-width:90vw;border-radius:20px;box-sizing:border-box}
.app .thread{grid-template-columns:minmax(0,1fr)}
.chat-heading{min-width:0;background:var(--panel)}
.pinned,.record-panel,.pending-media{display:flex;align-items:center;gap:8px;min-width:0;justify-content:space-between}
.pinned{border-left:3px solid var(--accent);background:var(--panel2);margin:4px 12px;border-radius:8px}
.pinned button{background:none;color:inherit;border:0;text-align:left;min-width:0;padding:8px}
.pinned button:first-child,.record-panel{flex:1}
.pinned strong,.pinned span{display:block;font-size:13px}
.pinned strong,.record-panel span{color:var(--accent)}
.app .write{flex-wrap:wrap}
.app .write .attachments{margin:0;padding:0}
.app .tags.media-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.app .media-tabs button{min-height:44px;border-radius:15px}
.app .media-row{overflow-wrap:anywhere}
.app .fit-photo{display:block;position:relative;overflow:hidden;isolation:isolate;width:100%;height:100%;flex:none;background:#10121c}
.app .fit-photo>i{position:absolute;inset:-12%;background-size:cover;background-position:center;filter:blur(24px);opacity:.4;pointer-events:none}
.app .fit-photo>img{display:block;position:relative;width:100%;height:100%;max-width:100%;object-fit:contain;object-position:center;background:transparent}
.app .fit-photo>img.obscured{filter:blur(24px)}
.app .fit-photo.edit-photo{width:96px;height:120px;border-radius:14px}
.app .fit-photo.preview-photo{height:clamp(150px,26vh,250px)}
.app .fit-photo.chat-photo{height:auto;max-width:100%;border-radius:14px}
.app .chat-photo>img{height:auto;max-height:46dvh}
.app .chat-photo.sticker{width:130px}
.app .fit-photo.draft-photo{width:100px;height:100px;border-radius:12px}
.app .my-avatar{display:inline-grid;width:34px;height:34px;border-radius:50%;vertical-align:middle;flex:none;place-items:center;font:600 16px system-ui}
.app .avatar-empty{background:#8654cf;color:white}
.app .my-heading{display:flex;align-items:center;gap:7px;min-width:0;font-size:14px;letter-spacing:normal}
.app .my-heading b{max-width:clamp(50px,calc(100vw - 315px),180px);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.app .brand{min-width:0}
.app .fit-photo:is(.my-avatar,.round-photo)>img{box-sizing:border-box;padding:14.65%}
.app .dossier{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:16px;overflow-wrap:anywhere}
.app .dossier-photo{height:clamp(210px,48dvh,460px);border-radius:18px}
.app .dossier-message{padding:12px;border:1px solid var(--line);border-radius:16px;background:var(--panel2);white-space:pre-wrap}
.app .dossier-message.flagged{border:2px solid #ee9662;background:#e992531a}
.app .dossier-message video{max-width:100%;max-height:40dvh}
.pending-media{flex:0 0 100%;background:var(--panel2);border-radius:16px;padding:6px}
.pending-media :is(img,video){max-height:120px;max-width:75%;border-radius:12px}
.app .write .chat-warning{position:static;flex-basis:100%;padding:8px;font-size:13px}
.app .bubble footer .pill{font-size:12px;padding:5px 8px;margin-right:auto}
.app .record-panel{height:44px;background:var(--panel2);padding:0 4px;border-radius:16px}


`}</style>

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">v</span>
          <span>vibe</span>
          {me && verified ? (
            <span className="my-heading">
              <MyAvatar profile={me} policy={photoPolicy} />
              <b>
                {me.name}, {me.age}
              </b>
            </span>
          ) : (
            <span className="beta">BETA</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {token &&
            verified &&
            !settingsOpen &&
            ['overview', 'discover', 'likes', 'chats', 'admin'].includes(
              tab,
            ) && (
              <button
                className="icon-btn"
                disabled={busy}
                aria-label="Настройки профиля"
                onClick={() => {
                  setSettingsOpen(false);
                  setNotice('');
                  editProfile(me);
                }}
              >
                <Settings size={19} />
              </button>
            )}
          <button
            disabled={busy}
            className="icon-btn"
            onClick={() => setSettingsOpen((v) => !v)}
            aria-label="Оформление"
          >
            <Palette size={19} />
          </button>
        </div>
      </header>
      <div className="layout">
        {(!token || tab === 'verification') && <Presentation />}{' '}
        <fieldset disabled={busy && !inChat}>
          {settingsOpen && (
            <section className="panel settings-panel">
              <div className="panel-heading">
                <div>
                  <div className="eyebrow">VIBE</div>
                  <h1>Настройки</h1>
                </div>
                <button
                  className="text-btn"
                  onClick={() => setSettingsOpen(false)}
                >
                  Готово
                </button>
              </div>
              <div className="section-title">
                <Sparkles />
                <div>
                  <h2>Оформление</h2>
                  <p>Выберите тему</p>
                </div>
              </div>
              <div className="theme-grid">
                {themes.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => changeTheme(t.id)}
                    className={`theme-option ${theme === t.id ? 'chosen' : ''}`}
                  >
                    <span className={`swatch ${t.id}`} />
                    <b>{t.label}</b>
                    <small>{t.note}</small>
                  </button>
                ))}
              </div>
              <fieldset className="music-choice">
                <legend>Предпочитаемый музыкальный сервис</legend>
                <div className="music-choice-grid">
                  {musicChoices.map((service) => (
                    <button
                      key={service}
                      type="button"
                      className="pill"
                      aria-pressed={preferredMusic === service}
                      onClick={() => chooseMusic(service)}
                    >
                      {service === 'auto' ? <Headphones size={17} aria-hidden="true" />
                        : <ServiceMark source={service} />}
                      {service === 'auto' ? 'Как у автора' : sources[service]}
                    </button>
                  ))}
                </div>
              </fieldset>
            </section>
          )}
          <div hidden={settingsOpen}>
            {ban ? (
              <section className="kyc">
                <h1>Аккаунт заблокирован</h1>
                <p>{ban}</p>
                <button className="primary-btn" onClick={logout}>
                  Выйти
                </button>
              </section>
            ) : !token && telegram ? (
              <section className="kyc">
                <div className="eyebrow">
                  <Send size={18} />
                  TELEGRAM
                </div>
                <h1>
                  {busy ? 'Входим через Telegram…' : 'Вход через Telegram'}
                </h1>
                {!busy && (
                  <button
                    className="primary-btn"
                    onClick={() => run(loginTelegram)}
                  >
                    Войти через Telegram
                  </button>
                )}
              </section>
            ) : !token ? (
              <form autoComplete="off"
                noValidate
                key="auth"
                className="panel fields"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!validate(e.currentTarget)) return;
                  const data = new FormData(e.currentTarget);
                  void run(async () => {
                    const { token: key } = await request<{ token: string }>(
                      register ? '/auth/register' : '/auth/login',
                      '',
                      Object.fromEntries(data),
                    );
                    localStorage.setItem('vibe_token', key);
                    setToken(key);
                    await start(key);
                  });
                }}
              >
                <div
                  className="segments"
                  role="group"
                  aria-label="Вход или регистрация"
                >
                  {['Войти в аккаунт', 'Создать аккаунт'].map((label, i) => (
                    <button
                      type="button"
                      key={label}
                      aria-pressed={register === (i === 1)}
                      onClick={() => {
                        setRegister(i === 1);
                        reveal(false);
                        setNotice('');
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {page.searchParams.get('verify') === '1' && (
                  <p>
                    Для проверки личности войдите в тот же аккаунт, что и на
                    компьютере.
                  </p>
                )}
                <h1>{register ? 'Знакомимся?' : 'С возвращением!'}</h1>
                <label>
                  Email
                  <input autoComplete="off"
                    name="email"
                    type="email"
                    required
                  />
                </label>
                <label htmlFor="password">Пароль</label>
                <div className="password-wrap">
                  {' '}
                  <input autoComplete="off"
                    name="password"
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    minLength={register ? 6 : 1}
                    required
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword ? 'Скрыть пароль' : 'Показать пароль'
                    }
                    onClick={() => reveal(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
                <button className="primary-btn">
                  {register ? 'Зарегистрироваться' : 'Войти'}
                </button>
              </form>
            ) : tab === 'verification' ? (
              <section className="kyc">
                <div className="eyebrow">
                  {status === 'pending' ? (
                    <Clock size={23} />
                  ) : (
                    <ShieldCheck size={23} />
                  )}
                  Проверка личности
                </div>
                {scanning ? (
                  <div role="status" className="fields">
                    <div className="scanner" />
                    Идёт автоматическая проверка документа...
                  </div>
                ) : status === 'pending' ? (
                  <>
                    <h1>Документ на проверке.</h1>
                    <p>
                      Заявка передана модератору. После подтверждения нажмите
                      «Проверить статус».
                    </p>
                  </>
                ) : status === 'unknown' ? (
                  <>
                    <h1>{busy ? 'Проверяем статус…' : 'Статус недоступен'}</h1>
                    <p>Доступ к разделам закрыт до подтверждения.</p>
                  </>
                ) : (
                  <>
                    <h1>
                      {status === 'rejected'
                        ? 'Документ отклонён'
                        : 'Подтвердите личность'}
                    </h1>
                    {!desktopUpload && <PhoneLink />}
                    <button
                      className="primary-btn desktop-action"
                      onClick={() => setDesktopUpload(!desktopUpload)}
                    >
                      {desktopUpload
                        ? 'Перейти к QR-коду'
                        : 'Загрузить фото с компьютера'}
                    </button>
                    <form autoComplete="off"
                      noValidate
                      className={
                        'fields ' + (desktopUpload ? '' : 'desktop-hidden')
                      }
                      onSubmit={(e) => {
                        e.preventDefault();
                        const data = new FormData();
                        const file = documentFile;
                        if (!file || !imageFile(file)) {
                          setNotice('Выберите фото документа.');
                          return;
                        }
                        data.append('documentType', documentType);
                        if (!back) {
                          setNotice('Добавьте снимок обратной стороны.');
                          return;
                        }
                        data.append('front', file);
                        if (back) data.append('back', back);
                        void run(async () => {
                          setScanning(true);
                          try {
                            const result = await request<StatusReply>(
                              '/verification',
                              token,
                              data,
                            );
                            setBack(null);
                            setDocumentFile(null);
                            if (result.verificationStatus === 'rejected') {
                              setStatus('rejected');
                              return;
                            }
                            if (
                              result.verificationStatus === 'approved' ||
                              result.verificationStatus === 'verified'
                            ) {
                              if (!me) {
                                await start(token);
                                return;
                              }
                              setStatus('verified');
                              await discover(token);
                            } else if (result.verificationStatus === 'pending')
                              setStatus('pending');
                            else await checkStatus(token, !!me);
                          } finally {
                            setScanning(false);
                          }
                        });
                      }}
                    >
                      <b>Тип документа</b>
                      <div
                        className="choices"
                        role="group"
                        aria-label="Тип документа"
                      >
                        {documentOptions.map(([id, label, Icon]) => (
                          <button
                            type="button"
                            key={id}
                            aria-pressed={documentType === id}
                            onClick={() => {
                              if (id !== documentType) {
                                setDocumentType(id);
                                setBack(null);
                                setDocumentFile(null);
                              }
                            }}
                          >
                            <Icon />
                            {label}
                          </button>
                        ))}
                      </div>
                      <div className="side">
                        <b>Лицевая сторона</b>
                        <PhotoPicker
                          file={documentFile}
                          onChange={setDocumentFile}
                        />
                      </div>
                      <div className="side">
                        <b>Обратная сторона</b>
                        <PhotoPicker file={back} onChange={setBack} />
                      </div>
                      <small>
                        Снимите обе стороны целиком, без бликов. Снимки не
                        публикуются в анкете.
                      </small>
                      <button className="primary-btn">
                        Отправить на проверку
                      </button>
                    </form>
                  </>
                )}
                <div className="kyc-actions">
                  {' '}
                  <button
                    type="button"
                    className={
                      status === 'unknown' || status === 'pending'
                        ? 'primary-btn'
                        : 'text-btn'
                    }
                    onClick={() => run(() => checkStatus(token, !!me))}
                  >
                    Проверить статус
                  </button>
                  <button className="text-btn" onClick={logout}>
                    Выйти
                  </button>
                </div>
              </section>
            ) : tab === 'start' ? (
              <button
                className="primary-btn"
                onClick={() => run(() => start(token))}
              >
                Загрузить профиль
              </button>
            ) : tab === 'account' && me ? (
              <section className="account">
                <article className="portrait">
                  <Gallery expandable profile={me} age={me.age} policy={photoPolicy} />
                  <button type="button" className="primary-btn edit-portrait" onClick={() => editProfile(me)}>
                    <Pencil size={17} /> Редактировать анкету
                  </button>
                </article>
                <section className="panel">
                  {me.bio && <p className="bio">{me.bio}</p>}
                  <Details profile={me} />
                  <button type="button" className="text-btn" onClick={logout}>
                    Выйти
                  </button>
                </section>
              </section>
            ) : tab === 'profile' ? (
              <form autoComplete="off"
                noValidate
                key="profile"
                className="panel fields profile-editor"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!validate(e.currentTarget)) return;
                  const { _point, ...fields } = Object.fromEntries(
                    new FormData(e.currentTarget),
                  );
                  if (!gender) {
                    setNotice('Выберите пол');
                    return;
                  }
                  if (chosen.length < 3) {
                    setNotice('Выберите хотя бы три интереса');
                    return;
                  }

                  void run(async () => {
                    const photos = photoFile
                      ? await uploadPhoto()
                      : (me?.photos ?? registrationPhotos);
                    if (!me && photos.length < 1)
                      throw new ApiError(400, 'Добавьте хотя бы одно фото.');
                    const payload = {
                      ...fields,
                      photos,
                      height: fields.height ? Number(fields.height) : null,
                      languages: JSON.parse(String(fields.languages)),
                      mediaFavorites: JSON.parse(String(fields.mediaFavorites)),
                      gender: me?.gender ?? gender,
                      lookingFor,
                      age: Number(fields.age),
                      interests: chosen,
                    };
                    const reply = await request<
                      { profile?: Profile } & Partial<Profile>
                    >('/profile', token, payload);
                    const saved = reply.profile ?? reply;
                    const profile =
                      saved.userId &&
                      saved.name &&
                      Array.isArray(saved.photos) &&
                      Array.isArray(saved.interests) &&
                      saved.age &&
                      Array.isArray(saved.mediaFavorites)
                        ? (saved as Profile)
                        : (
                            await request<{ profile: Profile }>(
                              '/profile/me',
                              token,
                            )
                          ).profile;
                    if (
                      !profile?.userId ||
                      (me && profile.userId !== me.userId)
                    )
                      throw new ApiError(
                        502,
                        'Сервер не подтвердил данные анкеты.',
                      );
                    const locationKey = 'vibe_location_' + profile.userId;
                    try {
                      if (_point)
                        localStorage.setItem(locationKey, String(_point));
                      else if (profile.city !== me?.city)
                        localStorage.removeItem(locationKey);
                    } catch {
                      setNotice(
                        'Город сохранён, но браузер не сохранил координаты.',
                      );
                    }
                    setMe(profile);
                    if (!me || me.age !== profile.age) defaults(profile.age);
                    setRegistrationPhotos([]);
                    setNotice('Изменения сохранены');
                  });
                }}
              >
                <h1>Моя анкета</h1>
                <label className="profile-field">
                  <span className="text-xs font-medium uppercase tracking-wider opacity-70">
                    Имя
                  </span>

                  <input autoComplete="off"
                    name="name"
                    placeholder="Как вас зовут?"
                    required
                    pattern=".*\S.*"
                    defaultValue={me?.name ?? ''}
                  />
                </label>
                <label className="profile-field">
                  <span className="text-xs font-medium uppercase tracking-wider opacity-70">
                    Возраст
                  </span>

                  <input autoComplete="off"
                    name="age"
                    placeholder="Сколько вам лет?"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    required
                    value={age}
                    onChange={(e) => {
                      setAge(e.target.value.replace(/\D/g, ''));
                    }}
                  />
                </label>
                <ChoiceRow
                  title="Пол"
                  value={gender}
                  select={setGender}
                  locked={hasProfile}
                  options={[
                    ['male', 'Мужской'],
                    ['female', 'Женский'],
                  ]}
                />
                <ChoiceRow
                  title="Кого ищу"
                  value={lookingFor}
                  select={setLookingFor}
                  options={[
                    ['all', 'Всех'],
                    ['male', 'Мужчин'],
                    ['female', 'Женщин'],
                  ]}
                />
                <CityField initial={me?.city || ''} />
                <BioEditor initial={me?.bio || ''} token={token} run={run} />
                <b>Интересы</b>
                <small className="tag-hint" aria-live="polite">
                  Выбрано: {chosen.length} (минимум 3)
                </small>
                <div className="tags">
                  {[...new Set([...tags, ...chosen])].map((t) => (
                    <button
                      type="button"
                      key={t}
                      aria-pressed={chosen.includes(t)}

                      onClick={() =>
                        choose((old) =>
                          old.includes(t)
                            ? old.filter((x) => x !== t)
                            : [...old, t],
                        )
                      }
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <ExtendedFields initial={me} />
                <b>Фотографии</b>

                <div className="ai-photos">
                  {(me
                    ? visiblePhotos(me, Math.min(me.age, Number(age)))
                    : registrationPhotos
                  ).map((p, i) => (
                    <PhotoTools
                      key={p.id ?? p.photoId ?? p.url}
                      photo={p}
                      position={i + 1}
                      token={token}
                      run={run}
                      replace={(updated) => {
                        const apply = (photos: Photo[]) => photos.map((photo) =>
                          photo === p || (p.id != null && photo.id === p.id && photo.url === p.url)
                            ? updated : photo,
                        );
                        if (me) setMe((current) => current?.userId === me.userId
                          ? { ...current, photos: apply(current.photos ?? []) } : current);
                        else setRegistrationPhotos(apply);
                        setNotice('Фото улучшено');
                      }}
                    />
                  ))}
                </div>
                <PhotoPicker file={photoFile} onChange={setPhotoFile} />
                {!me && (
                  <small>
                    Для регистрации нужно хотя бы одно фото. Снимок загрузится
                    при сохранении.
                  </small>
                )}
                {me && photoFile && (
                  <button
                    type="button"
                    className="conversation"
                    onClick={() =>
                      run(async () => {
                        await uploadPhoto();
                        setNotice('Фото загружено.');
                      })
                    }
                  >
                    <Upload size={16} /> Загрузить фото
                  </button>
                )}

                <button
                  className="primary-btn"
                  disabled={
                    chosen.length < 3 ||
                    (!me && !photoFile && !registrationPhotos.length)
                  }
                >
                  Сохранить
                </button>
                {me && !verified && (
                  <button
                    className="conversation"
                    type="button"
                    onClick={() => run(() => checkStatus(token))}
                  >
                    Перейти к верификации
                  </button>
                )}
                <button className="text-btn" type="button" onClick={logout}>
                  Выйти
                </button>
              </form>
            ) : tab === 'overview' ? (
              <section className="reels">
                <header className="section-head">
                  <h1>Лента</h1>
                  <button
                    className="add-video"
                    aria-label="Загрузить"
                    onClick={() => {
                      setNotice('');
                      compose(true);
                    }}
                  >
                    <Upload size={18} aria-hidden="true" />
                    Загрузить
                  </button>
                </header>
                <div
                  className="reel-list"
                  tabIndex={0}
                  aria-label="Видеолента"
                  ref={reelList}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    setActiveClip(
                      Math.round(el.scrollTop / Math.max(1, el.clientHeight)),
                    );
                  }}
                >
                  {!overview.length && (
                    <div className="no-clips">
                      <Clapperboard size={44} />
                      <h2>
                        {busy ? 'Загружаем видео…' : 'Здесь пока нет видео'}
                      </h2>
                    </div>
                  )}
                  {overview.map((clip, i) => (
                    <Reel
                      clip={clip}
                      active={
                        activeClip === i &&
                        !guest &&
                        !uploading &&
                        !settingsOpen &&
                        !report
                      }
                      open={showPerson}
                      age={me?.age ?? 0}
                      policy={photoPolicy}
                    />
                  ))}
                </div>
              </section>
            ) : tab === 'likes' ? (
              <section className="panel fields likes-panel">
                <div className="panel-heading">
                  <div>
                    <h1>Симпатии</h1>
                  </div>
                </div>
                <div
                  className="like-switch"
                  role="group"
                  aria-label="Список симпатий"
                >
                  <button
                    type="button"
                    aria-pressed={incoming}
                    onClick={() => setDirection('incoming')}
                  >
                    Лайкнули меня
                  </button>
                  <button
                    type="button"
                    aria-pressed={!incoming}
                    onClick={() => setDirection('outgoing')}
                  >
                    Мои лайки
                  </button>
                </div>
                {!likes && (
                  <small role="status">
                    {busy
                      ? 'Загружаем симпатии…'
                      : 'Ожидаем обновления списка…'}
                  </small>
                )}
                {likes && !rows.length && (
                  <div className="empty-chat">
                    <Heart size={32} />
                    <h2>
                      {incoming
                        ? 'Новых симпатий пока нет'
                        : 'Вы пока никого не лайкнули'}
                    </h2>
                  </div>
                )}
                <div className="likes-list flex flex-col gap-3">
                  {rows.map((row, index) => {
                    const nested =
                      row.user ?? (incoming ? row.fromUser : row.toUser);
                    const person = {
                      ...row,
                      ...nested,
                      ...(nested?.profile ?? row.profile),
                    };
                    const userId =
                      person.userId ??
                      (incoming ? row.fromUserId : row.toUserId) ??
                      nested?.id ??
                      row.profile?.id ??
                      (row.swipeId != null ? row.id : undefined);
                    const swipeId =
                      row.swipeId ??
                      (nested || row.profile || row.toUserId
                        ? row.id
                        : undefined);
                    const matched = !!(
                      row.isMatch ||
                      row.matched ||
                      row.isMatched ||
                      row.isMutual ||
                      row.matchId
                    );
                    const undoLabel = matched
                      ? telegram
                        ? 'Откатить мэтч за 20 ⭐'
                        : 'Откатить мэтч за 40 ₽'
                      : telegram
                        ? 'Откатить за 10 ⭐'
                        : 'Откатить за 20 ₽';
                    return (
                      <article
                        className="like-card"
                        key={direction + ':' + (swipeId ?? userId ?? index)}
                      >
                        {userId ? (
                          <div className="like-person">
                            <Identity
                              details
                              person={person}
                              open={() => showPerson(userId)}
                              age={me?.age ?? 0}
                              policy={photoPolicy}
                            />
                          </div>
                        ) : (
                          <span>Профиль недоступен</span>
                        )}
                        {incoming ? (
                          userId && (
                            <div className="responses">
                              <button
                                type="button"
                                className="primary-btn"
                                onClick={() => run(() => respond(userId, true))}
                              >
                                <Heart size={16} />
                                Лайкнуть в ответ
                              </button>
                              <button
                                type="button"
                                className="pill"
                                onClick={() =>
                                  run(() => respond(userId, false))
                                }
                              >
                                Отказать
                              </button>
                            </div>
                          )
                        ) : (
                          <button
                            type="button"
                            className="conversation undo-like"
                            disabled={!swipeId || invoice != null}
                            onClick={() =>
                              swipeId && run(() => undoLike(swipeId))
                            }
                          >
                            {invoice === swipeId
                              ? 'Ожидаем оплату…'
                              : undoLabel}
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ) : tab === 'admin' && admin && verified ? (
              <section className="fields moderation">
                <div className="panel-heading">
                  <h2>Модерация</h2>
                  <RefreshButton onClick={() => run(loadDashboard)} />
                </div>
                {dashboard && (
                  <>
                    <h3>Ручная проверка</h3>
                    {!(
                      dashboard.pendingVerifications ??
                      dashboard.verifications ??
                      dashboard.pending
                    )?.length && <p>Заявок нет</p>}
                    {(
                      dashboard.pendingVerifications ??
                      dashboard.verifications ??
                      dashboard.pending ??
                      []
                    ).map((v) => {
                      const profile = v.profile ?? v.user?.profile;
                      return (
                        <article className="panel fields" key={v.userId}>
                          <b>
                            {v.name ??
                              profile?.name ??
                              'Пользователь №' + v.userId}
                            , {v.age ?? profile?.age ?? '—'}
                          </b>
                          <small>
                            {documentOptions.find(
                              ([id]) => id === v.documentType,
                            )?.[1] ?? v.documentType}{' '}
                            · OCR {v.ocrScore ?? '—'}
                          </small>
                          <AdminDoc
                            token={token}
                            filename={v.frontFilename ?? v.frontPath ?? v.front}
                            label="Лицевая сторона"
                            onDenied={denied}
                          />
                          <AdminDoc
                            token={token}
                            filename={v.backFilename ?? v.backPath ?? v.back}
                            label="Обратная сторона"
                            onDenied={denied}
                          />
                          <div className="choices">
                            <button onClick={() => decide(v.userId, 'approve')}>
                              Одобрить
                            </button>
                            <button onClick={() => decide(v.userId, 'reject')}>
                              Отклонить
                            </button>
                          </div>
                        </article>
                      );
                    })}
                    <h3>Жалобы пользователей</h3>
                    {!dashboard.reports.length && <p>Жалоб нет</p>}
                    {dashboard.reports.map((r) => (
                      <article className="panel fields" key={r.id}>
                        <b>
                          {r.targetProfile?.name ??
                            r.targetName ??
                            r.targetUser?.profile?.name ??
                            'Пользователь'}{' '}
                          · №{r.targetUserId}
                        </b>
                        <strong>{r.reason}</strong>
                        <p>{r.details || 'Без комментария'}</p>
                        <Dossier
                          report={r}
                          age={me?.age ?? 0}
                          policy={photoPolicy}
                        />
                        <button
                          className="conversation"
                          onClick={() =>
                            decide(r.targetUserId, 'ban', r.reason)
                          }
                        >
                          Заблокировать аккаунт
                        </button>
                      </article>
                    ))}
                  </>
                )}
              </section>
            ) : tab === 'chats' ? (
              <section
                className={
                  chat ? 'thread h-[100dvh]' : 'panel fields text-left'
                }
              >
                {!chat ? (
                  <>
                    {!matches.length ? (
                      <div className="empty-chat">
                        <div className="chat-mark">
                          <MessageCircle size={38} />
                        </div>
                        <h2>Пока нет чатов</h2>
                        <p>
                          Когда симпатия окажется взаимной, здесь появится ваш
                          первый чат.
                        </p>
                        <button
                          className="primary-btn"
                          onClick={() => run(() => discover())}
                        >
                          Перейти к знакомствам
                        </button>
                      </div>
                    ) : (
                      <>
                        <h1>Ваши чаты</h1>
                        {matches.map((m) => {
                          const last: Partial<Message> | undefined =
                            typeof m.lastMessage === 'string'
                              ? {
                                  text: m.lastMessage,
                                  senderId: m.lastMessageSenderId,
                                  isRead: m.lastMessageRead,
                                }
                              : (m.lastMessage ?? undefined);
                          const open = () => run(() => openChat(m));
                          return (
                            <div className="chat-row text-left" key={m.matchId}>
                              <Identity
                                person={m.partner ?? { name: 'Пользователь' }}
                                open={open}
                                age={me?.age ?? 0}
                                policy={photoPolicy}
                                details
                              />
                              <button className="summary" onClick={open}>
                                <span>
                                  {last?.text ||
                                    (last?.type
                                      ? kinds[last.type]
                                      : 'Начните разговор')}
                                </span>
                                <Checks message={last} owner={me?.userId} />
                                <time>
                                  {timeOf(
                                    last?.createdAt ??
                                      last?.sentAt ??
                                      m.lastMessageAt,
                                    true,
                                  )}
                                </time>
                              </button>
                            </div>
                          );
                        })}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <div className="chat-heading">
                      <header className="thread-head sticky top-0 z-20">
                        <button
                          className="text-btn"
                          onClick={() => run(openMatches)}
                        >
                          ← Чаты
                        </button>
                        {chat.partner ? (
                          <Identity
                            details
                            person={chat.partner}
                            open={() => showPerson(chat.partner!.userId)}
                            age={me?.age ?? 0}
                            policy={photoPolicy}
                          />
                        ) : (
                          <b>Чат</b>
                        )}
                        {flag(chat.partner?.userId)}
                      </header>
                      {pinned && (
                        <div className="pinned">
                          <button
                            type="button"
                            onClick={() =>
                              document
                                .getElementById('msg-' + pinned.id)
                                ?.scrollIntoView({
                                  block: 'center',
                                  behavior: 'smooth',
                                })
                            }
                          >
                            <strong>Закреплённое сообщение</strong>
                            <span className="truncate">
                              {pinned.text || kinds[pinned.type ?? 'text']}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            aria-label="Открепить"
                            onClick={() => pin(null)}
                          >
                            <X size={18} />
                          </button>
                        </div>
                      )}
                    </div>
                    <div
                      className="history"
                      ref={messagePane}
                      onScroll={(e) => {
                        const p = e.currentTarget;
                        follow.current =
                          p.scrollHeight - p.scrollTop - p.clientHeight < 70;
                      }}
                    >
                      <div>
                        {!messages.length && <p>Напишите первое сообщение</p>}
                        {messages.map((m) => (
                          <div
                            key={m.id}
                            id={'msg-' + m.id}
                            onClick={(e) => {
                              if (
                                !(e.target as Element).closest('button,a,input')
                              )
                                selectMessage(selected === m.id ? null : m.id);
                            }}
                            className={
                              m.senderId === me?.userId
                                ? 'bubble mine'
                                : 'bubble'
                            }
                          >
                            <MessageContent m={m} />
                            <footer>
                              {selected === m.id ? (
                                <button
                                  className="pill"
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    pin(pinned?.id === m.id ? null : m)
                                  }
                                >
                                  {pinned?.id === m.id
                                    ? 'Открепить'
                                    : 'Закрепить'}
                                </button>
                              ) : (
                                <button
                                  className="pill"
                                  type="button"
                                  aria-label="Действия с сообщением"
                                  onClick={() => selectMessage(m.id)}
                                >
                                  •••
                                </button>
                              )}
                              {flag(m.senderId, m.id)}
                              <time>{timeOf(m.createdAt ?? m.sentAt)}</time>
                              <Checks message={m} owner={me?.userId} />
                            </footer>
                          </div>
                        ))}
                      </div>
                    </div>
                    <ChatComposer
                      busy={busy}
                      warning={chatError}
                      error={setChatError}
                      send={sendMessage}
                      share={() => sendMessage({ shareTelegram: true })}
                    />
                  </>
                )}
              </section>
            ) : (
              <>
                <section className="intro">
                  <div className="eyebrow">ЗНАКОМСТВА</div>
                  <h1>
                    Новые люди.
                    <br />
                    <span>Общие интересы.</span>
                  </h1>
                </section>
                <div className="discover-toolbar">
                  <div className="mode-label">
                    <span className="online-dot" /> Знакомства
                  </div>
                  {current && (
                    <RefreshButton onClick={() => run(() => discover())} />
                  )}
                  <button
                    className="filter-btn"
                    aria-expanded={filters}
                    onClick={() => toggleFilters(!filters)}
                  >
                    <SlidersHorizontal size={16} /> Фильтры
                  </button>
                </div>
                {filters && (
                  <section className="panel">
                    <h2>Возраст</h2>{' '}
                    <div className="range-values">
                      <span>
                        От <b>{minAge}</b> лет
                      </span>
                      <span>
                        До <b>{maxAge}</b> лет
                      </span>
                    </div>
                    <label className="range-label">
                      Минимальный возраст
                      <input autoComplete="off"
                        type="range"
                        min={allowedMin}
                        max={allowedMax}
                        value={minAge}
                        onChange={(e) =>
                          setMinAge(Math.min(Number(e.target.value), maxAge))
                        }
                      />
                    </label>
                    <label className="range-label">
                      Максимальный возраст
                      <input autoComplete="off"
                        type="range"
                        min={allowedMin}
                        max={allowedMax}
                        value={maxAge}
                        onChange={(e) =>
                          setMaxAge(Math.max(Number(e.target.value), minAge))
                        }
                      />
                    </label>
                    <button
                      type="button"
                      className="near-switch"
                      role="switch"
                      aria-checked={nearby}
                      disabled={!home}
                      onClick={() => setNearby((old) => !old)}
                    >
                      <MapPin size={20} />
                      <b>
                        Рядом со мной
                        <small>
                          {home
                            ? me?.city?.split(',')[0].trim()
                            : 'Укажите город'}
                        </small>
                      </b>
                      <span aria-hidden="true" />
                    </button>
                    <small className="muted">
                      Фильтры действуют на загруженные анкеты.
                    </small>
                    <div className="filter-actions">
                      <button
                        className="text-btn"
                        onClick={() => defaults(me!.age)}
                      >
                        Сбросить
                      </button>{' '}
                      <button
                        className="primary-btn"
                        onClick={() => toggleFilters(false)}
                      >
                        Готово
                      </button>
                    </div>
                  </section>
                )}
                {tab === 'discover' && current ? (
                  <section
                    className="profile-card"
                    onTouchStart={(e) => setTouchStart(e.touches[0].clientX)}
                    onTouchEnd={(e) => {
                      if (touchStart !== null) {
                        const delta = e.changedTouches[0].clientX - touchStart;
                        if (delta > 65) next('like');
                        if (delta < -65) next('pass');
                      }
                      setTouchStart(null);
                    }}
                  >
                    <ProfileBody
                      open={() => showPerson(current.userId)}
                      mine={me?.interests ?? []}
                      policy={photoPolicy}
                      current={current}
                      viewerAge={me?.age ?? 0}
                    />

                    {flag(current.userId)}
                    <div className="card-actions">
                      <button
                        className="action pass"
                        onClick={() => next('pass')}
                        aria-label="Пропустить"
                      >
                        <X />
                      </button>
                      <button
                        className="action like"
                        onClick={() => next('like')}
                        aria-label="Нравится"
                      >
                        <Heart fill="currentColor" />
                      </button>
                    </div>
                    <div className="swipe-tip">
                      ← пропустить <span>лайк →</span>
                    </div>
                  </section>
                ) : busy ? (
                  <div className="deck-loading" aria-label="Загрузка анкет" />
                ) : (
                  <section className="empty-state">
                    <h2>
                      {eligible.length
                        ? 'Нет анкет по выбранным фильтрам'
                        : feed.length
                          ? 'Нет анкет в вашей возрастной группе'
                          : 'Новых анкет пока нет'}
                    </h2>

                    <RefreshButton onClick={() => run(() => discover())} />
                  </section>
                )}
              </>
            )}
            {verified &&
              !settingsOpen &&
              me &&
              me.age >= 12 &&
              me.age <= 50 && (
                <nav className={admin ? 'tabs admin-tabs' : 'tabs'}>
                  <button
                    className={tab === 'discover' ? 'active' : ''}
                    onClick={() => run(() => discover())}
                  >
                    <Sparkles />
                    Знакомства
                  </button>
                  <button
                    className={tab === 'overview' ? 'active' : ''}
                    onClick={() => run(loadOverview)}
                  >
                    <Clapperboard />
                    Лента
                  </button>
                  <button
                    className={tab === 'likes' ? 'active' : ''}
                    onClick={() => run(loadLikes)}
                  >
                    <span className="tab-icon">
                      <Heart />
                      {counts.likes > 0 && <i aria-label="Новые симпатии" />}
                    </span>
                    Симпатии
                  </button>
                  <button
                    className={tab === 'chats' ? 'active' : ''}
                    onClick={() => run(openMatches)}
                  >
                    <span className="tab-icon">
                      <MessageCircle />
                      {counts.chats > 0 && <i aria-label="Новые сообщения" />}
                    </span>
                    Чаты
                  </button>
                  <button
                    className={
                      tab === 'profile' || tab === 'account' ? 'active' : ''
                    }
                    onClick={() => {
                      setNotice('');
                      setTab('account');
                    }}
                  >
                    <User />
                    Аккаунт
                  </button>
                  {admin && (
                    <button
                      className={tab === 'admin' ? 'active' : ''}
                      onClick={() => run(loadDashboard)}
                    >
                      <ShieldCheck />
                      Модерация
                    </button>
                  )}
                </nav>
              )}
          </div>
        </fieldset>
      </div>
      {decision && admin && (
        <Sheet title="Подтверждение" close={() => confirmAction(null)}>
          <div className="live">
            <h2>{decision.title}</h2>
            <button
              className="primary-btn"
              onClick={() => {
                confirmAction(null);
                decision.apply();
              }}
            >
              Подтвердить
            </button>
            <button className="pill" onClick={() => confirmAction(null)}>
              Отмена
            </button>
          </div>
        </Sheet>
      )}
      {verified && uploading && (
        <Sheet
          title="Новое видео"
          close={() => {
            compose(false);
            setNotice('');
          }}
          locked={busy}
        >
          <Composer send={publish} busy={busy} error={notice} />
        </Sheet>
      )}
      {verified && guest && (
        <Sheet
          title=""
          close={() => {
            setGuest(null);
            setWatch(null);
            setNotice('');
          }}
        >
          <ProfileBody
            current={guest.profile}
            mine={me?.interests ?? []}
            policy={photoPolicy}
            viewerAge={me?.age ?? 0}
          />
          {flag(guest.profile.userId)}
          {notice && <p role="status">{notice}</p>}
          <h3>Видео · {guest.videos.length}</h3>
          <div className="video-grid">
            {guest.videos.map((clip, i) => (
              <button
                key={clip.id ?? i}
                aria-label={'Видео ' + (i + 1)}
                onClick={() => setWatch(clip)}
              >
                {(!clip.isAdultOnly || photoPolicy.allowed) && (
                  <video
                    muted
                    playsInline
                    preload="metadata"
                    src={clipURL(clip)}
                  />
                )}
                <Play size={18} />
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {verified && watch && (
        <Sheet title="Видео" close={() => setWatch(null)}>
          <video
            className="watch"
            src={clipURL(watch)}
            controls
            autoPlay
            muted
            playsInline
            loop
          />
          <p>{watch.description}</p>
          {watch.isAdultOnly && !photoPolicy.allowed && (
            <button className="glass-cover" onClick={photoPolicy.reveal}>
              Контент 18+ · Показать
            </button>
          )}
        </Sheet>
      )}
      {report && verified && (
        <ReportDialog
          busy={busy}
          error={notice}
          close={() => {
            setReport(null);
            setNotice('');
          }}
          send={(reason, details) =>
            run(async () => {
              await request('/reports', token, {
                ...report,
                reason,
                details,
                messageId: report.messageId ?? null,
              });
              setReport(null);
              setNotice('Жалоба отправлена.');
            })
          }
        />
      )}
      {canNotify && alertItem && (
        <button
          type="button"
          className="live-alert"
          key={alertItem.tab + ':' + alertItem.id}
          onClick={() => {
            setSettingsOpen(false);
            setAlerts((old) => old.slice(1));
            if (alertItem.tab === 'likes') {
              setDirection('incoming');
              void run(loadLikes);
            } else void run(openMatches);
          }}
        >
          <strong role="status">
            {alertItem.tab === 'likes'
              ? '❤️ Новая симпатия!'
              : '💬 Новое сообщение в чате!'}
          </strong>
          <span aria-hidden="true">→</span>
        </button>
      )}

      {notice && (
        <div className="toast" role="status">
          {notice}
          <button onClick={() => setNotice('')}>×</button>
        </div>
      )}
    </main>
    </MusicPreferenceContext.Provider>
  );
}

function ProfileBody({
  open,
  mine,
  policy,
  current,
  viewerAge,
}: {
  open?: () => void;
  mine: string[];
  policy: PhotoPolicy;
  current: Profile;

  viewerAge: number;
}) {
  const own = new Set(interests(mine));
  const list = interests(current.interests);
  const shared = list.filter((x) => own.has(x));
  const other = list.filter((x) => !own.has(x));
  return (
    <>
      {' '}
      <div
        className={open ? 'profile-link ai-candidate' : ''}
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest('button')) open?.();
        }}
      >
        {open && <CompatibilityBadge profile={current} />}
        <Gallery expandable={!open} policy={policy} profile={current} age={viewerAge} />
      </div>
      <div
        className="profile-info"
        onClick={(e) => {
          if (!(e.target as Element).closest('button,a')) open?.();
        }}
      >
        {open && (
          <button type="button" className="pill" onClick={open}>
            Открыть анкету
          </button>
        )}
        {!open && (
          <>
            {current.bio && (
              <>
                <b>О себе</b>
                <p className="bio">{current.bio}</p>
              </>
            )}
            <p className="common">
              <Sparkles size={16} />
              {interestCount(shared.length)}
            </p>
          </>
        )}

        <div className="interests">
          {shared.map((x) => (
            <span className="shared" key={x}>
              <Sparkles size={13} />
              {x}
            </span>
          ))}
          {other.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        {!open && <Details profile={current} />}
      </div>
    </>
  );
}
