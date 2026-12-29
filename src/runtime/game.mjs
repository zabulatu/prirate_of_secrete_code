import {v4 as createCampaignId} from 'uuid';
import {normalTotal, maxStars, captainStars, navigatorStars, maxRetries, maxLevelTime,
  validLevelTime, validAttempt, summarize} from './score.mjs';
import {modes, islandModes, islands, dinoIsland, dragonIsland, krakenIsland, kraken, commands, offsets, headings, arrows,
  currentCourseVersion, legacyCourseVersion, finalChallenge, createCourse, getRoute,
  seededPicker, validFinalChallengeProgram, validLevels, stages, stageKey} from './routes.mjs';
import {renderTeamRoster} from './team-roster.mjs';
import {speakCount, speakProgramBlock, stopCountAudio, prepareCountdownAudio, playRoundCountdown} from './count-audio.mjs';
import {setBackgroundMusic} from './background-music.mjs';
import {playBlockTap,prepareFireClearAudio,playFireClearAudio} from './block-audio.mjs';
import {mountBlockDemo} from './block-demo.mjs';
import {mountProgramDrag} from './program-drag.mjs';
import {mountLevelEditor} from './level-editor.mjs';

const $ = id => document.getElementById(id);
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
const newNode = (tag, className) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  return element;
};
const svg = tag => document.createElementNS('http://www.w3.org/2000/svg',tag);
const roundId = new URLSearchParams(location.search).get('round');
const inRound = roundId !== null;
const roundScoresHref = inRound ? './scores.html?round=' + encodeURIComponent(roundId) : null;
const storageKey = 'codesanook-pirate-modes-v1' + (inRound ? ':round:' + roundId : '');
const screens = ['home','block-demo','name','waiting','countdown','islands','modes','kraken','levels','game','sword','pearl','summary','editor'];
const screenTracks = {
  home:'menu', name:'menu', waiting:'menu', islands:'menu',
  editor:'menu', kraken:'kraken', sword:'sword', pearl:'sword', summary:'results'
};
const dinoCast = {
  flyer:{name:'ปีกฟ้า', art:'dino-flyer', footprint:'footprint-flyer'},
  neck:{name:'คอยาว', art:'dino-long-neck', footprint:'footprint-long-neck'},
  rex:{name:'ทีเร็กซ์', art:'dino-t-rex', footprint:'footprint-t-rex'},
  horns:{name:'สามเขา', art:'dino-triceratops', footprint:'footprint-triceratops'}
};
const dragonRewards = [
  {stage:1, name:'กิ่งไม้', art:'dragon-branch'},
  {stage:4, name:'ดาบไม้', art:'dragon-wood-sword'},
  {stage:7, name:'ดาบหิน', art:'dragon-stone-sword'},
  {stage:10, name:'ดาบจริง', art:'dragon-sword'}
];
const dragonRescues = {
  3:{name:'มังกรชมพู', art:'dragon-pink', tool:dragonRewards[0]},
  6:{name:'มังกรเขียว', art:'dragon-naga', tool:dragonRewards[1]},
  9:{name:'มังกรแดง', art:'dragon-red', tool:dragonRewards[2]}
};
const islandTreasureReveals = {
  forward:{title:'ได้สมบัติชิ้นแรก!', name:'ผลไม้คริสตัล'},
  left:{title:'ได้สมบัติชิ้นที่ 2!', name:'ไข่ลาวา'}
};
const levelMapMascots = {
  forward:['lemur'],
  left:[dinoCast.neck.art,dinoCast.rex.art,dinoCast.horns.art],
  right:['dragon-naga','dragon-red']
};
const TREASURE_INTERVAL = 5;
const treasuresPerIsland = modes.normal.count / TREASURE_INTERVAL;
const minProgramBlocks = 2;
const addBlockHint = 'เพิ่มอีก 1 บล็อก แล้วกด Start';
const krakenDiveDuration = 5200;
const TILE = 100;
const STRIDE = 105;

function readLevelSet(value) {
  return {id:Number.isSafeInteger(value?.id) && value.id > 0 ? value.id : 0,levels:validLevels(value?.levels)};
}

async function fetchLevelSet() {
  try {
    const response = await fetch('/api/levels',{signal:AbortSignal.timeout(2500)});
    return response.ok ? readLevelSet(await response.json()) : null;
  } catch {
    // The built-in or last saved levels remain playable without the server.
    return null;
  }
}

// Competition rounds receive their own fixed set when a team joins.
let latestLevelSet = inRound ? null : await fetchLevelSet();

function newCampaign() {
  return {
    levelSet:latestLevelSet ?? readLevelSet(null),
    id:createCampaignId(),
    nickname:'',
    variedRoutes:!inRound,
    includeChallengeTime:!inRound,
    courseVersion:currentCourseVersion,
    islands:islands.map(() => Object.fromEntries(islandModes.map(mode => [mode,Array(modes[mode].count).fill(null)]))),
    kraken:Array(modes.escape.count).fill(null),
    pending:{},
    history:{},
    saved:false
  };
}

function profileKey(nickname) {
  return storageKey + ':player:' + nickname;
}

function courseFor(run) {
  return createCourse(run.variedRoutes ? (roundId ?? run.id) : null,run.courseVersion,run.levelSet.levels);
}

function stageRecords(run, island, mode) {
  return island === krakenIsland ? run.kraken : run.islands[island][mode];
}

function finalRecords(run) {
  const {island,mode} = finalChallenge(run.courseVersion);
  return stageRecords(run,island,mode);
}

function isFinalChallenge(island, mode, run = campaign) {
  const final = finalChallenge(run.courseVersion);
  return island === final.island && mode === final.mode;
}

function restoreChallenge(level, record, savedCourse, version) {
  const program = typeof record === 'string' ? record : record?.program;
  const validProgram = validFinalChallengeProgram(level,program,savedCourse,version)
    || (!inRound && validFinalChallengeProgram(level,program,undefined,version));
  if (!validProgram) return null;
  if (typeof record === 'string') return record;
  return validLevelTime(record.ms) ? {program,ms:record.ms} : null;
}

function loadCampaign(nickname = '') {
  const data = newCampaign();
  try {
    const saved = JSON.parse(localStorage.getItem(nickname ? profileKey(nickname) : storageKey));
    if (saved?.islands?.length === islands.length) {
      const savedVersion = saved.courseVersion === currentCourseVersion ? currentCourseVersion : legacyCourseVersion;
      if (inRound) {
        data.courseVersion = savedVersion;
        data.variedRoutes = saved.variedRoutes === true;
      }
      const upgraded = savedVersion !== data.courseVersion;
      const oldFinale = saved.islands[dragonIsland]?.hard;
      const mayHaveSaved = saved.saved === true || (Array.isArray(oldFinale)
        && oldFinale.length === modes.hard.count && oldFinale.every(Boolean));
      // An old solo result may already exist on the server under its original ID.
      if (!(upgraded && mayHaveSaved) && typeof saved.id === 'string' && /^[\da-f-]{36}$/i.test(saved.id)) data.id = saved.id;
      if (!latestLevelSet) data.levelSet = readLevelSet(saved.levelSet);
      const savedCourse = courseFor(data);
      for (let i = 0; i < islands.length; i++) {
        for (const mode of islandModes) {
          if (upgraded && i === dragonIsland && mode === 'hard') continue;
          for (let j = 0; j < modes[mode].count; j++) {
            const attempt = saved.islands[i]?.[mode]?.[j];
            if (isFinalChallenge(i,mode,data)) {
              data.islands[i].hard[j] = restoreChallenge(j,attempt,savedCourse,data.courseVersion);
            } else if (attempt === true || (mode === 'normal' && validAttempt(attempt))) {
              data.islands[i][mode][j] = attempt;
            }
          }
        }
      }
      if (savedVersion === currentCourseVersion) {
        // A result that is already on the server stays complete if a level changes later.
        data.kraken = data.kraken.map((_,level) => saved.saved === true && validLevelTime(saved.kraken?.[level]?.ms)
          ? saved.kraken[level]
          : restoreChallenge(level,saved.kraken?.[level],savedCourse,data.courseVersion));
      }
      data.includeChallengeTime = inRound ? saved.includeChallengeTime === true : true;
      const final = finalChallenge(data.courseVersion);
      for (const [key,attempt] of Object.entries(saved.pending ?? {})) {
        const [kind,level] = key.split(':');
        const timed = /^[0-2]:[0-9]$/.test(key) || (!upgraded && data.includeChallengeTime
          && kind === final.mode && /^\d$/.test(level) && Number(level) < final.count);
        if (timed && validAttempt(attempt)) data.pending[key] = attempt;
      }
      data.history = Object.fromEntries(Object.entries(saved.history ?? {})
        .filter(([,runs]) => Array.isArray(runs))
        .map(([key,runs]) => [key,runs.filter(run =>
          (Number.isSafeInteger(run) && run > 0) || (Number.isSafeInteger(run?.used) && run.used >= 0))]));
      if (typeof saved.nickname === 'string') data.nickname = saved.nickname;
      data.saved = !upgraded && saved.saved === true;
      return data;
    }
    if (nickname || inRound) return data;
    const previous = localStorage.getItem('codesanook-city-easy-islands-15-cleared');
    const islandVersion = localStorage.getItem('codesanook-city-easy-island-cleared');
    const oldest = localStorage.getItem('codesanook-city-easy-cleared');
    const oldForwardCount = previous === null && islandVersion !== null ? 10 : 15;
    const cleared = Number(previous ?? islandVersion ?? oldest);
    if (Number.isInteger(cleared) && cleared >= 0 && cleared <= oldForwardCount + 30) {
      let left = cleared;
      for (let i = 0; i < islands.length; i++) {
        const won = Math.min(left,i === 0 ? oldForwardCount : 15);
        data.islands[i].train.fill(true,0,Math.min(modes.train.count,won));
        data.islands[i].normal.fill(true,0,Math.max(0,won - modes.train.count));
        left -= won;
      }
    }
  } catch {
    // A new run can still be played if browser storage is unavailable.
  }
  return data;
}

