import React from 'react';

function PlayScreen() {
  return (
    <section id="home-screen" className="start-screen map-scene" aria-labelledby="home-title">
      <div className="play-sparkles" aria-hidden="true">
        <i></i><i></i><i></i><i></i><i></i><i></i>
      </div>
      <div className="home-tools">
        <a id="round-link" className="button-link round-link" href="./round.html">รอบแข่งขัน</a>
        <button id="enable-music" className="music-link" type="button">♫ เปิดเพลง</button>
        <button id="open-admin" className="music-link" type="button">Admin</button>
      </div>
      <div className="start-content">
        <h1 id="home-title" tabIndex="-1"><img src="/assets/pirate-game-logo.webp" alt="The Pirate of Secrets" width="1139" height="752" fetchPriority="high" /></h1>
        <div className="start-actions">
          <button id="play" className="primary play icon-button" type="button"><span className="flat-icon" data-icon="play" aria-hidden="true"></span> Play</button>
          <button id="open-block-demo" className="start-demo-link icon-button" type="button"><span className="flat-icon" data-icon="flag" aria-hidden="true"></span> เตรียมออกเรือ</button>
        </div>
      </div>
      <div className="pirate-crew" aria-hidden="true">
        <img className="crew-green" src="/assets/play-pirate-green.webp" alt="" width="640" height="640" />
        <img className="crew-pink" src="/assets/play-pirate-pink.webp" alt="" width="640" height="640" />
        <img className="crew-red" src="/assets/play-pirate-red.webp" alt="" width="640" height="640" />
        <img className="crew-yellow" src="/assets/play-pirate-yellow.webp" alt="" width="640" height="640" />
        <img className="crew-blue" src="/assets/play-pirate-blue.webp" alt="" width="640" height="640" />
      </div>
    </section>
  );
}

