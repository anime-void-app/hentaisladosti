export const CHARACTERS = [
  { id: '', label: 'Топ недели', fandom: 'Все фандомы', query: '', waifuTag: 'waifu', popularity: 100 },
  { id: 'raiden-shogun', label: 'Raiden Shogun', fandom: 'Genshin Impact', query: 'raiden_shogun', waifuTag: 'raiden-shogun', popularity: 98 },
  { id: 'hu-tao', label: 'Hu Tao', fandom: 'Genshin Impact', query: 'hu_tao_(genshin_impact)', waifuTag: 'waifu', popularity: 95 },
  { id: 'makima', label: 'Makima', fandom: 'Chainsaw Man', query: 'makima_(chainsaw_man)', waifuTag: 'waifu', popularity: 96 },
  { id: 'kobeni', label: 'Kobeni', fandom: 'Chainsaw Man', query: 'higashiyama_kobeni', waifuTag: 'waifu', popularity: 94 },
  { id: 'nahida', label: 'Nahida', fandom: 'Genshin Impact', query: 'nahida_(genshin_impact)', waifuTag: 'waifu', popularity: 95 },
  { id: 'zero-two', label: 'Zero Two', fandom: 'Darling in the FranXX', query: 'zero_two_(darling_in_the_franxx)', waifuTag: 'waifu', popularity: 94 },
  { id: 'rem', label: 'Rem', fandom: 'Re:Zero', query: 'rem_(re:zero)', waifuTag: 'maid', popularity: 93 },
  { id: 'yorha-2b', label: '2B', fandom: 'NieR:Automata', query: '2b_(nier:automata)', waifuTag: 'waifu', popularity: 97 },
  { id: 'marin', label: 'Marin Kitagawa', fandom: 'My Dress-Up Darling', query: 'kitagawa_marin', waifuTag: 'marin-kitagawa', popularity: 92 },
  { id: 'asuka', label: 'Asuka Langley', fandom: 'Evangelion', query: 'souryuu_asuka_langley', waifuTag: 'waifu', popularity: 90 },
  { id: 'yori', label: 'Yor Forger', fandom: 'Spy x Family', query: 'yor_forger', waifuTag: 'waifu', popularity: 91 },
  { id: 'frieren', label: 'Frieren', fandom: 'Frieren', query: 'frieren', waifuTag: 'waifu', popularity: 89 },
  { id: 'miku', label: 'Hatsune Miku', fandom: 'Vocaloid', query: 'hatsune_miku', waifuTag: 'waifu', popularity: 95 },
];

export const PREFERENCE_GROUPS = [
  {
    title: 'Позы и действия',
    items: [
      { id: 'missionary', label: 'Миссионерская' },
      { id: 'doggystyle', label: 'Сзади (Doggy)' },
      { id: 'cowgirl_position', label: 'Наездница' },
      { id: 'paizuri', label: 'Пайзури' },
      { id: 'oral', label: 'Оральный' },
      { id: 'anal', label: 'Анал' },
      { id: 'spread_legs', label: 'Раздвинутые ноги' },
    ],
  },
  {
    title: 'Одежда и образы',
    items: [
      { id: 'maid', label: 'Горничная' },
      { id: 'school_uniform', label: 'Школьная форма' },
      { id: 'lingerie', label: 'Нижнее бельё' },
      { id: 'swimsuit', label: 'Купальник' },
      { id: 'thighhighs', label: 'Чулки' },
      { id: 'bunny_girl', label: 'Банни-гёрл' },
      { id: 'latex', label: 'Латекс' },
      { id: 'nude', label: 'Полностью без одежды' },
    ],
  },
  {
    title: 'Фетиши и жанры',
    items: [
      { id: 'yuri', label: 'Юри' },
      { id: 'futanari', label: 'Футанари' },
      { id: 'bondage', label: 'Бондаж' },
      { id: 'ahegao', label: 'Ахегао' },
      { id: 'creampie', label: 'Кримпай' },
      { id: 'tentacles', label: 'Тентакли' },
    ],
  },
  {
    title: 'Анатомия и расы',
    items: [
      { id: 'cat_girl', label: 'Кошкодевочка' },
      { id: 'fox_girl', label: 'Кицунэ' },
      { id: 'succubus', label: 'Суккуб' },
      { id: 'elf', label: 'Эльфийка' },
      { id: 'demon_girl', label: 'Демонесса' },
      { id: 'large_breasts', label: 'Большая грудь' },
      { id: 'small_breasts', label: 'Маленькая грудь' },
      { id: 'thick_thighs', label: 'Пышные бёдра' },
    ],
  },
];