let campaign = loadCampaign();
let course = courseFor(campaign);
let roundReadyToPlay = !inRound;
let screen = 'home';
let demoOrigin = 'home';
let musicEnabled = false;
const playbackSpeeds = [.5,1,1.5,2];
let speedIndex = 1;
const speedButtons = document.querySelectorAll('[data-speed-change]');
const speedValues = document.querySelectorAll('[data-speed-value]');
let selectedIsland = 0;
let game = null;
const programDrag = mountProgramDrag($('program'),$('palette'),dropProgramBlock);
let krakenDiveTimer = null;
const saving = new Set();
let revealedIsland = null;
const pirate = newNode('img','pirate');
const carriedTool = newNode('span','carried-tool');
const carriedToolImage = newNode('img');
carriedTool.setAttribute('aria-hidden','true');
carriedToolImage.alt = '';
carriedTool.append(carriedToolImage);
const headingArrow = newNode('div','heading-arrow');
const directionMarker = newNode('span','direction-marker');
headingArrow.setAttribute('aria-hidden','true');
headingArrow.append(directionMarker);
const lemur = newNode('div','lemur');
const lemurImage = newNode('img');
lemurImage.src = '/assets/lemur.webp';
lemurImage.alt = 'ลีเมอร์';
const fruit = artworkImage('rainbow-fruit-flat','fruit');
fruit.alt = 'ผลไม้วิเศษ';
lemur.append(lemurImage,fruit);

function persist(run = campaign) {
  if (run.sandbox) return;
  try {
    const data = JSON.stringify(run);
    if (run === campaign) localStorage.setItem(storageKey,data);
    if (run.nickname) localStorage.setItem(profileKey(run.nickname),data);
  } catch {
    // Play and saving finished results still work for the current session.
  }
}

function requiredComplete(island) {
  return campaign.islands[island].normal.every(Boolean);
}

function treasureCount(island) {
  return Math.floor(campaign.islands[island].normal.filter(Boolean).length / TREASURE_INTERVAL);
}

function islandOpen(island) {
  return roundReadyToPlay && island >= 0 && island < islands.length
    && (campaign.sandbox || campaign.islands.slice(0,island).every((_,i) => requiredComplete(i)));
}

function krakenOpen() {
  return campaign.courseVersion === currentCourseVersion && islandOpen(dragonIsland)
    && (campaign.sandbox || requiredComplete(dragonIsland));
}

function modeOpen(island, mode) {
  if (island === krakenIsland) return mode === 'escape' && krakenOpen();
  return islandOpen(island) && islandModes.includes(mode) && (mode !== 'hard' || campaign.sandbox || requiredComplete(island));
}

function stageCleared(island, mode, record) {
  return campaign.includeChallengeTime && isFinalChallenge(island,mode)
    ? validLevelTime(record?.ms) : Boolean(record);
}

function stageOpen(island, mode, level) {
  return modeOpen(island,mode) && level >= 0 && level < modes[mode].count
    && (campaign.sandbox
      || stageRecords(campaign,island,mode).slice(0,level).every(record => stageCleared(island,mode,record)));
}

function campaignComplete() {
  const {island,mode} = finalChallenge(campaign.courseVersion);
  return islands.every((_,index) => requiredComplete(index))
    && finalRecords(campaign).every(record => stageCleared(island,mode,record));
}

function syncBackgroundMusic() {
  const musicScreen = screen === 'block-demo' ? demoOrigin : screen;
  const onIsland = ['modes','levels','game'].includes(musicScreen);
  const island = musicScreen === 'game' ? game.island : selectedIsland;
  const track = screenTracks[musicScreen] ?? (onIsland ? (islands[island] ?? kraken).art : null);
  setBackgroundMusic(musicEnabled && !document.hidden ? track : null);
}

function enableMusic() {
  if (musicEnabled) return;
  musicEnabled = true;
  $('enable-music').hidden = true;
  syncBackgroundMusic();
}

document.addEventListener('click',enableMusic,{capture:true,once:true});
document.addEventListener('keydown',enableMusic,{capture:true,once:true});

function showScreen(next, focus) {
  if (!roundReadyToPlay && !['home','block-demo','name','waiting','countdown'].includes(next)) return;
  if (screen === 'game' && next !== 'game') {
    programDrag.cancel();
    pauseTimer();
    stopCountAudio();
  }
  if (screen === 'kraken' && next !== 'kraken') {
    clearTimeout(krakenDiveTimer);
    krakenDiveTimer = null;
  }
  screen = next;
  for (const name of screens) $(name + '-screen').hidden = name !== next;
  syncAdminBar();
  syncBackgroundMusic();
  if (focus) $(focus).focus({preventScroll:true});
  window.scrollTo(0,0);
}

function showHome() {
  showScreen('home','home-title');
}

function showName(blank = false) {
  if (campaign.sandbox) {
    showIslands();
    return;
  }
  $('team-name').value = blank ? '' : campaign.nickname;
  $('name-message').textContent = '';
  showScreen('name','name-title');
  $('team-name').focus();
}

async function selectTeam(event) {
  event.preventDefault();
  const input = $('team-name');
  const submit = $('save-team');
  if (submit.disabled) return;
  if (inRound && !roundId) {
    $('name-message').textContent = 'ลิงก์รอบแข่งขันไม่ครบ ขอ QR จากผู้สอนอีกครั้ง';
    return;
  }
  const teamName = input.value.trim().normalize('NFC');
  if (!teamName || teamName.length > 40 || /[\p{Cc}]/u.test(teamName)) {
    $('name-message').textContent = 'กรอกชื่อทีม 1–40 ตัวอักษร';
    input.focus();
    return;
  }
  if (!inRound) {
    submit.disabled = true;
    latestLevelSet = await fetchLevelSet() ?? latestLevelSet;
    submit.disabled = false;
    if (screen !== 'name') return;
  }
  const useCurrent = campaign.nickname === teamName || (!inRound && !campaign.nickname);
  const next = useCurrent ? campaign : loadCampaign(teamName);
  if (useCurrent && !inRound && latestLevelSet && next.levelSet.id !== latestLevelSet.id) {
    next.levelSet = latestLevelSet;
    const updated = courseFor(next);
    if (!next.saved) {
      next.kraken = next.kraken.map((record,level) => restoreChallenge(level,record,updated,next.courseVersion));
    }
  }
  let started = !inRound;
  if (inRound) {
    prepareCountdownAudio();
    next.nickname = teamName;
    // Keep the same team ID if registration succeeds before the connection drops.
    persist(next);
    submit.disabled = $('cancel-name').disabled = input.readOnly = true;
    $('name-message').textContent = 'กำลังเข้ารอบแข่งขัน…';
    try {
      const response = await fetch('/api/rounds/' + encodeURIComponent(roundId) + '/teams',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:next.id,nickname:teamName})
      });
      if (!response.ok) {
        $('name-message').textContent = response.status === 409 ? 'ชื่อนี้มีทีมใช้แล้วในรอบนี้ ลองใช้ชื่ออื่น'
          : response.status === 404 ? 'ไม่พบรอบแข่งขัน เปิดลิงก์ของรอบอีกครั้ง'
          : response.status === 410 ? 'QR นี้เป็นของรอบเดิม ขอ QR รอบใหม่จากผู้สอน'
          : 'เข้ารอบไม่ได้ ลองกดบันทึกอีกครั้ง';
        return;
      }
      const joined = await response.json();
      started = joined.started === true;
      next.variedRoutes = joined.variedRoutes === true;
      next.includeChallengeTime = joined.includeChallengeTime === true;
      next.levelSet = readLevelSet(joined.levelSet);
      next.courseVersion = joined.courseVersion === currentCourseVersion ? currentCourseVersion : legacyCourseVersion;
    } catch {
      $('name-message').textContent = 'เข้ารอบไม่ได้ ลองกดบันทึกอีกครั้ง';
      return;
    } finally {
      submit.disabled = $('cancel-name').disabled = input.readOnly = false;
    }
  }
  if (next !== campaign) {
    campaign = next;
    game = null;
    revealedIsland = null;
    roundReadyToPlay = !inRound;
  }
  campaign.nickname = teamName;
  course = courseFor(campaign);
  persist();
  if (!started) {
    roundReadyToPlay = false;
    $('waiting-team').textContent = teamName;
    showScreen('waiting','waiting-title');
    void refreshWaitingRoom();
  } else if (!roundReadyToPlay) {
    void showRoundCountdown();
  } else {
    showIslands();
  }
}

async function showRoundCountdown() {
  const number = $('countdown-number');
  showScreen('countdown','countdown-screen');
  await playRoundCountdown(seconds => { number.textContent = seconds; });
  roundReadyToPlay = true;
  showIslands();
}

async function refreshWaitingRoom() {
  if (screen !== 'waiting') return;
  if (!document.hidden) {
    try {
      const response = await fetch('/api/rounds/' + encodeURIComponent(roundId));
      if (!response.ok) throw new Error('Could not read the waiting room');
      const {started,teamNames} = await response.json();
      if (started === true) {
        void showRoundCountdown();
        return;
      }
      renderTeamRoster($('waiting-teams'),$('waiting-team-count'),teamNames);
      if ($('waiting-status').textContent !== 'รอครูกดเริ่มรอบ') {
        $('waiting-status').textContent = 'รอครูกดเริ่มรอบ';
      }
    } catch {
      $('waiting-status').textContent = 'เชื่อมต่อห้องรอไม่ได้ กำลังลองใหม่';
    }
  }
  window.setTimeout(refreshWaitingRoom,1500);
}

