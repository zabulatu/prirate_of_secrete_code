import {activateAudio} from './audio-context.mjs';

let fireClearBuffer;

function loadFireClearAudio(context) {
  fireClearBuffer ??= fetch('/assets/dragon-clear-fire.mp3')
    .then(async response => {
      if (!response.ok) throw new Error('Could not load fire sound');
      return context.decodeAudioData(await response.arrayBuffer());
    })
    .catch(() => {
      fireClearBuffer = undefined;
      return null;
    });
  return fireClearBuffer;
}

export async function prepareFireClearAudio() {
  try {
    const audio = activateAudio();
    if (!audio) return;
    await audio.resumed;
    await loadFireClearAudio(audio.context);
  } catch {
    // The fire animation can run without audio.
  }
}

export async function playFireClearAudio() {
  try {
    const audio = activateAudio();
    if (!audio) return;
    await audio.resumed;
    const {context} = audio;
    const clip = await loadFireClearAudio(context);
    if (!clip || document.hidden) return;

    const source = context.createBufferSource();
    const volume = context.createGain();
    source.buffer = clip;
    volume.gain.value = .34;
    source.connect(volume);
    volume.connect(context.destination);
    source.onended = () => {
      source.disconnect();
      volume.disconnect();
    };
    source.start();
  } catch {
    // The fire animation can run without audio.
  }
}

export async function playBlockTap() {
  try {
    const audio = activateAudio();
    if (!audio) return;
    await audio.resumed;
    if (document.hidden) return;

    const {context} = audio;
    const time = context.currentTime;
    const tone = context.createOscillator();
    const envelope = context.createGain();
    tone.frequency.setValueAtTime(740,time);
    tone.frequency.exponentialRampToValueAtTime(410,time + .06);
    envelope.gain.setValueAtTime(.001,time);
    envelope.gain.linearRampToValueAtTime(.14,time + .006);
    envelope.gain.exponentialRampToValueAtTime(.001,time + .09);
    tone.connect(envelope);
    envelope.connect(context.destination);
    tone.onended = () => {
      tone.disconnect();
      envelope.disconnect();
    };
    tone.start(time);
    tone.stop(time + .09);
  } catch {
    // Adding the block still works if audio is unavailable.
  }
}
