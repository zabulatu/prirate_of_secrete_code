import {activateAudio} from './audio-context.mjs';

const tracks = {
  menu:'/assets/pirate-bay-guitar-loop.m4a',
  results:'/assets/pirate-adventure-loop.m4a',
  forward:'/assets/atlas-madagascar.m4a',
  left:'/assets/dino-dance.m4a',
  right:'/assets/fantasy-craft-loop.m4a',
  kraken:'/assets/kraken-pirate-captain-red-loop.m4a',
  sword:'/assets/treasure-sword-fanfare.mp3'
};
const musicLevel = .15;
const trackLevels = {menu:.19,sword:.27};
const countingLevel = .045;
let music;
let cachedTrack;
let quietUntil = 0;

function setMusicVolume(gain, now, level) {
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(quietUntil > now ? countingLevel : level,now,.035);
  if (quietUntil > now) gain.setTargetAtTime(level,quietUntil,.08);
}

export function duckMusicUntil(time) {
  quietUntil = time;
  if (music?.gain) setMusicVolume(music.gain.gain,music.context.currentTime,music.level);
}

export function setBackgroundMusic(trackName) {
  if (music?.trackName === trackName) return;
  music?.source?.stop();
  music?.source?.disconnect();
  music?.gain?.disconnect();
  music = null;
  if (!Object.hasOwn(tracks,trackName)) return;

  let audio;
  try {
    audio = activateAudio();
  } catch {
    return;
  }
  if (!audio) return;
  const {context,resumed} = audio;
  const level = trackLevels[trackName] ?? musicLevel;
  const playback = {trackName,context,level};
  music = playback;

  if (cachedTrack?.trackName !== trackName) {
    const buffer = fetch(tracks[trackName]).then(async response => {
      if (!response.ok) throw new Error('Could not load background music');
      return context.decodeAudioData(await response.arrayBuffer());
    });
    cachedTrack = {trackName,buffer};
  }
  const track = cachedTrack;
  void Promise.all([track.buffer,resumed]).then(([buffer]) => {
    if (music !== playback) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const now = context.currentTime;
    gain.gain.value = quietUntil > now ? countingLevel : level;
    setMusicVolume(gain.gain,now,level);
    source.buffer = buffer;
    source.loop = trackName !== 'sword';
    source.connect(gain);
    gain.connect(context.destination);
    if (!source.loop) source.onended = () => {
      if (music !== playback) return;
      source.disconnect();
      gain.disconnect();
      playback.source = null;
      playback.gain = null;
    };
    source.start();
    playback.source = source;
    playback.gain = gain;
  }).catch(() => {
    if (music === playback) music = null;
    if (cachedTrack === track) cachedTrack = null;
  });
}