function progressLabel(island) {
  if (island === krakenIsland) {
    const passed = campaign.kraken.filter(record => stageCleared(island,'escape',record)).length;
    return passed + '/' + modes.escape.count + ' ด่าน';
  }
  if (island === dragonIsland) {
    const completed = stageRecords(campaign,dragonIsland,'normal');
    const unlocked = dragonRewards.filter(({stage}) => completed[stage - 1]).length;
    return unlocked + '/' + dragonRewards.length;
  }
  return treasureCount(island) + '/' + treasuresPerIsland;
}

function equippedDragonTool() {
  const completed = stageRecords(campaign,dragonIsland,'normal');
  return dragonRewards.filter(({stage}) => completed[stage - 1]).at(-1);
}

const islandCover = art => 'island-' + art + '-flat';

function artworkImage(asset, className) {
  const image = newNode('img',className);
  image.src = '/assets/' + asset + '.webp';
  image.alt = '';
  image.decoding = 'async';
  return image;
}

function levelScenery(art) {
  if (art === kraken.art) {
    const image = artworkImage('kraken-whirlpool','kraken-map-art');
    image.alt = 'หนวด Kraken ยักษ์รอบน้ำวน';
    return image;
  }
  const scene = newNode('span','level-map-art');
  scene.setAttribute('aria-hidden','true');
  for (const asset of levelMapMascots[art]) {
    const landmark = newNode('span','level-landmark');
    landmark.dataset.mascot = asset;
    landmark.append(artworkImage(asset,'island-mascot'));
    scene.append(landmark);
  }
  return scene;
}

const levelMapWidth = 750;
const levelMapHeight = 1000;
const levelMapSideMargin = 75;
const levelRoutes = {
  5:{
    portrait:[[174,842],[500,670],[234,493],[489,316],[322,151]],
    landscapeHeights:[758,650,520,393,250]
  },
  6:{
    portrait:[[180,120],[570,120],[651,500],[570,880],[180,880],[99,500]]
  },
  10:{
    portrait:[[200,856],[518,795],[553,685],[220,620],[164,515],
      [492,450],[558,346],[236,283],[181,179],[503,119]],
    landscapeHeights:[758,638,578,639,695,633,508,385,295,250]
  }
};
const voyageStops = [[14,63],[37,33],[62,64],[86,39]];
const originalVoyageStops = [[18,63],[50,32],[82,63]];

function stageTrail(coordinates, orientation) {
  const trail = svg('svg');
  trail.setAttribute('class','level-trail ' + orientation + '-trail');
  trail.setAttribute('viewBox','0 0 ' + levelMapWidth + ' ' + levelMapHeight);
  trail.setAttribute('preserveAspectRatio','none');
  trail.setAttribute('aria-hidden','true');
  const line = svg('polyline');
  line.setAttribute('points',coordinates.map(point => point.join(',')).join(' '));
  const base = line.cloneNode();
  base.classList.add('level-trail-base');
  trail.append(base,line);
  return trail;
}

function showIslands(focusIsland = null) {
  $('islands-results').hidden = !campaignComplete();
  $('back-name').hidden = Boolean(campaign.sandbox);
  const hasKraken = campaign.courseVersion === currentCourseVersion;
  const destinations = hasKraken ? [...islands,kraken] : islands;
  const stops = hasKraken ? voyageStops : originalVoyageStops;
  const buttons = destinations.map((island,i) => {
    const escaping = i === krakenIsland;
    const button = newNode('button',i === revealedIsland ? 'map-island island-revealed' : 'map-island');
    button.dataset.island = String(i);
    button.disabled = escaping ? !krakenOpen() : !islandOpen(i);
    const [x,y] = stops[i];
    button.style.setProperty('--voyage-x',x + '%');
    button.style.setProperty('--voyage-y',y + '%');
    const picture = newNode('span','island-picture');
    picture.setAttribute('aria-hidden','true');
    if (button.disabled) {
      const name = escaping ? 'เส้นทางปริศนา' : 'เกาะปริศนา';
      button.setAttribute('aria-label',name + ' ' + (i + 1) + ' · ยังล็อกอยู่');
      const badge = newNode('span','island-fog-lock');
      const lock = newNode('span','flat-icon');
      lock.dataset.icon = 'lock';
      badge.append(lock);
      picture.append(badge);
    } else {
      button.dataset.art = island.art;
      const title = escaping ? modes.escape.title : island.name;
      const skill = escaping ? modes.escape.count + ' ด่าน' : island.skill;
      button.setAttribute('aria-label',title + ' · ' + skill);
      picture.append(artworkImage(escaping ? 'kraken-whirlpool' : islandCover(island.art),'island-cover'));
      button.onclick = escaping ? showKraken : () => showModes(i);
    }
    button.append(picture);
    return button;
  });
  const picker = $('island-picker');
  picker.dataset.voyage = hasKraken ? 'kraken' : 'original';
  picker.replaceChildren(...buttons);
  revealedIsland = null;
  showScreen('islands','islands-title');
  if (focusIsland !== null) buttons[focusIsland]?.focus({preventScroll:true});
}

function dinoTrail(mode) {
  const pick = seededPicker((roundId ?? campaign.id) + '/dino/' + mode);
  const remaining = Object.values(dinoCast);
  const encounters = mode === 'normal' ? remaining.length : 2;
  const extraClueStages = modes[mode].count - 2 * encounters;
  const clueStages = Array.from({length:encounters},(_,index) => index < extraClueStages ? 2 : 1);
  return Array.from({length:encounters},() => {
    const [animal] = remaining.splice(pick(remaining.length),1);
    const [clues] = clueStages.splice(pick(clueStages.length),1);
    const prints = 2 + pick(2);
    const tracks = clues === 2 ? [1,prints - 1] : [prints];
    return [...tracks,0].map(footprints => ({animal,footprints}));
  }).flat();
}

function showModes(island, message = '') {
  if (!islandOpen(island)) return;
  selectedIsland = island;
  const chapter = islands[island];
  $('modes-screen').dataset.art = chapter.art;
  $('modes-title').textContent = chapter.name + ' · ' + chapter.skill;
  $('mode-art').src = '/assets/' + islandCover(chapter.art) + '.webp';
  $('mode-treasures').textContent = progressLabel(island);
  const hard = $('mode-hard');
  hard.disabled = !modeOpen(island,'hard');
  hard.querySelector('.flat-icon').dataset.icon = hard.disabled ? 'lock' : 'moon';
  hard.querySelector('small').textContent = hard.disabled ? '5 ด่าน · ยังล็อกอยู่'
    : isFinalChallenge(island,'hard') ? '5 ด่าน · เล่นให้ครบเพื่อจบเกม'
      : island === dragonIsland ? '5 ด่าน · เดินหน้าและเลี้ยวขวา' : '5 ด่าน';
  $('mode-message').textContent = message;
  const nextIsland = $('next-island');
  const escapeNext = island === dragonIsland && krakenOpen();
  nextIsland.hidden = !(escapeNext || islandOpen(island + 1));
  nextIsland.textContent = escapeNext ? 'หนี Kraken' : 'ไปเกาะถัดไป ›';
  nextIsland.onclick = escapeNext ? showKraken : () => showIslands(island + 1);
  showScreen('modes','modes-title');
}

function showKraken() {
  if (!krakenOpen() || screen === 'kraken') return;
  for (const heading of headings) artworkImage('kraken-ship-' + heading);
  $('kraken-screen').style.setProperty('--kraken-dive-time',krakenDiveDuration + 'ms');
  showScreen('kraken','kraken-title');
  // Keep progression available if the curtain animation does not run.
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  krakenDiveTimer = setTimeout(enterKrakenStage,reducedMotion ? 700 : krakenDiveDuration + 360);
}

function enterKrakenStage() {
  if (screen !== 'kraken' || !krakenOpen()) return;
  const next = stageRecords(campaign,krakenIsland,'escape')
    .findIndex(record => !stageCleared(krakenIsland,'escape',record));
  openStage(krakenIsland,'escape',Math.max(0,next));
}

function showLevels(island, mode) {
  if (!modeOpen(island,mode)) return;
  const escaping = mode === 'escape';
  const chapter = islands[island] ?? kraken;
  selectedIsland = island;
  $('levels-title').textContent = escaping ? 'เส้นทางหนี Kraken' : chapter.name + ' · ' + modes[mode].title;
  $('island-treasures').textContent = progressLabel(island);
  $('back-modes').textContent = escaping ? '‹ เลือกเกาะ' : '‹ เลือกโหมด';
  const picker = $('level-picker');
  const levelScreen = $('levels-screen');
  const art = chapter.art;
  levelScreen.dataset.art = art;
  levelScreen.dataset.lesson = mode;
  const {count} = modes[mode];
  const {portrait,landscapeHeights} = levelRoutes[count];
  const spacing = (levelMapWidth - 2 * levelMapSideMargin) / (count - 1);
  const landscape = landscapeHeights?.map((y,level) => [levelMapSideMargin + level * spacing,y]) ?? portrait;
  const dots = portrait.map(([x,y],level) => {
    const [wideX,wideY] = landscape[level];
    const cleared = stageCleared(island,mode,stageRecords(campaign,island,mode)[level]);
    const button = newNode('button',cleared ? 'level-dot done' : 'level-dot');
    button.type = 'button';
    button.style.setProperty('--level-x',x / levelMapWidth * 100 + '%');
    button.style.setProperty('--level-y',y / levelMapHeight * 100 + '%');
    button.style.setProperty('--landscape-x',wideX / levelMapWidth * 100 + '%');
    button.style.setProperty('--landscape-y',wideY / levelMapHeight * 100 + '%');
    button.textContent = level + 1;
    button.disabled = !stageOpen(island,mode,level);
    button.setAttribute('aria-label','ด่าน ' + (level + 1) + (cleared ? ' ผ่านแล้ว' : button.disabled ? ' ยังล็อกอยู่' : ''));
    if (cleared || button.disabled) {
      const status = newNode('span','level-status flat-icon');
      status.dataset.icon = cleared ? 'check' : 'lock';
      status.setAttribute('aria-hidden','true');
      button.append(status);
    }
    if (level === 0) {
      const startLabel = newNode('span','level-start');
      startLabel.textContent = 'เริ่ม';
      startLabel.setAttribute('aria-hidden','true');
      button.append(startLabel);
    }
    if (!cleared && !button.disabled && !campaign.sandbox) button.setAttribute('aria-current','step');
    button.onclick = () => openStage(island,mode,level);
    return button;
  });
  picker.replaceChildren(levelScenery(art),stageTrail(portrait,'portrait'),stageTrail(landscape,'landscape'),...dots);
  showScreen('levels','levels-title');
}

