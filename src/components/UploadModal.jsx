import { useState, useRef } from 'react';
import { X, Upload, Image as ImageIcon, Sparkles } from 'lucide-react';

export default function UploadModal({ isOpen, onClose, onUploaded }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [tags, setTags] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef(null);

  if (!isOpen) return null;

  const handleFile = (selected) => {
    if (!selected) return;
    if (!selected.type.startsWith('image/')) {
      setError('Пожалуйста, выберите файл изображения (PNG, JPG, WEBP, GIF)');
      return;
    }
    setError('');
    setFile(selected);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Выберите изображение для загрузки');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('title', title.trim() || 'Без названия');
      formData.append('author', author.trim() || 'Аноним');
      formData.append('tags', tags);
      formData.append('description', description.trim());

      const res = await fetch('/api/arts', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Ошибка загрузки');
      }

      const created = await res.json();
      setFile(null);
      setPreview('');
      setTitle('');
      setAuthor('');
      setTags('');
      setDescription('');
      onUploaded(created);
      onClose();
    } catch (err) {
      setError(err.message || 'Не удалось загрузить арт');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#12121c] p-6 shadow-2xl neon-glow"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-bold text-white">Загрузить новый арт</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 transition ${
              dragActive
                ? 'border-pink-500 bg-pink-500/10'
                : 'border-zinc-700 bg-zinc-900/60 hover:border-pink-500/60 hover:bg-zinc-900'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            {preview ? (
              <div className="relative w-full">
                <img
                  src={preview}
                  alt="Preview"
                  className="mx-auto max-h-52 rounded-lg object-contain"
                />
                <p className="mt-2 text-center text-xs text-zinc-400">
                  Нажмите, чтобы выбрать другое изображение
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center py-4 text-center">
                <div className="mb-3 rounded-full bg-zinc-800 p-3 text-pink-400 transition group-hover:scale-110 group-hover:bg-pink-500/20">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium text-zinc-200">
                  Перетащите арт сюда или нажмите для выбора
                </p>
                <p className="mt-1 text-xs text-zinc-500">PNG, JPG, WEBP, GIF до 20 МБ</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Название</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Например: Neon Kitsune"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-pink-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Автор</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Никнейм художника"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-pink-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Теги (через запятую)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="kitsune, neon, cyberpunk, original"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-pink-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Описание</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Короткое описание арта..."
              className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-pink-500"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-400 border border-red-500/20">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-pink-500/25 transition hover:brightness-110 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {loading ? 'Загрузка...' : 'Опубликовать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
