import qrcode from 'qrcode-generator';
import {renderTeamRoster} from './team-roster.mjs';
import {activateAudio} from './audio-context.mjs';
import {setBackgroundMusic} from './background-music.mjs';
import {prepareCountdownAudio,playRoundCountdown} from './count-audio.mjs';

const $ = id => document.getElementById(id);
let roundId = new URLSearchParams(location.search).get('round');
let hostToken;
let roundIsStarted = false;
let startingRound = false;
let lobbyMusicEnabled = false;
const hostKey = () => 'codesanook-round-host:' + roundId;

function roundPath(view = 'qr') {
  return './round.html?round=' + encodeURIComponent(roundId) + (view === 'teams' ? '&view=teams' : '');
}

function showRoundStatus(message) {
  for (const id of ['round-room-status','round-lobby-status']) {
    const status = $(id);
    if (status.textContent !== message) status.textContent = message;
    status.hidden = !message;
  }
}

function syncLobbyMusic() {
  $('round-music').hidden = lobbyMusicEnabled || roundIsStarted || $('round-lobby').hidden;
  const waiting = !roundIsStarted && !$('round-lobby').hidden;
  setBackgroundMusic(lobbyMusicEnabled && waiting && !document.hidden ? 'menu' : null);
}

async function enableLobbyMusic() {
  if (lobbyMusicEnabled) return;
  try {
    const audio = activateAudio();
    if (!audio) return;
    await audio.resumed;
    lobbyMusicEnabled = true;
    syncLobbyMusic();
  } catch {
    // The lobby remains usable without audio.
  }
}

async function createRound() {
  void enableLobbyMusic();
  const button = $('create-round');
  const status = $('setup-status');
  button.disabled = true;
  status.hidden = false;
  status.textContent = 'กำลังสร้างรอบ…';
  try {
    const response = await fetch('/api/rounds',{method:'POST'});
    if (!response.ok) throw new Error('Round creation failed');
    const created = await response.json();
    roundId = created.id;
    hostToken = created.hostToken;
    try {
      localStorage.setItem(hostKey(),hostToken);
    } catch {
      // The organizer can still start from this open page.
    }
    history.replaceState(null,'',roundPath());
    showRound();
  } catch {
    status.textContent = 'สร้างรอบไม่สำเร็จ ลองอีกครั้งได้';
    button.disabled = false;
  }
}

async function startRound() {
  const button = $('start-round');
  if (!hostToken || button.disabled || roundIsStarted) return;
  startingRound = button.disabled = true;
  prepareCountdownAudio();
  const status = $('round-start-status');
  status.textContent = 'กำลังเริ่มรอบ…';
  try {
    const response = await fetch('/api/rounds/' + encodeURIComponent(roundId) + '/start',{
      method:'POST',
      headers:{Authorization:'Bearer ' + hostToken}
    });
    if (response.status === 403) {
      status.textContent = 'ให้เริ่มรอบจากเครื่องที่สร้างรอบนี้';
      return;
    }
    if (!response.ok || (await response.json()).started !== true) throw new Error('Round start failed');
    roundIsStarted = true;
    button.hidden = true;
    $('team-scores').classList.add('primary');
    syncLobbyMusic();
    await playRoundCountdown(seconds => { status.textContent = 'เริ่มใน ' + seconds; });
    status.textContent = 'เริ่มรอบแข่งขันแล้ว';
  } catch {
    status.textContent = 'เริ่มรอบไม่สำเร็จ ลองอีกครั้งได้';
  } finally {
    startingRound = false;
    if (!roundIsStarted) button.disabled = false;
  }
}

async function refreshRound() {
  if (!document.hidden) {
    try {
      const headers = hostToken ? {Authorization:'Bearer ' + hostToken} : undefined;
      const response = await fetch('/api/rounds/' + encodeURIComponent(roundId),{headers});
      if (response.status === 404) {
        showRoundStatus('ไม่พบรอบแข่งขัน');
        $('round-play').hidden = true;
        $('round-scores').hidden = $('team-scores').hidden = $('round-team-list').hidden = true;
        $('round-share').hidden = true;
        $('round-lobby').hidden = true;
        syncLobbyMusic();
        return;
      }
      if (!response.ok) throw new Error('Could not read the room');
      const {started,canJoin,teamCount,teamNames} = await response.json();
      $('round-scores').hidden = $('team-scores').hidden = false;
      if (canJoin === false) {
        showRoundStatus('รอบเดิมนี้เปิดดูตารางคะแนนได้');
        $('round-play').hidden = true;
        $('round-team-list').hidden = true;
        $('round-share').hidden = true;
        $('round-lobby').hidden = true;
        syncLobbyMusic();
        return;
      }
      if ($('round-share').hidden) {
        const code = qrcode(0,'M');
        code.addData($('round-play').href);
        code.make();
        $('round-qr').src = code.createDataURL(8);
        $('round-share').hidden = false;
      }
      showRoundStatus('');
      $('round-lobby').hidden = false;
      $('round-play').hidden = $('round-team-list').hidden = false;
      roundIsStarted ||= started === true;
      const button = $('start-round');
      button.hidden = roundIsStarted || !hostToken;
      button.disabled = button.hidden || startingRound || teamCount === 0;
      renderTeamRoster($('round-teams'),$('round-team-count'),teamNames);
      $('round-lobby-empty').hidden = roundIsStarted || teamCount !== 0;
      if (roundIsStarted) {
        if (teamNames.length !== teamCount) $('round-team-count').textContent = 'เข้าร่วมแล้ว ' + teamCount + ' ทีม';
        if (!startingRound) $('round-start-status').textContent = 'เริ่มรอบแข่งขันแล้ว';
      } else if (!hostToken) $('round-start-status').textContent = 'รอครูกดเริ่มรอบ';
      $('team-scores').classList.toggle('primary',roundIsStarted);
      syncLobbyMusic();
    } catch {
      showRoundStatus('เชื่อมต่อรอบไม่ได้ ระบบจะลองอีกครั้ง');
    }
  }
  window.setTimeout(refreshRound,roundIsStarted ? 5000 : 1500);
}

function showRoundView(focus = false) {
  const viewingTeams = new URLSearchParams(location.search).get('view') === 'teams';
  $('round-room').hidden = viewingTeams;
  $('round-lobby-screen').hidden = !viewingTeams;
  if (focus) $(viewingTeams ? 'round-lobby-title' : 'room-title').focus({preventScroll:true});
  syncLobbyMusic();
}

function showRound() {
  const play = new URL('./',location.href);
  play.searchParams.set('round',roundId);
  $('round-setup').hidden = true;
  $('round-play').href = play.href;
  $('round-team-list').href = roundPath('teams');
  $('round-back-qr').href = roundPath();
  $('round-scores').href = $('team-scores').href = './scores.html?round=' + encodeURIComponent(roundId);
  showRoundView();
  void refreshRound();
}

for (const id of ['round-team-list','round-back-qr']) {
  $(id).onclick = event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null,'',$(id).href);
    showRoundView(true);
  };
}
window.addEventListener('popstate', () => { if (roundId) showRoundView(); });
$('create-round').onclick = createRound;
$('start-round').onclick = startRound;
$('round-music').onclick = enableLobbyMusic;
document.addEventListener('visibilitychange',syncLobbyMusic);
window.addEventListener('pagehide', () => setBackgroundMusic(null));
window.addEventListener('pageshow',syncLobbyMusic);
if (roundId) {
  try {
    hostToken = localStorage.getItem(hostKey());
  } catch {
    // A device without the organizer credential can view and join the round.
  }
  showRound();
}
