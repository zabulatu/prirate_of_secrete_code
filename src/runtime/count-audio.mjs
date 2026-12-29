import {activateAudio} from './audio-context.mjs';
import {duckMusicUntil} from './background-music.mjs';

// Start and duration in seconds for each spoken clip.
const voices = {
  th:{
    locale:'th-TH',
    words:['หนึ่ง','สอง','สาม','สี่','ห้า','หก','เจ็ด','แปด','เก้า','สิบ'],
    asset:'/assets/counting-th.mp3',
    clips:[
      [0, .8434], [.8683, .7436], [1.6369, .6438], [2.3057, .3445],
      [2.6752, .3445], [3.0447, .5241], [3.5937, .564], [4.1827, .7236],
      [4.9313, .544], [5.5004, .564]
    ]
  },
  en:{
    locale:'en-US',
    words:['one','two','three','four','five','six','seven','eight','nine','ten'],
    asset:'/assets/pirate-voice-en.mp3',
    clips:[
      [0, .55425], [.59425, .503083], [1.137333, .678208], [1.855542, .52125],
      [2.416792, .592042], [3.048833, .484833], [3.573667, .598708], [4.212375, .408833],
      [4.661208, .55375], [5.254958, .513458]
    ]
  },
  blocks:{
    locale:'en-US',
    words:['forward','turn left','turn right'],
    asset:'/assets/pirate-block-voice-en.mp3',
    // The recording preserves the voice's pitch and leaves room for each word ending.
    clips:[[0, 1.02], [1.02, 1.62], [2.64, 1.45]],
    fallbackRate:.64
  },
  enExtended:{
    locale:'en-US',
    words:['eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen'],
    asset:'/assets/pirate-counting-en-extended.mp3',
    clips:[
      [0, .697833], [.737833, .821333], [1.599167, .645417], [2.284583, .710583],
      [3.035167, .650458], [3.725625, .723333], [4.488958, .807292]
    ]
  }
};

const recordings = new Map();
let pending = Promise.resolve();
let nextReadTime = 0;
let generation = 0;
const scheduled = new Set();

function loadRecording(language,context) {
  if (!recordings.has(language)) {
    const recording = fetch(voices[language].asset).then(async response => {
      if (!response.ok) throw new Error('Could not load counting audio');
      return context.decodeAudioData(await response.arrayBuffer());
    }).catch(() => {
      recordings.delete(language);
      return null;
    });
    recordings.set(language,recording);
  }
  return recordings.get(language);
}

export function prepareCountdownAudio() {
  try {
    const active = activateAudio();
    if (!active) return;
    void active.resumed.catch(() => {});
    void loadRecording('en',active.context);
  } catch {
    // The countdown can still display its numbers without audio.
  }
}

export async function playRoundCountdown(showNumber) {
  stopCountAudio();
  for (let number = 3; number > 0; number--) {
    showNumber(number);
    if (!document.hidden) speakClip(number - 1,'en',{rate:.8});
    await new Promise(resolve => setTimeout(resolve,1000));
  }
  stopCountAudio();
}

function speakWithDeviceVoice(index,track,rate) {
  const {speechSynthesis, SpeechSynthesisUtterance} = window;
  if (!speechSynthesis || !SpeechSynthesisUtterance) return;
  try {
    const language = track.locale.split('-')[0];
    const voice = speechSynthesis.getVoices().find(item => item.lang.toLowerCase().split(/[-_]/)[0] === language);
    if (!voice) return;
    const phrase = new SpeechSynthesisUtterance(track.words[index]);
    phrase.lang = track.locale;
    phrase.voice = voice;
    phrase.rate = rate;
    return new Promise(resolve => {
      phrase.onend = phrase.onerror = resolve;
      speechSynthesis.speak(phrase);
    }).catch(() => {});
  } catch {
    // The game can proceed if the device voice is unavailable.
  }
}

export function speakCount(number,language = 'th') {
  if (number >= 1 && number <= 10) speakClip(number - 1,language);
  else if (number > 10 && language === 'en') speakClip(number - 11,'enExtended');
}

const blockClips = {F:0,L:1,R:2};
export async function speakProgramBlock(key) {
  if (document.hidden || !Object.hasOwn(blockClips,key)) return;
  let timeout;
  try {
    await Promise.race([
      speakClip(blockClips[key],'blocks',{lead:.09, gap:.18}),
      new Promise(resolve => {
        // A stalled recording or device voice must not stop the program.
        timeout = setTimeout(() => {
          stopCountAudio();
          resolve();
        },2700);
      })
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

function speakClip(index,language,{lead = 0,rate = 1,gap = .05} = {}) {
  const track = voices[language];
  const clip = track?.clips[index];
  if (!clip) return;

  const requestGeneration = generation;
  const fallback = () => speakWithDeviceVoice(index,track,track.fallbackRate ?? rate);
  try {
    const active = activateAudio();
    if (!active) return fallback();
    const {context,resumed} = active;
    const ready = Promise.all([loadRecording(language,context),resumed]).then(([audio]) => audio,() => null);
    let finished;
    const queued = pending.then(async () => {
      const audio = await ready;
      if (requestGeneration !== generation) return;
      if (!audio) {
        finished = fallback();
        return;
      }
      const [offset,duration] = clip;
      const source = context.createBufferSource();
      source.buffer = audio;
      source.playbackRate.value = rate;
      source.connect(context.destination);
      finished = new Promise(resolve => {
        source.onended = () => {
          scheduled.delete(source);
          source.disconnect();
          resolve();
        };
      });
      const time = Math.max(context.currentTime + lead,nextReadTime);
      source.start(time,offset,duration);
      scheduled.add(source);
      nextReadTime = time + duration / rate + gap;
      duckMusicUntil(nextReadTime);
    }).catch(() => {
      if (requestGeneration === generation) finished = fallback();
    });
    pending = queued;
    return queued.then(() => finished);
  } catch {
    return fallback();
  }
}

export function stopCountAudio() {
  generation++;
  pending = Promise.resolve();
  nextReadTime = 0;
  for (const source of scheduled) source.stop();
  scheduled.clear();
  duckMusicUntil(0);
  window.speechSynthesis?.cancel();
}
