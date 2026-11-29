import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  Plus,
  Heart,
  Bookmark,
  Sparkles,
  Flame,
  Clock,
  ArrowDownAZ,
  X,
  ImageOff,
} from 'lucide-react';
import UploadModal from './components/UploadModal';
import LightboxModal from './components/LightboxModal';
import { getLocalArts, saveLocalArts } from './fallbackData';

export default function App() {
  const [arts, setArts] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState('');
  const [sort, setSort] = useState('newest');
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'favorites'

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedArtId, setSelectedArtId] = useState(null);

  const [likedIds, setLikedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hs_liked') || '[]');
    } catch {
      return [];
    }
  });

  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hs_favorites') || '[]');
    } catch {
      return [];
    }
  });

  const fetchGallery = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (activeTag) params.set('tag', activeTag);
      params.set('sort', sort);

      const [artsRes, tagsRes] = await Promise.all([
        fetch(`/api/arts?${params.toString()}`),
        fetch('/api/tags'),
      ]);

      if (artsRes.ok && tagsRes.ok) {
        setArts(await artsRes.json());
        setTags(await tagsRes.json());
        return;
      }
      throw new Error('API unavailable');
    } catch {
      let local = getLocalArts();
      const q = search.trim().toLowerCase();
      if (q) {
        local = local.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.author.toLowerCase().includes(q) ||
            (a.description || '').toLowerCase().includes(q) ||
            a.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      if (activeTag) {
        local = local.filter((a) =>
          a.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase())
        );
      }
      if (sort === 'popular') {
        local = [...local].sort((a, b) => b.likes - a.likes);
      } else if (sort === 'title') {
        local = [...local].sort((a, b) => a.title.localeCompare(b.title));
      } else {
        local = [...local].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      }
      setArts(local);

      const counts = {};
      for (const art of getLocalArts()) {
        for (const t of art.tags) {
          const n = t.toLowerCase();
          counts[n] = (counts[n] || 0) + 1;
        }
      }
      setTags(
        Object.entries(counts)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      );
    } finally {
      setLoading(false);
    }
  }, [search, activeTag, sort]);

  useEffect(() => {
    const timer = setTimeout(fetchGallery, 150);
    return () => clearTimeout(timer);
  }, [fetchGallery]);

  const displayedArts = useMemo(() => {
    if (viewMode === 'favorites') {
      return arts.filter((a) => favoriteIds.includes(a.id));
    }
    return arts;
  }, [arts, viewMode, favoriteIds]);

  const selectedIndex = useMemo(
    () => displayedArts.findIndex((a) => a.id === selectedArtId),
    [displayedArts, selectedArtId]
  );
  const selectedArt = selectedIndex >= 0 ? displayedArts[selectedIndex] : null;

  const handleLike = async (id) => {
    const alreadyLiked = likedIds.includes(id);
    const delta = alreadyLiked ? -1 : 1;

    const nextLiked = alreadyLiked
      ? likedIds.filter((x) => x !== id)
      : [...likedIds, id];
    setLikedIds(nextLiked);
    localStorage.setItem('hs_liked', JSON.stringify(nextLiked));

    setArts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, likes: Math.max(0, a.likes + delta) } : a))
    );

    try {
      await fetch(`/api/arts/${id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta }),
      });
    } catch (err) {
      console.error('Ошибка лайка:', err);
    }
  };

  const handleToggleFavorite = (id) => {
    const next = favoriteIds.includes(id)
      ? favoriteIds.filter((x) => x !== id)
      : [...favoriteIds, id];
    setFavoriteIds(next);
    localStorage.setItem('hs_favorites', JSON.stringify(next));
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`/api/arts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setArts((prev) => prev.filter((a) => a.id !== id));
        if (selectedArtId === id) setSelectedArtId(null);
        fetchGallery();
      }
    } catch (err) {
      console.error('Ошибка удаления:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090f] text-zinc-100">
      {/* Фоновое неоновое свечение */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-96 bg-gradient-to-b from-pink-500/10 via-violet-600/5 to-transparent blur-3xl" />

      {/* Шапка */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090f]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            onClick={() => {
              setActiveTag('');
              setSearch('');
              setViewMode('all');
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 text-white shadow-lg shadow-pink-500/25">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="bg-gradient-to-r from-pink-400 via-fuchsia-300 to-violet-400 bg-clip-text text-xl font-extrabold tracking-tight text-transparent">
                HentaiSladosti
              </span>
              <p className="text-[11px] text-zinc-500">Арт-галерея</p>
            </div>
          </button>

          {/* Поиск */}
          <div className="order-3 w-full sm:order-2 sm:max-w-md sm:flex-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск по названию, тегам или автору..."
                className="w-full rounded-xl border border-zinc-800 bg-[#12121c] py-2.5 pl-10 pr-9 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-pink-500/70 focus:ring-2 focus:ring-pink-500/20"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Действия */}
          <div className="order-2 flex items-center gap-2.5 sm:order-3">
            <button
              onClick={() => setViewMode(viewMode === 'all' ? 'favorites' : 'all')}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                viewMode === 'favorites'
                  ? 'border-violet-500/60 bg-violet-500/15 text-violet-300'
                  : 'border-zinc-800 bg-[#12121c] text-zinc-300 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${
                  viewMode === 'favorites' ? 'fill-violet-400 text-violet-400' : ''
                }`}
              />
              <span className="hidden md:inline">Избранное</span>
              {favoriteIds.length > 0 && (
                <span className="rounded-full bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-300">
                  {favoriteIds.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsUploadOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-pink-500/25 transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              <span>Загрузить арт</span>
            </button>
          </div>
        </div>
      </header>

      {/* Панель тегов и сортировки */}
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveTag('')}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTag === ''
                  ? 'bg-pink-500 text-white shadow-md shadow-pink-500/30'
                  : 'border border-zinc-800 bg-[#12121c] text-zinc-400 hover:border-zinc-700 hover:text-white'
              }`}
            >
              Все теги
            </button>
            {tags.map((t) => (
              <button
                key={t.name}
                onClick={() => setActiveTag(activeTag === t.name ? '' : t.name)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  activeTag === t.name
                    ? 'bg-pink-500 text-white shadow-md shadow-pink-500/30'
                    : 'border border-zinc-800 bg-[#12121c] text-zinc-300 hover:border-pink-500/40 hover:text-pink-300'
                }`}
              >
                #{t.name}{' '}
                <span className="ml-1 text-[10px] opacity-60">{t.count}</span>
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 self-end rounded-xl border border-zinc-800 bg-[#12121c] p-1 sm:self-auto">
            <button
              onClick={() => setSort('newest')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                sort === 'newest'
                  ? 'bg-zinc-800 text-pink-400'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Новые
            </button>
            <button
              onClick={() => setSort('popular')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                sort === 'popular'
                  ? 'bg-zinc-800 text-pink-400'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Топ
            </button>
            <button
              onClick={() => setSort('title')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                sort === 'title'
                  ? 'bg-zinc-800 text-pink-400'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ArrowDownAZ className="h-3.5 w-3.5" />
              А–Я
            </button>
          </div>
        </div>
      </div>

      {/* Сетка артов */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loading ? (
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="mb-5 h-72 animate-pulse break-inside-avoid rounded-2xl border border-zinc-800/60 bg-[#12121c]"
              />
            ))}
          </div>
        ) : displayedArts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-800 bg-[#12121c]/50 py-20 text-center">
            <ImageOff className="mb-3 h-12 w-12 text-zinc-600" />
            <h3 className="text-lg font-semibold text-zinc-200">
              {viewMode === 'favorites' ? 'В избранном пока пусто' : 'Арты не найдены'}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-zinc-500">
              {viewMode === 'favorites'
                ? 'Добавляйте понравившиеся арты в избранное, нажимая на иконку закладки.'
                : 'Попробуйте изменить поисковый запрос, сбросить тег или загрузите первый арт!'}
            </p>
            {viewMode === 'all' && (
              <button
                onClick={() => setIsUploadOpen(true)}
                className="mt-5 flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                Загрузить арт
              </button>
            )}
          </div>
        ) : (
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-4">
            {displayedArts.map((art) => {
              const isLiked = likedIds.includes(art.id);
              const isFav = favoriteIds.includes(art.id);

              return (
                <article
                  key={art.id}
                  onClick={() => setSelectedArtId(art.id)}
                  className="group relative mb-5 cursor-pointer break-inside-avoid overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#12121c] transition duration-300 hover:-translate-y-1 hover:border-pink-500/40 card-glow"
                >
                  <div className="relative overflow-hidden bg-zinc-950">
                    <img
                      src={art.imageUrl}
                      alt={art.title}
                      loading="lazy"
                      className="w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090f]/80 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />

                    {/* Кнопка избранного поверх картинки */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(art.id);
                      }}
                      className={`absolute right-3 top-3 rounded-full p-2 backdrop-blur-md transition ${
                        isFav
                          ? 'bg-violet-600/90 text-white'
                          : 'bg-black/50 text-zinc-300 opacity-0 group-hover:opacity-100 hover:bg-violet-600/80 hover:text-white'
                      }`}
                      title={isFav ? 'Убрать из избранного' : 'В избранное'}
                    >
                      <Bookmark className={`h-4 w-4 ${isFav ? 'fill-white' : ''}`} />
                    </button>
                  </div>

                  <div className="p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-white group-hover:text-pink-300">
                          {art.title}
                        </h3>
                        <p className="truncate text-xs text-zinc-400">by {art.author}</p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLike(art.id);
                        }}
                        className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition ${
                          isLiked
                            ? 'bg-pink-500/15 text-pink-400'
                            : 'bg-zinc-900 text-zinc-400 hover:bg-pink-500/10 hover:text-pink-300'
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            isLiked ? 'fill-pink-500 text-pink-500' : ''
                          }`}
                        />
                        <span>{art.likes}</span>
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {art.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveTag(tag);
                          }}
                          className="rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-400 transition hover:bg-pink-500/15 hover:text-pink-300"
                        >
                          #{tag}
                        </span>
                      ))}
                      {art.tags.length > 3 && (
                        <span className="rounded-md bg-zinc-900 px-1.5 py-0.5 text-[11px] text-zinc-500">
                          +{art.tags.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploaded={() => fetchGallery()}
      />

      <LightboxModal
        art={selectedArt}
        isLiked={selectedArt ? likedIds.includes(selectedArt.id) : false}
        isFavorite={selectedArt ? favoriteIds.includes(selectedArt.id) : false}
        onClose={() => setSelectedArtId(null)}
        onLike={handleLike}
        onToggleFavorite={handleToggleFavorite}
        onDelete={handleDelete}
        onTagClick={(tag) => setActiveTag(tag)}
        hasPrev={selectedIndex > 0}
        hasNext={selectedIndex >= 0 && selectedIndex < displayedArts.length - 1}
        onPrev={() => setSelectedArtId(displayedArts[selectedIndex - 1].id)}
        onNext={() => setSelectedArtId(displayedArts[selectedIndex + 1].id)}
      />
    </div>
  );
}
