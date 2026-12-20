import type { LoadProgressWarning, SaveProgressError } from './gameProgress';
import type { ScoreSyncOutcome } from './useGamesProgress';

export function localSaveErrorText(error: SaveProgressError, isEn: boolean): string {
  if (error === 'quota') {
    return isEn
      ? 'Storage is full. Free some space to keep saving progress on this device.'
      : 'El almacenamiento del navegador está lleno. Libera espacio para seguir guardando el progreso en este dispositivo.';
  }
  if (error === 'serialization' || error === 'verification-failed') {
    return isEn
      ? 'Progress could not be verified on this device. Retry to save it again.'
      : 'No se pudo verificar el progreso en este dispositivo. Reintenta para guardarlo de nuevo.';
  }
  return isEn
    ? 'Progress could not be saved on this device. Check private browsing or available storage, then retry.'
    : 'No se pudo guardar el progreso en este dispositivo. Revisa la navegación privada o el espacio disponible y vuelve a intentarlo.';
}

export function loadWarningText(warning: LoadProgressWarning, isEn: boolean): string {
  if (warning === 'corrupt-data') {
    return isEn
      ? 'Saved progress could not be read. A recovery copy was kept and a clean profile was started.'
      : 'No se pudo leer el progreso guardado. Se conservó una copia de recuperación y se inició un perfil limpio.';
  }
  if (warning === 'legacy-migration-save-failed') {
    return isEn
      ? 'Progress from the previous version was loaded, but it could not be written in the new format yet.'
      : 'Se cargó el progreso de la versión anterior, pero aún no se pudo escribir en el formato nuevo.';
  }
  return isEn
    ? 'Local storage is not available in this browser. Progress will last only until you close the page.'
    : 'El almacenamiento local no está disponible en este navegador. El progreso solo durará hasta cerrar la página.';
}

export function syncMessage(
  outcome: ScoreSyncOutcome,
  isEn: boolean,
): { tone: 'success' | 'error' | 'info'; text: string } {
  switch (outcome) {
    case 'synced':
      return {
        tone: 'success',
        text: isEn ? 'Score saved to the public leaderboard.' : 'Puntuación guardada en la tabla pública.',
      };
    case 'offline':
      return {
        tone: 'error',
        text: isEn
          ? 'No connection. Pending scores stay on this device and will retry when you are back online.'
          : 'Sin conexión. Las puntuaciones pendientes siguen en este dispositivo y se reintentarán cuando vuelvas a estar en línea.',
      };
    case 'network-error':
      return {
        tone: 'error',
        text: isEn
          ? 'Could not reach the leaderboard. Pending scores remain queued.'
          : 'No se pudo conectar con la tabla. Las puntuaciones pendientes siguen en cola.',
      };
    case 'rate-limited':
      return {
        tone: 'error',
        text: isEn
          ? 'Saved too recently. Wait a few seconds and retry; pending scores stay queued.'
          : 'Se guardó hace muy poco. Espera unos segundos y reintenta; las puntuaciones siguen en cola.',
      };
    case 'rejected':
      return {
        tone: 'error',
        text: isEn
          ? 'The leaderboard rejected a score. It remains queued on this device.'
          : 'La tabla rechazó una puntuación. Sigue en cola en este dispositivo.',
      };
    case 'server-error':
      return {
        tone: 'error',
        text: isEn
          ? 'The leaderboard did not confirm the save. Pending scores will retry.'
          : 'La tabla no confirmó el guardado. Las puntuaciones pendientes se reintentarán.',
      };
    case 'nothing-pending':
      return {
        tone: 'info',
        text: isEn ? 'No pending scores to send.' : 'No hay puntuaciones pendientes por enviar.',
      };
  }
}

const NUMBER_FORMATTERS: Record<'es' | 'en', Intl.NumberFormat> = {
  es: new Intl.NumberFormat('es-ES'),
  en: new Intl.NumberFormat('en-US'),
};

export function formatGameNumber(value: number, isEn: boolean): string {
  return NUMBER_FORMATTERS[isEn ? 'en' : 'es'].format(value);
}
