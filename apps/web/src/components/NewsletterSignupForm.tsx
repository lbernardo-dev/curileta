'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { CheckCircle, EnvelopeSimple, WarningCircle } from '@phosphor-icons/react';
import type { NewsletterFrequency } from '@/lib/newsletter/types';
import { FREQUENCY_LABELS } from '@/lib/newsletter/types';

export function NewsletterSignupForm({
  locale,
  enabled,
  frequency,
}: {
  locale: 'es' | 'en';
  enabled: boolean;
  frequency: NewsletterFrequency;
}) {
  const isEn = locale === 'en';
  const [email, setEmail] = useState('');
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage(isEn ? 'Please enter a valid email address.' : 'Introduce un correo electrónico válido.');
      return;
    }
    if (!adultConfirmed || !privacyAccepted) {
      setErrorMessage(
        isEn
          ? 'Please confirm you are an adult and accept the privacy policy.'
          : 'Confirma que eres una persona adulta y acepta la política de privacidad.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          locale,
          adultConfirmed,
          privacyAccepted,
          honeypot,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setErrorMessage(result.error || (isEn ? 'Could not subscribe. Please try again.' : 'No se pudo completar la suscripción. Inténtalo de nuevo.'));
        return;
      }
      setStatusMessage(
        result.message || (isEn
          ? 'Check your inbox and click the confirmation link.'
          : 'Revisa tu correo y pulsa el enlace de confirmación.'),
      );
      setEmail('');
      setAdultConfirmed(false);
      setPrivacyAccepted(false);
    } catch {
      setErrorMessage(isEn ? 'Connection failed. Please try again.' : 'No hubo conexión. Inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!enabled) {
    return (
      <div className="rounded-2xl border border-[#313131] bg-[#181818] p-6 text-center text-sm text-slate-300">
        {isEn
          ? 'Email story subscriptions are currently paused. Check back soon or explore our free games and stories.'
          : 'Las suscripciones al boletín por correo están pausadas temporalmente. Mientras tanto puedes explorar los juegos y el atlas.'}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
          <EnvelopeSimple size={16} weight="fill" aria-hidden="true" />
          {isEn ? 'Adults only (18+ · parents, guardians and teachers)' : 'Solo personas adultas (18+ · familias y docentes)'}
        </span>
        <span className="rounded-full border border-[#313131] bg-[#181818] px-3 py-1 font-semibold">
          {isEn ? FREQUENCY_LABELS[frequency].en : FREQUENCY_LABELS[frequency].es}
        </span>
      </div>

      {/* Honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        </label>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">{isEn ? 'Adult email address' : 'Correo electrónico de persona adulta'}</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={isEn ? 'parent.or.teacher@example.com' : 'familia.o.docente@ejemplo.com'}
            className="min-h-12 w-full rounded-full border border-[#313131] bg-[#181818] px-5 text-sm text-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-emerald-400 px-6 text-sm font-semibold text-slate-950 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-emerald-300 active:scale-[0.98] disabled:opacity-60"
        >
          {submitting
            ? (isEn ? 'Sending…' : 'Enviando…')
            : (isEn ? 'Send me stories' : 'Recibir historias')}
        </button>
      </div>

      <div className="space-y-2 text-xs leading-5 text-slate-300">
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={adultConfirmed}
            onChange={(event) => setAdultConfirmed(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400"
          />
          <span>
            {isEn
              ? 'I confirm I am an adult (parent, legal guardian or educator, 18+) and I am not submitting a child’s email or personal data (COPPA safe).'
              : 'Confirmo que soy una persona adulta (madre, padre, tutor legal o docente, 18+) y que no envío el correo ni datos personales de ningún menor.'}
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={privacyAccepted}
            onChange={(event) => setPrivacyAccepted(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400"
          />
          <span>
            {isEn ? 'I agree to receive optional stories and letters by email with double opt in and one click unsubscribe, and I have read the ' : 'Acepto recibir historias y cartas opcionales por correo con doble confirmación y baja en un clic, y he leído la '}
            <Link href={`/${locale}/privacidad`} className="text-emerald-300 underline underline-offset-4 hover:text-emerald-200">
              {isEn ? 'privacy policy' : 'política de privacidad'}
            </Link>
            .
          </span>
        </label>
      </div>

      {statusMessage && (
        <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-[#181818] p-3 text-sm text-emerald-200">
          <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{statusMessage}</span>
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-[#181818] p-3 text-sm text-rose-200">
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </p>
      )}
    </form>
  );
}