export const PREFERENCE_TAGS = PREFERENCE_GROUPS.flatMap((g) => g.items);

async function fetchFromWaifuIm({ tag = 'waifu', nsfw = true }) {
  const params = new URLSearchParams({
    many: 'true',
    is_nsfw: nsfw ? 'true' : 'false',
  });
  if (tag) params.append('included_tags', tag);

  const res = await fetch(`https://api.waifu.im/search?${params.toString()}`);
  if (!res.ok) throw new Error('waifu.im failed');
  const data = await res.json();
  if (!Array.isArray(data.images) || data.images.length === 0) return [];

  return data.images.map((img) => ({
    id: `wi-${img.image_id}`,
    title: img.tags?.[0]?.name?.replace(/-/g, ' ') || 'Anime Art',
    author: img.artist?.name || 'Pixiv Artist',
    tags: (img.tags || []).map((t) => t.name).slice(0, 5),
    description: img.tags?.[0]?.description || '',
    imageUrl: img.url,
    fullUrl: img.url,
    likes: img.favorites || Math.floor(Math.random() * 200) + 20,
    createdAt: img.uploaded_at || new Date().toISOString(),
  }));
}

async function fetchFromDanbooru({ tags = [], nsfw = true, page = 1 }) {
  // Бесплатный Danbooru API разрешает максимум 2 тега в запросе
  const cleanTags = tags.filter(Boolean).slice(0, 2);
  const searchTag = cleanTags.join(' ');
  const url = `https://danbooru.donmai.us/posts.json?tags=${encodeURIComponent(
    searchTag
  )}&limit=40&page=${page}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('danbooru failed');
  const posts = await res.json();

  return posts
    .filter((p) => {
      if (!p.file_url || !/\.(jpg|jpeg|png|webp|gif)$/i.test(p.file_url)) return false;
      if (nsfw) return p.rating === 'e' || p.rating === 'q';
      return p.rating === 'g' || p.rating === 's';
    })
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, 24)
    .map((p) => ({
      id: `db-${p.id}`,
      title:
        p.tag_string_character?.split(' ')[0]?.replace(/_/g, ' ') ||
        cleanTags[0]?.replace(/_/g, ' ') ||
        `Art #${p.id}`,
      author: p.tag_string_artist?.split(' ')[0]?.replace(/_/g, ' ') || 'Artist',
      tags: (p.tag_string_general || '').split(' ').filter(Boolean).slice(0, 5),
      description: p.tag_string_copyright
        ? `Фандом: ${p.tag_string_copyright.replace(/_/g, ' ')}`
        : '',
      imageUrl: p.preview_file_url || p.large_file_url || p.file_url,
      fullUrl: p.large_file_url || p.file_url,
      likes: p.fav_count || p.score || 0,
      createdAt: p.created_at || new Date().toISOString(),
    }));
}

export async function fetchOnlineArts({
  charQuery = '',
  prefTags = [],
  waifuTag = 'waifu',
  nsfw = true,
  page = 1,
} = {}) {
  const combinedTags = [charQuery, ...prefTags].filter(Boolean);

  if (combinedTags.length > 0) {
    try {
      const dbArts = await fetchFromDanbooru({ tags: combinedTags, nsfw, page });
      if (dbArts.length > 0) return dbArts;
    } catch {
      // fallback to character-only search
    }

    // Если по комбинации (персонаж + тег) ничего не нашлось — ищем только по персонажу
    if (charQuery && prefTags.length > 0) {
      try {
        const charOnly = await fetchFromDanbooru({ tags: [charQuery], nsfw, page });
        if (charOnly.length > 0) return charOnly;
      } catch {
        // fallback
      }
    }
  }

  try {
    const wiArts = await fetchFromWaifuIm({ tag: waifuTag || 'waifu', nsfw });
    if (wiArts.length > 0) return wiArts;
  } catch {
    // ignore
  }

  try {
    const dbArts = await fetchFromDanbooru({ tags: [], nsfw, page });
    if (dbArts.length > 0) return dbArts;
  } catch {
    // ignore
  }

  return [];
}