function startTimer() {
  if (screen !== 'game' || !game?.attempt
    || game.since !== null || game.busy || game.complete || document.hidden) return;
  game.since = performance.now();
}

function pauseTimer(save = true) {
  if (!game?.attempt || game.since === null) return;
  game.attempt.ms = Math.min(maxLevelTime,game.attempt.ms + Math.max(0,Math.round(performance.now() - game.since)));
  game.since = null;
  if (save) persist();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pauseTimer();
    stopCountAudio();
  } else {
    startTimer();
  }
  syncBackgroundMusic();
});
window.addEventListener('pagehide', () => {
  pauseTimer(false);
  if (game?.attempt || game?.busy) persist();
  setBackgroundMusic(null);
});
window.addEventListener('pageshow', () => {
  startTimer();
  syncBackgroundMusic();
});

function krakenObstacles(path, coordinates, limit) {
  const obstacles = new Map();
  for (let i = 1; i < path.length - 1 && obstacles.size < limit; i++) {
    const [row,col] = path[i];
    const [previousRow,previousCol] = path[i - 1];
    const point = [row + (row - previousRow),col + (col - previousCol)];
    const key = point.join(',');
    if (!coordinates.has(key)) obstacles.set(key,{point});
  }
  return obstacles;
}

function makeStage(island, mode, level, anchor) {
  const route = getRoute(island,mode,level,course);
  const path = shifted(route.path,anchor);
  const coordinates = new Map(path.map(([r,c],i) => [r + ',' + c,i]));
  const timedChallenge = campaign.includeChallengeTime && isFinalChallenge(island,mode);
  const key = timedChallenge ? mode + ':' + level : island + ':' + level;
  const recorded = stageRecords(campaign,island,mode)[level];
  const timed = mode === 'normal' ? !validAttempt(recorded)
    : timedChallenge && !validLevelTime(recorded?.ms);
  const attempt = timed ? (campaign.pending[key] ??= {ms:0,retries:0}) : null;
  return {
    island, mode, level, route, path, coordinates, key, attempt, since:null,
    obstacles:island === krakenIsland ? krakenObstacles(path,coordinates,level < 2 ? 1 : 2) : new Map(),
    followPath: island === dinoIsland || island === dragonIsland,
    dino:island === dinoIsland ? dinoTrail(mode)[level] : null,
    rescue:island === dragonIsland && mode === 'normal' ? dragonRescues[level + 1] : null,
    equipment:island === dragonIsland ? equippedDragonTool() : undefined,
    index:0, direction:route.direction,
    program:[], executedCommands:[],
    undo:[], redo:[], countMarks:new Map(), tiles:[], busy:false, entering:false, complete:false
  };
}

function shifted(path,[row,col]) {
  return path.map(([r,c]) => [r + row,c + col]);
}

function place(element,[row,col]) {
  element.style.transform = 'translate(' + col * STRIDE + 'px,' + row * STRIDE + 'px)';
}

function makeDinoFootprint({animal,footprints}) {
  const mark = newNode('span','dino-footprint');
  mark.style.setProperty('--footprint-art','url("/assets/' + animal.footprint + '.webp")');
  mark.setAttribute('role','img');
  mark.setAttribute('aria-label','รอยเท้าปริศนา ' + footprints + ' รอย');
  mark.append(...Array.from({length:footprints},() => newNode('span','dino-footprint-mark')));
  return mark;
}

function makeDinoHideout(animal) {
  const hideout = newNode('span','dino-hideout');
  const bush = newNode('span','dino-bush');
  bush.setAttribute('role','img');
  bush.setAttribute('aria-label','พุ่มไม้ที่มีไดโนซ่อนอยู่');
  const guest = artworkImage(animal.art);
  guest.alt = animal.name;
  guest.hidden = true;
  hideout.append(bush,guest);
  return hideout;
}

function visibleTrail(points, from) {
  if (!game.followPath) return points.filter(([row,col]) => {
    const key = row + ',' + col;
    return !game.coordinates.has(key) && !game.obstacles.has(key);
  });
  const visible = [];
  const route = [...from];
  for (const point of points) {
    const [row,col] = point;
    const overlaps = route.slice(0,-1).some(([r,c]) => Math.abs(r - row) + Math.abs(c - col) <= 1);
    const tail = route.at(-1);
    if (overlaps || (tail[0] === row && tail[1] === col)) break;
    visible.push(point);
    route.push(point);
  }
  return visible;
}

function trailTiles(points, className) {
  return points.map(point => {
    const cell = newNode('div',className);
    cell.setAttribute('aria-hidden','true');
    place(cell,point);
    return cell;
  });
}

function buildPathWalls() {
  const walls = [];
  // Check the right and lower edges once for each shared side.
  for (const [index,[row,col]] of game.path.entries()) {
    for (const [dr,dc] of [offsets[1],offsets[2]]) {
      const neighbor = game.coordinates.get((row + dr) + ',' + (col + dc));
      if (neighbor === undefined || Math.abs(neighbor - index) === 1) continue;
      const wall = newNode('span','path-wall');
      wall.dataset.edge = dc ? 'right' : 'bottom';
      wall.setAttribute('aria-hidden','true');
      place(wall,[row,col]);
      walls.push(wall);
    }
  }
  return walls;
}

function buildBoard(previous) {
  const board = $('board');
  const track = $('track');
  board.classList.toggle('night',game.mode === 'hard');
  const lastTile = game.path.length - 1;
  game.tiles = game.path.map((point,i) => {
    const cell = newNode('div','cell');
    place(cell,point);
    if (game.rescue && i === lastTile - 1 && game.index < i) {
      const fire = newNode('span','rescue-fire');
      fire.setAttribute('role','img');
      fire.setAttribute('aria-label','ภูตไฟขวางทาง');
      fire.append(artworkImage('dragon-fire-guardian','rescue-fire-spirit'));
      cell.append(fire);
    }
    if (i === lastTile) {
      if (game.dino) cell.append(game.dino.footprints ? makeDinoFootprint(game.dino) : makeDinoHideout(game.dino.animal));
      if (game.rescue) {
        const guest = newNode('span','rescue-guest');
        const dragon = artworkImage(game.rescue.art);
        dragon.alt = game.rescue.name + ' รอความช่วยเหลือ';
        guest.append(dragon);
        cell.append(guest);
      } else if (game.island === dragonIsland) {
        const goal = newNode('span','flat-icon dragon-goal');
        goal.dataset.icon = 'flag';
        goal.setAttribute('role','img');
        goal.setAttribute('aria-label','ธงปลายทาง');
        cell.append(goal);
      }
      if (game.island === krakenIsland) {
        const goal = newNode('span','escape-goal');
        goal.setAttribute('role','img');
        goal.setAttribute('aria-label','ห่วงชูชีพ จุดปลอดภัย');
        cell.append(goal);
      }
    }
    cell.addEventListener('click',() => countTile(i));
    return cell;
  });
  const obstacles = [...game.obstacles.values()].map((obstacle,index) => {
    const tile = newNode('div','cell kraken-blocker');
    tile.dataset.side = index % 2 === 0 ? 'right' : 'left';
    const tentacle = artworkImage('kraken-tentacle');
    tentacle.alt = 'หนวด Kraken ขวางทาง';
    tile.append(tentacle);
    place(tile,obstacle.point);
    obstacle.tile = tile;
    return tile;
  });
  const after = getRoute(game.island,game.mode,game.level + 1,course);
  const future = after ? visibleTrail(shifted(after.path.slice(1,3),game.path.at(-1)),game.path) : [];
  const past = previous
    ? visibleTrail(previous.path.slice(-4,-1).reverse(),[...game.path,...future].reverse())
    : [];
  game.bounds = [...game.path,...[...game.obstacles.values()].map(item => item.point),...future];
  game.past = trailTiles(past,'cell previous');
  const walls = game.followPath ? buildPathWalls() : [];
  track.replaceChildren(...game.past,...trailTiles(future,'cell preview'),...game.tiles,...obstacles,
    ...walls,pirate,carriedTool,headingArrow);
  drawPirate();
  if (game.island === 0) {
    if (!lemur.contains(fruit)) lemur.append(fruit);
    track.append(lemur);
    place(lemur,previous ? previous.path.at(-1) : game.path.at(-1));
  }
}

function fitBoard() {
  if (screen !== 'game' || !game) return;
  const bounds = game.bounds;
  const rows = bounds.map(p => p[0]);
  const cols = bounds.map(p => p[1]);
  const left = Math.min(...cols) * STRIDE;
  const top = Math.min(...rows) * STRIDE;
  const width = Math.max(...cols) * STRIDE - left + TILE;
  const height = Math.max(...rows) * STRIDE - top + TILE;
  const board = $('board');
  const playableWidth = board.clientWidth;
  const scale = Math.max(.01,Math.min(1.6,(playableWidth - 32) / width,(board.clientHeight - 24) / height));
  const x = (playableWidth - width * scale) / 2 - left * scale;
  const y = (board.clientHeight - height * scale) / 2 - top * scale;
  $('track').style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
}

