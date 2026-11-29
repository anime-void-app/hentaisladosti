import { useEffect } from 'react';
import {
  X,
  Heart,
  Bookmark,
  Download,
  Trash2,
  ChevronLeft,
  ChevronRight,
  User,
  Calendar,
} from 'lucide-react';

export default function LightboxModal({
  art,
  isLiked,
  isFavorite,
  onClose,
  onLike,
  onToggleFavorite,
  onDelete,
  onTagClick,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}) {
  useEffect(() => {
    if (!art) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext) onNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [art, hasPrev, hasNext, onClose, onPrev, onNext]);

  if (!art) return null;

  const formattedDate = new Date(art.createdAt).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-3 sm:p-6"
      onClick={onClose}
    >
      {hasPrev && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPrev();
          }}
          className="fixed left-3 top-1/2 z-50 -translate-y-1/2 rounded-full border border-zinc-700/80 bg-zinc-900/80 p-2.5 text-zinc-200 transition hover:border-pink-500 hover:text-pink-400 sm:left-6"
          title="Предыдущий арт"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      {hasNext && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNext();
          }}
          className="fixed right-3 top-1/2 z-50 -translate-y-1/2 rounded-full border border-zinc-700/80 bg-zinc-900/80 p-2.5 text-zinc-200 transition hover:border-pink-500 hover:text-pink-400 sm:right-6"
          title="Следующий арт"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}

      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#12121c] shadow-2xl lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-20 rounded-full bg-black/60 p-2 text-zinc-300 transition hover:bg-pink-500 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-1 items-center justify-center bg-[#07070c] p-4 lg:max-h-[92vh]">
          <img
            src={art.fullUrl || art.imageUrl}
            alt={art.title}
            className="max-h-[60vh] w-auto rounded-lg object-contain lg:max-h-[85vh]"
          />
        </div>

        <div className="flex w-full flex-col justify-between border-t border-zinc-800 p-5 lg:w-80 lg:border-l lg:border-t-0">
          <div className="space-y-4">
            <div>
              <h2 className="pr-8 text-xl font-bold text-white">{art.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                <span className="flex items-center gap-1 text-pink-400">
                  <User className="h-3.5 w-3.5" />
                  {art.author}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {formattedDate}
                </span>
              </div>
            </div>

            {art.description && (
              <p className="text-sm leading-relaxed text-zinc-300">{art.description}</p>
            )}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Теги
              </p>
              <div className="flex flex-wrap gap-1.5">
                {art.tags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => {
                      onTagClick(tag);
                      onClose();
                    }}
                    className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-violet-300 transition hover:border-pink-500/60 hover:bg-pink-500/10 hover:text-pink-300"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-zinc-800 pt-4">
            <div className="flex gap-2">
              <button
                onClick={() => onLike(art.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  isLiked
                    ? 'border-pink-500/50 bg-pink-500/15 text-pink-400'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-pink-500/40 hover:text-pink-300'
                }`}
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-pink-500 text-pink-500' : ''}`} />
                <span>{art.likes}</span>
              </button>

              <button
                onClick={() => onToggleFavorite(art.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  isFavorite
                    ? 'border-violet-500/50 bg-violet-500/15 text-violet-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-violet-500/40 hover:text-violet-300'
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${isFavorite ? 'fill-violet-400 text-violet-400' : ''}`}
                />
                <span>{isFavorite ? 'В избранном' : 'В избранное'}</span>
              </button>
            </div>

            <div className="flex gap-2">
              <a
                href={art.imageUrl}
                download={`${art.title}.png`}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              >
                <Download className="h-4 w-4" />
                Скачать
              </a>
              <button
                onClick={() => onDelete(art.id)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400"
                title="Удалить арт"
              >
                <Trash2 className="h-4 w-4" />
                Удалить
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
