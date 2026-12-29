import {finalChallenge, legacyCourseVersion} from './routes.mjs';
import {maxStars, starsFromScore} from './score.mjs';

const $ = id => document.getElementById(id);
const number = new Intl.NumberFormat('en-US');
const roundId = new URLSearchParams(location.search).get('round');
let started = false;

function formatTime(ms) {
  const minutes = Math.floor(ms / 60000);
  const seconds = String(Math.floor(ms / 1000) % 60).padStart(2,'0');
  return minutes + ':' + seconds + '.' + String(ms % 1000).padStart(3,'0');
}

function renderRanking(teamCount, standings) {
  const status = started ? 'ส่งผลแล้ว ' + standings.length + ' จาก ' + teamCount + ' ทีม'
    : 'รอครูกดเริ่มรอบแข่งขัน';
  if ($('ranking-status').textContent !== status) $('ranking-status').textContent = status;
  const rows = standings.map(team => {
    const row = document.createElement('tr');
    row.insertCell().textContent = team.rank;
    row.insertCell().textContent = team.nickname;
    const stars = document.createElement('span');
    stars.className = 'star-count';
    stars.textContent = number.format(team.stars ?? starsFromScore(team.score));
    row.insertCell().append(stars);
    row.insertCell().textContent = formatTime(team.elapsedMs);
    return row;
  });
  $('ranked-teams').replaceChildren(...rows);
  $('ranking-table').hidden = rows.length === 0;
}

async function refreshRanking() {
  if (!document.hidden) {
    try {
      const response = await fetch('/api/rounds/' + encodeURIComponent(roundId));
      if (response.status === 404) {
        $('ranking-status').textContent = 'ไม่พบรอบแข่งขัน';
        $('ranking-qr').hidden = $('ranking-teams').hidden = true;
        return;
      }
      if (!response.ok) throw new Error('Could not read standings');
      const {started:live,canJoin,teamCount,standings,includeChallengeTime,courseVersion = legacyCourseVersion} = await response.json();
      started = live || canJoin === false;
      $('ranking-qr').hidden = $('ranking-teams').hidden = canJoin === false;
      $('ranking-time-label').textContent = includeChallengeTime ? 'เวลารวม' : 'เวลาด่านหลัก';
      const rule = $('ranking-rule');
      const timeRule = includeChallengeTime
        ? 'เวลารวมจากด่านหลักทั้ง 3 เกาะและ' + finalChallenge(courseVersion).label
        : 'เวลารวมจากด่านหลัก';
      rule.textContent = 'ดาวเต็ม ' + maxStars + ' ดวง เมื่อดาวเท่ากัน จัดอันดับตาม' + timeRule;
      rule.hidden = false;
      renderRanking(teamCount,standings);
    } catch {
      $('ranking-status').textContent = 'เชื่อมต่อรอบไม่ได้ ระบบจะลองอีกครั้ง';
    }
  }
  window.setTimeout(refreshRanking,started ? 5000 : 1500);
}

if (roundId) {
  $('ranking-qr').href = './round.html?round=' + encodeURIComponent(roundId);
  $('ranking-teams').href = $('ranking-qr').href + '&view=teams';
  void refreshRanking();
} else {
  $('ranking-status').textContent = 'เปิดตารางคะแนนจากหน้ารอบแข่งขัน';
}