function drawPirate(moving = false) {
  const aboard = game.island === krakenIsland;
  const sprite = aboard ? 'kraken-ship-' : 'pirate-';
  const {equipment} = game;
  pirate.src = '/assets/' + sprite + headings[game.direction] + '.webp';
  pirate.alt = (aboard ? 'เรือโจรสลัด ' : 'โจรสลัด ') + arrows[game.direction] + (equipment ? ' ถือ' + equipment.name : '');
  directionMarker.dataset.heading = game.direction;
  pirate.classList.toggle('moving',moving);
  headingArrow.classList.toggle('moving',moving);
  place(pirate,game.path[game.index]);
  place(headingArrow,game.path[game.index]);
  carriedTool.hidden = !equipment;
  if (equipment) {
    const art = '/assets/' + equipment.art + '.webp';
    if (carriedToolImage.getAttribute('src') !== art) carriedToolImage.src = art;
    carriedTool.dataset.equipment = equipment.art;
    carriedTool.dataset.heading = game.direction;
    carriedTool.classList.toggle('moving',moving);
    place(carriedTool,game.path[game.index]);
  }
}

function clearCounts() {
  for (const mark of game.countMarks.values()) mark.remove();
  game.countMarks.clear();
  stopCountAudio();
}

function countTile(i) {
  if (game.busy || game.complete) return;
  const counted = game.countMarks.get(i);
  if (counted) {
    speakCount(Number(counted.textContent),'en');
    return;
  }
  const step = game.countMarks.size + 1;
  if (i !== game.index + step) return;
  const mark = newNode('span','count-mark');
  mark.textContent = step;
  place(mark,game.path[i]);
  game.countMarks.set(i,mark);
  $('track').append(mark);
  speakCount(step,'en');
}

function commandIcon(key) {
  const image = newNode('img');
  image.src = commands[key].icon;
  image.alt = '';
  image.draggable = false;
  return image;
}

function syncSpeedControls() {
  for (const button of speedButtons) {
    const next = speedIndex + Number(button.dataset.speedChange);
    button.disabled = next < 0 || next >= playbackSpeeds.length
      || Boolean(game?.busy && button.closest('#game-screen'));
  }
}

function setPlaybackSpeed(index) {
  speedIndex = index;
  const rate = playbackSpeeds[index];
  document.documentElement.style.setProperty('--playback-speed',rate);
  for (const value of speedValues) value.textContent = rate + '×';
  syncSpeedControls();
}

function unchangedProgramLength() {
  const changedAt = game.executedCommands.findIndex(({key},index) => key !== game.program[index]);
  return changedAt === -1 ? game.executedCommands.length : changedAt;
}

function syncControls() {
  const inactive = !game || game.busy || game.complete;
  $('start-run').disabled = inactive || game.program.length < minProgramBlocks;
  $('undo').disabled = inactive || !game.undo.length;
  $('redo').disabled = inactive || !game.redo.length;
  $('reset').disabled = inactive;
  $('open-program-history').disabled = inactive;
  $('back-levels').disabled = Boolean(game?.busy);
  $('demo').disabled = inactive;
  for (const button of $('palette').children) button.disabled = inactive;
  const unchanged = game ? unchangedProgramLength() : 0;
  for (const [index,button] of $('program-steps').querySelectorAll('.cmd').entries()) {
    button.disabled = inactive;
    const executed = index < unchanged && game.executedCommands[index].completed;
    button.classList.toggle('executed',executed);
    if (executed) button.setAttribute('aria-description','ทำคำสั่งนี้แล้ว');
    else button.removeAttribute('aria-description');
  }
  syncSpeedControls();
  syncAdminBar();
}

function updateProgram(next) {
  if (game.busy || game.complete) return false;
  game.undo.push(game.program);
  game.redo = [];
  game.program = next;
  renderProgram();
  return true;
}

function revealProgramBlock(pane,button) {
  const view = pane.getBoundingClientRect();
  const block = button.getBoundingClientRect();
  pane.scrollLeft += Math.min(0,block.left - view.left - 8) + Math.max(0,block.right - view.right + 8);
  pane.scrollTop += Math.min(0,block.top - view.top - 8) + Math.max(0,block.bottom - view.bottom + 8);
}

function dropProgramBlock(key, from, slot) {
  if (!game || game.busy || game.complete) return;
  const next = [...game.program];
  if (from >= 0) next.splice(from,1);
  const index = slot - Number(from >= 0 && from < slot);
  next.splice(index,0,key);
  if (next.length === game.program.length && next.every((command,i) => command === game.program[i])) return;
  if (updateProgram(next)) {
    revealProgramBlock($('program'),$('program-steps').querySelectorAll('.cmd')[index]);
    void playBlockTap();
  }
}

function drawProgramFlow() {
  const buttons = $('program-steps').querySelectorAll('.cmd');
  for (const [index,line] of Array.from($('program-flow').children).entries()) {
    const from = buttons[index];
    const to = buttons[index + 1];
    const fromX = from.offsetLeft + from.offsetWidth / 2;
    const toX = to.offsetLeft + to.offsetWidth / 2;
    const fromY = from.offsetTop + from.offsetHeight / 2;
    const toY = to.offsetTop + to.offsetHeight / 2;
    if (from.offsetTop === to.offsetTop) {
      line.setAttribute('d',`M ${fromX} ${fromY} H ${toX}`);
      continue;
    }
    if (fromX === toX) {
      line.setAttribute('d',`M ${fromX} ${fromY} V ${toY}`);
      continue;
    }
    const rowGap = to.offsetTop - from.offsetTop - from.offsetHeight;
    const middleY = to.offsetTop - rowGap / 2;
    const bend = Math.min(7,Math.abs(toX - fromX) / 2,Math.max(0,rowGap) / 2);
    const side = Math.sign(toX - fromX) * bend;
    line.setAttribute('d',[
      `M ${fromX} ${fromY} V ${middleY - bend}`,
      `Q ${fromX} ${middleY} ${fromX + side} ${middleY}`,
      `H ${toX - side} Q ${toX} ${middleY} ${toX} ${middleY + bend} V ${toY}`
    ].join(' '));
  }
}

function renderProgram() {
  programDrag.cancel();
  const buttons = game.program.map((key,index) => {
    const button = newNode('button','cmd');
    button.dataset.command = key;
    button.setAttribute('aria-label','ลบ ' + commands[key].label + ' ลำดับ ' + (index + 1));
    button.append(commandIcon(key));
    button.onclick = () => updateProgram(game.program.filter((_,i) => i !== index));
    return button;
  });
  const flow = $('program-flow');
  flow.replaceChildren(...buttons.slice(1).map(() => svg('path')));
  $('program-steps').replaceChildren(flow,...buttons);
  drawProgramFlow();
  const message = $('game-message');
  if (buttons.length === minProgramBlocks - 1) message.textContent = addBlockHint;
  else if (message.textContent === addBlockHint) message.textContent = showHint();
  paintProgramPreview();
  syncControls();
}

function stageProgramRuns() {
  const key = game.island + ':' + game.mode + ':' + game.level;
  return campaign.history[key] ??= [];
}

function openProgramHistory() {
  if (!game || game.busy) return;
  const runs = stageProgramRuns();
  $('program-history-stage').textContent = $('level').textContent;
  $('program-history-total').textContent = 'กด Start ' + runs.length + ' ครั้ง';
  $('program-history-runs').replaceChildren(...runs.map((run,index) => {
    const row = newNode('tr');
    row.insertCell().textContent = index + 1;
    row.insertCell().textContent = typeof run === 'number' ? 'วาง ' + run + ' บล็อก (ประวัติเดิม)' : run.used;
    return row;
  }));
  $('program-history-list').hidden = runs.length === 0;
  $('program-history').showModal();
}

function showHint() {
  if (game.mode === 'escape') return 'ใช้บล็อกทั้ง 3 แบบ พาเรือหลบหนวด Kraken ไปถึงห่วงชูชีพ';
  if (isFinalChallenge(game.island,game.mode)) return 'ใช้บล็อกทั้ง 3 แบบ พาโจรสลัดไปถึงธงในครั้งเดียว';
  if (game.dino) return game.dino.footprints
    ? 'ตามหารอยเท้าปริศนาที่ช่องสุดท้าย'
    : 'พาโจรสลัดไปดูว่าไดโนตัวไหนซ่อนอยู่';
  if (game.rescue) {
    const tool = game.equipment ?? game.rescue.tool;
    return 'ใช้' + tool.name + 'ดับไฟ แล้วไปช่วย' + game.rescue.name;
  }
  if (game.island === dragonIsland) return game.mode === 'train'
    ? 'เดินหน้าและหันขวา พาโจรสลัดไปถึงธง'
    : 'ฝ่าด่านภูตไฟ พาโจรสลัดไปถึงธง';
  if (game.mode === 'hard') return 'นับให้พอดี กด Start ครั้งเดียวถึงลีเมอร์';
  if (game.mode === 'normal') return 'ดูปลายสามเหลี่ยม แล้วนับช่องไปหาลีเมอร์';
  return 'เดินหน้า 1 ช่องต่อบล็อก';
}

