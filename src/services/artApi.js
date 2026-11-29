export const CHARACTERS = [
  { id: '', label: 'Все арты', query: '' },
  { id: 'raiden-shogun', label: 'Raiden Shogun', query: 'raiden_shogun' },
  { id: 'makima', label: 'Makima', query: 'makima_(chainsaw_man)' },
  { id: 'zero-two', label: 'Zero Two', query: 'zero_two_(darling_in_the_franxx)' },
  { id: 'rem', label: 'Rem', query: 'rem_(re:zero)' },
  { id: 'hu-tao', label: 'Hu Tao', query: 'hu_tao_(genshin_impact)' },
  { id: 'yorha-2b', label: '2B (NieR)', query: '2b_(nier:automata)' },
  { id: 'waifu', label: 'Waifu', query: 'waifu', isWaifuTag: true },
  { id: 'maid', label: 'Maid', query: 'maid', isWaifuTag: true },
  { id: 'neko', label: 'Neko', query: 'neko', isWaifuTag: true },
  { id: 'kitsune', label: 'Kitsune', query: 'fox_girl' },
  { id: 'succubus', label: 'Succubus', query: 'succubus' },
];

export async function fetchOnlineArts({ tag = '', nsfw = true, page = 1 } = {}) {
  // 1. Пробуем Danbooru JSON API (отлично ищет по конкретным персонажам)
  try {
    const ratingTag = nsfw ? 'rating:explicit,questionable' : 'rating:general,sensitive';
    const searchTag = tag ? `${tag} ${ratingTag}` : ratingTag;
    const url = `https://danbooru.donmai.us/posts.json?tags=${encodeURIComponent(
      searchTag
    )}&limit=20&page=${page}`;

    const res = await fetch(url);
    if (res.ok) {
      const posts = await res.json();
      const valid = posts
        .filter((p) => p.file_url && /\.(jpg|jpeg|png|webp|gif)$/i.test(p.file_url))
        .map((p) => ({
          id: `db-${p.id}`,
          title:
            p.tag_string_character?.split(' ')[0]?.replace(/_/g, ' ') ||
            tag.replace(/_/g, ' ') ||
            `Art #${p.id}`,
          author: p.tag_string_artist?.split(' ')[0]?.replace(/_/g, ' ') || 'Unknown',
          tags: (p.tag_string_general || '')
            .split(' ')
            .filter(Boolean)
            .slice(0, 6),
          description: p.tag_string_copyright
            ? `Фандом: ${p.tag_string_copyright.replace(/_/g, ' ')}`
            : '',
          imageUrl: p.large_file_url || p.file_url,
          fullUrl: p.file_url,
          likes: p.fav_count || p.score || 0,
          createdAt: p.created_at || new Date().toISOString(),
        }));

      if (valid.length > 0) return valid;
    }
  } catch {
    // Fallback to waifu.im
  }

  // 2. Fallback на waifu.im
  try {
    const params = new URLSearchParams({
      many: 'true',
      is_nsfw: nsfw ? 'true' : 'false',
    });
    if (tag && ['waifu', 'maid', 'neko', 'oppai', 'selfies', 'uniform'].includes(tag)) {
      params.append('included_tags', tag);
    }
    const res = await fetch(`https://api.waifu.im/search?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.images) && data.images.length > 0) {
        return data.images.map((img) => ({
          id: `wi-${img.image_id}`,
          title: img.tags?.[0]?.name || 'Anime Art',
          author: img.artist?.name || 'Unknown',
          tags: (img.tags || []).map((t) => t.name).slice(0, 6),
          description: img.tags?.[0]?.description || '',
          imageUrl: img.url,
          fullUrl: img.url,
          likes: img.favorites || 0,
          createdAt: img.uploaded_at || new Date().toISOString(),
        }));
      }
    }
  } catch {
    // ignore
  }

  return [];
}
