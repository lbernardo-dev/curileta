import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getImmersiveGameId,
  resolveExperienceMode,
} from '../src/providers/experience-mode.ts';
import {
  isAudioBusAudible,
  isAudioBusMuted,
  isAudioEnvironmentSuspended,
  registerAudioEnvironmentMedia,
  resetAudioEnvironmentForTests,
  setAudioBusMuted,
  setAudioEnvironmentSuspended,
} from '../src/lib/audioManager.ts';

test('experience mode switches only on localized immersive game routes', () => {
  assert.equal(resolveExperienceMode('/es/juegos'), 'browsing');
  assert.equal(resolveExperienceMode('/en/juegos'), 'browsing');
  assert.equal(resolveExperienceMode('/es/juegos/labyrinth'), 'game');
  assert.equal(resolveExperienceMode('/en/juegos/math-visual/'), 'game');
  assert.equal(resolveExperienceMode('/es/juegos/labyrinth/extra'), 'browsing');
  assert.equal(resolveExperienceMode('/es'), 'browsing');
  assert.equal(resolveExperienceMode('/fr/juegos/labyrinth'), 'browsing');
  assert.equal(resolveExperienceMode(null), 'browsing');
  assert.equal(getImmersiveGameId('/es/juegos/labyrinth'), 'labyrinth');
  assert.equal(getImmersiveGameId('/en/juegos/math-visual/'), 'math-visual');
  assert.equal(getImmersiveGameId('/es/juegos/labyrinth%2Dgame'), 'labyrinth-game');
  assert.equal(getImmersiveGameId('/es/juegos/%E0%A4%A'), '%E0%A4%A');
});

function fakeMedia(playing = true) {
  return {
    paused: !playing,
    ended: false,
    playCalls: 0,
    pauseCalls: 0,
    play() {
      this.paused = false;
      this.playCalls += 1;
      return Promise.resolve();
    },
    pause() {
      this.paused = true;
      this.pauseCalls += 1;
    },
  };
}

test('audio environment suspension pauses ambient media and restores only what was playing', () => {
  resetAudioEnvironmentForTests();
  const playing = fakeMedia(true);
  const alreadyPaused = fakeMedia(false);
  const noRestore = fakeMedia(true);

  const unregisterPlaying = registerAudioEnvironmentMedia(playing);
  registerAudioEnvironmentMedia(alreadyPaused);
  registerAudioEnvironmentMedia(noRestore, { restoreOnUnsuspend: false });

  setAudioEnvironmentSuspended(true);
  assert.equal(isAudioEnvironmentSuspended(), true);
  assert.equal(playing.paused, true);
  assert.equal(playing.pauseCalls, 1);
  assert.equal(alreadyPaused.paused, true);
  assert.equal(alreadyPaused.pauseCalls, 0);
  assert.equal(noRestore.paused, true);

  setAudioEnvironmentSuspended(false);
  assert.equal(isAudioEnvironmentSuspended(), false);
  assert.equal(playing.paused, false);
  assert.equal(playing.playCalls, 1);
  assert.equal(alreadyPaused.paused, true);
  assert.equal(alreadyPaused.playCalls, 0);
  assert.equal(noRestore.paused, true);
  assert.equal(noRestore.playCalls, 0);

  unregisterPlaying();
  setAudioEnvironmentSuspended(true);
  setAudioEnvironmentSuspended(false);
  assert.equal(playing.paused, false);
  assert.equal(playing.playCalls, 1);
  resetAudioEnvironmentForTests();
});

test('audio buses isolate gamification channels and ambient mute state', () => {
  resetAudioEnvironmentForTests();
  assert.equal(isAudioBusMuted('interface'), false);
  assert.equal(isAudioBusAudible('ambient'), true);
  setAudioBusMuted('interface', true);
  setAudioBusMuted('effects', true);
  assert.equal(isAudioBusMuted('interface'), true);
  assert.equal(isAudioBusAudible('interface'), false);
  assert.equal(isAudioBusAudible('effects'), false);
  assert.equal(isAudioBusAudible('ambient'), true);
  setAudioEnvironmentSuspended(true);
  assert.equal(isAudioBusAudible('ambient'), false);
  setAudioEnvironmentSuspended(false);
  assert.equal(isAudioBusAudible('ambient'), true);
  resetAudioEnvironmentForTests();
  assert.equal(isAudioBusAudible('interface'), true);
  assert.equal(isAudioEnvironmentSuspended(), false);
});