function openStage(island, mode, level, previous = null) {
  if (!stageOpen(island,mode,level)) return;
  pauseTimer();
  if (game) clearCounts();
  game = makeStage(island,mode,level,previous ? previous.path.at(-1) : [0,0]);
  if (game.rescue) void prepareFireClearAudio();
  if (island === dragonIsland && mode === 'normal') {
    const reward = dragonRewards.find(({stage}) => stage === level + 1);
    if (reward) artworkImage(reward.art);
  }
  game.busy = game.entering = Boolean(previous);
  const track = $('track');
  track.classList.remove('panning');
  const chapter = islands[island] ?? kraken;
  const gameScreen = $('game-screen');
  gameScreen.dataset.art = chapter.art;
  gameScreen.classList.toggle('kraken-dive-in', mode === 'escape' && screen === 'kraken');
  const title = mode === 'escape' ? modes.escape.title : chapter.name + ' · ' + modes[mode].title;
  $('level').textContent = title + ' ' + (level + 1) + '/' + modes[mode].count;
  $('game-treasures').textContent = progressLabel(island);
  $('demo').hidden = mode !== 'train';
  $('game-message').textContent = showHint();
  $('palette').replaceChildren(...game.route.blocks.map(key => {
    const button = newNode('button');
    button.dataset.command = key;
    button.setAttribute('aria-label',commands[key].label);
    button.append(commandIcon(key));
    button.onclick = () => {
      if (!updateProgram([...game.program,key])) return;
      void playBlockTap();
      const program = $('program');
      program.scrollLeft = program.scrollWidth;
      program.scrollTop = program.scrollHeight;
    };
    return button;
  }));
  showScreen('game',previous ? null : 'level');
  buildBoard(previous);
  renderProgram();
  if (!previous) {
    fitBoard();
    startTimer();
  }
}

function forwardTileKey(index, direction) {
  const [row,col] = game.path[index];
  const [dr,dc] = offsets[direction];
  return (row + dr) + ',' + (col + dc);
}

function forwardDestination(target, index) {
  const next = game.coordinates.get(target);
  if (!game.followPath || next === index + 1) return next;
}

function turnedHeading(direction, key) {
  return (direction + (key === 'L' ? 3 : 1)) % 4;
}

function paintProgramPreview() {
  const tiles = new Map();
  const previewSteps = new Set();
  if (!game.busy && !game.complete) {
    let index = 0;
    let direction = game.route.direction;
    for (const [step,key] of game.program.entries()) {
      if (step === game.route.blockCount || index === game.path.length - 1) break;
      if (key === 'F') {
        const next = forwardDestination(forwardTileKey(index,direction),index);
        if (next === undefined) continue;
        index = next;
      } else {
        direction = turnedHeading(direction,key);
      }
      if (!tiles.has(index)) tiles.set(index,step);
      previewSteps.add(step);
    }
  }
  for (const [index,tile] of game.tiles.entries()) {
    const step = tiles.get(index);
    if (step !== undefined && !tile.classList.contains('program-preview')) {
      tile.style.setProperty('--preview-delay',Math.min(step,7) * 52 + 'ms');
    }
    tile.classList.toggle('program-preview',step !== undefined);
  }
  for (const [index,button] of $('program-steps').querySelectorAll('.cmd').entries()) {
    button.classList.toggle('program-preview',previewSteps.has(index));
  }
}

function waitForMotion(duration, speed = playbackSpeeds[speedIndex], minimumVisibleTime = 0) {
  // Score playback at the standard rate so the visual setting does not affect rankings.
  if (game.attempt && !document.hidden) {
    game.attempt.ms = Math.min(maxLevelTime,game.attempt.ms + duration);
  }
  return sleep(Math.max(minimumVisibleTime,duration / speed));
}

async function clearRescueFire(tile) {
  const flame = tile.querySelector('.rescue-fire');
  const arc = newNode('span','fire-swing');
  arc.setAttribute('aria-hidden','true');
  arc.dataset.heading = game.direction;
  arc.append(artworkImage((game.equipment ?? game.rescue.tool).art,'fire-swing-tool'));
  tile.append(arc);
  carriedTool.hidden = true;
  flame.dataset.heading = game.direction;
  flame.classList.add('clearing');
  $('game-message').textContent = 'ฟึ่บ! ภูตไฟถอยแล้ว';
  void playFireClearAudio();
  await waitForMotion(650,1,880);
  flame.remove();
  arc.remove();
}

async function showCollision() {
  const [dr,dc] = offsets[game.direction];
  const pieces = [pirate,headingArrow,carriedTool];
  for (const piece of pieces) {
    piece.style.setProperty('--bump-x',dc * 17 + 'px');
    piece.style.setProperty('--bump-y',dr * 17 + 'px');
    piece.classList.add('bumping');
  }
  const impact = newNode('span','collision-burst');
  impact.setAttribute('aria-hidden','true');
  impact.style.setProperty('--impact-x',50 + dc * 43 + '%');
  impact.style.setProperty('--impact-y',50 + dr * 43 + '%');
  place(impact,game.path[game.index]);
  $('track').append(impact);
  await sleep(matchMedia('(prefers-reduced-motion: reduce)').matches ? 180 : 460);
  for (const piece of pieces) piece.classList.remove('bumping');
  impact.remove();
}

async function stepForward(target,celebrateGoal) {
  const obstacle = game.obstacles.get(target);
  if (obstacle) {
    obstacle.tile.classList.add('blocking');
    await Promise.all([waitForMotion(300,1),showCollision()]);
    obstacle.tile.classList.remove('blocking');
    return false;
  }
  const next = forwardDestination(target,game.index);
  if (next === undefined) {
    await showCollision();
    return false;
  }
  if (game.rescue && next === game.path.length - 2) {
    await clearRescueFire(game.tiles[next]);
  }
  game.index = next;
  drawPirate(true);
  await waitForMotion(265);
  if (celebrateGoal && reachedGoal() && (game.dino || game.rescue)) {
    const goal = game.tiles[next].querySelector('.rescue-guest, .dino-footprint, .dino-hideout');
    goal.classList.add('goal-celebrate');
    if (game.dino?.footprints === 0) {
      goal.querySelector('.dino-bush').hidden = true;
      goal.querySelector('img').hidden = false;
    }
    if (game.rescue) {
      const dragon = goal.querySelector('img');
      dragon.alt = game.rescue.name + ' ปลอดภัยแล้ว';
    }
    const visibleTime = matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 880;
    await waitForMotion(game.dino ? 350 : 0,1,visibleTime);
  }
  return true;
}

function reachedGoal() {
  return game.index === game.path.length - 1;
}

function showSwordReward() {
  const next = $('sword-continue');
  if (campaignComplete()) {
    next.textContent = 'ดูผลคะแนน';
    next.onclick = showSummary;
  } else if (krakenOpen()) {
    next.textContent = 'ออกเรือต่อ';
    next.onclick = showKraken;
  } else {
    next.textContent = 'ไปด่านท้าทาย';
    next.onclick = () => showLevels(dragonIsland,'hard');
  }
  showScreen('sword','sword-title');
}

async function showPearlReward() {
  const run = campaign;
  const clue = $('pearl-clue');
  const message = $('pearl-message');
  clue.hidden = true;
  message.textContent = '';
  showScreen('pearl','pearl-title');
  const savingResult = saveResult();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  await sleep(reduceMotion ? 1250 : 3900);
  if (campaign !== run || screen !== 'pearl') return;
  clue.hidden = false;
  message.textContent = 'ยังมีสมบัติอีกชิ้น…';
  await sleep(reduceMotion ? 2250 : 4150);
  if (roundScoresHref && !run.saved) await Promise.race([savingResult,sleep(1500)]);
  if (campaign !== run || screen !== 'pearl') return;
  if (roundScoresHref && run.saved) {
    location.assign(roundScoresHref);
  } else {
    showSummary();
  }
}

