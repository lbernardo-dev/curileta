'use client';

import { useState } from 'react';
import { Eye, ClockCounterClockwise, ArrowCounterClockwise, CheckCircle } from '@phosphor-icons/react';

interface RevisionItem {
  id: string;
  version_number: number;
  action: string;
  status: string;
  slug: string | null;
  actor_user_id: string | null;
  created_at: string;
}

export function ContentLifecycleBar({
  resourceType,
  resourceId,
  previewPath,
  onReverted,
}: {
  resourceType: string;
  resourceId: string;
  previewPath: string;
  onReverted?: () => void;
}) {
  const [previewLoading, setPreviewLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [revertingId, setRevertingId] = useState<string | null>(null);

  async function openSignedPreview() {
    setPreviewLoading(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: previewPath, contentType: resourceType, contentId: resourceId }),
      });
      const data = (await res.json()) as { success?: boolean; previewUrl?: string; error?: string };
      if (!res.ok || !data.previewUrl) {
        setFeedback(data.error || 'No se pudo generar el enlace de vista previa.');
        return;
      }
      window.open(data.previewUrl, '_blank', 'noopener,noreferrer');
    } catch {
      setFeedback('Error de conexión al generar vista previa.');
    } finally {
      setPreviewLoading(false);
    }
  }

  async function loadHistory() {
    if (historyOpen) {
      setHistoryOpen(false);
      return;
    }
    setHistoryOpen(true);
    setHistoryLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/revisions?resourceType=${encodeURIComponent(resourceType)}&resourceId=${encodeURIComponent(resourceId)}`,
      );
      const data = (await res.json()) as { revisions?: RevisionItem[]; error?: string };
      if (!res.ok) {
        setFeedback(data.error || 'No se pudo cargar el historial.');
        return;
      }
      setRevisions(data.revisions || []);
    } catch {
      setFeedback('Error de red al consultar revisiones.');
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleRevert(revisionId: string, versionNumber: number) {
    if (!window.confirm(`¿Revertir "${resourceId}" a la versión v${versionNumber}?`)) return;
    setRevertingId(revisionId);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/revisions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revisionId }),
      });
      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        setFeedback(data.error || 'No se pudo revertir la revisión.');
        return;
      }
      setFeedback(`Revertido correctamente a la versión v${versionNumber}.`);
      onReverted?.();
    } catch {
      setFeedback('Error de conexión al revertir.');
    } finally {
      setRevertingId(null);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-3 dark:border-white/10 dark:bg-[#1f1f1f]">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={openSignedPreview}
          disabled={previewLoading}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-100 active:scale-[0.98] disabled:opacity-50 dark:border-emerald-400/30 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <Eye size={18} weight="duotone" />
          <span>{previewLoading ? 'Generando...' : 'Vista previa firmada'}</span>
        </button>

        <button
          type="button"
          onClick={loadHistory}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-slate-100 active:scale-[0.98] dark:border-white/15 dark:bg-white/5 dark:text-slate-100"
        >
          <ClockCounterClockwise size={18} weight="duotone" />
          <span>{historyOpen ? 'Ocultar historial' : 'Historial y revertir'}</span>
        </button>
      </div>

      {feedback ? (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          <CheckCircle size={14} weight="fill" />
          <span>{feedback}</span>
        </p>
      ) : null}

      {historyOpen ? (
        <div className="mt-3 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-white/10 dark:bg-black/30">
          {historyLoading ? (
            <p className="p-2 text-xs text-slate-500">Cargando revisiones...</p>
          ) : revisions.length === 0 ? (
            <p className="p-2 text-xs text-slate-500">Sin revisiones registradas todavía.</p>
          ) : (
            <ul className="space-y-1.5">
              {revisions.map((rev) => (
                <li
                  key={rev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs dark:bg-[#272727]"
                >
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">v{rev.version_number}</span>
                    <span className="mx-1.5 text-slate-400">·</span>
                    <span className="uppercase tracking-wide text-emerald-700 dark:text-emerald-300">{rev.action}</span>
                    <span className="mx-1.5 text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-300">
                      {new Date(rev.created_at).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={revertingId === rev.id}
                    onClick={() => handleRevert(rev.id, rev.version_number)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-white/20 dark:text-slate-200 dark:hover:bg-white/10"
                  >
                    <ArrowCounterClockwise size={13} />
                    <span>{revertingId === rev.id ? 'Revirtiendo...' : 'Revertir'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
