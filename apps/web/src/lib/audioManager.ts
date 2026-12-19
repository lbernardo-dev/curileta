export type AudioBus = 'interface' | 'effects' | 'ambient';

const busMuted: Record<AudioBus, boolean> = {
  interface: false,
  effects: false,
  ambient: false,
};

interface AmbientMediaEntry {
  element: HTMLMediaElement;
  restoreOnUnsuspend: boolean;
  resumeAfterUnsuspend: boolean;
}

const ambientMedia = new Set<AmbientMediaEntry>();
let audioEnvironmentSuspended = false;

export function setAudioBusMuted(bus: AudioBus, muted: boolean) {
  busMuted[bus] = muted;
}

export function isAudioBusMuted(bus: AudioBus): boolean {
  return busMuted[bus];
}

export function isAudioBusAudible(bus: AudioBus): boolean {
  if (bus === 'ambient' && audioEnvironmentSuspended) return false;
  return !busMuted[bus];
}

export function isAudioEnvironmentSuspended(): boolean {
  return audioEnvironmentSuspended;
}

export function registerAudioEnvironmentMedia(
  element: HTMLMediaElement,
  options: { restoreOnUnsuspend?: boolean } = {},
): () => void {
  const entry: AmbientMediaEntry = {
    element,
    restoreOnUnsuspend: options.restoreOnUnsuspend !== false,
    resumeAfterUnsuspend: false,
  };
  ambientMedia.add(entry);

  if (audioEnvironmentSuspended && !element.paused) {
    entry.resumeAfterUnsuspend = entry.restoreOnUnsuspend;
    element.pause();
  }

  return () => {
    ambientMedia.delete(entry);
  };
}

export function setAudioEnvironmentSuspended(suspended: boolean) {
  if (audioEnvironmentSuspended === suspended) return;
  audioEnvironmentSuspended = suspended;

  if (suspended) {
    for (const entry of ambientMedia) {
      if (!entry.element.paused && !entry.element.ended) {
        entry.resumeAfterUnsuspend = entry.restoreOnUnsuspend;
        entry.element.pause();
      }
    }
    return;
  }

  for (const entry of ambientMedia) {
    if (!entry.resumeAfterUnsuspend) continue;
    entry.resumeAfterUnsuspend = false;
    try {
      const playPromise = entry.element.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        void playPromise.catch(() => undefined);
      }
    } catch {
      // Browsers may reject automatic resume; the user can start audio again explicitly.
    }
  }
}

export function resetAudioEnvironmentForTests() {
  ambientMedia.clear();
  audioEnvironmentSuspended = false;
  busMuted.interface = false;
  busMuted.effects = false;
  busMuted.ambient = false;
}