async function advance(program) {
  const {island,mode,level,key,attempt} = game;
  const normal = mode === 'normal';
  const dragon = island === dragonIsland;
  const oldTreasures = normal && !dragon ? treasureCount(island) : 0;
  const lastStage = level + 1 === modes[mode].count;
  const swordFound = dragon && normal && lastStage;
  const wasComplete = normal && requiredComplete(island);
  const wasCampaignComplete = campaignComplete();
  const hadCompleteResults = normalAttempts().length === normalTotal;
  game.complete = true;
  pauseTimer(false);
  const records = stageRecords(campaign,island,mode);
  if (normal && attempt) {
    records[level] = {...attempt};
  } else if (isFinalChallenge(island,mode)) {
    records[level] = attempt ? {program,ms:attempt.ms} : (records[level] ?? program);
  } else {
    records[level] ??= true;
  }
  if (attempt) delete campaign.pending[key];
  persist();
  const unlockedTool = dragon && normal ? equippedDragonTool() : undefined;
  const equipment = unlockedTool !== game.equipment ? unlockedTool : undefined;
  if (equipment) {
    game.equipment = equipment;
    drawPirate();
    carriedTool.classList.add('goal-celebrate');
    $('game-message').textContent = 'ได้รับ' + equipment.name + '!';
    await sleep(matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 810);
    carriedTool.classList.remove('goal-celebrate');
  }
  const newTreasure = normal && !dragon && treasureCount(island) > oldTreasures;
  const newlyFinished = normal && !wasComplete && requiredComplete(island);
  const art = islands[island]?.art;
  const treasureReveal = newlyFinished && islandTreasureReveals[art];
  const footsteps = game.dino?.footprints;
  const dinoEncounter = footsteps === 0 ? game.dino.animal : null;
  const dinoSuccess = footsteps ? 'พบรอยเท้าปริศนาแล้ว!'
    : dinoEncounter ? 'เจอ' + dinoEncounter.name + 'แล้ว!' : '';
  if (newlyFinished && islandOpen(island + 1)) revealedIsland = island + 1;
  $('game-treasures').textContent = progressLabel(island);
  if (swordFound) {
    game.busy = false;
    showSwordReward();
    return;
  }
  if (island === krakenIsland && lastStage) {
    game.busy = false;
    await showPearlReward();
    return;
  }
  const foundEquipment = equipment ? 'ได้รับ' + equipment.name + '!' : '';
  const missionSuccess = game.rescue ? 'ช่วย' + game.rescue.name + 'สำเร็จ!'
    : dragon ? 'ผ่านด่านภูตไฟแล้ว!' : dinoSuccess;
  $('game-message').textContent = treasureReveal ? treasureReveal.title + ' ' + treasureReveal.name
    : newTreasure ? 'ได้รับสมบัติ 1 ชิ้น!' : foundEquipment || missionSuccess || 'ผ่านด่าน!';
  const celebration = $('stage-celebration');
  $('celebration-title').textContent = foundEquipment || missionSuccess || 'ภารกิจสำเร็จ!';
  const footprint = $('celebration-footprint');
  footprint.hidden = !footsteps;
  footprint.classList.toggle('goal-celebrate',Boolean(footsteps));
  footprint.replaceChildren(...(footsteps ? [makeDinoFootprint(game.dino)] : []));
  const gear = $('celebration-equipment');
  gear.hidden = !equipment;
  gear.classList.toggle('goal-celebrate',Boolean(equipment));
  gear.dataset.equipment = equipment?.art ?? '';
  gear.replaceChildren(...(gear.hidden ? [] : [artworkImage(equipment.art)]));
  const guest = $('celebration-rescue');
  const guestArt = game.rescue?.art ?? dinoEncounter?.art;
  guest.hidden = !guestArt;
  guest.classList.toggle('goal-celebrate',Boolean(guestArt));
  guest.replaceChildren(...(guestArt ? [artworkImage(guestArt)] : []));
  $('celebration-treasure').hidden = $('celebration-message').hidden = !newTreasure;
  if (treasureReveal) {
    $('treasure-fruit').classList.toggle('is-new',art === 'forward');
    $('treasure-egg').hidden = art === 'forward';
    $('treasure-egg').classList.toggle('is-new',art === 'left');
    $('treasure-title').textContent = treasureReveal.title;
    $('treasure-name').textContent = treasureReveal.name;
    $('treasure-story').hidden = !game.dino;
  }
  $('celebration-card').hidden = Boolean(treasureReveal) && !dinoEncounter;
  $('treasure-scene').hidden = !treasureReveal || Boolean(dinoEncounter);
  celebration.hidden = false;
  if (treasureReveal && dinoEncounter) {
    await sleep(1550);
    $('celebration-card').hidden = true;
    $('treasure-scene').hidden = false;
  }
  await sleep(treasureReveal ? 3600 : newTreasure || equipment || game.rescue || dinoEncounter ? 1850 : 1250);
  celebration.hidden = true;
  if (campaignComplete() && (!wasCampaignComplete || (!hadCompleteResults && normalAttempts().length === normalTotal))) {
    game.busy = false;
    showSummary();
    return;
  }
  if (lastStage) {
    game.busy = false;
    const message = newlyFinished ? 'ได้รับสมบัติครบ 2 ชิ้น เปิดโหมด' + modes.hard.title + 'แล้ว!'
      : 'ผ่าน ' + modes[mode].title + ' ครบแล้ว';
    showModes(island,message);
    return;
  }
  const previous = game;
  openStage(island,mode,level + 1,previous);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  $('track').classList.add('panning');
  if (island === 0) {
    lemur.classList.add('hop');
    place(lemur,game.path.at(-1));
  }
  fitBoard();
  if (newTreasure) $('game-message').textContent = 'ได้รับสมบัติ 1 ชิ้น!';
  await sleep(820);
  $('track').classList.remove('panning');
  lemur.classList.remove('hop');
  for (const tile of game.past) tile.remove();
  game.busy = game.entering = false;
  syncControls();
  startTimer();
}

function returnToStart() {
  game.executedCommands = [];
  if (game.index === 0 && game.direction === game.route.direction) return false;
  game.index = 0;
  game.direction = game.route.direction;
  buildBoard();
  fitBoard();
  return true;
}

function clearProgram() {
  game.program = [];
  game.executedCommands = [];
  game.undo = [];
  game.redo = [];
  renderProgram();
}

function finishProgramRun(message) {
  if (game.mode === 'normal' && game.attempt) {
    game.attempt.retries = Math.min(maxRetries,game.attempt.retries + 1);
  }
  persist();
  game.busy = false;
  paintProgramPreview();
  syncControls();
  $('game-message').textContent = message;
  startTimer();
}

async function runProgram() {
  if (!game || game.busy || game.complete || game.program.length < minProgramBlocks) return;
  programDrag.cancel();
  game.busy = true;
  pauseTimer(false);
  clearCounts();
  const run = {used:0};
  stageProgramRuns().push(run);
  persist();
  const expected = game.route.blockCount;
  const extraCount = Math.max(0,game.program.length - expected);
  const returnedToStart = returnToStart();
  paintProgramPreview();
  syncControls();
  const message = $('game-message');
  message.textContent = game.island === krakenIsland ? 'เรือกำลังแล่น…' : 'กำลังเดิน…';
  if (returnedToStart) await sleep(180);
  const pane = $('program');
  const buttons = $('program-steps').querySelectorAll('.cmd');
  let collisions = 0;
  let hitTentacle = false;
  for (const [index,key] of game.program.entries()) {
    const extra = index >= expected;
    const button = buttons[index];
    run.used++;
    button.classList.add('active');
    revealProgramBlock(pane,button);
    const narration = speakProgramBlock(key);
    let completed = true;
    if (extra || reachedGoal()) {
      completed = false;
      if (extra) message.textContent = 'บล็อกเกิน ' + (index - expected + 1) + ' จาก ' + extraCount;
      await narration;
      await showCollision();
    } else if (key === 'F') {
      await narration;
      const target = forwardTileKey(game.index,game.direction);
      hitTentacle ||= game.obstacles.has(target);
      completed = await stepForward(target,!extraCount && !collisions && index === expected - 1);
    } else {
      const direction = turnedHeading(game.direction,key);
      headingArrow.dataset.turnCue = direction;
      headingArrow.dataset.turnCueKey = key;
      await Promise.all([narration,sleep(620)]);
      delete headingArrow.dataset.turnCue;
      delete headingArrow.dataset.turnCueKey;
      headingArrow.dataset.turn = key;
      game.direction = direction;
      drawPirate();
      await waitForMotion(290,playbackSpeeds[speedIndex],650);
    }
    delete headingArrow.dataset.turn;
    button.classList.remove('active');
    game.executedCommands.push({key,completed});
    button.classList.toggle('executed',completed);
    if (!completed) {
      collisions++;
      if (!extra) message.textContent = 'ชน ' + collisions + ' ครั้ง';
    }
    if (index < game.program.length - 1) await sleep(180);
  }
  if (extraCount) {
    finishProgramRun('ชน ' + collisions + ' ครั้ง มีบล็อกเกิน ' + extraCount + ' บล็อก');
    return;
  }
  if (reachedGoal() && !collisions && game.program.length === expected) {
    const program = game.program.join('');
    clearProgram();
    await advance(program);
    return;
  }
  if (collisions) {
    const hint = hitTentacle ? 'ลองเลี้ยวหลบหนวด Kraken' : 'ลองแก้บล็อกแล้วกด Start ใหม่';
    finishProgramRun('ชน ' + collisions + ' ครั้ง ' + hint);
    return;
  }
  finishProgramRun(game.program.length < expected
    ? 'บล็อกขาด ลองเพิ่มบล็อก'
    : 'ยังไม่ถึงเป้าหมาย ลองแก้โปรแกรม');
}

function openBlockDemo() {
  if (screen === 'game' && (game.busy || game.mode !== 'train')) return;
  demoOrigin = screen;
  blockDemo.open();
  showScreen('block-demo','block-demo-title');
}

function closeBlockDemo() {
  if (blockDemo.closeLesson()) return;
  blockDemo.stop();
  showScreen(demoOrigin,demoOrigin === 'game' ? 'demo' : 'open-block-demo');
  if (demoOrigin === 'game') fitBoard();
}

function normalAttempts() {
  return campaign.islands.flatMap(island => island.normal.filter(validAttempt));
}

function finalChallengeTimes(run) {
  if (run.includeChallengeTime) return finalRecords(run).map(record => record.ms);
}

const scoreFormat = new Intl.NumberFormat('en-US');
function formatTime(ms) {
  const total = Math.floor(ms / 1000);
  const sec = total % 60;
  return Math.floor(total / 60) + ' นาที ' + sec + ' วิ';
}

function showSummary() {
  if (!campaignComplete()) return;
  const attempts = normalAttempts();
  const {stars,elapsedMs,tier} = summarize(attempts,finalChallengeTimes(campaign));
  const hasResults = attempts.length === normalTotal;
  $('result-team').textContent = campaign.nickname ? 'ชื่อทีม ' + campaign.nickname : '';
  $('result-stars').textContent = hasResults ? scoreFormat.format(stars) + ' / ' + maxStars : '—';
  $('result-star-rule').textContent = 'ดาวเต็ม ' + maxStars + ' ดวง จากด่าน Normal ทั้ง ' + normalTotal
    + ' ด่าน จำนวนครั้งที่ลองใหม่มีผลต่อดาวที่ได้';
  $('captain-star-threshold').textContent = captainStars;
  $('navigator-star-threshold').textContent = navigatorStars;
  $('result-time').textContent = hasResults ? formatTime(elapsedMs) : '—';
  $('result-time-label').textContent = campaign.includeChallengeTime ? 'เวลารวม' : 'เวลาด่านหลัก';
  $('result-time-rule').textContent = campaign.includeChallengeTime
    ? 'รวมเวลาเล่นด่านหลัก (Normal) ทั้ง 3 เกาะและ' + finalChallenge(campaign.courseVersion).label + ' รวมช่วงคิด จัดบล็อก และลองใหม่'
    : 'จับเวลาเฉพาะตอนเล่นด่านหลัก (Normal) รวมช่วงคิด จัดบล็อก และลองใหม่';
  $('result-tier').textContent = hasResults ? tier : '—';
  $('result-treasures').textContent = campaign.courseVersion === currentCourseVersion
    ? 'สะสมสมบัติ 4 ชิ้น'
    : 'สมบัติ ' + islands.reduce((total,_,i) => total + treasureCount(i),0)
      + '/' + (islands.length * treasuresPerIsland);
  $('result-note').textContent = campaign.sandbox ? 'โหมด Admin ไม่บันทึกผล' : campaign.saved ? 'บันทึกผลแล้ว'
    : hasResults ? 'กำลังบันทึกผล…'
      : 'บันทึกผล Normal แล้ว ' + attempts.length + '/' + normalTotal + ' ด่าน เล่นด่านที่เหลือเพื่อรับดาว';
  $('retry-save').hidden = true;
  $('result-rank').hidden = !roundId;
  showScreen('summary','summary-title');
  if (hasResults) void saveResult();
}

