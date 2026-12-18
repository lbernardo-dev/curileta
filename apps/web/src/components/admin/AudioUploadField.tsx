'use client';

import { useRef, useState } from 'react';
import { Music, Trash2, Upload } from 'lucide-react';

interface AudioUploadFieldProps {
  label: string;
  hint?: string;
  scope: 'letter' | 'book-chapter';
  url?: string;
  onChange: (next: { url: string; path: string }) => void;
}

export function AudioUploadField({ label, hint, scope, url = '', onChange }: AudioUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('scope', scope);
      const response = await fetch('/api/admin/audio-upload', { method: 'POST', body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo subir el audio.');
      onChange({ url: data.url, path: data.path });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo subir el audio.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#313131] dark:bg-[#181818]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
          <Music className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
          {label}
        </span>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept=".mp3,.m4a,.ogg,.wav,audio/mpeg,audio/mp4,audio/ogg,audio/wav"
            className="hidden"
            onChange={(event) => void handleFileChange(event)}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? 'Subiendo…' : url ? 'Cambiar audio' : 'Subir audio'}</span>
          </button>
          {url && (
            <button
              type="button"
              onClick={() => onChange({ url: '', path: '' })}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-red-300 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Quitar</span>
            </button>
          )}
        </div>
      </div>
      {hint && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      {url && <audio controls preload="none" src={url} className="mt-2 h-9 w-full" />}
      {error && <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>}
    </div>
  );
}
