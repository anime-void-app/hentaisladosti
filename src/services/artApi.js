export const CHARACTERS = [
  { id: '', label: 'Топ недели', query: '', waifuTag: 'waifu' },
  { id: 'raiden-shogun', label: 'Raiden Shogun', query: 'raiden_shogun', waifuTag: 'raiden-shogun' },
  { id: 'makima', label: 'Makima', query: 'makima_(chainsaw_man)', waifuTag: 'waifu' },
  { id: 'zero-two', label: 'Zero Two', query: 'zero_two_(darling_in_the_franxx)', waifuTag: 'waifu' },
  { id: 'rem', label: 'Rem', query: 'rem_(re:zero)', waifuTag: 'maid' },
  { id: 'hu-tao', label: 'Hu Tao', query: 'hu_tao_(genshin_impact)', waifuTag: 'waifu' },
  { id: 'yorha-2b', label: '2B (NieR)', query: '2b_(nier:automata)', waifuTag: 'waifu' },
  { id: 'marin', label: 'Marin Kitagawa', query: 'kitagawa_marin', waifuTag: 'marin-kitagawa' },
  { id: 'maid', label: 'Maid', query: 'maid', waifuTag: 'maid' },
  { id: 'neko', label: 'Neko', query: 'cat_girl', waifuTag: 'neko' },
  { id: 'kitsune', label: 'Kitsune', query: 'fox_girl', waifuTag: 'waifu' },
  { id: 'succubus', label: 'Succubus', query: 'succubus', waifuTag: 'hentai' },
];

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

async function fetchFromDanbooru({ tag = '', nsfw = true, page = 1 }) {
  const ratingTag = nsfw ? 'rating:explicit,questionable' : 'rating:general,sensitive';
  const searchTag = tag ? `${tag} ${ratingTag} order:score` : `${ratingTag} order:score`;
  const url = `https://danbooru.donmai.us/posts.json?tags=${encodeURIComponent(
    searchTag
  )}&limit=24&page=${page}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('danbooru failed');
  const posts = await res.json();

  return posts
    .filter((p) => p.file_url && /\.(jpg|jpeg|png|webp|gif)$/i.test(p.file_url))
    .map((p) => ({
      id: `db-${p.id}`,
      title:
        p.tag_string_character?.split(' ')[0]?.replace(/_/g, ' ') ||
        tag.replace(/_/g, ' ') ||
        `Art #${p.id}`,
      author: p.tag_string_artist?.split(' ')[0]?.replace(/_/g, ' ') || 'Artist',
      tags: (p.tag_string_general || '').split(' ').filter(Boolean).slice(0, 5),
      description: p.tag_string_copyright
        ? `Фандом: ${p.tag_string_copyright.replace(/_/g, ' ')}`
        : '',
      imageUrl: p.large_file_url || p.file_url,
      fullUrl: p.file_url,
      likes: p.fav_count || p.score || 0,
      createdAt: p.created_at || new Date().toISOString(),
    }));
}

export async function fetchOnlineArts({ tag = '', waifuTag = 'waifu', nsfw = true, page = 1 } = {}) {
  // Если выбран конкретный персонаж/поиск — сначала пробуем Danbooru (с сортировкой по рейтингу order:score)
  if (tag) {
    try {
      const dbArts = await fetchFromDanbooru({ tag, nsfw, page });
      if (dbArts.length > 0) return dbArts;
    } catch {
      // fallback to waifu.im
    }
  }

  // Основной быстрый источник без CORS-проблем — Waifu.im
  try {
    const wiArts = await fetchFromWaifuIm({ tag: waifuTag || 'waifu', nsfw });
    if (wiArts.length > 0) return wiArts;
  } catch {
    // ignore
  }

  // Последний шанс — Danbooru без тега
  try {
    const dbArts = await fetchFromDanbooru({ tag: '', nsfw, page });
    if (dbArts.length > 0) return dbArts;
  } catch {
    // ignore
  }

  return [];
}