async function saveResult() {
  const run = campaign;
  if (!run.nickname || !campaignComplete() || run.saved || saving.has(run.id)) return;
  const attempts = normalAttempts();
  if (attempts.length !== normalTotal) return;
  const challengePrograms = finalRecords(run).map(record => record.program ?? record);
  saving.add(run.id);
  $('retry-save').hidden = true;
  $('result-note').textContent = 'กำลังบันทึกผล…';
  try {
    const result = await fetch('/api/results',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:run.id,nickname:run.nickname,attempts,roundId,levelSetId:run.levelSet.id,
        courseVersion:run.courseVersion,challengePrograms,challengeTimes:finalChallengeTimes(run)})
    });
    if (!result.ok) throw new Error('Save failed');
    const stored = await result.json();
    if (!Number.isInteger(stored?.score)) throw new Error('Invalid response');
    run.saved = true;
    persist(run);
  } catch {
    // A failed connection leaves the result available to retry.
  } finally {
    saving.delete(run.id);
    if (run === campaign && screen === 'summary') {
      $('result-note').textContent = run.saved ? 'บันทึกผลแล้ว' : 'บันทึกผลไม่สำเร็จ ลองอีกครั้งได้';
      $('retry-save').hidden = run.saved;
    }
  }
}

let adminToken = null;
const levelEditor = mountLevelEditor(commandIcon,saveLevel);

function syncAdminBar() {
  const active = Boolean(campaign.sandbox);
  document.documentElement.classList.toggle('admin-mode',active);
  $('admin-bar').hidden = !active;
  if (!active) return;
  const playing = screen === 'game' && Boolean(game);
  // Leaving during a run would let the finished run pull the player back.
  const busy = playing && (game.busy || game.complete);
  const index = playing ? stages.findIndex(item => stageKey(item) === stageKey(game)) : -1;
  $('admin-previous').hidden = $('admin-skip').hidden = !playing;
  $('admin-previous').disabled = busy || index === 0;
  $('admin-skip').disabled = busy;
  $('admin-edit').hidden = screen === 'editor';
  $('admin-edit').textContent = playing ? 'แก้ด่านนี้' : 'แก้ไขด่าน';
  $('admin-edit').disabled = $('admin-exit').disabled = busy;
  $('admin-map').hidden = screen !== 'editor';
}

function startAdmin() {
  campaign = {...newCampaign(),sandbox:true,variedRoutes:false};
  course = courseFor(campaign);
  game = null;
  revealedIsland = null;
  selectedIsland = 0;
  levelEditor.reset(campaign.levelSet.levels);
  showIslands();
}

function leaveAdmin() {
  if (levelEditor.hasDrafts() && !confirm('มีด่านที่ยังไม่บันทึก ออกโดยไม่บันทึกหรือไม่')) return;
  showHome();
  adminToken = null;
  campaign = loadCampaign();
  course = courseFor(campaign);
  game = null;
  revealedIsland = null;
  syncAdminBar();
}

async function loginAdmin(event) {
  event.preventDefault();
  const input = $('admin-pin');
  const submit = $('admin-submit');
  if (submit.disabled) return;
  const message = $('admin-login-message');
  submit.disabled = true;
  message.textContent = 'กำลังตรวจรหัส…';
  try {
    const response = await fetch('/api/admin/login',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({pin:input.value.trim()})
    });
    if (!response.ok) {
      message.textContent = response.status === 401 ? 'รหัสไม่ถูกต้อง'
        : response.status === 429 ? 'ใส่รหัสผิดหลายครั้ง รอ 30 วินาทีแล้วลองใหม่' : 'เข้าโหมด Admin ไม่ได้ ลองอีกครั้ง';
      input.select();
      return;
    }
    const {token,levelSet} = await response.json();
    adminToken = token;
    $('admin-login').close();
    // Signing in again after the server restarts must keep unsaved levels.
    if (!campaign.sandbox) {
      latestLevelSet = readLevelSet(levelSet);
      startAdmin();
    }
  } catch {
    message.textContent = 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองอีกครั้ง';
  } finally {
    submit.disabled = false;
  }
}

function openAdminLogin(message = '') {
  $('admin-pin').value = '';
  $('admin-login-message').textContent = message;
  $('admin-login').showModal();
}

async function saveLevel(key, level) {
  try {
    const response = await fetch('/api/levels',{
      method:'PUT',
      headers:{'Content-Type':'application/json',Authorization:'Bearer ' + adminToken},
      body:JSON.stringify({key,level})
    });
    if (response.status === 401) {
      openAdminLogin('ใส่รหัสอีกครั้ง แล้วกดบันทึกใหม่');
      return {error:'ยังไม่ได้บันทึก ต้องเข้าโหมด Admin ใหม่'};
    }
    if (!response.ok) throw new Error('Save failed');
    latestLevelSet = readLevelSet(await response.json());
    return {levels:latestLevelSet.levels};
  } catch {
    return {error:'บันทึกไม่สำเร็จ ลองอีกครั้ง'};
  }
}

function openAdminStage(stage) {
  campaign.levelSet = {id:0,levels:levelEditor.levels()};
  course = courseFor(campaign);
  selectedIsland = stage.island;
  openStage(stage.island,stage.mode,stage.level);
}

function moveAdminStage(change) {
  if (!campaign.sandbox || screen !== 'game' || game.busy || game.complete) return;
  const {island,mode,level,route} = game;
  if (change > 0) {
    stageRecords(campaign,island,mode)[level] ??= mode === 'normal' ? {ms:0,retries:0}
      : isFinalChallenge(island,mode) ? {program:route.program,ms:0} : true;
  }
  const next = stages[stages.findIndex(item => stageKey(item) === stageKey(game)) + change];
  if (next) openAdminStage(next);
  else showIslands();
}

function openLevelEditor() {
  const stage = screen === 'game' ? game
    : screen === 'levels' || screen === 'modes' ? stages.find(item => item.island === selectedIsland
      && (screen === 'modes' || item.mode === $('levels-screen').dataset.lesson))
      : levelEditor.stage();
  // The board needs its on-screen size before it is drawn.
  showScreen('editor','editor-title');
  levelEditor.open(stage);
}

$('open-admin').hidden = inRound;
$('open-admin').onclick = () => openAdminLogin();
$('admin-login-form').addEventListener('submit',loginAdmin);
$('admin-cancel').onclick = () => $('admin-login').close();
$('admin-previous').onclick = () => moveAdminStage(-1);
$('admin-skip').onclick = () => moveAdminStage(1);
$('admin-edit').onclick = openLevelEditor;
$('admin-map').onclick = () => {
  campaign.levelSet = {id:0,levels:levelEditor.levels()};
  course = courseFor(campaign);
  showIslands();
};
$('admin-exit').onclick = leaveAdmin;
$('editor-test').onclick = () => openAdminStage(levelEditor.stage());

if (inRound) {
  $('round-link').href = roundScoresHref;
  $('round-link').textContent = 'ตารางคะแนน';
  $('result-rank').href = roundScoresHref;
  $('round-entry').hidden = false;
}

$('play').onclick = $('back-name').onclick = () => showName();
$('cancel-name').onclick = showHome;
$('name-form').addEventListener('submit',selectTeam);
$('back-islands').onclick = () => showIslands(selectedIsland);
$('back-modes').onclick = () => selectedIsland === krakenIsland ? showIslands() : showModes(selectedIsland);
$('islands-results').onclick = showSummary;
$('back-from-kraken').onclick = () => showIslands();
$('skip-kraken-dive').onclick = enterKrakenStage;
$('kraken-dive-curtain').addEventListener('animationend', event => {
  if (event.animationName === 'kraken-dive-darken') enterKrakenStage();
});
for (const mode of islandModes) $('mode-' + mode).onclick = () => showLevels(selectedIsland,mode);
$('back-levels').onclick = () => { if (!game.busy) showLevels(game.island,game.mode); };
$('start-run').onclick = runProgram;
$('open-program-history').onclick = openProgramHistory;
const blockDemo = mountBlockDemo($('block-demo-screen'),commandIcon,() => playbackSpeeds[speedIndex]);
$('open-block-demo').onclick = $('demo').onclick = openBlockDemo;
$('back-block-demo').onclick = closeBlockDemo;
$('reset-block-demo').onclick = blockDemo.reset;
$('reset').onclick = () => { if (!game.busy) openStage(game.island,game.mode,game.level); };
$('undo').onclick = () => {
  if (game.busy || !game.undo.length) return;
  game.redo.push(game.program);
  game.program = game.undo.pop();
  renderProgram();
};
$('redo').onclick = () => {
  if (game.busy || !game.redo.length) return;
  game.undo.push(game.program);
  game.program = game.redo.pop();
  renderProgram();
};
$('summary-map').onclick = () => showIslands();
$('retry-save').onclick = saveResult;
$('new-team').onclick = () => showName(true);
for (const button of speedButtons) {
  button.onclick = () => setPlaybackSpeed(speedIndex + Number(button.dataset.speedChange));
}
setPlaybackSpeed(speedIndex);
if (typeof ResizeObserver === 'function') {
  new ResizeObserver(fitBoard).observe($('board'));
  new ResizeObserver(drawProgramFlow).observe($('program-steps'));
} else {
  window.addEventListener('resize',fitBoard);
  window.addEventListener('resize',drawProgramFlow);
}
if (inRound) showName();