function BlockDemoScreen() {
  return (
    <section id="block-demo-screen" data-art="forward" aria-labelledby="block-demo-title" hidden>
      <header className="game-heading">
        <button id="reset-block-demo" type="button" hidden>เริ่มใหม่</button>
        <h1 id="block-demo-title" tabIndex="-1">เตรียมออกเรือ</h1>
        <button id="back-block-demo" type="button" aria-label="ปิดหน้าสาธิต">×</button>
      </header>
      <div className="block-demo-content">
        <div className="block-demo-board" aria-label="สนามสาธิต">
          <div className="block-demo-grid" id="block-demo-grid">
            <div id="block-demo-coin" role="img" aria-label="เหรียญทองโจรสลัด" hidden><span className="gold-coin" aria-hidden="true"></span></div>
            <div className="block-demo-actor" id="block-demo-actor">
              <img id="block-demo-pirate" src="/assets/pirate-right.webp" alt="โจรสลัด →" />
              <span id="block-demo-arrow" className="direction-marker" data-heading="1" aria-hidden="true"></span>
            </div>
          </div>
        </div>
        <div className="block-demo-controls">
          <section id="block-demo-lesson" className="demo-panel" aria-label="ตัวอย่างโปรแกรม">
            <h2>คอมพิวเตอร์ทำงานทีละ 1 คำสั่ง</h2>
            <ol id="block-demo-sequence" className="demo-sequence" aria-label="ลำดับบล็อกตัวอย่าง"></ol>
          </section>
          <section id="block-demo-practice" className="demo-panel" aria-label="ฝึกเก็บเหรียญทอง" hidden>
            <div className="demo-practice-heading">
              <p className="coin-total"><span className="gold-coin" aria-hidden="true"></span> เหรียญ <strong id="block-demo-coins">0</strong></p>
              <button id="demo-open-lesson" type="button">ดูสาธิต</button>
            </div>
            <div id="block-demo-palette" aria-label="บล็อกคำสั่ง"></div>
          </section>
          <p id="block-demo-message" role="status"></p>
          <div className="speed-controls" role="group" aria-label="ความเร็วตัวละคร" hidden>
            <span className="speed-label">ความเร็ว</span>
            <button type="button" data-speed-change="-1" aria-label="ลดความเร็ว">−</button>
            <output data-speed-value aria-live="polite">1×</output>
            <button type="button" data-speed-change="1" aria-label="เพิ่มความเร็ว">+</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function TeamNameScreen() {
  return (
    <section id="name-screen" className="finish-screen map-scene" aria-labelledby="name-title" hidden>
      <form id="name-form" className="finish-card">
        <h1 id="name-title" tabIndex="-1"><label htmlFor="team-name">ชื่อทีม</label></h1>
        <p id="round-entry" hidden>รอบแข่งขัน</p>
        <input id="team-name" name="teamName" maxLength="40" autoComplete="off" required />
        <p id="name-message" role="status"></p>
        <div className="finish-actions">
          <button id="cancel-name" type="button">‹ กลับ</button>
          <button id="save-team" className="primary" type="submit">บันทึกชื่อทีม ›</button>
        </div>
      </form>
    </section>
  );
}

function WaitingScreen() {
  return (
    <section id="waiting-screen" className="lobby-screen" aria-labelledby="waiting-title" hidden>
      <div className="lobby-layout">
        <header className="lobby-heading">
          <span className="lobby-flag" aria-hidden="true"><span className="flat-icon" data-icon="flag"></span></span>
          <h1 id="waiting-title" tabIndex="-1">ห้องรอแข่งขัน</h1>
        </header>
        <div className="lobby-welcome">
          <div className="lobby-harbor" aria-hidden="true">
            <img className="lobby-pirate" src="/assets/pirate-front.webp" alt="" width="393" height="438" decoding="async" />
            <img className="lobby-lemur" src="/assets/lemur.webp" alt="" width="512" height="512" decoding="async" />
          </div>
          <div className="lobby-welcome-info">
            <p className="lobby-team">ทีมของเรา <strong id="waiting-team" dir="auto"></strong></p>
            <p id="waiting-status" className="lobby-status" role="status">รอครูกดเริ่มรอบ</p>
          </div>
        </div>
        <section className="lobby-roster" aria-labelledby="waiting-roster-title">
          <header className="lobby-roster-heading">
            <h2 id="waiting-roster-title">รายชื่อทีม</h2>
            <p id="waiting-team-count" className="team-count" role="status">กำลังโหลด…</p>
          </header>
          <ul id="waiting-teams" className="team-roster" role="list" aria-label="รายชื่อทีมที่เข้าร่วม" hidden></ul>
        </section>
      </div>
    </section>
  );
}

function CountdownScreen() {
  return (
    <section id="countdown-screen" className="finish-screen map-scene" aria-label="นับถอยหลังเริ่มรอบ" tabIndex="-1" hidden>
      <p id="countdown-number" className="round-countdown" role="status" aria-atomic="true">3</p>
    </section>
  );
}

function IslandSelectionScreen() {
  return (
    <section id="islands-screen" className="menu-screen" aria-labelledby="islands-title" hidden>
      <header className="menu-heading">
        <button id="back-name">‹ ชื่อทีม</button>
        <h1 id="islands-title" tabIndex="-1">เลือกเกาะ</h1>
        <button id="islands-results" className="primary" hidden>ดูผลการเล่น</button>
      </header>
      <div id="island-picker" className="island-picker" aria-label="เกาะ"></div>
    </section>
  );
}

function ModeSelectionScreen() {
  return (
    <section id="modes-screen" className="menu-screen" aria-labelledby="modes-title" hidden>
      <header className="menu-heading">
        <button id="back-islands">‹ เลือกเกาะ</button>
        <h1 id="modes-title" tabIndex="-1"></h1>
        <span id="mode-treasures" className="treasure-badge"></span>
      </header>
      <div className="mode-card">
        <img id="mode-art" alt="" width="1080" height="1080" />
        <div className="mode-actions">
          <nav className="mode-options" aria-label="โหมดการเล่น">
            <button id="mode-train">
              <strong><span className="mode-symbol" aria-hidden="true"><span className="flat-icon" data-icon="sun"></span></span> ฝึกซ้อม</strong>
              <small>5 ด่าน</small>
            </button>
            <button id="mode-normal" className="primary">
              <strong><span className="mode-symbol" aria-hidden="true"><span className="flat-icon" data-icon="play"></span></span> เล่นเลย</strong>
              <small>Normal 10 ด่าน</small>
            </button>
            <button id="mode-hard">
              <strong><span className="mode-symbol" aria-hidden="true"><span className="flat-icon" data-icon="moon"></span></span> ท้าทาย</strong>
              <small>5 ด่าน</small>
            </button>
          </nav>
          <p id="mode-message" role="status"></p>
          <button id="next-island" className="primary" hidden>ไปเกาะถัดไป ›</button>
        </div>
      </div>
    </section>
  );
}

function KrakenIntroScreen() {
  return (
    <section id="kraken-screen" className="menu-screen" data-art="kraken" aria-labelledby="kraken-title" hidden>
      <header className="kraken-heading">
        <button id="back-from-kraken" type="button">‹ เลือกเกาะ</button>
        <h1 id="kraken-title" tabIndex="-1">Kraken โผล่แล้ว!</h1>
        <button id="skip-kraken-dive" type="button">ข้ามฉาก ›</button>
      </header>
      <div className="kraken-cinematic" role="img" aria-label="หนวด Kraken โผล่ขึ้นมาและน้ำวนดูดเรือโจรสลัดจมลงใต้ทะเล">
        <div className="kraken-seascape" aria-hidden="true">
          <div className="kraken-current"></div>
          <div className="kraken-vortex">
            <img src="/assets/kraken-vortex.webp" alt="" width="864" height="864" decoding="async" />
          </div>
          <div className="kraken-arm kraken-arm-left">
            <div className="kraken-arm-lift"><img src="/assets/kraken-tentacle.webp" alt="" width="246" height="480" decoding="async" /></div>
            <span className="kraken-splash"></span>
          </div>
          <div className="kraken-arm kraken-arm-right">
            <div className="kraken-arm-lift"><img src="/assets/kraken-tentacle.webp" alt="" width="246" height="480" decoding="async" /></div>
            <span className="kraken-splash"></span>
          </div>
          <div className="kraken-boat">
            <img src="/assets/kraken-ship-right.webp" alt="" width="380" height="380" decoding="async" />
          </div>
          <div className="kraken-arm kraken-arm-front">
            <div className="kraken-arm-lift"><img src="/assets/kraken-tentacle.webp" alt="" width="246" height="480" decoding="async" /></div>
            <span className="kraken-splash"></span>
          </div>
          <div className="kraken-sink-ripple"></div>
        </div>
      </div>
      <div id="kraken-dive-curtain" aria-hidden="true"></div>
    </section>
  );
}

function LevelMapScreen() {
  return (
    <section id="levels-screen" className="menu-screen map-scene" aria-labelledby="levels-title" hidden>
      <header className="menu-heading">
        <button id="back-modes">‹ เลือกโหมด</button>
        <h1 id="levels-title" tabIndex="-1"></h1>
        <span id="island-treasures" className="treasure-badge"></span>
      </header>
      <div id="level-picker" className="level-picker" aria-label="แผนที่ด่าน"></div>
    </section>
  );
}

function ProgrammingScreen() {
  return (
    <section id="game-screen" className="side-program" aria-labelledby="level" hidden>
      <header className="game-heading">
        <button id="back-levels" className="icon-button" aria-label="กลับแผนที่ด่าน"><span className="flat-icon" data-icon="map" aria-hidden="true"></span> แผนที่</button>
        <h1 id="level" tabIndex="-1"></h1>
        <span id="game-treasures" className="treasure-badge"></span>
      </header>
      <div id="board" className="board" aria-label="สนามเกม">
        <div id="track" className="track"></div>
      </div>
      <div className="play-controls">
        <div className="controls">
          <div className="blocks-panel">
            <div id="palette" className="palette" role="group" aria-label="บล็อกคำสั่ง"></div>
          </div>
          <div className="program-panel">
            <h2>Program</h2>
            <div id="program" className="program" aria-label="ลำดับบล็อกคำสั่ง" tabIndex="0">
              <div id="program-steps" className="program-steps">
                <svg id="program-flow" className="program-flow" aria-hidden="true"></svg>
              </div>
            </div>
            <div className="edit-actions">
              <button id="reset" aria-label="Reset เริ่มด่านใหม่" title="Reset">Reset</button>
              <button id="open-program-history" type="button" aria-haspopup="dialog">History</button>
              <button id="undo" aria-label="Undo ย้อนกลับ" title="Undo">↶</button>
              <button id="redo" aria-label="Redo ทำซ้ำ" title="Redo">↷</button>
            </div>
            <button id="start-run" className="primary run-button icon-button"><span className="flat-icon" data-icon="play" aria-hidden="true"></span> Start</button>
          </div>
        </div>
        <div className="play-feedback">
          <p id="game-message" role="status"></p>
          <div className="speed-controls" role="group" aria-label="ความเร็วตัวละคร">
            <span className="speed-label">ความเร็ว</span>
            <button type="button" data-speed-change="-1" aria-label="ลดความเร็ว">−</button>
            <output data-speed-value aria-live="polite">1×</output>
            <button type="button" data-speed-change="1" aria-label="เพิ่มความเร็ว">+</button>
          </div>
          <button id="demo" hidden>ดูตัวอย่าง</button>
        </div>
      </div>
      <dialog id="program-history" className="program-history" aria-labelledby="program-history-title">
        <div className="program-history-heading">
          <h2 id="program-history-title">ประวัติการเขียนโปรแกรม</h2>
          <form method="dialog"><button aria-label="ปิดประวัติ" autoFocus>ปิด</button></form>
        </div>
        <p id="program-history-stage"></p>
        <p id="program-history-total"></p>
        <div id="program-history-list" className="program-history-list">
          <table>
            <thead><tr><th scope="col">ครั้งที่กด Start</th><th scope="col">บล็อกที่รัน</th></tr></thead>
            <tbody id="program-history-runs"></tbody>
          </table>
        </div>
      </dialog>
      <div id="stage-celebration" className="stage-celebration" aria-hidden="true" hidden>
        <div id="celebration-card" className="celebration-card">
          <div className="celebration-art">
            <img className="celebration-pirate" src="/assets/play-pirate-red.webp" alt="" width="640" height="640" />
            <div id="celebration-footprint" className="celebration-footprint" hidden></div>
            <div id="celebration-equipment" className="celebration-equipment" hidden></div>
            <div id="celebration-rescue" className="celebration-rescue" hidden></div>
            <img id="celebration-treasure" className="celebration-treasure" src="/assets/reward-chest.webp" alt="" width="420" height="294" hidden />
          </div>
          <strong id="celebration-title">ภารกิจสำเร็จ!</strong>
          <p id="celebration-message" hidden>รับสมบัติ 1 ชิ้น</p>
        </div>
        <div id="treasure-scene" className="treasure-scene" hidden>
          <div className="treasure-room">
            <img className="treasure-room-art" src="/assets/first-treasure-room.webp" alt="" width="1672" height="941" decoding="async" />
            <div id="treasure-fruit" className="treasure-prize treasure-fruit">
              <img src="/assets/rainbow-fruit-flat.webp" alt="" width="192" height="210" />
            </div>
            <div id="treasure-egg" className="treasure-prize treasure-egg is-new" hidden>
              <img src="/assets/lava-egg-flat.webp" alt="" width="520" height="640" decoding="async" />
            </div>
            <div className="treasure-caption">
              <strong id="treasure-title"></strong>
              <p id="treasure-name"></p>
              <p id="treasure-story" hidden>เจอเพื่อนไดโนครบทั้ง 4 ตัวแล้ว!</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SwordRewardScreen() {
  return (
    <section id="sword-screen" className="reward-screen" aria-labelledby="sword-title" hidden>
      <header className="reward-heading">
        <p>ได้รับสมบัติชิ้นที่ 3</p>
        <h1 id="sword-title" tabIndex="-1">ดาบแห่งไฟ</h1>
      </header>
      <div className="reward-chamber">
        <img className="treasure-room-art" src="/assets/first-treasure-room.webp" alt="" width="1672" height="941" />
        <div className="treasure-prize treasure-fruit">
          <img src="/assets/rainbow-fruit-flat.webp" alt="ผลไม้คริสตัล" width="192" height="210" />
        </div>
        <div className="treasure-prize treasure-egg">
          <img src="/assets/lava-egg-flat.webp" alt="ไข่ลาวา" width="520" height="640" />
        </div>
        <div className="sword-rays" aria-hidden="true"></div>
        <div className="sword-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div className="sword-reward is-new">
          <img src="/assets/dragon-sword.webp" alt="ดาบเงินประกายไฟประดับทับทิม" width="576" height="214" decoding="async" />
        </div>
      </div>
      <button id="sword-continue" type="button" className="primary">ออกเรือต่อ</button>
    </section>
  );
}

function PearlRewardScreen() {
  return (
    <section id="pearl-screen" className="reward-screen pearl-screen" aria-labelledby="pearl-title" hidden>
      <header className="reward-heading">
        <p>ได้รับสมบัติชิ้นที่ 4</p>
        <h1 id="pearl-title" tabIndex="-1">ลูกแก้ว Kraken</h1>
      </header>
      <div className="reward-chamber">
        <img className="treasure-room-art" src="/assets/first-treasure-room.webp" alt="" width="1672" height="941" />
        <div className="treasure-prize treasure-fruit">
          <img src="/assets/rainbow-fruit-flat.webp" alt="ผลไม้คริสตัล" width="192" height="210" />
        </div>
        <div className="treasure-prize treasure-egg">
          <img src="/assets/lava-egg-flat.webp" alt="ไข่ลาวา" width="520" height="640" />
        </div>
        <div className="sword-reward">
          <img src="/assets/dragon-sword.webp" alt="ดาบแห่งไฟ" width="576" height="214" />
        </div>
        <div className="pearl-reward">
          <span className="pearl-ripple" aria-hidden="true"></span>
          <span className="pearl-ripple" aria-hidden="true"></span>
          <img src="/assets/kraken-pearl.webp" alt="ลูกแก้วสีเขียวลายหนวด Kraken" width="576" height="576" />
          <div className="reward-glints" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <div id="pearl-clue" className="pearl-clue" hidden>
          <img src="/assets/wish-lamp-shadow.webp" alt="เงาตะเกียงปริศนา" width="600" height="480" />
          <div className="reward-glints" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        </div>
      </div>
      <p id="pearl-message" className="pearl-message" role="status"></p>
    </section>
  );
}

function SummaryScreen() {
  return (
    <section id="summary-screen" className="finish-screen map-scene" aria-labelledby="summary-title" hidden>
      <div className="finish-card">
        <header className="summary-heading">
          <div className="summary-reward" aria-hidden="true">
            <img src="/assets/reward-chest.webp" alt="" width="420" height="294" />
          </div>
          <div>
            <h1 id="summary-title" tabIndex="-1">ตารางคะแนนของทีม</h1>
            <p id="result-team"></p>
          </div>
        </header>
        <table className="result-metrics" aria-label="ผลการเล่นของทีม">
          <thead>
            <tr><th scope="col">ดาวที่ได้</th><th id="result-time-label" scope="col">เวลารวม</th><th scope="col">ฉายา</th></tr>
          </thead>
          <tbody>
            <tr><td><span id="result-stars" className="star-count"></span></td><td id="result-time"></td><td id="result-tier"></td></tr>
          </tbody>
        </table>
        <p id="result-treasures" className="treasure-badge"></p>
        <p id="result-note" role="status"></p>
        <details>
          <summary>วิธีรับดาวและฉายา</summary>
          <p id="result-star-rule"></p>
          <p id="result-time-rule"></p>
          <p>Captain ได้อย่างน้อย <span id="captain-star-threshold"></span> ดาว และใช้เวลาไม่เกิน 15 นาที</p>
          <p>Navigator ได้อย่างน้อย <span id="navigator-star-threshold"></span> ดาว และใช้เวลาไม่เกิน 30 นาที</p>
          <p>Explorer สำหรับผลการเล่นที่เหลือ</p>
        </details>
        <div className="finish-actions">
          <button id="summary-map">กลับแผนที่เกาะ</button>
          <a id="result-rank" className="button-link primary" hidden>ดูตารางอันดับ</a>
          <button id="retry-save" className="primary" hidden>บันทึกอีกครั้ง</button>
          <button id="new-team">เปลี่ยนทีม</button>
        </div>
      </div>
    </section>
  );
}

function LevelEditorScreen() {
  return (
    <section id="editor-screen" className="editor-screen" aria-labelledby="editor-title" hidden>
      <header className="editor-heading">
        <h1 id="editor-title" tabIndex="-1">แก้ไขด่าน</h1>
        <button id="editor-previous" type="button" aria-label="ด่านก่อนหน้า">‹</button>
        <select id="editor-stage" aria-label="เลือกด่าน"></select>
        <button id="editor-next" type="button" aria-label="ด่านถัดไป">›</button>
      </header>
      <div id="editor-board" className="editor-board" role="group" aria-label="เส้นทางของด่าน" aria-describedby="editor-hint"></div>
      <div className="controls editor-controls">
        <div className="blocks-panel">
          <div id="editor-palette" className="palette" role="group" aria-label="บล็อกคำสั่ง"></div>
        </div>
        <div className="program-panel">
          <h2>Program ของด่าน</h2>
          <div id="editor-program" className="program" aria-label="คำตอบของด่าน" tabIndex="0">
            <div id="editor-steps" className="program-steps"></div>
          </div>
          <p id="editor-message" className="editor-message" role="status"></p>
          <div className="edit-actions">
            <button id="editor-undo" type="button" aria-label="Undo ย้อนกลับ">↶</button>
            <button id="editor-redo" type="button" aria-label="Redo ทำซ้ำ">↷</button>
            <button id="editor-rotate" type="button">หมุนด่าน</button>
            <button id="editor-default" type="button">คืนค่าเดิม</button>
          </div>
          <div className="edit-actions">
            <button id="editor-test" type="button">ทดลองเล่น</button>
            <button id="editor-save" className="primary" type="button">บันทึกด่าน</button>
          </div>
        </div>
        <p id="editor-hint" className="editor-hint"></p>
      </div>
    </section>
  );
}

function AdminControls() {
  return (
    <>
      <div id="admin-bar" className="admin-bar" role="toolbar" aria-label="เครื่องมือ Admin" hidden>
        <strong>Admin</strong>
        <button id="admin-previous" type="button">‹ ด่านก่อน</button>
        <button id="admin-skip" type="button">ข้ามด่าน ›</button>
        <button id="admin-edit" type="button">แก้ไขด่าน</button>
        <button id="admin-map" type="button">แผนที่เกาะ</button>
        <button id="admin-exit" type="button">ออก</button>
      </div>
      <dialog id="admin-login" className="program-history admin-login" aria-labelledby="admin-login-title">
        <form id="admin-login-form">
          <h2 id="admin-login-title"><label htmlFor="admin-pin">รหัส Admin</label></h2>
          <input id="admin-pin" type="password" autoComplete="off" required />
          <p id="admin-login-message" role="status"></p>
          <div className="finish-actions">
            <button id="admin-cancel" type="button">ยกเลิก</button>
            <button id="admin-submit" className="primary" type="submit">เข้าใช้งาน</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default function Game() {
  return (
    <main id="app">
      <PlayScreen />
      <BlockDemoScreen />
      <TeamNameScreen />
      <WaitingScreen />
      <CountdownScreen />
      <IslandSelectionScreen />
      <ModeSelectionScreen />
      <KrakenIntroScreen />
      <LevelMapScreen />
      <ProgrammingScreen />
      <SwordRewardScreen />
      <PearlRewardScreen />
      <SummaryScreen />
      <LevelEditorScreen />
      <AdminControls />
    </main>
  );
}
