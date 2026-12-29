let context;

export function activateAudio() {
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return null;
  context ??= new AudioContext();
  // Start or resume within the tap handler, before fetching and decoding audio.
  const resumed = context.state === 'running' ? Promise.resolve() : context.resume();
  return {context,resumed};
}
